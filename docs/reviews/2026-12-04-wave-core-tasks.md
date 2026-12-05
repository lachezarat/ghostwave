# Review: wave-core tasks

- **Document:** `.kiro/specs/wave-core/tasks.md`
- **Date:** 2026-12-05
- **Reviewers:** two `goldfish` runs, one with the readiness lens and one with the consistency lens, each briefed with only the file path and the lens.
- **Verdicts:** both "approve after fixes". Neither found a Blocker.
- **Status:** the main session merged the findings ("R" for readiness, "C" for consistency) and decided the open points. The task list was revised from them, and the spec format check passes. The requirements and the design were not edited.

## Decisions on the open points

The user couldn't decide these, so the main session did.

| Open point | Decision | Where in the tasks |
|---|---|---|
| `not_found` for a missing entry | Follow the requirements: `decide` returns `not_found` for a missing target entry (3.3, 12.6). The design is corrected separately. | 3.1 |
| Imports and indexes | Use `convex-helpers/server/zod4`, and add the `sessions.by_lastSeen` index. | 10.1 |
| Resuming deletes | Keep the plan: `totalSweep` resumes stalled non-demo deletes, and `demoCleanup` resumes demos. | 19.1 |
| Six defaults | Accepted, each marked "(assumption)" where it's used: a create without a valid session returns `invalid_input` naming `sessionId`; on a rejoin the latest name and role win; any Based_On from the Human_Participant is rejected; `leave` as `you` returns `not_allowed`; an expiry blocked by a cap ends its chain; `fold` rejects event shapes Wave_Core never writes. | 3.1, 3.2, 4.1, 11.2, 12.2, 18.1 |
| Dev concurrency checks | Follow the design's caller retry rule. Claims are retried plainly, and posts with the same Idempotency_Key, at most 3 caller retries each. Report the retry counts, and fail only on wrong outcomes after the allowed retries. | 23.1 |
| Performance checks | Keep the Node `ConvexClient` approach. | 23.3 |
| CI | Runs the default tests only. | 25.2 |

## Findings and what changed

| ID | Finding | What changed |
|---|---|---|
| R1 | The Operation and Command shapes, the seam for wave-ui and wave-agents, were never written down. | Task 2.1 now has a table of every Command variant (field, type, required or optional) and a table of every Operation's args and result, reusing the Event types table's payload names. The edit field is `fromRevision`, because `entry.edited`'s `revision` is the new revision. |
| R2, C14 | The driver step had no defined shape. `REFERENCE_SCENE` lacked its `createWave`, so its Demo flag was undefined and 22.2's comparison couldn't match. 22.2 said "15 event types". | 4.3 defines a step as `{ actor, command }` or `{ advanceMs }`. 22.1 starts `REFERENCE_SCENE` with `createWave` ("Launch brief", `demo: true`) and gives `runReferenceScene` a `demo` option. 22.2 checks "exactly 15 events" and compares with `demo: true`; the 22.3 fixture uses `demo: false`. |
| R3 | `runOperation`'s spec was used across tasks but never defined. | 11.1 defines `OperationSpec` first: `caller`, `appending`, `create`, `actor`, `demoWriteKind`, `idempotencyKey`, plus `waveId`, `session` and `command`. |
| R4, C15 | `validateEvent` listed a few shapes but not which predicate each event type runs, nor in what order. `flag.reviewed`'s changed entries weren't tied to the Stale_Reasons. | 4.1 has a table of every event type's predicates and rule ids in check order, covering `entryId = e<seq>`, an edit's revision = current + 1, `claim.rejected`'s reason and `by`, `claim.released` and `task.completed` from the claimer, `entry.read` never by `you`, and `review.changed`. 8.1's defects use those rule ids. |
| R5, R6, C1 | The model harness skipped `createWave` and `archiveWave`, shared state across runs, didn't say how it avoids `rate_limited` after task 16, had no seeded start or hook signature, and never exercised expiry. | 13.1 covers every Operation in 11.2, 12.1 and 12.2. Each run, and each wave in `runTwoWaves`, gets a fresh backend and fresh sessions. A run spends at most 30 of 60 `visitorWrite` tokens and fails on any `rate_limited` or `limit_reached`. `runModel({ hooks, start?, maxCommands })` and the hook signature are sketched. New task 18.3 adds an `advance(ms)` command and re-runs the backend properties. |
| C2, C15 | Properties 13, 14 and 18 ignored the check order, which decides first on `not_owner`, the limits, the archive gate and `not_in_wave`. A create without a session wasn't covered. Property 11 dropped "equal Outcomes". | 13.3 and 13.4 restate the three properties with the check-order exceptions. Property 13 notes that a create without a session returns `invalid_input`. Property 11 also compares Outcomes, with the Wave_Id replaced by a placeholder. |
| C3 | The participant cap didn't say whether `you` and left agents count. | 3.1 and the `join.cap` rule: `you` plus every Agent_Participant that ever joined, including those that left. A rejoin adds nothing. |
| C4, R13 | The default `taskId` applied to every kind, but 7.7 covers only findings, drafts and messages. | 3.2, 4.1 (`post.taskIdDefault`), 4.3 and Property 19 now name the three kinds. |
| C5 | `edit_conflict` covered only an older revision. | 3.2 and Property 22: any revision other than the current one, with different text. |
| C6 | `insertWave` didn't say where the row's derived fields come from. | 11.1: from the stamped `wave.created` and every stamped event, including a first task. |
| C7 | The create limits and the non-demo total check had no home for creates. | `runCreateWave` (11.1) calls the same step-5 function, `checkLimits` (16.1). |
| R7, R8, C11 | Token-bucket capacities and shard counts weren't stated. Nothing said what happens when the step-8 `limit` fails after the pre-fold `check` passed. 16.3 used up a limit with one `count` call. Which rejections count toward which limits wasn't listed. "Internal Operations" was used for Internal_Operations. | 16.1 has a limits table (capacity = rate; shards 1, 3, 4 or 10, each dividing its rate), the step-8 rule (return `limit_reached`, write nothing), and a table of what each call counts toward. `globalDemoWrite` excludes `createDemoWave`. 16.3 drains a sharded limit shard by shard and reads it with `getValue`, after checking the rate-limiter 0.4.3 source (below), and adds the counting cases. The term is now Internal_Operations throughout. |
| R9, C10 | The expiry check didn't say what happens to the `expiries` row on each branch. `claim.expired` wasn't in the step-8 cleanup. | 18.1 has a table of each case's events and row action: delete only when `row.claimSeq === claimSeq`, patch `scheduledId` on reschedule, and delete after `claim.expired` at step 8. 18.2 checks that no row or pending check is left over. |
| C13 | Edge cases of the check order: which Rules_Version and `ts` a create uses, and which commands skip `not_in_wave`. | 3.1: `createWave` uses `CURRENT_RULES_VERSION` and `ts = now`. `createWave`, `join` and `expireClaim` skip `not_in_wave`. |
| C9 | Two helpers were both named `seedWave`, and 11.3's took a `demo` option that the log already carries. | The dev helper is `seedDevWave({ eventCount, textChars?, demo })`. 11.3's `seedWave` takes no `demo`; the flag comes from the log's `wave.created`. |
| R10, R11, R12 | The prod guard read only `.env.local`. The perf script had no way to get the seeded wave and no named URL variable. The checks left waves and spent limits behind. | 23.2's guard reads `process.env` first, then `.env.local`, and refuses if either points at prod. 23.3 has `dev-checks.mjs` run `devChecks:seedDevWave` and pass the Wave_Id as `--wave`. The URL is `CONVEX_URL`, with `VITE_CONVEX_URL` as fallback. Each check ends with `deleteWave` and `resetLimit` on what it used. |
| C8 | The 24.2 user step sat in wave 48 and could stall a run. | It is now task 27, after the final checkpoint, in its own wave 51. |
| R13 | The Ghost_Entry rule wasn't stated in terms of revisions, and an agent that never joined was undefined. Property 12's "no other derived keys" had no list. | 6.1 defines ghosts by revisions and marks everything ghost for a never-joined agent (assumption; tested in 6.4). 13.2 lists the allowed `waves` keys. |
| R14 | 2.16, 2.18 and 3.9 had no test, and 20.1 didn't say who fills the canonical wave. | 4.3 tests 2.16 to 2.18 with a test-only `RULES[2]`, and 11.3 checks 2.16 on the backend. 12.3 adds `convex/visibility.test.ts` for 3.9, using the `isPublic` and `isInternal` flags and a `@ts-expect-error` on `api.internalOps`. 20.1 says the Operator fills the wave with wave-agents' fixture, outside this spec. |
| C12, C15, R15 | Assumptions weren't marked where they're used. The Notes missed departures from the design. `typescript` wasn't pinned, and convex was cited as 1.51.0. The Overview skipped tasks 24 and 25. 4.3's Error_Code list included 7.7 and `already_completed`, which aren't Error_Codes. | Every assumption and decision is marked in its task and listed in the Notes, including `decide`'s return shape, `validLogArb`/`invalidLogArb` against the design's names, and visitor limits keyed by the session `_id`. `typescript@5.9.3` is pinned. Citations name convex 1.51.1, read in the npm tarball. The Overview names tasks 24, 25 and 27. 4.3 lists 7.7 and 9.2/9.3 as accepted results. |
| R15 | External facts behind several tasks were unverified. | Each was checked (next section), so no task needs a "verify first" step. |

## External facts checked (2026-12-05)

| Fact | Source | Effect on the tasks |
|---|---|---|
| A query or mutation may run 1 second of user code, database operations excluded. | [Convex limits](https://docs.convex.dev/production/state/limits) | `foldRepeated` ran 11 folds, which could pass 1 second at the 100 ms Fold_Time_Limit. 23.3 now times 1 and 6 folds. |
| `npx convex deployment token create <name> --deployment dev --save-env .env.local` saves a Dev-scoped key as `CONVEX_DEPLOY_KEY`. It needs a logged-in CLI and won't run while `CONVEX_DEPLOY_KEY` is set. Dev keys start with `dev:` followed by the deployment name. | [CLI reference: deployment](https://docs.convex.dev/cli/reference/deployment) | 23.2's command matches. The guard accepts a `dev:` key. |
| `usage-limits set` takes `--metric databaseIoGb` or `functionCalls`, and `--limit` in the metric's native unit (GB for Database I/O). `--prod` is an option of the parent `usage-limits` command. | Same page; [Usage limits](https://docs.convex.dev/production/usage-limits); convex 1.51.1 `src/cli/lib/usageLimits.ts` | 24.1 uses `databaseIoGb`, with `--prod` before `set`. The design's "Database I/O" is the label, not the CLI id. |
| In `@convex-dev/rate-limiter` 0.4.3, a call on a sharded limit reads at most two random shards, and a `count` above `capacity / (shards / 2)` throws. `getValue` takes `sampleShards`. | [rate-limiter `src/component/internal.ts` and `lib.ts` at v0.4.3](https://github.com/convex/rate-limiter/blob/0848613af23c25f2bb401d0b70cb5ae0c7c11eef/src/component/internal.ts) | 16.3's old "one `limit` call with `count`" would have thrown on the sharded global limits. It now drains shard by shard. |
| `npx convex dev` writes `CONVEX_URL` when `package.json` lists no frontend framework. The bundler skips files with more than one dot. Registered functions carry `isPublic` or `isInternal`. | convex 1.51.1 npm tarball: `src/cli/lib/envvars.ts`, `src/bundler/index.ts`, `src/server/impl/registration_impl.ts` | 23.3 names the URL variable. 12.3's visibility test reads the flags. |
| The newest TypeScript on npm is 7.0.2, and the newest 5.x is 5.9.3. | `npm view typescript` | 1.1 pins 5.9.3 and marks staying on 5.x as an assumption. |

## Rejected or deferred

- **C8, "out of the waves":** every leaf task must appear in a wave of the dependency graph, so the user step moved to a new task 27 after the final checkpoint instead of leaving the graph.
- **R5, a test-only limit override:** not used. A fresh backend per run and the 30-command cap keep every limit unreached, so production code needs no test switch for limits. The registry override in `decide` and `fold` (`env.rules`, `options.rules`) exists only for the Rules_Version tests that R14 asked for.

## Follow-ups

- **Design corrections**, applied to `design.md` in a separate correction pass:
  - Done: Error Handling and check-order step 7 now say `decide` returns `not_found` for a missing target entry (Requirements 3.3 and 12.6). The wave-level `not_found` for an absent or `deleting` row stays a pre-fold wrapper step (step 3).
  - Done: the Libraries table names `convex-helpers/server/zod4`.
  - Done: Data Models lists `sessions.by_token` and `sessions.by_lastSeen`, and the `sessionSweep` bullet says it reads `by_lastSeen` in pages.
  - Done: the shared package's `decide` bullet now says `decide` only filters generated inputs, and rule properties take their expected values from an independent oracle over the raw events.
- **Optional, same pass:** the Spend guard could name the CLI metric id `databaseIoGb`, and the design could take up the other departures listed in the tasks' Notes, such as `decide`'s `{ events, result }` shape, the generator names and visitor limits keyed by the session `_id`.
