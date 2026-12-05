# Implementation Plan: wave-core

## Overview

wave-core is built in TypeScript in three stages:

1. The pure `@ghostwave/shared` package: the types, `decide`, `apply`/`fold`, Replay, Agent_View, the JSON Lines serializer and parser, the Client_Log merge and the test generators. Each piece is followed by its property tests.
2. The Convex backend in `convex/`, which wraps the shared package with storage, Visitor_Sessions, the check-order wrapper and the Operations, followed by the write-path property tests.
3. The backend features, in this order: idempotency keys, rate limits and caps, claim expiry, cleanup and sweeps, the Canonical_Demo_Wave and the lookups for wave-agents, the Reference_Scene and the regression fixtures, the Dev-deployment checks, the Operator's spend-guard script (task 24), and the property-tag meta-test and CI (task 25).

Task 27, setting the usage limits on production, is a user step after the final checkpoint, so a run never waits on it.

Conventions every task follows:

- **Layout.** The shared package is `packages/shared/` (source in `src/`, tests in `test/`, test helpers in `src/testing/`, exported as `@ghostwave/shared/testing`). The backend is `convex/`, with helpers in `convex/lib/` and property tests in `convex/props/`. Root-level tests live in `test/`, and fixture logs in `fixtures/logs/`.
- **Commands.**
  - `npm test` runs `vitest run` over both Vitest projects.
  - `npx vitest run --project shared <file>` and `npx vitest run --project convex <file>` run one file.
  - `npm run typecheck` type-checks the shared package and `convex/`.
  - `npx convex dev --once` pushes to the dev deployment and refreshes `convex/_generated/`. Run it after every schema or function change, once task 1.3 is done.
- **Property tests.**
  - They use fast-check through `@fast-check/vitest`, or `fc.assert`/`fc.asyncModelRun` inside `it`, and run at least 100 cases (global setup in `test/fc.setup.ts`).
  - Each test carries the comment `// Feature: wave-core, Property N: <title>`. Never use `.skip`, `.only` or `.todo` on one.
- **Oracle rule.** In a rule property, the expected value comes from the `@ghostwave/shared/testing` oracle, which scans the raw events. It never comes from the production `decide`, `apply` or `fold`.
- **Errors.** Operations return `{ error, message, ...extra }` as a value. They throw only on infrastructure faults.
- **Test helpers in `convex/`** are named `*.testkit.ts`. The Convex bundler skips files whose names contain more than one dot, as it skips `*.test.ts` (convex 1.51.1, `src/bundler/index.ts`, read in the npm tarball on 2026-12-05).
- **Assumptions and decisions.** A choice that goes beyond the requirements and the design is marked **(assumption)** in the task that makes it. A choice the main session made on an open point is marked **(decision)**. The Notes list both.
- **User steps** are marked **User step**. The agent stops and asks the user to run them. No secret goes into the repo or into a task.

## Tasks

- [ ] 1. Scaffold the workspace
  - [ ] 1.1 Create the npm workspace, the shared package and the Vitest projects
    - Create the root `package.json`: `"private": true`, `"type": "module"`, `"workspaces": ["packages/*"]`, `"engines": { "node": ">=22" }`, and the scripts `"test": "vitest run"` and `"typecheck": "tsc -p packages/shared && tsc -p convex"`.
    - Create `packages/shared/package.json` with `name: "@ghostwave/shared"`, `private`, `"type": "module"` and `exports` mapping `"."` to `./src/index.ts` and `"./testing"` to `./src/testing/index.ts`.
    - Create `packages/shared/tsconfig.json` (strict, `noEmit`, `moduleResolution: "Bundler"`, `lib: ["ES2022", "DOM"]`, includes `src`) and `packages/shared/src/index.ts` (`export {};`).
    - Install the design's versions, pinned exactly, after the shared package exists:
      - `npm install --save-exact convex@1.51.1 convex-helpers@0.1.138 @convex-dev/rate-limiter@0.4.3`
      - `npm install --save-dev --save-exact convex-test@0.0.76 vitest@5.1.2 @edge-runtime/vm@5.0.0 fast-check@4.11.0 @fast-check/vitest@0.6.1 typescript@5.9.3`
      - `npm install --save-exact zod@4.6.7 -w @ghostwave/shared`
    - TypeScript 5.9.3 is the newest 5.x release on npm (checked 2026-12-05). The newer 6.0 and 7.0 lines are not adopted in this plan **(assumption)**.
    - Create `vitest.config.ts` with `test.setupFiles: ["./test/fc.setup.ts"]` and two `test.projects` that set `extends: true`:
      - `shared`: environment `node`, include `packages/shared/test/**/*.test.ts` and `test/**/*.test.ts`.
      - `convex`: environment `edge-runtime`, include `convex/**/*.test.ts`, and `server.deps.inline: ["convex-test"]`.
    - Create `test/fc.setup.ts`, which calls `fc.configureGlobal({ numRuns: Math.max(100, Number(globalThis.process?.env?.FC_NUM_RUNS ?? 100)) })`. Keep fast-check's default shrinking on, so a failure reports the smallest case.
    - Done when `npm install` reports no peer-dependency error and `tsc -p packages/shared` passes.
    - _Requirements: 2.14, 25.2, 25.4, 25.5_

  - [ ] 1.2 Create the Convex app config and the test setup
    - Create `convex/convex.config.ts`: `const app = defineApp(); app.use(rateLimiter); export default app;`, with `rateLimiter` imported from `@convex-dev/rate-limiter/convex.config.js`.
    - Create `convex/schema.ts` with an empty `defineSchema({})`, which task 10.1 replaces.
    - Create `convex/tsconfig.json` with Convex's default settings: `target` and `module` `ESNext`, `moduleResolution: "Bundler"`, `strict`, `noEmit`, `isolatedModules`, `skipLibCheck`, `allowSyntheticDefaultImports`, include `./**/*`, exclude `./_generated`.
    - Create `convex/test.setup.ts`:
      - Start it with `/// <reference types="vite/client" />`.
      - Export `modules = import.meta.glob("./**/!(*.*.*)*.*s")`.
      - Export `initConvexTest()`, which builds `convexTest(schema, modules)`, calls `rateLimiter.register(t, "rateLimiter")` (default export of `@convex-dev/rate-limiter/test`) and returns `t`.
    - Done when the files exist and `git check-ignore .env.local` prints `.env.local`. The root `.gitignore` already ignores `.env.*`.
    - _Requirements: 2.14, 25.5_

  - [ ] 1.3 **User step:** log in to Convex and create the dev deployment
    - The agent stops and asks the user to run these in the repo root:
      - `npx convex login`
      - `npx convex dev --once`, choosing to create a new project named `ghostwave`.
    - This writes `CONVEX_DEPLOYMENT` (a `dev:` deployment) and `CONVEX_URL` to the git-ignored `.env.local`, and generates `convex/_generated/`. Commit `convex/_generated/`; never commit `.env.local`.
    - Done when `.env.local` names a `dev:` deployment and `convex/_generated/api.d.ts` exists.
    - _Requirements: 25.7_

  - [ ] 1.4 Add the harness smoke test and confirm the toolchain
    - Create `convex/setup.test.ts`. It calls `initConvexTest()`, runs `await t.run(async () => {})`, and so proves the Rate Limiter registers in tests.
    - Done when `npm test` passes with the `convex` project running that test, and `npm run typecheck` passes.
    - _Requirements: 25.5_

- [ ] 2. Define the shared types, limits and the log byte measure
  - [ ] 2.1 Write the core types, identifiers, limits and Rules_Versions
    - In `packages/shared/src/types.ts`, define the event types:
      - `EventType`, the 13 types in the requirements' Event types table.
      - `Event`, with `waveId`, `seq`, `ts`, `actor`, `type` and `payload`.
      - One payload type per event type. `flag.reviewed` carries `entryId`, `revision` and `changed`, a list of `{ entryId, revision }` with one item per Stale_Reason's changed entry.
      - `NewEvent`, an event without `waveId`, `seq` and `ts`.
    - In the same file, define `WaveState` (Requirements 2.5 to 2.10):
      - `wave`: Wave_Id, title, Demo flag, archived, `rulesVersion`, last seq and last `ts`. It is `null` in the Empty_State.
      - `participants`, in order of first appearance: Participant_Id, kind, name, role, active, latest-join seq, and the `ts` of the participant's latest event as Actor.
      - `entries`, in posting order: Entry_Id, kind, Author, `taskId`, `mentions`, `refs`, the current revision, and the revisions. Each revision has its number, text, actor, seq, `ts` and Based_On. Each entry also has its Stale_Flag.
      - Task states: Task_Status, the claim `{ by, seq }`, the completion `{ by, seq }`, and lost claims `{ by, seq, reason }`.
      - Read_Sets: per agent, each revision with its Read_Event seq and whether the agent read or wrote it.
      - Use only plain objects and arrays, with no `Map`, `Set`, class instance or key whose value is `undefined`, so states compare by deep equality.
    - In the same file, define `Command`, `Outcome`, `ClaimResult`, `DeliveredEntry`, `ErrorCode` (exactly the 17 codes of Requirement 3.3) and `AgentViewState`. `Command` and the Operation results follow the two tables below, which are the seam wave-ui and wave-agents build on. Field names reuse the payload names of the Event types table where the meaning is the same.
    - `Command` variants. The acting participant isn't a field: `decide` takes it as `env.actor`.

      | Variant | Field | Type | Required |
      |---|---|---|---|
      | `createWave` | `title` | string | yes |
      | | `demo` | boolean | yes |
      | | `firstTask` | string, the first task's text | no |
      | `join` | `name` | string | yes |
      | | `role` | string, may be empty | yes |
      | `leave` | none | | |
      | `post` | `kind` | `task`, `finding`, `draft` or `message` | yes |
      | | `text` | string | yes |
      | | `taskId` | Entry_Id | no |
      | | `mentions` | list of Participant_Id | no, default `[]` |
      | | `refs` | list of Entry_Id | no, default `[]` |
      | | `basedOn` | list of `{ entryId, revision }` | no; absent means the default of Requirement 13 |
      | | `idempotencyKey` | string | no |
      | `edit` | `entryId` | Entry_Id | yes |
      | | `fromRevision` | number, the revision the edit is made from | yes |
      | | `text` | string | yes |
      | | `basedOn` | as for `post` | no |
      | | `idempotencyKey` | string | no |
      | `claim` | `taskId` | Entry_Id | yes |
      | | `deliver` | list of Entry_Id | no |
      | `release` | `taskId` | Entry_Id | yes |
      | `complete` | `taskId` | Entry_Id | yes |
      | `deliver` | `entryIds` | list of Entry_Id | yes |
      | `reviewFlag` | `entryId` | Entry_Id | yes |
      | | `revision` | number, the entry's revision shown | yes |
      | | `changed` | list of `{ entryId, revision }`, the changed entries' revisions shown | yes |
      | `archive` | none | | |
      | `expireClaim` | `taskId` | Entry_Id | yes |
      | | `claimSeq` | number, the seq of the `task.claimed` being checked | yes |

      - The edit field is `fromRevision`, not `revision`, because in `entry.edited` the `revision` field is the new revision number **(assumption)**.
      - A `join`'s Participant_Id is `env.actor`, and it becomes the payload's `participantId`.
    - Operations and their results. Public functions take `sessionId`, the Visitor_Session token, unless the table says otherwise. Internal_Operations take `actor`, a Participant_Id. Every mutation, and every query that names a wave, can also return an error Outcome `{ error, message, ...extra }`.

      | Operation | File and kind | Args (`?` marks optional) | Success result |
      |---|---|---|---|
      | `ensureSession` | `sessions.ts`, public mutation | `token?` | `{ sessionId }` |
      | `getOwnership` | `sessions.ts`, public query | `sessionId`, `waveId` | boolean |
      | `createWave` | `waves.ts`, public mutation | `sessionId`, `title`, `firstTask?` | `{ waveId }` |
      | `archiveWave` | `waves.ts`, public mutation | `sessionId`, `waveId` | `{ lastSeq }` |
      | `listMyWaves` | `waves.ts`, public query | `sessionId` | list of `{ waveId, title, demo, archived, eventCount, lastTs }` |
      | `openWave` | `waves.ts`, public query, no session | `waveId`, `afterSeq?` (paging cursor, default 0) | `{ events, lastSeq, more }` |
      | `eventsSince` | `waves.ts`, public query, no session | `waveId`, `afterSeq` | `{ events }` or `{ reload: true }` |
      | `postEntry` | `entries.ts`, public mutation | `sessionId`, `waveId`, `kind`, `text`, `taskId?`, `mentions?`, `refs?`, `basedOn?` | `{ entryId, revision, seq }` |
      | `editEntry` | `entries.ts`, public mutation | `sessionId`, `waveId`, `entryId`, `fromRevision`, `text`, `basedOn?` | `{ entryId, revision, seq }` |
      | `reviewFlag` | `entries.ts`, public mutation | `sessionId`, `waveId`, `entryId`, `revision`, `changed` | `{ lastSeq }` |
      | `claimTask` | `tasks.ts`, public mutation | `sessionId`, `waveId`, `taskId` | Claim_Result |
      | `releaseTask`, `completeTask` | `tasks.ts`, public mutations | `sessionId`, `waveId`, `taskId` | `{ lastSeq }` |
      | `createDemoWave` | `internalOps.ts`, internal mutation | `sessionId`, `title` | `{ waveId }` |
      | `joinWave` | `internalOps.ts`, internal mutation | `waveId`, `actor`, `name`, `role` | `{ lastSeq }` |
      | `leaveWave` | `internalOps.ts`, internal mutation | `waveId`, `actor` | `{ lastSeq }` |
      | `postEntry` | `internalOps.ts`, internal mutation | `waveId`, `actor`, `kind`, `text`, `taskId?`, `mentions?`, `refs?`, `basedOn?`, `idempotencyKey?` | `{ entryId, revision, seq }` |
      | `editEntry` | `internalOps.ts`, internal mutation | `waveId`, `actor`, `entryId`, `fromRevision`, `text`, `basedOn?`, `idempotencyKey?` | `{ entryId, revision, seq }` |
      | `claimTask` | `internalOps.ts`, internal mutation | `waveId`, `actor`, `taskId`, `deliver?` | Claim_Result |
      | `releaseTask`, `completeTask` | `internalOps.ts`, internal mutations | `waveId`, `actor`, `taskId` | `{ lastSeq }` |
      | `deliver` | `internalOps.ts`, internal mutation | `waveId`, `actor`, `entryIds` | `{ entries }`, a list of DeliveredEntry |
      | `claimsOf` | `lookups.ts`, internal query | `waveId`, `participantId` | list of `{ taskId, seq }` |
      | `entriesForTask` | `lookups.ts`, internal query | `waveId`, `taskId` | list of Wave_State entries |
      | `mentionsOf` | `lookups.ts`, internal query | `waveId`, `participantId` | list of Wave_State entries |
      | `getCanonicalWaveId` | `lookups.ts`, internal query | none | Wave_Id or `null` |
      | `createCanonicalDemoWave` | `operator.ts`, internal mutation | none | `{ waveId }` |
      | `deleteWave` | `operator.ts`, internal mutation | `waveId` | `{ deleting: true }` |
      | `resetLimit` | `operator.ts`, internal mutation | `name`, `sessionId?` | `{ reset: name }` |
      | `checkClaimExpiry` | `expiry.ts`, internal mutation run by the scheduler | `waveId`, `taskId`, `claimSeq` | nothing |

      - `{ entryId, revision, seq }`: `seq` is the event that created `revision`. A same-text edit appends nothing, so it returns the current revision and the seq of the event that created it.
      - `{ lastSeq }`: the wave's last seq after the Operation, unchanged for an accepted no-op **(assumption)**.
      - Claim_Result: `{ ok: true, entries? }`, with `entries` when the claim listed entries to deliver, or `{ ok: false, reason, by }` with `reason` `already_claimed` or `already_completed`.
      - DeliveredEntry: `{ entryId, kind, author, taskId?, mentions, refs, revision, text, basedOn }`, at the current revision.
      - Error extras: `field` for `invalid_input`, `currentRevision` for `edit_conflict`, `staleFlag` for `flag_changed`, and `retryAfterSeconds` for `rate_limited`.
    - Create `packages/shared/src/ids.ts` with:
      - the Participant_Id pattern `^[a-z][a-z0-9-]{0,31}$`;
      - the reserved ids `you` and `system`;
      - `entryIdFromSeq(seq)`, which returns `e<seq>`.
    - Create `packages/shared/src/limits.ts` with:
      - `LIMITS`, one entry per row of the Limits table, with times in milliseconds, sizes in bytes and text lengths in UTF-16 code units;
      - `RULES`, keyed by Rules_Version, where version `1` holds the limits the acceptance rules check;
      - `CURRENT_RULES_VERSION = 1`;
      - `rulesFor(version, registry = RULES)`, which throws for an unknown version.
    - Export everything from `src/index.ts`.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 1.2, 2.5, 2.6, 2.7, 2.8, 2.9, 2.16, 2.17, 3.3, 3.5, 3.6, 3.7, 7.2_

  - [ ] 2.2 Write the event schemas and the serializer
    - Create `packages/shared/src/schemas.ts` with a zod 4 strict object schema for each payload, plus `eventSchema`, a discriminated union on `type` for the full event.
      - Optional fields are omitted, never `undefined`: `taskId` and `idempotencyKey` on `entry.posted`, and `idempotencyKey` on `entry.edited`.
      - `mentions`, `refs`, `basedOn` and `flag.reviewed`'s `changed` are always arrays.
    - Create `packages/shared/src/serialize.ts`:
      - `serializeLog(events)` writes one line per event, in seq order. Each line has exactly the fields `waveId, seq, ts, actor, type, payload`, in that order, with the payload's keys sorted recursively and `ts` as a number. Every line ends in `\n`. The key sort makes deep-equal events give the same text whatever their key insertion order.
      - `serializedSize(event)` returns the UTF-8 byte length of the event's line, including its `\n`, measured with `TextEncoder`. Summed over a log, it equals the byte length of `serializeLog`'s output.
      - Both functions drop storage-only fields such as `_id` and `_creationTime`.
    - The serializer comes before the parser (task 7.1) because `decide` needs `serializedSize` for the byte caps.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.6, 21.2, 21.3_

- [ ] 3. Implement `decide`, the acceptance rules
  - [ ] 3.1 Write the rule predicates, the dispatcher and the wave and participant commands
    - Create `packages/shared/src/rules.ts` with one named predicate per rule id in task 4.1's table, such as `isActive`, `textValid`, `canEdit`, `holds`, `currentTask` and `basedOnValid`.
      - `decide` maps a failed predicate to an Error_Code. `fold`'s per-event check (task 4.1) calls the same predicates and puts the rule id into the Log_Error.
      - Every limit comes from `rulesFor(state.wave.rulesVersion, env.rules)`, never from `LIMITS` directly. `createWave` has no state yet, so it uses `rulesFor(CURRENT_RULES_VERSION, env.rules)`.
    - Create `packages/shared/src/decide/index.ts` with `decide(state, command, env)`, where `env` is `{ now, actor, nextSeq, waveId, currentBytes, rules? }`.
      - It returns `{ events: NewEvent[], result }` for an accepted command, with an empty `events` list for an accepted no-op, or `{ error, message, extra? }`. The design writes the accepted shape as `{ events }`; `result` carries the success data of task 2.1's table **(assumption)**.
      - `env.rules` replaces the `RULES` registry. Only tests pass it **(assumption)**.
      - It checks in the design's step-7 order: `wave_archived`; then `too_many_participants` for a join; then `not_in_wave`, which `createWave`, `join` and `expireClaim` skip; then `not_found` for a target entry that doesn't exist **(decision: follows Requirements 3.3 and 12.6; the design's Error Handling section is to be corrected)**; then `invalid_input` and `not_allowed`; then task and revision state; then `wave_full`. The first failing check decides the code.
    - Create `packages/shared/src/decide/stamp.ts`:
      - `stampEvents(newEvents, { waveId, firstSeq, ts })` stamps events, with `ts = max(env.now, state.wave.lastTs)`. `createWave` has no previous event, so its `ts` is `env.now`. Wave_Core reuses `stampEvents`.
      - The cap check stamps the candidate events, sums their `serializedSize`, and returns `wave_full` past `Max_Events_Per_Wave` events, or past `Max_Demo_Wave_Bytes` for a Demo_Wave and `Max_Wave_Bytes` otherwise.
    - Create `packages/shared/src/decide/wave.ts` with the wave and participant commands:
      - `createWave` checks the title and appends `wave.created` with the Demo flag, `rulesVersion: CURRENT_RULES_VERSION` and the Human_Participant. An optional first task posted by `you` follows directly.
      - `archive` appends `wave.archived`, or returns success with no event when the wave is already archived. This check runs before the archived gate.
      - `join` checks the Participant_Id format and the reserved ids, the name (trimmed, within the length, and unique ignoring case among other Participant_Ids), and the role length.
        - The participant cap counts the Human_Participant `you` plus every Agent_Participant that ever joined, including those that left. A new Participant_Id that would make the count exceed `Max_Participants_Per_Wave` gets `too_many_participants`. A rejoin adds nothing to the count.
        - An active participant gets success with no event. A left one gets a new `participant.joined`, and the latest join's name and role win **(assumption)**. The name check skips the participant's own Participant_Id.
      - `leave` appends one `claim.released` per held task in claim order, then `participant.left`. Acting as `you` returns `not_allowed` **(assumption)**.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 1.6, 1.8, 2.16, 2.18, 3.2, 3.3, 5.1, 5.2, 5.3, 5.7, 5.8, 5.9, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 21.1, 21.2, 21.3_

  - [ ] 3.2 Write the post and edit commands
    - Create `packages/shared/src/decide/entries.ts` with `post`, which checks:
      - the kind;
      - the text has a non-whitespace character and at most `Max_Entry_Chars` UTF-16 code units;
      - `taskId` names a task, and a task carries no `taskId`;
      - each mention is `you` or a Participant_Id that has joined, including left participants;
      - each ref is an existing Entry_Id;
      - `mentions` and `refs` repeat nothing and hold at most `Max_Links_Per_Entry` items each.
      - When an Agent_Participant that holds a Current_Task posts a finding, draft or message without `taskId`, the `taskId` is the Current_Task (7.7). A task never gets a default `taskId`.
    - In the same file, write `edit`:
      - The Human_Participant may edit any entry, an agent only its own; anything else returns `not_allowed`.
      - Text equal to the current revision's returns success with the current revision and no event, whichever revision the edit names.
      - Any `fromRevision` other than the current revision, whether older, higher or never existing, with text that differs from the current text returns `edit_conflict` with `currentRevision`.
      - The next revision keeps the kind, Author, `taskId`, `mentions` and `refs`.
    - Resolve Based_On for both commands:
      - With a Current_Task, the default is one pair per entry named in the agent's `entry.read` events after that claim's `task.claimed`, at the highest revision read.
      - Without a claim, the default is the same over the agent's `entry.read` events after its latest join.
      - A default leaves out the entry being edited.
      - A passed list is stored as given, after checking that each pair is in the Read_Set, that no Entry_Id repeats, and that it doesn't name the edited entry.
      - The Human_Participant always gets `[]`. Passing any list, including an empty one, returns `invalid_input` **(assumption)**.
      - Staleness changes no rule: stale entries are posted on, edited and built on as usual.
    - Check `idempotencyKey`: an all-whitespace key or one longer than `Max_Idempotency_Key_Chars` returns `invalid_input`, and a valid key is copied into the event payload.
    - Success results carry the Entry_Id, revision and seq.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 3.7, 7.1, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 7.10, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9, 14.5, 26.2_

  - [ ] 3.3 Write the claim, release, complete, delivery, review and expiry commands
    - Create `packages/shared/src/decide/tasks.ts` with `claim`:
      - A non-task entry returns `not_a_task`.
      - An open task gets `task.claimed` and `{ ok: true }`.
      - A task the claimer already holds gets `{ ok: true }` and no `task.claimed`.
      - A task another participant holds gets `claim.rejected` with `already_claimed` and that claimer. A completed task gets `claim.rejected` with `already_completed` and the completer. Both are accepted results, not errors.
      - With `deliver` and `{ ok: true }`, the delivery's `entry.read` events follow the `task.claimed`, and the result lists the delivered entries.
    - Write `release` and `complete`, which return `not_a_task`, `not_claimed`, `not_claimer` or `task_completed` as Requirement 10 says.
    - Write `deliver`:
      - A target of `you` returns `not_allowed`, and an unknown Entry_Id returns `not_found`.
      - It returns the current revision of each requested entry once, in request order.
      - It appends one `entry.read` for each returned revision that is not already in the agent's Read_Set.
    - Write `reviewFlag`:
      - An agent gets `not_allowed`. An entry with no Stale_Flag gets `not_stale`.
      - `flag_changed`, with the current Stale_Flag, is returned when the named entry revision or any named changed-entry revision isn't current, or when the `changed` entries differ from the Stale_Reasons' changed entries.
      - A flag already reviewed at those revisions gets success with no event. Otherwise the command appends `flag.reviewed`.
    - Write `expireClaim`, with actor `system` and the fields `taskId` and `claimSeq`. It skips the `not_in_wave` step. It is legal only while that claim is current, its claimer is an Agent_Participant, and `now − lastEventTs(claimer) ≥ Claim_Idle_Timeout`. It appends `claim.expired` with `taskId` and `claimer`, and the archive and size gates apply as for any command.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 1.9, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 11.1, 11.3, 11.4, 12.1, 12.2, 12.3, 12.6, 12.7, 15.1, 15.2, 15.6, 15.7, 15.8_

- [ ] 4. Implement `apply` and `fold`
  - [ ] 4.1 Write `apply`, `fold`, the per-event check and `LogError`
    - Create `packages/shared/src/apply.ts` with `EMPTY_STATE` and `apply(state, event)`.
      - `apply` returns a new state and never mutates its input. It copies only the changed path, so a fold of `Max_Events_Per_Wave` events stays within `Fold_Time_Limit`.
      - It updates participants and each one's latest-event `ts`, entries and revisions, lost claims, and Read_Sets. An `entry.read` adds the read revision; an agent's post or edit adds the written revision.
      - It updates Task_Status: open when posted, claimed on `task.claimed`, open again on `claim.released` and `claim.expired`, and completed on `task.completed`.
    - Create `packages/shared/src/fold.ts` with `LogError`, which carries `seq` and `rule`.
    - In the same file, write `validateEvent(state, event, registry)`. It checks each event under `rulesFor(version, registry)`, taking the version from event 1, with the predicates of `rules.ts` in the order of the table below. Besides the acceptance rules, it rejects event shapes Wave_Core never writes, such as a join of an active participant, a leave while holding a claim, a same-text edit, or a read of a superseded or already-read revision **(assumption)**.

      | Event type | Predicates in check order, as `rule id`: what must hold |
      |---|---|
      | every event, first | `wave.first`: event 1 is `wave.created` and no later event is. `actor.system`: the actor is `system` exactly when the type is `claim.expired`. `wave.archived`: no event follows `wave.archived`. |
      | `wave.created` | `wave.rulesVersion`: a known Rules_Version. `wave.human`: the actor is `you`, and the payload's Human_Participant is `you`, "You". `wave.title`: non-blank and at most `Max_Title_Chars`. |
      | `participant.joined` | `join.cap`: a new Participant_Id keeps the count of `you` plus every agent that ever joined at most `Max_Participants_Per_Wave`. `join.self`: the actor equals `participantId`. `join.id`: the Participant_Id format, and neither `you` nor `system`. `join.notActive`: the participant isn't active. `join.name`: non-blank, at most `Max_Name_Chars`, and unique ignoring case among other Participant_Ids. `join.role`: at most `Max_Role_Chars`. |
      | `participant.left` | `actor.active`. `leave.self`: the actor equals `participantId` and is an Agent_Participant. `leave.noClaims`: the agent holds no claim, because its `claim.released` events come first. |
      | `entry.posted` | `actor.active`. `entry.id`: `entryId` is `e<seq>`. `post.kind`. `entry.text`: non-blank and at most `Max_Entry_Chars`. `post.taskId`: it names a task, and a task has none. `post.taskIdDefault`: an agent holding a Current_Task that posts a finding, draft or message has a `taskId`. `post.mentions`: each is `you` or a Participant_Id that joined. `post.refs`: each is an existing Entry_Id. `post.links`: no repeats and at most `Max_Links_Per_Entry` each. `basedOn.human`: `[]` when the actor is `you`. `basedOn.unique`: no repeated Entry_Id. `basedOn.readSet`: each pair is in the actor's Read_Set before this event. `entry.key`: an `idempotencyKey`, when present, is non-blank and at most `Max_Idempotency_Key_Chars`. |
      | `entry.edited` | `actor.active`. `edit.entry`: the entry exists. `edit.permission`: the actor is `you` or the entry's Author. `entry.text`. `edit.changed`: the text differs from the current revision's. `edit.revision`: `revision` is the current revision + 1. `basedOn.human`. `basedOn.self`: no pair names the edited entry. `basedOn.unique`. `basedOn.readSet`. `entry.key`. |
      | `task.claimed` | `actor.active`. `task.exists`. `task.kind`: the entry is a task. `claim.open`: the Task_Status is open. |
      | `claim.rejected` | `actor.active`. `task.exists`. `task.kind`. `claimRejected.match`: reason `already_claimed` only while another participant holds the task, with `by` that holder, and reason `already_completed` only when the task is completed, with `by` the completer. |
      | `claim.released` | `actor.active`. `task.exists`. `task.kind`. `release.claimer`: the actor holds the claim. |
      | `task.completed` | `actor.active`. `task.exists`. `task.kind`. `complete.claimer`: the actor holds the claim. |
      | `claim.expired` | `task.exists`. `expire.claimer`: the payload's `claimer` holds the claim and is an Agent_Participant. `expire.idle`: the event's `ts` minus the `ts` of the claimer's latest event is at least `Claim_Idle_Timeout`. |
      | `entry.read` | `actor.active`. `read.agent`: the actor is an Agent_Participant, never `you`. `read.entry`: the entry exists. `read.current`: `revision` is the entry's current revision. `read.new`: the revision isn't in the actor's Read_Set yet. |
      | `flag.reviewed` (task 4.2) | `review.human`: the actor is `you`. `review.entry`: the entry exists. `review.stale`: the entry has a Stale_Flag. `review.current`: `revision` is the entry's current revision. `review.changed`: `changed` names exactly the Stale_Reasons' changed entries, each at its current revision. `review.new`: no review at these revisions already holds. |
      | `wave.archived` | `archive.human`: the actor is `you`. |
      | every event, last | `events.cap`: seq is at most `Max_Events_Per_Wave`. |

    - Write `fold(events, options?)`. It first checks for seq 1..N, a single `waveId` and non-decreasing `ts`, raising a Log_Error at the first bad seq. Then it validates and applies each event in order. It reads no clock, randomness, network or storage. `options.rules` replaces the `RULES` registry, as `env.rules` does in task 3.1; only tests pass it **(assumption)**.
    - Write `isValidLog(events)` and `assertValidLog(events)`, and export all of these from `src/index.ts`.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 1.7, 1.9, 2.1, 2.2, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.11, 2.12, 2.15, 2.17, 7.2, 9.8, 12.8_

  - [ ] 4.2 Compute stale flags and reviews in `apply`
    - Create `packages/shared/src/stale.ts` and call it from `apply`.
      - Keep a reverse index from each entry to the entries whose current revision builds on it. On each new revision, recompute the Stale_Flag of the revised entry and of its dependents only.
      - A revision is stale when a Based_On pair names a superseded revision.
      - A Stale_Flag has one Stale_Reason per superseded pair. Each reason gives the changed Entry_Id, the revision built on, the changed entry's current revision, the participant who built on it (the stale revision's actor), and that participant's Read_Event seq for the old revision.
      - A new revision built only on current revisions clears the flag.
    - Compute reviewed status in the same module:
      - A flag is reviewed when the latest `flag.reviewed` for the entry's current revision records every Stale_Reason's changed entry at its current revision.
      - A newer revision of any changed entry makes the flag not reviewed.
      - A reviewed flag stays in the state, and the entry stays stale.
    - Write the `flag.reviewed` row of task 4.1's table into `validateEvent`.
    - Stale status is stored nowhere except the state `apply` returns.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 2.10, 14.1, 14.2, 14.3, 14.4, 14.6, 15.3, 15.4, 15.5_

  - [ ] 4.3 Write the command driver and the `decide` example tests
    - Create `packages/shared/src/testing/driver.ts` and `packages/shared/src/testing/index.ts`.
      - A driver step is `{ actor, command } | { advanceMs }`, where `actor` is a Participant_Id or `system` and `command` is a `Command`.
      - `runCommands(steps, { waveId, startTs, stepMs, rules? })` keeps one Wave_State and applies each accepted event with `apply`, so a 2,000-event log costs one pass. The clock starts at `startTs`, moves `stepMs` before each command step, and moves `advanceMs` on an advance step. Each command runs through `decide` with `env.now` from that clock, and accepted events are stamped with `stampEvents`.
      - It returns `{ events, state, outcomes }`, with one Outcome per command step. The generators and the scene build on it.
    - Create `packages/shared/test/decide.test.ts` with example tests for:
      - every Error_Code case in 5.3, 6.2, 6.3, 6.4, 6.7, 6.10, 7.3 to 7.6, 7.8 to 7.10, 8.3, 8.5, 8.6, 9.7, 10.3 to 10.6, 12.6, 12.7, 13.5, 13.6, 13.8, 15.2, 15.7, 15.8 and 26.2;
      - the lost claims in 9.2 and 9.3, which return a Claim_Result with no Error_Code;
      - the default `taskId` in 7.7, and no default on a task the same agent posts;
      - the accepted no-ops in 5.8, 6.5, 8.4, 9.5 and 15.6;
      - check order: a left agent on an archived wave gets `wave_archived`, and a missing entry gets `not_found` before any field check;
      - `wave_full` when `currentBytes` or the event count sits at the cap;
      - a stale entry is edited and built on under the usual rules (14.5);
      - `leave` acting as `you` returns `not_allowed`.
    - In the same file, test Rules_Versions with a test-only registry `{ 1: RULES[1], 2: { ...RULES[1], Max_Entry_Chars: 5000 } }`, passed as `env.rules` and `fold`'s `options.rules`:
      - `createWave` stamps `CURRENT_RULES_VERSION` (2.16);
      - on a wave whose `wave.created` says version 1, a 6,000-character post is accepted, and on the same log with event 1 changed to version 2 the post returns `invalid_input` (2.18);
      - `fold` of the version-1 log, with the accepted post, raises no Log_Error under that registry (2.17).
    - Done when `npx vitest run --project shared packages/shared/test/decide.test.ts` passes.
    - _Requirements: 2.16, 2.17, 2.18, 5.3, 5.8, 6.2, 6.3, 6.4, 6.5, 6.7, 6.10, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 7.10, 8.3, 8.4, 8.5, 8.6, 9.2, 9.3, 9.5, 9.7, 10.3, 10.4, 10.5, 10.6, 12.6, 12.7, 13.5, 13.6, 13.8, 14.5, 15.2, 15.6, 15.7, 15.8, 21.1, 21.2, 21.3, 26.2_

- [ ] 5. Build the generators and the oracle, then test `fold`
  - [ ] 5.1 Write the Valid_Log generator
    - Create `packages/shared/src/testing/generators.ts`. `commandSeedArb` draws abstract steps:
      - create, join, rejoin and leave;
      - post, of every kind, with and without `taskId`, mentions, refs, a passed or default Based_On, and an Idempotency_Key;
      - edit, from the current or another revision, with the same or new text, on the agent's own entry or another's;
      - claim: competing, repeated, late, and with `deliver`;
      - release, complete, and deliver (with duplicate ids);
      - review and archive;
      - a time step, `{ advanceMs }`, that sometimes passes Claim_Idle_Timeout, followed by `expireClaim` as `system`.
    - In the same file, build the log functions:
      - `buildLog(seeds)` turns seeds into driver steps against the current state, mostly picking ids that exist, runs them through the driver, and keeps only accepted events.
      - `extendLog(log, seeds)` continues a given log the same way.
      - `validLogArb(options)` maps `fc.array(commandSeedArb)` through `buildLog`, so fast-check shrinks the seeds. Its options are `maxSteps`, `demo` and `allowArchive`.
      - `nearCapLog({ demo, cap })`, with `cap` either `"events"` or `"bytes"`, posts as `you` through the driver until one more long post would pass that cap. Task 13.8 seeds from it.
    - Export from `src/testing/index.ts`.
    - Create `packages/shared/test/generators.test.ts`, which checks over 300 generated logs that:
      - each log folds without a Log_Error;
      - all 13 event types appear;
      - both `claim.rejected` reasons, a rejoin, an edit after a delivery, and a Stale_Flag that is reviewed and then made not reviewed each appear.
      - The test prints the event-type tally with `fc.statistics`.
    - Done when `npx vitest run --project shared packages/shared/test/generators.test.ts` passes.
    - _Requirements: 25.3_

  - [ ] 5.2 Write the independent oracle
    - Create `packages/shared/src/testing/oracle.ts`. Each function scans a raw event list up to seq N and imports nothing from `fold`, `apply`, `decide` or `rules`:
      - `readSetAt(events, agentId, n)`, mapping each revision to its Read_Event seq;
      - `currentRevisionAt` and `revisionTextAt`;
      - `holderAt(events, taskId, n)` and `currentTaskAt(events, agentId, n)`;
      - `defaultBasedOn(events, agentId, n, editedEntryId?)`;
      - `staleReasonsAt(events, n)` and `reviewedAt(events, n, entryId)`;
      - `activeAt` and `participantNamesAt`.
    - Export from `src/testing/index.ts`.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 25.3_

  - [ ] 5.3 Write property tests for fold purity, determinism and log shape
    - File `packages/shared/test/fold.props.test.ts`, with inputs from `validLogArb`.
    - **Property 3: Timestamps never decrease**. Each `ts` is at least the previous one. **Validates: Requirements 1.6, 1.7**
    - **Property 4: Fold is pure and non-mutating**. Deep-freeze the input and make `Date.now`, `Math.random`, `crypto.getRandomValues` and `fetch` throw through spies, then check that the input is deep-equal before and after. **Validates: Requirements 2.1, 2.2**
    - **Property 5: Fold is deterministic**. Fold the log and a `structuredClone` of it. **Validates: Requirements 2.3**
    - **Property 6: Fold is Apply folded over the prefix**. For every N, `fold` of the first N events equals `apply` of event N to `fold` of the first N − 1, and `fold([])` equals `EMPTY_STATE`. **Validates: Requirements 2.4**
    - **Property 9: `system` actor iff `claim.expired`**. **Validates: Requirements 1.8, 1.9**
    - Done when `npx vitest run --project shared packages/shared/test/fold.props.test.ts` passes.

  - [ ] 5.4 Write property tests for participants, edits and Based_On
    - File `packages/shared/test/entries.props.test.ts`. Expected values come from the oracle.
    - **Property 15: Participant names are unique**. No two Participant_Ids share a name, ignoring case. **Validates: Requirements 6.3**
    - **Property 17: Leaving releases every claim**. Each `participant.left` follows a `claim.released` for every task the agent held, and the agent holds nothing afterwards. **Validates: Requirements 6.8**
    - **Property 23: Edits change only text and Based_On**. **Validates: Requirements 8.7**
    - **Property 31: Based_On pairs are always in the author's Read_Set**. Check with `readSetAt` at the seq before each revision; `you` always has `[]`. **Validates: Requirements 13.7, 13.10**
    - Done when `npx vitest run --project shared packages/shared/test/entries.props.test.ts` passes.

  - [ ] 5.5 Write property tests for stale flags and reviews
    - File `packages/shared/test/stale.props.test.ts`. Expected values come from `staleReasonsAt` and `reviewedAt`, at every N.
    - **Property 33: Stale is exactly a superseded Based_On**. **Validates: Requirements 14.1, 14.2, 14.4**
    - **Property 34: Each Stale_Reason points at the read behind it**. **Validates: Requirements 14.3**
    - **Property 35: Reviewed state tracks the shown revisions**. **Validates: Requirements 15.3, 15.4, 15.5**
    - Done when `npx vitest run --project shared packages/shared/test/stale.props.test.ts` passes.

- [ ] 6. Implement Replay and Agent_View
  - [ ] 6.1 Write `replay` and `agentView`
    - Create `packages/shared/src/replay.ts`. `replay(events, n)` folds the first `clamp(n, 0, events.length)` events, so n = 0 gives `EMPTY_STATE`.
    - Create `packages/shared/src/agentView.ts` with `agentView(events, agentId, n)`:
      - It returns `replay` at n with ghost marks. A revision is a Ghost_Revision when it isn't in Read_Set(A, n). An entry is a Ghost_Entry when none of its revisions is in Read_Set(A, n).
      - It adds the Read_Event seq to each revision in Read_Set(A, n).
      - It removes nothing, and it marks only entries and revisions.
      - It throws, saying view as covers Agent_Participants only, when `agentId` is `you`.
      - An `agentId` with no `participant.joined` in events 1 to n has an empty Read_Set, so every entry and revision is marked ghost **(assumption)**.
    - Export both from `src/index.ts`. Neither makes a request, so the browser computes them from the Client_Log alone.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 16.1, 16.2, 16.3, 17.1, 17.2, 17.3, 17.7, 18.7_

  - [ ] 6.2 Write property tests for Replay
    - File `packages/shared/test/replay.props.test.ts`. For the prefix property, build F with `extendLog` from E's first N events and new seeds.
    - **Property 24: Revisions are immutable once written**. Every revision in `replay` at N has the same text at every M ≥ N. **Validates: Requirements 8.8**
    - **Property 36: Replay depends only on the prefix**. **Validates: Requirements 16.4**
    - **Property 37: Replay at the end equals the live fold**. **Validates: Requirements 16.1, 16.5**
    - Done when `npx vitest run --project shared packages/shared/test/replay.props.test.ts` passes.

  - [ ] 6.3 Write property tests for Agent_View
    - File `packages/shared/test/agentView.props.test.ts`. Expected Read_Sets come from `readSetAt`.
    - **Property 38: Ghosts are exactly the unread revisions**. **Validates: Requirements 17.1, 17.2, 17.4**
    - **Property 39: Agent_View depends only on the prefix**. **Validates: Requirements 17.5**
    - **Property 40: Reads never un-happen**. **Validates: Requirements 17.6**
    - Done when `npx vitest run --project shared packages/shared/test/agentView.props.test.ts` passes.

  - [ ] 6.4 Write example tests for Replay and Agent_View edge cases
    - File `packages/shared/test/replay-agentview.test.ts`. It checks that:
      - a negative N and an N past the end are clamped (16.2);
      - N = 0 gives `EMPTY_STATE` (16.3);
      - no field outside entries and revisions has a ghost mark (17.3);
      - `agentView` for `you` throws the agents-only error (17.7);
      - an `agentId` that never joined gets every entry and revision marked ghost.
    - Done when `npx vitest run --project shared packages/shared/test/replay-agentview.test.ts` passes.
    - _Requirements: 16.2, 16.3, 17.3, 17.7_

- [ ] 7. Implement the parser and the Client_Log merge
  - [ ] 7.1 Write `parseLog`
    - Create `packages/shared/src/parse.ts` with `parseLog(text)`, which returns `{ ok: true, events }` or `{ ok: false, line, problem }`.
      - It accepts `\n` and `\r\n` endings and skips empty lines.
      - It validates each line with `eventSchema`.
      - It reports the first line whose seq breaks 1..n, and the first line with a different `waveId`.
      - It returns the events in document order.
    - Export from `src/index.ts`.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5_

  - [ ] 7.2 Write `mergeClientLog`
    - Create `packages/shared/src/clientLog.ts` with the type `ClientLog = { events, pending }` and `mergeClientLog(current, incoming)`.
      - It returns a new `ClientLog` whose `events` are exactly events 1 to k, the longest gap-free prefix of everything received, with duplicates ignored.
      - `pending` keeps received events past the first gap, so a later batch that fills the gap extends `events`.
      - It is a pure function that makes no request.
    - Export from `src/index.ts`.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 18.5, 18.7, 19.6_

  - [ ] 7.3 Write property tests for the serializer and the parser
    - File `packages/shared/test/log.props.test.ts`.
    - **Property 42: The serializer is deterministic**. Compare a log with a deep-equal copy whose object keys were inserted in shuffled order. Also check one line per event, exactly six top-level fields, a numeric `ts`, LF line endings, and that the sum of `serializedSize` equals the output's UTF-8 length. **Validates: Requirements 19.1, 19.2, 19.3, 19.4, 19.5**
    - **Property 43: Serialize then parse is identity**. **Validates: Requirements 20.1, 20.6**
    - **Property 44: The round trip preserves fold**. **Validates: Requirements 20.7**
    - **Property 45: The round trip preserves the text**. **Validates: Requirements 20.8**
    - Done when `npx vitest run --project shared packages/shared/test/log.props.test.ts` passes.

  - [ ] 7.4 Write the property test for the Client_Log
    - File `packages/shared/test/clientLog.props.test.ts`. Split a generated log into batches, duplicate some events, shuffle the batches, merge them one at a time, and after each merge compare `events` with the expected prefix.
    - **Property 41: Client_Log holds the longest gap-free prefix**. **Validates: Requirements 18.5**
    - Done when `npx vitest run --project shared packages/shared/test/clientLog.props.test.ts` passes.

  - [ ] 7.5 Write example tests for the parser
    - File `packages/shared/test/parse.test.ts`.
      - CRLF line endings and blank lines parse.
      - A non-JSON line, a line that fails its type's schema, an out-of-order seq and a second `waveId` each return the right line number and problem.
    - Done when `npx vitest run --project shared packages/shared/test/parse.test.ts` passes.
    - _Requirements: 20.2, 20.3, 20.4, 20.5_

- [ ] 8. Build the invalid-log generator and test Log_Errors
  - [ ] 8.1 Write the invalid-log generator
    - Create `packages/shared/src/testing/invalid.ts` with `invalidLogArb`. It takes a generated Valid_Log, applies one defect, and returns `{ events, expectedSeq, expectedRule? }`.
    - The defects:
      - renumber a seq, change one `waveId`, or lower one `ts`;
      - or splice in an event that breaks a rule of task 4.1's table, such as a post by a left agent, an agent editing another's entry, an `entryId` other than `e<seq>`, an edit that skips a revision, a second `task.claimed` on a held task, a `claim.rejected` with the wrong `by`, an `entry.read` by `you` or of a superseded revision, an early `claim.expired`, a `flag.reviewed` whose `changed` list differs from the Stale_Reasons, an event after `wave.archived`, a duplicate name, or event 2,001.
      - Each rule defect names the rule id it expects.
    - Export from `src/testing/index.ts`.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 2.11, 2.12_

  - [ ] 8.2 Write the property test for located Log_Errors
    - File `packages/shared/test/invalid.props.test.ts`.
    - **Property 7: Invalid logs raise a located Log_Error**. The Log_Error's `seq` equals `expectedSeq`, and for a rule break its `rule` equals `expectedRule`. **Validates: Requirements 2.11, 2.12**
    - Done when `npx vitest run --project shared packages/shared/test/invalid.props.test.ts` passes.

- [ ] 9. Checkpoint: the pure layer passes
  - Run `npm run typecheck` and `npx vitest run --project shared`. Ensure all tests pass, ask the user if questions arise.

- [ ] 10. Create the Convex schema and Visitor_Sessions
  - [ ] 10.1 Write the schema and indexes
    - Replace `convex/schema.ts` with the design's tables:
      - `events`: document fields from `zodToConvex(eventSchema)`, imported from `convex-helpers/server/zod4` **(decision: the path the convex-helpers README uses; the design writes `convex-helpers/server/zod`)**. Its only index is `by_wave_seq` on `["waveId", "seq"]`.
      - `waves`: `waveId`, optional `owner: v.id("sessions")`, `createdTs`, `deleting`, `title`, `demo`, `archived`, `lastSeq`, `eventCount`, `bytes` and `lastTs`, with indexes `by_waveId`, `by_owner_lastTs` and `by_demo_createdTs`.
      - `sessions`: `token`, `createdTs` and `lastSeen`, with `by_token`, plus `by_lastSeen` for the session sweep (task 19.1) **(decision: the design lists only `by_token`)**.
      - `idempotencyKeys`: `waveId`, `actor`, `key` and `outcome`, with `by_wave_actor_key`.
      - `expiries`: `waveId`, `taskId`, `claimSeq` and `scheduledId: v.id("_scheduled_functions")`, with `by_wave_task`.
      - `globals`: `nonDemoTotalBytes` and an optional `canonicalWaveId`.
    - Run `npx convex dev --once` to push the schema and refresh `convex/_generated/`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 1.2, 1.10, 5.10, 14.6, 26.7_

  - [ ] 10.2 Write session issuance, the function builders and `getOwnership`
    - Create `convex/lib/ids.ts` with `randomId(bits = 128)`, base32-encoded from `crypto.getRandomValues`. Session tokens and Wave_Ids both use it.
    - Create `convex/lib/sessions.ts` with `resolveSession(ctx, token)`. It returns the `sessions` row found through `by_token`, or `null` for a missing or unknown token.
    - Create `convex/lib/functions.ts` with `convex-helpers` custom functions:
      - `publicMutation` and `publicQuery` take `SessionIdArg` from `convex-helpers/server/sessions` and put the resolved session, or `null`, on `ctx`.
      - `internalMutation` and `internalQuery` wrap Convex's internal builders.
      - Argument validators check loose transport types only, so a malformed call still reaches the limits in task 16.1.
    - Create `convex/sessions.ts` with two functions:
      - `ensureSession({ token? })` returns `{ sessionId }`. A token that matches a row comes back unchanged, and `lastSeen` is patched only when it is more than a day old. A missing or unknown token gets a new row with a new token.
      - `getOwnership({ sessionId, waveId })` returns `true` only when the resolved session is the `waves` row's `owner`.
    - Run `npx convex dev --once`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 3.5, 3.11, 4.1, 4.2, 4.3, 4.8_

  - [ ] 10.3 Write example tests for sessions
    - File `convex/sessions.test.ts`, using `initConvexTest()` and `vi.useFakeTimers()`. It checks that:
      - a first call issues a token of at least 128 bits;
      - a second call with that token returns it unchanged;
      - `lastSeen` is patched only after a day;
      - an unknown token gets a new session (4.3);
      - `getOwnership` returns true for the Owner, and false for another session, for no session, and for a wave row with no `owner`.
    - Done when `npx vitest run --project convex convex/sessions.test.ts` passes.
    - _Requirements: 3.11, 4.1, 4.2, 4.3_

- [ ] 11. Build the check-order wrapper and the wave Operations
  - [ ] 11.1 Write the storage helpers and `runOperation`
    - Create `convex/lib/store.ts` with:
      - `getWaveRow`, through `by_waveId`, treating a row with `deleting` set as absent;
      - `loadEvents`, through `by_wave_seq` in ascending order, dropping `_id` and `_creationTime`;
      - `appendEvents(ctx, row, stamped)`, which inserts the events and patches `lastSeq`, `eventCount`, `bytes` (adding each event's `serializedSize`), `lastTs` and `archived`;
      - `insertWave(ctx, { waveId, owner?, createdTs, stamped })`, which inserts a new wave's stamped events and its row. The row's `title` and `demo` come from the stamped `wave.created`. `archived` and `deleting` are false. `lastSeq`, `eventCount`, `bytes` (the sum of `serializedSize`) and `lastTs` cover every stamped event, including an optional first task.
      - Events are only ever inserted. No code path patches one.
    - Create `convex/lib/operation.ts`. Define the `OperationSpec` type first; `runOperation` and `runCreateWave` read only these fields:

      | Field | Type | Meaning |
      |---|---|---|
      | `caller` | `"public"` or `"internal"` | Public specs act as `you` and carry the resolved session. |
      | `appending` | boolean | True for the Appending Public_Operation kinds and for every Internal_Operation that can append. A public spec gets the owner check and the visitor and write limits only when it is true. |
      | `create` | `"none"`, `"wave"`, `"demo"` or `"canonical"` | `runOperation` takes `"none"`; `runCreateWave` takes the other three. |
      | `actor` | Participant_Id or `"system"` | `"system"` only for the expiry check (task 18.1). |
      | `demoWriteKind` | boolean | True for the internal join, leave, post, edit, claim, release, complete and deliver. It counts toward `globalDemoWrite` only on a Demo_Wave (task 16.1). |
      | `idempotencyKey` | string, optional | Internal post and edit only (task 15.1). |
      | `waveId` | Wave_Id, absent for a create | The target wave. |
      | `session` | `sessions` row or `null` | The resolved Visitor_Session. |
      | `command` | `Command` | What `decide` runs. |

    - In the same file, write `runOperation(ctx, spec)`, which follows the design's check order:
      - Step 1 reads the session and the `waves` row.
      - Step 3 returns `not_found` when the row is absent.
      - Step 4 returns `not_owner` to a public appending spec when the session is not the row's `owner`, or the row has no `owner`.
      - Step 6 folds the log with `@ghostwave/shared`.
      - Step 7 calls `decide` with `env = { now: Date.now(), actor, nextSeq: row.lastSeq + 1, waveId, currentBytes: row.bytes }`.
      - Step 8 stamps the events with `stampEvents` and appends them.
      - Public specs act as `you`. Every rejection returns `{ error, message, ...extra }` as a value.
      - Tasks 15.1 (step 2), 16.1 (step 5 and the step-8 consume) and 18.1 (expiry rows at step 8) insert their parts at the design's positions.
    - In the same file, write `runCreateWave(ctx, spec)` for the three create kinds: a Wave_Id from `randomId()`, `decide` on `EMPTY_STATE`, then `insertWave`. `"demo"` sets the command's Demo flag true; `"wave"` and `"canonical"` set it false, and `"canonical"` records no `owner`. Step 5 for a create runs here, before `decide`: the create limits and, for a non-demo create, the non-demo total check, through the same step-5 function task 16.1 adds to `runOperation`.
    - Done when `npm run typecheck` passes.
    - _Requirements: 1.1, 1.3, 1.6, 1.8, 1.10, 2.14, 2.18, 3.1, 3.2, 4.4, 4.5, 4.6, 4.8, 5.10, 21.1, 21.2, 21.3_

  - [ ] 11.2 Write the wave Operations and queries
    - In `convex/waves.ts`, write the public mutations:
      - `createWave`, with `title` and optional `firstTask` text, returns `{ waveId }`. With no valid session it returns `invalid_input` naming `sessionId` **(assumption)**.
      - `archiveWave`.
    - Write the public query `listMyWaves`. It reads `by_owner_lastTs` in descending order, skips rows with `deleting` set, and returns each wave's Wave_Id, title, Demo flag, archived status, event count and last `ts`. Without a session it returns an empty list.
    - Write `openWave({ waveId, afterSeq? })` as a plain `query` with no session argument. It returns `{ events, lastSeq, more }` in seq order, at most 1,000 events per page, or `not_found`.
    - Write `eventsSince({ waveId, afterSeq })` as a plain `query`. It reads the row's `lastSeq` first, then returns:
      - `not_found` when the row is absent or has `deleting` set;
      - `{ reload: true }` when the cursor is more than one page behind;
      - otherwise, the events after `afterSeq`.
    - Run `npx convex dev --once`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 3.5, 3.7, 4.7, 5.1, 5.2, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 18.1, 18.4, 18.6, 18.8_

  - [ ] 11.3 Write the seeding helper and example tests for wave Operations
    - Create `convex/seed.testkit.ts` with `seedWave(t, events, { owner? })`. It inserts a log and a `waves` row whose derived fields, the Demo flag included, come from `fold` and `serializedSize` of that log, so tests can start near a cap without thousands of mutation calls.
    - Create `convex/waves.test.ts` with example tests for wave creation and listing:
      - The creator is recorded as Owner, and the Wave_Id carries at least 96 bits.
      - `wave.created` comes first, carries `rulesVersion: CURRENT_RULES_VERSION` (2.16), and the first task follows directly.
      - Bad titles are rejected.
      - `listMyWaves` returns the right order and fields.
    - In the same file, test opening and archiving:
      - A non-owner, and a caller with no session, can open a wave.
      - Both queries return `not_found` for an unknown wave and for a row with `deleting` set.
      - Archiving works, and archiving again appends nothing.
      - On an archived wave, the Owner gets `wave_archived` and a non-owner gets `not_owner`.
    - In the same file, test loading and live updates:
      - `openWave` pages through a seeded 1,500-event wave.
      - After a lost connection, `eventsSince` returns every missed event, or `reload` when more than one page behind.
      - The JSON size of an `eventsSince` result for one new event stays within that event's `serializedSize` plus `Max_Update_Overhead`.
    - Done when `npx vitest run --project convex convex/waves.test.ts` passes.
    - _Requirements: 2.16, 4.4, 4.5, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 18.1, 18.4, 18.6, 18.8_

- [ ] 12. Build the entry, task, delivery and review Operations
  - [ ] 12.1 Write the public entry and task Operations
    - Create `convex/entries.ts` (`postEntry`, `editEntry` and `reviewFlag`) and `convex/tasks.ts` (`claimTask`, `releaseTask` and `completeTask`) as public mutations that call `runOperation` as `you`, with the args and results of task 2.1's table.
    - They return the Outcomes of Requirement 3.7: the Entry_Id, revision and seq for a post or edit, and the Claim_Result for a claim.
    - Run `npx convex dev --once`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 3.5, 3.7, 4.5, 4.6, 9.1, 10.1, 10.2, 15.1_

  - [ ] 12.2 Write the Internal_Operations
    - Create `convex/internalOps.ts` with internal mutations that take an `actor` and call `runOperation`, with the args and results of task 2.1's table:
      - `createDemoWave({ sessionId, title })` records the resolved session as Owner and sets the Demo flag. With no valid session it returns `invalid_input` naming `sessionId` **(assumption)**.
      - `joinWave`, `leaveWave`, `postEntry` and `editEntry`.
      - `claimTask`, with optional `deliver: Entry_Id[]`.
      - `releaseTask` and `completeTask`.
      - `deliver({ waveId, actor, entryIds })`, which returns the delivered entries with their revisions.
    - These functions are reachable from server-side code only.
    - Run `npx convex dev --once`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 3.6, 3.7, 3.8, 3.9, 4.4, 6.1, 6.8, 9.6, 12.1_

  - [ ] 12.3 Write example tests for the Operations and their visibility
    - File `convex/operations.test.ts`. It checks that:
      - each Operation returns its success Outcome and appends the expected events;
      - public calls act as `you`, and a non-owner gets `not_owner`;
      - Internal_Operations act as any participant;
      - the Human_Participant claims, releases and completes tasks;
      - a claim with `deliver` appends `entry.read` after `task.claimed`;
      - leaving releases held tasks before `participant.left`;
      - a Delivery returns current revisions;
      - a public `reviewFlag` on a stale draft appends `flag.reviewed`.
    - File `convex/visibility.test.ts`, for 3.9:
      - It loads every module in `modules` from `convex/test.setup.ts`, skipping `_generated/`, whose `api` proxies answer any property. Each exported Convex function in the Public_Operations of task 2.1's table must have `isPublic` set, and every other one `isInternal` (convex 1.51.1 sets both flags in `src/server/impl/registration_impl.ts`). Later tasks add only internal functions, so the test covers them as they land.
      - A `// @ts-expect-error` line on `api.internalOps.postEntry` shows that the generated `api` holds no Internal_Operations; `npm run typecheck` checks it.
    - Done when `npx vitest run --project convex convex/operations.test.ts convex/visibility.test.ts` and `npm run typecheck` pass.
    - _Requirements: 3.7, 3.8, 3.9, 4.5, 4.6, 6.8, 9.6, 10.1, 10.2, 12.1, 15.1_

- [ ] 13. Build the backend model and the write-path property tests
  - [ ] 13.1 Write the model-based harness
    - Create `convex/model.testkit.ts` with `fc.commands` and `fc.asyncModelRun` over `initConvexTest()`.
      - Commands cover every Operation in tasks 11.2, 12.1 and 12.2: `createWave`, `archiveWave`, `listMyWaves`, `openWave` and `eventsSince`; the public post, edit, review, claim, release and complete; and every Internal_Operation, `createDemoWave` included. Public commands come from the Owner session and from a second session that isn't the Owner. Read commands check their result against the stored log.
      - Each command's `check(model)` is a precondition only. Its `run(model, real)` calls the Operation, then reads the log with `loadEvents` inside `t.run`.
    - Every fast-check run builds a fresh backend with `initConvexTest()` and fresh sessions with `ensureSession`. `runTwoWaves(commands)` applies one command list on two fresh backends, one wave on each.
    - The entry point is `runModel({ hooks, start?, maxCommands = 30 })`:
      - With no `start`, a run's first command is a drawn create, `createWave` or `createDemoWave`. Later create commands are `createWave` calls with a missing session or a bad title, at most three per run.
      - With `start: { events }`, a run begins from that log, inserted with `seedWave` (task 11.3) and owned by the run's Owner session. Task 13.8 uses this.
      - A hook has the signature `(step, run) => void`. `step` is `{ command, outcome, before, appended }`: the command with its args, what it returned, the log before it, and the events it appended. `run` is `{ waveId, ownerSessionId }`. A hook computes its expected value with the oracle from `@ghostwave/shared/testing`, never with `decide` or `fold`.
      - After every command the harness checks that earlier events are unchanged (1.10).
    - Limits: once task 16.1 lands, every call counts toward its limits, and the model predicts that none is reached. A fresh backend starts every limit full, and a run spends at most 30 of the 60 `visitorWrite` tokens, 4 of the 10 `visitorWave` tokens and 1 of the 3 `visitorDemoPerMinute` tokens, with the global caps far higher. The harness fails a run on any `rate_limited` or `limit_reached` Outcome.
    - The harness tallies event types with `fc.statistics`.
    - Done when `npm run typecheck` passes. Task 13.2 uses the harness first.
    - _Requirements: 1.10, 25.3_

  - [ ] 13.2 Write property tests for seq, atomicity, produced logs and the wave row
    - File `convex/props/log.props.test.ts`.
    - **Property 1: Gap-free sequence numbers**. **Validates: Requirements 1.3, 1.4**
    - **Property 2: Atomic operations get consecutive seqs**. **Validates: Requirements 1.5**
    - **Property 8: Produced logs are always valid**. `fold` of the stored log raises no Log_Error. **Validates: Requirements 2.13**
    - **Property 12: The per-wave row equals fold**. The row's `title`, `demo`, `archived`, `eventCount`, `lastSeq`, `lastTs` and `bytes` equal the values computed from the log. The row's keys are a subset of `_id`, `_creationTime`, `waveId`, `owner`, `createdTs`, `deleting`, `title`, `demo`, `archived`, `lastSeq`, `eventCount`, `bytes` and `lastTs`, so it holds no entry text, participant, read set or stale status. **Validates: Requirements 2.5, 5.10**
    - Done when `npx vitest run --project convex convex/props/log.props.test.ts` passes.

  - [ ] 13.3 Write property tests for rejections, determinism, ownership and archive
    - File `convex/props/outcomes.props.test.ts`.
    - **Property 10: Rejected operations change nothing**. **Validates: Requirements 3.1, 3.2, 3.4**
    - **Property 11: The write path is deterministic across waves**. Use `runTwoWaves`. The two runs return equal Outcomes once each run's Wave_Id is replaced by a placeholder (3.10), and their logs are equal apart from `waveId` and `ts`, Entry_Ids included. **Validates: Requirements 3.10, 7.2**
    - **Property 13: Only the owner may change a wave**. Every Appending Public_Operation on an existing wave from a session that isn't the Owner, or from an unknown session, returns `not_owner` and appends nothing, whether or not the wave is archived, because step 4 runs before the archive gate and the limits. `createWave` is outside this property: it targets no existing wave, and without a valid session it returns `invalid_input` naming `sessionId` **(assumption)**. **Validates: Requirements 4.5, 4.6**
    - **Property 14: An archived wave is frozen**. After `wave.archived`, every Operation that would append returns `wave_archived` and appends nothing, with the exceptions the check order makes: a non-owner public call gets `not_owner` (step 4), a limit refusal gets `rate_limited` or `limit_reached` (step 5), archiving again returns success and appends nothing (5.8), and a keyed internal retry returns its stored Outcome (step 2, 26.4; task 15.2 adds keyed calls). An Agent_Participant that left also gets `wave_archived`, because the archive gate runs before `not_in_wave`. **Validates: Requirements 5.9**
    - Done when `npx vitest run --project convex convex/props/outcomes.props.test.ts` passes.

  - [ ] 13.4 Write property tests for participants
    - File `convex/props/participants.props.test.ts`.
    - **Property 16: Re-joining is idempotent**. **Validates: Requirements 6.5**
    - **Property 18: Operations require an active participant**. An Operation other than a join that acts as a participant who isn't active returns `not_in_wave` and appends nothing, unless an earlier step decides: a keyed internal retry's stored Outcome (step 2, from task 15.2), `not_found` for a missing wave (step 3), or `wave_archived` on an archived wave. `createWave` and the expiry check have no `not_in_wave` step. **Validates: Requirements 6.10**
    - Done when `npx vitest run --project convex convex/props/participants.props.test.ts` passes.

  - [ ] 13.5 Write property tests for posts, edits and the default Based_On
    - File `convex/props/entries.props.test.ts`.
    - **Property 19: A held task defaults the entry's taskId**. The expected value comes from `currentTaskAt`, for findings, drafts and messages only. **Validates: Requirements 7.7**
    - **Property 20: An agent may edit only its own entries**. **Validates: Requirements 8.2, 8.3**
    - **Property 21: Same-text edits are no-ops**. **Validates: Requirements 8.4**
    - **Property 22: Stale edits conflict**. Any `fromRevision` other than the current one, with different text, gets `edit_conflict`. **Validates: Requirements 8.5**
    - **Property 32: Default Based_On matches the rule**. The expected value comes from `defaultBasedOn`. **Validates: Requirements 13.1, 13.2, 13.3, 13.11**
    - Done when `npx vitest run --project convex convex/props/entries.props.test.ts` passes.

  - [ ] 13.6 Write property tests for claims
    - File `convex/props/claims.props.test.ts`. For Property 25, draw a set of distinct agents and a serial order of their claims on one open task.
    - **Property 25: Exactly one claim wins**. **Validates: Requirements 9.2, 9.8, 9.9**
    - **Property 26: A lost claim is a result, not an error**. **Validates: Requirements 9.4**
    - **Property 27: Claiming a held-by-self task is idempotent**. **Validates: Requirements 9.5**
    - Done when `npx vitest run --project convex convex/props/claims.props.test.ts` passes.

  - [ ] 13.7 Write property tests for deliveries
    - File `convex/props/deliveries.props.test.ts`. Expected Read_Sets come from `readSetAt`.
    - **Property 28: Delivery records reads in request order, once**. **Validates: Requirements 12.2, 12.3**
    - **Property 29: Repeating a delivery adds nothing**. **Validates: Requirements 12.4**
    - **Property 30: A delivery unions the read set**. **Validates: Requirements 12.5, 12.8**
    - Done when `npx vitest run --project convex convex/props/deliveries.props.test.ts` passes.

  - [ ] 13.8 Write the property test for wave caps
    - File `convex/props/caps.props.test.ts`. Start some runs with `runModel({ start })` from logs that `nearCapLog` (task 5.1) builds close to `Max_Events_Per_Wave`, `Max_Demo_Wave_Bytes` or `Max_Wave_Bytes`, and draw long entry texts.
    - **Property 46: Waves stay within their caps**. **Validates: Requirements 21.1, 21.2, 21.3, 21.4**
    - Done when `npx vitest run --project convex convex/props/caps.props.test.ts` passes.

- [ ] 14. Checkpoint: the backend core passes
  - Run `npm run typecheck` and `npm test`. Ensure all tests pass, ask the user if questions arise.

- [ ] 15. Add idempotency keys
  - [ ] 15.1 Write the keyed-retry lookup and record
    - Create `convex/lib/idempotency.ts` with `lookupKey(ctx, waveId, actor, key)` and `recordKey(ctx, waveId, actor, key, outcome)`, both on `by_wave_actor_key`.
    - Add the optional `idempotencyKey` argument to `postEntry` and `editEntry` in `convex/internalOps.ts`, and pass it in the spec.
    - In `runOperation`, insert step 2 after the row read. On a hit, it returns the stored Outcome before the existence check, the limits and the rules, without folding and without appending.
    - At step 8, record the key for every accepted keyed call, including a same-text edit that appends nothing. A rejected keyed call writes no row.
    - Run `npx convex dev --once`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 26.1, 26.3, 26.4, 26.5, 26.6, 26.7_

  - [ ] 15.2 Extend the model with keyed calls and write the property test for keyed retries
    - Extend `convex/model.testkit.ts` with keyed posts, keyed same-text edits, and keyed retries with the same and with different arguments. A retry's expected Outcome is the first Outcome the test recorded for that `(actor, key)` pair.
    - Re-run `convex/props/outcomes.props.test.ts`, so Properties 10 and 14 also cover keyed calls.
    - File `convex/props/idempotency.props.test.ts`.
    - **Property 47: A keyed retry appends nothing**. **Validates: Requirements 26.3, 26.8**
    - Done when `npx vitest run --project convex convex/props/idempotency.props.test.ts convex/props/outcomes.props.test.ts` passes.

  - [ ] 15.3 Write example tests for idempotency keys
    - File `convex/idempotency.test.ts`. It checks that a keyed retry returns the first Outcome:
      - after the Actor left, and after the wave was archived (26.4);
      - for a keyed same-text edit (26.7).
    - It also checks that a rejected keyed call leaves its key free for a new Operation (26.5), and that the same key from a different Actor is a new Operation (26.6).
    - Done when `npx vitest run --project convex convex/idempotency.test.ts` passes.
    - _Requirements: 26.4, 26.5, 26.6, 26.7_

- [ ] 16. Add rate limits and global caps
  - [ ] 16.1 Write the limit definitions and wire them into the check order
    - Create `convex/lib/rateLimits.ts` with a `RateLimiter` on `components.rateLimiter` and the limits below. Each capacity is its rate, the component's default. The shard counts are **(assumption)**: each divides its rate evenly, so a test can drain every shard exactly, and each shard holds at least 25, above the five per shard the component README advises ("Scaling rate limiting with shards"). A sharded limit can refuse a call while another shard still has room, and never lets more than the cap through.

      | Name | Kind | Rate and period | Shards | Key |
      |---|---|---|---|---|
      | `visitorDemoPerMinute` | token bucket | 3 per minute | 1 | the session row's `_id` |
      | `visitorDemoPerDay` | token bucket | 30 per 24 hours | 1 | the session row's `_id` |
      | `visitorWave` | token bucket | 10 per hour | 1 | the session row's `_id` |
      | `visitorWrite` | token bucket | 60 per minute | 1 | the session row's `_id` |
      | `globalDemo` | fixed window | 150 per 24 hours | 3 | none |
      | `globalWave` | fixed window | 100 per 24 hours | 4 | none |
      | `globalWrite` | fixed window | 3,000 per 24 hours | 10 | none |
      | `globalAgentWrite` | fixed window | 3,000 per 24 hours | 10 | none |
      | `globalDemoWrite` | fixed window | 20,000 per 24 hours | 10 | none |
      | `sessionIssuance` | fixed window | 1,000 per hour | 10 | none |

      - Never pass `throws: true`. Convert `retryAfter` with `Math.ceil(retryAfter / 1000)`.
    - Write `checkLimits(ctx, spec, row)`, the step-5 function. `runOperation` calls it after the owner check, and `runCreateWave` calls it before `decide`, with `row` null. Visitor limits run first and global ones after. The first refusal stops the chain and decides the code: `rate_limited` with seconds for a visitor limit, `limit_reached` for a global one.
      - A public appending spec consumes `visitorWrite`, then `visitorWave` for a create, then `globalWrite`, then `globalWave` for a create.
      - `createDemoWave` consumes `visitorDemoPerMinute` and `visitorDemoPerDay`, then `check`s `globalDemoWrite` without consuming it, then consumes `globalDemo`.
      - `createCanonicalDemoWave` consumes `globalWave`.
      - An Internal_Operation acting as an Agent_Participant on a non-demo wave `check`s `globalAgentWrite`.
      - An Internal_Operation with `demoWriteKind` on a Demo_Wave `check`s `globalDemoWrite`. `createDemoWave` and the expiry check aren't of that kind (22.10).
      - Every spec that would append to a non-demo wave, a non-demo create included, reads `globals.nonDemoTotalBytes`, treating a missing row as 0, and returns `limit_reached` at or over `Max_Non_Demo_Total_Bytes`.
      - Internal_Operations touch no visitor limit (22.9).
    - At step 8, before writing anything, consume the one accepted-only cap the call checked, `globalAgentWrite` or `globalDemoWrite`; no call needs both. This runs for every accepted Outcome, accepted no-ops and lost claims included. If that `limit` returns `ok: false`, which can happen after the pre-fold `check` passed because each call picks its shards at random, return `limit_reached` and write no event, key row or expiry row **(assumption)**.
    - What each call counts toward:

      | Call | Counts toward |
      |---|---|
      | A keyed retry that hits (step 2), `not_found` (step 3), `not_owner` (step 4), or a create without a valid session | nothing |
      | A call refused at step 5 | every limit consumed before the refusing one in the chain; the refusing `limit` call writes nothing |
      | An Appending Public_Operation past step 5, whatever `decide` returns | `visitorWrite` and `globalWrite`, plus `visitorWave` and `globalWave` for `createWave` |
      | `createDemoWave` past step 5 | both visitor demo buckets and `globalDemo` |
      | `createCanonicalDemoWave` past step 5 | `globalWave` |
      | An Internal_Operation acting as an Agent_Participant on a non-demo wave | `globalAgentWrite`, only when accepted |
      | An Internal_Operation with `demoWriteKind` on a Demo_Wave | `globalDemoWrite`, only when accepted |
      | `ensureSession` that mints a token | `sessionIssuance` |
      | The expiry check, and the other Operator Operations | nothing |

    - Wire `ensureSession`: it consumes `sessionIssuance` only when it mints a token, and returns `rate_limited` with seconds when the limit is used up.
    - Run `npx convex dev --once`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 3.3, 22.1, 22.2, 22.3, 22.4, 22.5, 22.6, 22.7, 22.8, 22.9, 22.10, 22.11_

  - [ ] 16.2 Write the Operator's `resetLimit`
    - Create `convex/operator.ts` with the internal mutation `resetLimit({ name, sessionId? })`.
      - It accepts only the limits that Requirement 22 names in criteria 1 to 7, 10 and 11, and calls `rateLimiter.reset(ctx, name, { key })`.
      - The key is the resolved session's `_id` for a visitor limit, and there is no key for a global limit.
      - It returns `invalid_input` for an unknown name, or for a visitor limit without a valid session.
    - Run `npx convex dev --once`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 3.6, 22.13_

  - [ ] 16.3 Write example tests for limits
    - File `convex/limits.test.ts`, with `vi.useFakeTimers()` so no window rolls over during a test.
    - Create `convex/limits.testkit.ts` with two helpers that run inside `t.run`:
      - `exhaustLimit(t, name, key?)` calls `rateLimiter.limit(ctx, name, { key, count: rate / shards })` until it has succeeded `shards` times, retrying a call that returns `ok: false`, and fails after 50 × `shards` attempts. Every shard is then empty, so the next call is refused. A single `count: rate` call can't do this: in rate-limiter 0.4.3 a call reads at most two random shards, and a `count` above `capacity / (shards / 2)` throws (`validateRequest` in `src/component/internal.ts`, read 2026-12-05). A single-shard visitor limit empties with one `count: capacity` call.
      - `remaining(t, name, key?)` returns the `value` of `rateLimiter.getValue(ctx, name, { key, sampleShards: shards })`, which samples every shard (0.4.3 `src/component/lib.ts`).
    - Test each limit at its threshold: criteria 22.1 to 22.7, 22.10 and 22.11, and that `rate_limited` carries whole seconds.
    - Test what counts, with `remaining` before and after one call:
      - `not_found`, `not_owner`, a create without a session, and a keyed retry hit leave every limit unchanged.
      - A malformed Appending Public_Operation returns `invalid_input` and still takes one from `visitorWrite` and `globalWrite` (22.3, 22.6).
      - With `globalWrite` exhausted, the refused call still took one from `visitorWrite`.
      - An accepted agent post and a lost agent claim on a non-demo wave each take one from `globalAgentWrite`; an agent post that `decide` rejects takes none (22.7).
      - Internal_Operations acting as `you` on a Demo_Wave leave the visitor limits untouched (22.9), and an accepted one takes one from `globalDemoWrite` (22.10).
      - A `createDemoWave` refused by `globalDemoWrite` takes nothing from `globalDemo` or `globalDemoWrite`.
      - A refreshed session takes nothing from `sessionIssuance`.
    - Test the caps and the Operator reset:
      - `nonDemoTotalBytes` at the cap blocks non-demo writes and a non-demo create but not demo writes (22.8);
      - `resetLimit` restores the full allowance for one session and for a global limit (22.13);
      - a keyed retry still returns its stored Outcome after `globalAgentWrite` is used up (26.4).
    - Done when `npx vitest run --project convex convex/limits.test.ts` passes.
    - _Requirements: 3.3, 22.1, 22.2, 22.3, 22.4, 22.5, 22.6, 22.7, 22.8, 22.9, 22.10, 22.11, 22.13, 26.4_

- [ ] 17. Checkpoint: idempotency and limits pass
  - Run `npm run typecheck` and `npm test`. Ensure all tests pass, ask the user if questions arise.

- [ ] 18. Add claim expiry with the scheduler
  - [ ] 18.1 Write expiry scheduling and the expiry check
    - Create `convex/lib/expiry.ts`:
      - `scheduleExpiry(ctx, waveId, taskId, claimSeq)` calls `ctx.scheduler.runAfter(Claim_Idle_Timeout, internal.expiry.checkClaimExpiry, { waveId, taskId, claimSeq })` and upserts the `expiries` row through `by_wave_task`, cancelling the scheduled id of any row it replaces.
      - `cancelExpiries(ctx, waveId, taskIds | "all")` calls `ctx.scheduler.cancel` and deletes the rows.
    - In `runOperation` step 8, after the events are appended:
      - schedule an expiry for each appended `task.claimed` whose actor is an Agent_Participant;
      - cancel and delete the task's row for each `claim.released` and `task.completed`, which also covers leaving;
      - delete the task's row for each `claim.expired`, without a cancel, because the running check is that scheduled function;
      - cancel and delete all of the wave's rows on `wave.archived`.
    - Create `convex/expiry.ts` with the internal mutation `checkClaimExpiry({ waveId, taskId, claimSeq })`. It reads the task's `expiries` row and folds the wave. "Delete" in the table means delete only when `row.claimSeq === claimSeq`, because a row with another `claimSeq` belongs to a newer claim and stays.

      | Case | Events | `expiries` row |
      |---|---|---|
      | The wave is gone or has `deleting` set | none | untouched; the wave's delete removes it |
      | The wave is archived | none | delete |
      | The claim at `claimSeq` is no longer current | none | delete |
      | The claimer is `you` | none | delete |
      | `lastEventTs(claimer) + Claim_Idle_Timeout` is still in the future | none; `runAfter` to that time | patch `scheduledId` to the new id |
      | Otherwise, through `runOperation` with a `"system"` spec and `decide`'s `expireClaim` | `claim.expired` | deleted by step 8 |
      | That append returns `wave_full` or `limit_reached` | none, and the chain ends **(assumption)** | delete |

      - The check neither checks nor consumes `globalDemoWrite`.
    - Run `npx convex dev --once`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 1.9, 11.1, 11.2, 11.3, 11.4_

  - [ ] 18.2 Write fake-timer example tests for expiry
    - File `convex/expiry.test.ts`, using `vi.useFakeTimers()`, `vi.advanceTimersByTime`, `t.finishInProgressScheduledFunctions()` and `t.finishAllScheduledFunctions(vi.runAllTimers)`. It checks that:
      - an idle agent's claim expires within `Claim_Expiry_Tolerance` after `Claim_Idle_Timeout`;
      - activity by the claimer reschedules the check instead;
      - a human claim never expires;
      - an archived wave, a full wave, and a non-demo total at the cap each keep the claim;
      - release, complete, leave and archive leave no pending scheduled function and no `expiries` row;
      - a claim in a Demo_Wave still expires after `globalDemoWrite` is used up;
      - after every case, no `expiries` row remains for a claim that is no longer current, and `ctx.db.system.query("_scheduled_functions")` holds no pending `checkClaimExpiry` except for a claim still held.
    - Done when `npx vitest run --project convex convex/expiry.test.ts` passes.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 22.10_

  - [ ] 18.3 Add a timer command to the model and re-run the write-path properties
    - Extend `convex/model.testkit.ts`. Runs now use `vi.useFakeTimers()`, and a new command `advance(ms)` calls `vi.advanceTimersByTime(ms)` and then `t.finishAllScheduledFunctions(vi.runAllTimers)`, so every pending expiry check runs, rescheduled ones included.
    - The expected effect comes from the oracle: after `advance`, every claim an Agent_Participant held before it has ended with a `claim.expired`, except in an archived wave or a full wave.
    - Re-run every backend property file in `convex/props/`, so the write-path properties also cover expiries.
    - Done when `npx vitest run --project convex convex/props` passes.
    - _Requirements: 11.1, 25.3_

- [ ] 19. Add demo cleanup, `deleteWave` and the sweeps
  - [ ] 19.1 Write the resumable delete, the sweeps and the crons
    - In `convex/cleanup.ts`, write the internal mutation `deleteWaveBatch({ waveId, batchSize = 500 })`.
      - Its first call, the one that finds `deleting` unset, cancels the wave's expiries and sets `deleting`, in one transaction. For a non-demo wave, it also subtracts the wave's `bytes` from `globals.nonDemoTotalBytes`, clamped at 0 because a wave created since the last sweep was never counted **(assumption)**, and clears `canonicalWaveId` when that names this wave.
      - Each call deletes up to `batchSize` events, `idempotencyKeys` rows and `expiries` rows, and reschedules itself with `runAfter(0)` while any remain.
      - The `waves` row is deleted last.
    - In the same file, write the sweeps as internal mutations:
      - `demoCleanup` reads `by_demo_createdTs` for `demo == true` and `createdTs` older than `Demo_Wave_Lifetime`. That range includes demos already marked `deleting`. It starts or resumes `deleteWaveBatch` for each **(decision)**.
      - `totalSweep` sums `bytes` over non-demo rows without `deleting` into `globals.nonDemoTotalBytes`, creating the row if missing. It also resumes `deleteWaveBatch` for any non-demo row with `deleting` set **(decision)**.
      - `sessionSweep` deletes sessions whose `lastSeen` is older than `Visitor_Session_Lifetime` plus one day, through `by_lastSeen`, in pages.
    - Add `deleteWave({ waveId })` to `convex/operator.ts`. It starts `deleteWaveBatch`, and running it again resumes a stalled delete.
    - Create `convex/crons.ts`, which runs `demoCleanup` and `totalSweep` every 30 minutes and `sessionSweep` daily.
    - Run `npx convex dev --once`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 3.6, 4.2, 18.8, 22.12, 23.1, 23.2, 23.3, 23.4_

  - [ ] 19.2 Write example tests for cleanup and the sweeps
    - File `convex/cleanup.test.ts`, with fake timers. The tests call the cron functions directly.
    - Test demo deletion:
      - A demo older than 24 hours is gone after one `demoCleanup` and its scheduled batches. No events, `waves` row, `idempotencyKeys` rows, `expiries` rows or scheduled checks remain (23.1, 23.2).
      - Opening the deleted wave returns `not_found`, and `eventsSince` returns `not_found` from the moment `deleting` is set (18.8, 23.3).
      - A non-demo wave of the same age is kept (23.4).
      - A 2,000-event wave is deleted across several batches with `batchSize: 100`.
    - Test the Operator delete and the sweeps:
      - `deleteWave` subtracts the wave's bytes and clears a matching `canonicalWaveId`.
      - `totalSweep` sums the non-demo bytes (22.12).
      - `sessionSweep` keeps a session 60 days after its last use and deletes it after 61 (4.2).
    - Done when `npx vitest run --project convex convex/cleanup.test.ts` passes.
    - _Requirements: 4.2, 18.8, 22.12, 23.1, 23.2, 23.3, 23.4_

- [ ] 20. Add the Canonical_Demo_Wave and the lookups for wave-agents
  - [ ] 20.1 Write `createCanonicalDemoWave` and `getCanonicalWaveId`
    - Add `createCanonicalDemoWave()` to `convex/operator.ts`.
      - When `globals.canonicalWaveId` names a stored wave, it returns that Wave_Id and appends nothing.
      - Otherwise it creates a wave titled "Launch brief", with the Demo flag false and no `owner`, through `runCreateWave`, and stores the Wave_Id in `globals`.
      - It consumes `globalWave` and checks the non-demo total, like any other non-demo creation (task 16.1).
    - The canonical wave's contents, the Reference_Scene, are filled by the Operator with wave-agents' fixture through the ordinary Internal_Operations, outside this spec.
    - Create `convex/lookups.ts` with the internal query `getCanonicalWaveId()`, which returns the stored Wave_Id or `null`.
    - Run `npx convex dev --once`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 3.6, 22.5, 24.9, 24.10_

  - [ ] 20.2 Write the agent lookup queries
    - Add these internal queries to `convex/lookups.ts`:
      - `claimsOf({ waveId, participantId })` returns the tasks the participant holds, with each claim's seq.
      - `entriesForTask({ waveId, taskId })` returns the entries whose `taskId` is that task.
      - `mentionsOf({ waveId, participantId })` returns the entries that mention the participant.
    - Each one folds the wave and filters the state, with no extra index, and returns `not_found` for a missing wave or one with `deleting` set.
    - Run `npx convex dev --once`.
    - Done when the push succeeds and `npm run typecheck` passes.
    - _Requirements: 3.6_

  - [ ] 20.3 Write example tests for the Canonical_Demo_Wave and the lookups
    - File `convex/canonical.test.ts`. Test the Canonical_Demo_Wave:
      - its `wave.created` has the title "Launch brief" and the Demo flag false (24.9);
      - every Appending Public_Operation on it returns `not_owner` (24.10);
      - `getOwnership` is false for it, `listMyWaves` never lists it, and anyone can open it with `openWave`;
      - a second create returns the same Wave_Id;
      - `demoCleanup` keeps it (23.5);
      - `deleteWave` clears `canonicalWaveId`;
      - `getCanonicalWaveId` returns `null` before the wave is created.
    - Test that each lookup returns the expected entries on a small scene.
    - Done when `npx vitest run --project convex convex/canonical.test.ts` passes.
    - _Requirements: 3.6, 3.11, 23.5, 24.9, 24.10_

- [ ] 21. Checkpoint: scheduled jobs and the Operator Operations pass
  - Run `npm run typecheck` and `npm test`. Ensure all tests pass, ask the user if questions arise.

- [ ] 22. Add the Reference_Scene test and the Rules_Version fixtures
  - [ ] 22.1 Write the pure Reference_Scene driver
    - Create `packages/shared/src/testing/scene.ts` with `REFERENCE_SCENE`, a list of driver steps (task 4.3):
      - first `{ actor: "you", command: { type: "createWave", title: "Launch brief", demo: true } }`;
      - then the joins of `researcher` (Researcher), `writer` (Writer) and `reviewer` (Reviewer);
      - then steps 1 to 7 of Requirement 24, using the requirement's example strings.
    - `runReferenceScene({ waveId, startTs, demo = true })` sets the `createWave` step's Demo flag from `demo`, runs the steps through the driver, and returns the events and Outcomes.
    - The strings are examples. wave-agents owns the real fixture.
    - Export from `src/testing/index.ts`.
    - Done when `tsc -p packages/shared` passes.
    - _Requirements: 24.1_

  - [ ] 22.2 Write the Reference_Scene example test
    - File `convex/referenceScene.test.ts`. It runs the scene through Internal_Operations on a wave from `createDemoWave`. Steps 1 and 5 use `postEntry` and `editEntry` acting as `you`.
    - It checks the event log:
      - exactly 15 events, with the types and order of 24.1;
      - the `already_claimed` result naming `researcher` (24.2);
      - the finding's `taskId` and Based_On (24.3);
      - the draft's Based_On (24.4).
    - It checks the views:
      - the single Stale_Reason, with Writer's read at seq 12 (24.5);
      - Agent_View for Writer at seq 14 (24.6);
      - Reviewer's Read_Set (24.7).
    - It checks repeatability:
      - two runs are equal apart from `waveId` and `ts` (24.8);
      - the stored log equals `runReferenceScene({ demo: true })`'s log apart from `waveId` and `ts`, since `createDemoWave` sets the Demo flag.
    - Done when `npx vitest run --project convex convex/referenceScene.test.ts` passes.
    - _Requirements: 24.1, 24.2, 24.3, 24.4, 24.5, 24.6, 24.7, 24.8, 25.6_

  - [ ] 22.3 Capture and commit the Rules_Version 1 fixture logs
    - Create `test/fixtures-capture.test.ts`, which runs only when `UPDATE_FIXTURES=1`. It writes two files with `serializeLog`:
      - `fixtures/logs/rules-v1-reference-scene.jsonl`, from `runReferenceScene({ demo: false })`, the Canonical_Demo_Wave's shape, with a fixed Wave_Id and start `ts`;
      - `fixtures/logs/rules-v1-generated.jsonl`, from `validLogArb` sampled with a fixed seed, chosen so that it holds all 13 event types.
    - Add the script `"fixtures:capture": "UPDATE_FIXTURES=1 vitest run test/fixtures-capture.test.ts"` to `package.json`, run it, and commit both files.
    - Done when both files exist and each one parses with `parseLog`.
    - _Requirements: 2.19, 25.8_

  - [ ] 22.4 Write the Rules_Version regression test
    - Create `test/rules-regression.test.ts`. It checks that:
      - every `fixtures/logs/*.jsonl` file parses and folds without a Log_Error (2.19);
      - every key of `RULES` has at least one fixture whose `wave.created` carries that `rulesVersion` (25.8).
    - Done when `npx vitest run --project shared test/rules-regression.test.ts` passes.
    - _Requirements: 2.19, 25.8_

- [ ] 23. Add the Dev-deployment checks
  - [ ] 23.1 Write the concurrency check action
    - Create `convex/devChecks.ts`. Every function in it starts with `assertDevChecksEnabled()`, which throws unless the deployment's environment variable `GHOSTWAVE_DEV_CHECKS` is `"1"`.
    - Add the internal mutation `seedDevWave({ eventCount, textChars?, demo })`. It builds a wave in memory, `wave.created` plus `eventCount − 1` posts by `you`, calling `decide` and `apply` once per event, and inserts it with `insertWave`. Without `textChars`, each post's text is the longest that keeps the wave within its byte cap, so a 2,000-event non-demo seed lands just under `Max_Wave_Bytes`. It returns `{ waveId, bytes }`.
    - Add the internal query `listEvents({ waveId })`.
    - Add the internal action `concurrency()`. It follows the design's caller retry rule **(decision)**: when `ctx.runMutation` throws after Convex's own retries, a claim is retried as it was, and a post is retried with the same Idempotency_Key, at most 3 caller retries per call.
      - Run 1 seeds a one-event non-demo wave with `seedDevWave`, then starts 20 keyed `ctx.runMutation(internal.internalOps.postEntry, …)` calls acting as `you`, awaiting them together with `Promise.all`. It checks that all 20 end accepted and that seqs run 1..n with no gaps (1.11).
      - Run 2 seeds a wave the same way, joins 20 agents, posts a task as `you`, and starts the 20 claims with `Promise.all`. It checks for exactly one `task.claimed` and 19 `claim.rejected` events naming the winner (9.10).
      - It returns a JSON report with each run's outcomes and caller-retry count. It throws only when an outcome is wrong after the allowed retries.
      - It ends by calling `internal.operator.deleteWave` on both waves and `internal.operator.resetLimit` on `globalAgentWrite`, which the joins and claims used, also when a check failed.
    - Set the flag on the dev deployment only, with `npx convex env set GHOSTWAVE_DEV_CHECKS 1`. The CLI targets dev by default; never pass `--prod`.
    - Run `npx convex dev --once`.
    - Done when the push succeeds, the variable is set on dev, and `npx convex run devChecks:concurrency` prints a passing report.
    - _Requirements: 1.11, 9.10, 25.7_

  - [ ] 23.2 Write the Dev-check runner script
    - Create `scripts/dev-checks.mjs`, using Node built-ins only.
      - The prod guard reads `CONVEX_DEPLOYMENT` and `CONVEX_DEPLOY_KEY` from `process.env` first, then from `.env.local`. It refuses to run if any of those values, from either source, starts with `prod:`.
      - It also refuses unless the `CONVEX_DEPLOYMENT` in effect (`process.env` first, else `.env.local`) starts with `dev:`, or, when no `CONVEX_DEPLOYMENT` is set, the `CONVEX_DEPLOY_KEY` in effect starts with `dev:`. Dev deploy keys have the form `dev:<deployment>|…` (the `token delete` example in https://docs.convex.dev/cli/reference/deployment, checked 2026-12-05).
      - It runs `npx convex dev --once`, then `npx convex run devChecks:concurrency`, and exits non-zero on any failure. Task 23.3 adds the performance checks.
    - Add the script `"test:dev": "node scripts/dev-checks.mjs"` to `package.json`. Keep it out of `npm test`, so the default command needs no credentials.
    - For non-interactive runs, the user can create a Dev-scoped key with `npx convex deployment token create ci-token --deployment dev --save-env .env.local`, which saves it to the git-ignored `.env.local` as `CONVEX_DEPLOY_KEY` (same CLI reference, checked 2026-12-05). The command needs a logged-in CLI and won't run while `CONVEX_DEPLOY_KEY` is already set.
    - Done when `npm run test:dev` passes, and `CONVEX_DEPLOYMENT=prod:x node scripts/dev-checks.mjs` exits with the refusal message.
    - _Requirements: 1.11, 9.10, 25.7_

  - [ ] 23.3 Write the performance checks
    - Add the fold-time check to `convex/devChecks.ts` (2.15):
      - an internal query `foldRepeated({ waveId, times, nonce })`, which loads the wave once and folds it `times` times;
      - an internal action `foldTime({ waveId })`, which times `foldRepeated` with `times` 1 and 6, a fresh `nonce` on each call to defeat the query cache, and checks `(t6 − t1) / 5 ≤ Fold_Time_Limit`.
      - The action does the timing because Convex freezes `Date.now()` inside a query. `times` stops at 6 because a query may run 1 second of user code, database reads excluded (https://docs.convex.dev/production/state/limits, checked 2026-12-05). Six folds at the 100 ms limit take 600 ms; eleven could pass 1 second. A query that times out counts as a failed check.
    - Create `scripts/dev-perf.mjs`, using `ConvexClient` from `convex/browser` rather than a throttled browser **(decision)**. Node 22 provides the global `WebSocket` it needs.
      - It takes the seeded Wave_Id as `--wave <id>`.
      - It reads the deployment URL from `CONVEX_URL`, in `process.env` and then `.env.local`. `npx convex dev` writes that name when `package.json` lists no frontend framework (convex 1.51.1, `src/cli/lib/envvars.ts`). The script falls back to `VITE_CONVEX_URL` for when wave-ui adds Vite.
    - Check live updates (18.3, 18.4):
      - Call `ensureSession` and `createWave`, subscribe to `eventsSince` with an advancing `afterSeq`, and send 100 `postEntry` calls about 1.1 seconds apart, which stays under `visitorWrite`.
      - Measure each call until its event reaches the merged Client_Log, and check that the 95th percentile is at most `Live_Update_Latency` (18.3).
      - For every update, check that its JSON size minus the new events' `serializedSize` is at most `Max_Update_Overhead` (18.4).
    - Check the initial load (18.2):
      - Open the `--wave` wave through `openWave` pages.
      - Check that both the measured time and the modeled time are at most `Initial_Load_Time`. The modeled time assumes 10 Mbit/s and a 100 ms round trip: pages × 100 ms + bytes × 8 / 10⁷ seconds.
    - `dev-perf.mjs` prints a JSON report with the measured numbers and the Wave_Id it created.
    - Extend `scripts/dev-checks.mjs`:
      - run `npx convex run devChecks:seedDevWave '{"eventCount":2000,"demo":false}'` and read the Wave_Id from its output;
      - run `npx convex run devChecks:foldTime` and `node scripts/dev-perf.mjs --wave <id>` with that Wave_Id;
      - at the end, also after a failed check, run `npx convex run operator:deleteWave` on the seeded wave and on the wave `dev-perf.mjs` created, and `npx convex run operator:resetLimit` on `globalWrite`, `globalWave` and `sessionIssuance`, which the live-update check used.
    - Run `npx convex dev --once`.
    - Done when `npm run test:dev` passes every check and prints the measured numbers.
    - _Requirements: 2.15, 18.2, 18.3, 18.4_

- [ ] 24. Add the spend-guard script for the Operator
  - [ ] 24.1 Write `scripts/set-usage-limits.sh`
    - The metric ids and units are verified: `functionCalls` counts calls, and `databaseIoGb` is "Database I/O", measured in GB (convex 1.51.1, `src/cli/lib/usageLimits.ts`; https://docs.convex.dev/production/usage-limits, checked 2026-12-05). `--limit` takes the metric's native unit. `--prod` is an option of `usage-limits`, so it goes before the subcommand (https://docs.convex.dev/cli/reference/deployment).
    - The script starts with `#!/usr/bin/env bash` and `set -euo pipefail`, then runs against production:
      - `npx convex deployment usage-limits --prod set --metric databaseIoGb --window day --type warning --limit 0.5`
      - `npx convex deployment usage-limits --prod set --metric databaseIoGb --window day --type disable --limit 2`
      - `npx convex deployment usage-limits --prod set --metric functionCalls --window month --type warning --limit 1000000`
      - `npx convex deployment usage-limits --prod set --metric functionCalls --window month --type disable --limit 3000000`
      - `npx convex deployment usage-limits --prod list`
    - Done when `bash -n scripts/set-usage-limits.sh` passes.
    - _Requirements: Limits table (Budget paragraph), via the design's Cost budget and Spend guard_

- [ ] 25. Enforce property-test coverage and run the tests in CI
  - [ ] 25.1 Write the property-tag meta-test
    - Create `test/property-tags.test.ts`. It scans `packages/shared/test/**/*.ts` and `convex/**/*.test.ts` for `Feature: wave-core, Property (\d+):` and checks that:
      - each of 1 to 47 appears exactly once;
      - the numbers in the shared files are exactly the design's pure-layer list (3, 4, 5, 6, 7, 9, 15, 17, 23, 24, 31, 33 to 45), and every other number is in `convex/`;
      - no tagged test uses `.skip`, `.only` or `.todo`.
    - Done when `npx vitest run --project shared test/property-tags.test.ts` passes.
    - _Requirements: 25.1, 25.5_

  - [ ] 25.2 Write the CI workflow
    - Create `.github/workflows/test.yml` with one job named `test`. It runs on push and pull request with Node 22 and runs `npm ci`, `npm run typecheck`, then `FC_NUM_RUNS=200 npm test`.
    - The job uses no secrets and doesn't run `test:dev` **(decision)**.
    - Done when the workflow file exists with that job and those steps.
    - _Requirements: 25.2, 25.5_

  - [ ] 25.3 **User step:** make the CI job a required check
    - In GitHub, under Settings → Branches, the user adds a rule for `main` that requires the status check `test` to pass before merging.
    - Done when the user confirms the rule is saved.
    - _Requirements: 25.5_

- [ ] 26. Final checkpoint: everything passes
  - Run `npm run typecheck`, `npm test` and `npm run test:dev`. Ensure all tests pass, ask the user if questions arise.

- [ ] 27. **User step:** set the usage limits on production
  - Once a production deployment exists, from wave-ui's Netlify deploy or `npx convex deploy`, the user runs `bash scripts/set-usage-limits.sh` (task 24.1) once while logged in as the Operator.
  - It comes after the final checkpoint because it needs a production deployment and no task depends on it. Until production exists, it stays open.
  - Done when the printed list shows the two warning limits and the two disable limits.
  - _Requirements: Limits table (Budget paragraph), via the design's Spend guard_

## Notes

- **No optional tasks.** Every test sub-task is required. Property tests are required by Requirement 25. Each example test is the design's named coverage for criteria that no property checks, and "Run all tasks" would skip optional ones.
- **Each property is tested exactly once.** All 47 design properties appear once, in the layer the design assigns. Task 25.1 fails the build if a number is missing, duplicated or skipped.
- **Decisions on open points**, made by the main session and marked **(decision)** in their tasks:
  - `decide` returns `not_found` for a missing target entry, as Requirements 3.3 and 12.6 say (task 3.1). The design's Error Handling section says `decide` never emits `not_found`; the design will be corrected.
  - The zod 4 helpers come from `convex-helpers/server/zod4` (task 10.1). The design names `convex-helpers/server/zod`.
  - `sessions` gets a `by_lastSeen` index for the session sweep (task 10.1). The design lists only `by_token`.
  - Stalled deletes resume from the sweeps: `totalSweep` resumes non-demo waves left in `deleting`, and `demoCleanup` resumes demos (task 19.1). No index finds rows by `deleting`.
  - The Dev concurrency check follows the design's caller retry rule, with at most 3 caller retries per call, reports the retry counts, and fails only on wrong outcomes after those retries (task 23.1).
  - The performance checks use a Node `ConvexClient` and a modeled 10 Mbit/s link, not a throttled browser (task 23.3).
  - CI runs the default tests only, because `test:dev` needs a Dev deploy key (task 25.2).
- **Assumptions** beyond the requirements and the design, marked **(assumption)** in their tasks. The first six are the defaults the main session accepted:
  - `createWave` and `createDemoWave` without a valid session return `invalid_input` naming `sessionId` (tasks 11.2, 12.2, 13.3).
  - On a rejoin, the latest join's name and role win, and the name check skips the participant's own Participant_Id (task 3.1).
  - The Human_Participant passing any Based_On list, even `[]`, gets `invalid_input` (task 3.2).
  - `leave` acting as `you` returns `not_allowed` (task 3.1).
  - An expiry check that a cap blocks appends nothing and ends its chain (task 18.1).
  - `fold` rejects event shapes Wave_Core never writes, such as a leave while holding a claim, a same-text edit, a read of a superseded or already-read revision, and an early expiry (task 4.1).
  - `decide` returns `{ events, result }` for an accepted command; the design writes `{ events }` (task 3.1).
  - The test generators are `validLogArb` and `invalidLogArb` (tasks 5.1, 8.1); the design calls them `arbitraryCommands(...)` and `mutateToInvalid(log)`.
  - Visitor limits are keyed by the session row's `_id`, not by the token that the design's Rate Limiter table calls `sessionId`, so the limiter's tables never store the bearer token (task 16.1).
  - The shard counts, and `limit_reached` when the step-8 `limit` fails after the pre-fold `check` passed (task 16.1).
  - `decide`'s `env` adds `waveId`, `currentBytes` and an optional `rules` registry, and `fold` takes an optional registry; only tests pass one (tasks 3.1, 4.1, 4.3).
  - The edit command's field is `fromRevision`, and several Operations return `{ lastSeq }` (task 2.1).
  - Agent_View for an agent that never joined marks every entry and revision ghost (task 6.1).
  - The first `deleteWaveBatch` call clamps the non-demo total at 0 (task 19.1).
  - TypeScript stays on 5.9.3 (task 1.1).
  - `openWave` takes `afterSeq` for paging, and `mergeClientLog` keeps a `pending` buffer (tasks 2.1, 7.2).
- **External facts checked on 2026-12-05**, so no task needs a "verify first" step:
  - Query and mutation user code may run 1 second, database operations excluded (https://docs.convex.dev/production/state/limits). Task 23.3 folds at most 6 times per query.
  - `npx convex deployment token create <name> --deployment dev --save-env .env.local` saves a Dev-scoped key as `CONVEX_DEPLOY_KEY` (https://docs.convex.dev/cli/reference/deployment).
  - `npx convex deployment usage-limits set` takes `--metric databaseIoGb` or `functionCalls`, `--window day|month`, `--type warning|disable`, and `--limit` in the metric's native unit, GB or calls (same page; convex 1.51.1 `src/cli/lib/usageLimits.ts`).
  - In rate-limiter 0.4.3, a call on a sharded limit reads at most two shards, and a `count` above `capacity / (shards / 2)` throws (`src/component/internal.ts`).
- **The final checkpoint runs `npm run test:dev`**, which needs the login from task 1.3.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3"] },
    { "id": 3, "tasks": ["1.4"] },
    { "id": 4, "tasks": ["2.1"] },
    { "id": 5, "tasks": ["2.2"] },
    { "id": 6, "tasks": ["3.1"] },
    { "id": 7, "tasks": ["3.2"] },
    { "id": 8, "tasks": ["3.3"] },
    { "id": 9, "tasks": ["4.1"] },
    { "id": 10, "tasks": ["4.2"] },
    { "id": 11, "tasks": ["4.3"] },
    { "id": 12, "tasks": ["5.1"] },
    { "id": 13, "tasks": ["5.2"] },
    { "id": 14, "tasks": ["5.3", "5.4", "5.5", "6.1"] },
    { "id": 15, "tasks": ["6.2", "6.3", "6.4", "7.1"] },
    { "id": 16, "tasks": ["7.2", "7.5"] },
    { "id": 17, "tasks": ["7.3", "7.4", "8.1"] },
    { "id": 18, "tasks": ["8.2"] },
    { "id": 19, "tasks": ["9"] },
    { "id": 20, "tasks": ["10.1"] },
    { "id": 21, "tasks": ["10.2"] },
    { "id": 22, "tasks": ["10.3", "11.1"] },
    { "id": 23, "tasks": ["11.2"] },
    { "id": 24, "tasks": ["11.3", "12.1"] },
    { "id": 25, "tasks": ["12.2"] },
    { "id": 26, "tasks": ["12.3"] },
    { "id": 27, "tasks": ["13.1"] },
    { "id": 28, "tasks": ["13.2", "13.3", "13.4", "13.5", "13.6", "13.7", "13.8"] },
    { "id": 29, "tasks": ["14"] },
    { "id": 30, "tasks": ["15.1"] },
    { "id": 31, "tasks": ["15.2", "15.3"] },
    { "id": 32, "tasks": ["16.1"] },
    { "id": 33, "tasks": ["16.2"] },
    { "id": 34, "tasks": ["16.3"] },
    { "id": 35, "tasks": ["17"] },
    { "id": 36, "tasks": ["18.1"] },
    { "id": 37, "tasks": ["18.2", "18.3"] },
    { "id": 38, "tasks": ["19.1"] },
    { "id": 39, "tasks": ["19.2", "20.1"] },
    { "id": 40, "tasks": ["20.2"] },
    { "id": 41, "tasks": ["20.3"] },
    { "id": 42, "tasks": ["21"] },
    { "id": 43, "tasks": ["22.1", "24.1"] },
    { "id": 44, "tasks": ["22.2", "22.3"] },
    { "id": 45, "tasks": ["22.4", "23.1"] },
    { "id": 46, "tasks": ["23.2"] },
    { "id": 47, "tasks": ["23.3"] },
    { "id": 48, "tasks": ["25.1", "25.2"] },
    { "id": 49, "tasks": ["25.3"] },
    { "id": 50, "tasks": ["26"] },
    { "id": 51, "tasks": ["27"] }
  ]
}
```
