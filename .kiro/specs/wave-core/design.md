# Design Document

## Overview

`wave-core` is the domain model and Convex backend for Ghostwave. It owns one append-only event log per wave and the pure functions that turn that log into every view: the live wave, the replay at event N, the wave as one agent received or read it, stale flags, and the downloadable log. It has no screens. `wave-ui` and `wave-agents` build on the Operations and data defined here.

The design follows the Accepted ADRs: 0001 (Convex), 0002 (one append-only event log, every view computed from it), 0003 (claims checked and written in one transaction), 0005 (stale flags derived, never stored), 0008 (Matrix later, as a read-only mirror), 0011 (Netlify + Convex) and 0012 (Visitor_Session tokens issued by Wave_Core).

Two goals shape every choice:

1. **One source of truth, computed in one place.** Every view is `fold(events)` or a function of it, and the acceptance rules run against that same `fold` output. A write checks what it can from the small per-wave row, consumes the limits, then folds the wave's log, checks the Operation against the folded Wave_State, and appends — in one transaction (ADR 0002, ADR 0003). Nothing that answers an acceptance question is stored a second time where it could disagree with the log. The per-wave `waves` row holds a mix: **derived** fields (seq counter, counts, flags, title, last `ts`) that a required property checks always equal what `fold` computes, and **non-derived** bookkeeping (`owner`, `createdTs`, the `deleting` flag) that the log does not carry and that the property therefore does not guard.
2. **Favor log quality and a simple one-source design, and keep spend predictable.** The earlier design split the state into indexed projection rows to shave database I/O. The user chose the opposite trade: *"prefer to focus on quality of logs"*, run on Convex Cloud's **Starter** plan (which bills past the included allowances instead of stopping), and self-host the open-source Convex backend if needed. So this design folds the whole log on every write for correctness and clarity, accepts the read cost that brings, bounds it with the requirements' caps, and guards the dollar cost with a Convex usage-limit disable threshold (see Cost budget). It does not optimize database I/O at the expense of a second copy of the truth.

### What this design adds to the requirements

The requirements fix the behavior. This design fixes the mechanism:

- A **monorepo** with a pure `@ghostwave/shared` package (Fold, Apply, the acceptance rules, Replay, Agent_View, Log_Serializer, Log_Parser, Client_Log merge, a Valid_Log generator, and the limits) and a `convex/` backend that imports it. The browser and the Test_Suite import the same package, so all three agree on Wave_State and on which Operations are legal (Requirement 2.14).
- **Cheap pre-checks, then fold-in-mutation, no acceptance projection.** Each mutation first resolves the session and reads only the small `waves` row (owner, demo, archived, `deleting`, counts), does the O(1) idempotency lookup for keyed internal calls, checks ownership and consumes the limits — all without folding. **Only a call that passes those** reads the wave's events through the `(waveId, seq)` index, folds them with the shared package, runs the Operation through the shared `decide` function against that Wave_State, and (if accepted) appends the events and patches the `waves` row — all in the same Convex transaction (ADR 0002, 0003). A rejected or rate-limited call never folds, so its cost is a few small row reads, not up to 1 MiB.
- **A per-wave `waves` row** that holds what the wave list and the cleanup/ownership indexes need: the seq counter, event count, byte count, `owner`, demo flag, archived flag, `deleting` flag, title, `createdTs` and last `ts`. It stores no entry text, participants, read sets or stale status; those come from `fold`. Pending claim expiries and idempotency keys live in their own tables (not on this hot row).
- **Reused Convex components** instead of hand-written code: the Rate Limiter component (including its `check`, `limit` and `reset`), `convex-helpers` custom functions, validators and session plumbing, and `convex-test` + Vitest + fast-check for the tests.

### Libraries checked

Reuse before building (standing user preference). Versions confirmed on npm on 2026-12-05; APIs confirmed through Context7 (Convex docs, the component source, and the `convex-helpers` source) the same day. Where a doc snippet was built from an older tag, the tag is named.

| Library | Version | Used for | Source checked |
|---|---|---|---|
| `convex` | 1.51.1 | Backend: mutations/queries as serializable transactions, the `(waveId, seq)` index, pagination, scheduler, crons | Convex docs: limits, runtimes, scheduler, realtime caching (2026-12-05) |
| `convex-helpers` | 0.1.138 | `customMutation`/`customQuery` for the Operation seams, `SessionIdArg` + session hooks for Visitor_Session, `zodToConvex` (zod 4) validators | `convex-helpers` README and `react/sessions.ts` source at tag 0.1.135 (2026-12-05) |
| `@convex-dev/rate-limiter` | 0.4.3 | Visitor and global rate limits and the 24-hour Cap_Windows (Requirement 22); `check` (no consume) for accepted-only caps, `limit` to consume, `reset` for the Operator reset Operation | rate-limiter README (`reset`, `check`, `limit` with `count`) and `src/shared.ts`/`src/test.ts` source (2026-12-05) |
| `@convex-dev/auth` | 2.1.0 | **Not used.** v2 removed the Anonymous method export (CHANGELOG 2.0.0). Visitor_Session uses a Wave_Core-issued token instead (D2). | Convex Auth CHANGELOG / npm (2026-12-05) |
| `convex-test` | 0.0.76 | In-memory backend for unit and property tests; component registration via its `register` helper; fake timers for expiry and cleanup | convex-test docs and `scheduler.test.ts` (2026-12-05) |
| `vitest` | 5.1.2 | Test runner, `edge-runtime` environment with `convex-test` inlined | convex-test `vitest.config.mts` (2026-12-05) |
| `fast-check` + `@fast-check/vitest` | 4.11.0 / 0.6.1 | Property-based and model-based tests (`fc.commands`, `fc.asyncModelRun`) | fast-check model-based-testing docs (2026-12-05) |
| `zod` | 4.6.7 | Payload schemas fed to `zodToConvex` for argument and event-payload validation | used via `convex-helpers/server/zod4` (the zod 4 path) |
| `@edge-runtime/vm` | 5.0.0 | Dev dependency for Vitest's `edge-runtime` environment | convex-test setup (2026-12-05) |

Not added: the Convex Agent component, assistant-ui, Matrix (ADRs 0008, 0010).

## Architecture

### Layers

```mermaid
flowchart TB
  subgraph browser["Browser (wave-ui, later)"]
    CL["Client_Log<br/>merge events by seq"]
    VIEW["Live · Replay · Agent_View · export<br/>all client-side"]
  end
  subgraph shared["@ghostwave/shared (pure TypeScript, no Convex imports)"]
    FOLD["fold / apply"]
    DECIDE["decide(state, command, env)<br/>the acceptance rules"]
    RP["replay / agentView"]
    SER["serializeLog / parseLog"]
    GEN["Valid_Log + invalid-log generators"]
    LIM["LIMITS + isValidLog"]
    MERGE["mergeClientLog"]
  end
  subgraph convex["convex/ (Wave_Core)"]
    PUB["Public_Operations<br/>(browser, session-scoped)"]
    INT["Internal_Operations<br/>(wave-agents, demo, jobs, Operator)"]
    Q["openWave / eventsSince / getOwnership<br/>index range on (waveId, seq)"]
    WROW["waves row<br/>seq counter · counts · flags · owner · deleting"]
    EV[("events table<br/>append-only")]
    SESS[("sessions table")]
    IDK[("idempotencyKeys table<br/>(waveId, actor, key) → Outcome")]
    EXP[("expiries table<br/>(waveId, taskId)")]
    GL[("globals row<br/>Non_Demo_Total · canonicalWaveId")]
    SCHED["scheduler: claim-expiry checks<br/>(runAfter, per claim)"]
    CRON["crons: demo cleanup · session sweep · total sweep"]
  end
  RL["Rate Limiter component"]

  CL --> MERGE
  VIEW --> FOLD & RP & SER
  PUB -- "1. read waves row" --> WROW
  INT -- "1. read waves row + idempotency lookup" --> WROW
  INT -. "1. (waveId,actor,key) lookup" .-> IDK
  PUB -. "2. limit (consumed, committed)" .-> RL
  INT -. "2. check / limit (accepted agent + demo writes)" .-> RL
  PUB -- "3. fold (only if passed)" --> FOLD --> DECIDE
  INT -- "3. fold (only if passed)" --> FOLD
  FOLD --> EV
  PUB --> EV
  INT --> EV
  PUB -. "read-only" .-> GL
  INT -. "read-only" .-> GL
  INT --> IDK
  INT --> EXP
  SCHED --> EV
  SCHED --> EXP
  CRON --> EV
  CRON --> WROW
  CRON --> SESS
  CRON --> GL
  EV --> Q
  WROW --> Q
  Q -- "one-shot load / live range / ownership" --> CL
  WROW -. "derived fields must equal fold(EV)" .-> EV
```

The server and the browser run the **same** `fold` and the **same** `decide`. The server folds to validate and to answer small reads; the browser folds the Client_Log to render every view without calling the server (Requirement 18.7). There is one implementation of the acceptance rules. Claim expiry is **scheduler-based** (one `runAfter` per claim), not a cron; the crons are demo cleanup, session sweep and the non-demo total sweep.

### Why fold-in-mutation, and what it costs

A call that passes the cheap pre-checks (session, `waves`-row existence, ownership, idempotency, limits) reads the whole log for that wave through the `(waveId, seq)` index, folds it, and runs `decide`. A rejected or rate-limited call returns before the fold, so it pays only a few small row reads. A wave holds at most `Max_Events_Per_Wave` (2,000) events and at most `Max_Wave_Bytes` (1 MiB), so a fold reads at most ~1 MiB and scans at most 2,000 documents — inside Convex's per-transaction limits (16 MiB read, 32,000 documents scanned, 4,096 index ranges read, confirmed 2026-12-05). The fold therefore always fits in one transaction, for any wave the caps allow.

The cost is that an accepted write's read grows with the wave's size, so filling a wave is quadratic in database I/O, and each OCC retry folds again (Convex retries a conflicting mutation up to 4 times — `UDF_EXECUTOR_OCC_MAX_RETRIES`, default 4, in the open-source backend `knobs.rs` at commit 270b2adbaf8f, 2026-11-25). That is the trade the user chose for log quality and a single source of truth. The Cost budget section computes it in dollars, counts the retries, and sets a hard spend guard.

### Request flow for a write

```mermaid
sequenceDiagram
  participant C as Caller (browser / agent / job)
  participant W as Wave_Core mutation
  participant Wr as waves row
  participant K as idempotencyKeys
  participant R as Rate Limiter
  participant E as events table
  C->>W: Operation (sessionId or actor, args, optional idempotencyKey)
  W->>Wr: read waves row (owner, demo, archived, deleting, counts)
  opt internal post/edit with idempotencyKey
    W->>K: lookup (waveId, actor, key)  [O(1), no fold]
    K-->>W: stored Outcome?
    W-->>C: stored Outcome (no limit consumed, no event)
  end
  alt waves row absent or deleting
    W-->>C: not_found
  end
  opt Appending Public_Operation
    W->>W: session == waves.owner ?
    W-->>C: not_owner (no limit consumed, no fold)
  end
  W->>R: visitor limits, then global; public appending ops consume; accepted-only caps check()
  R-->>W: { ok, retryAfter(ms) }
  alt a limit rejects
    W-->>C: rate_limited(ceil(retryAfter/1000)) or limit_reached  (value; consumption committed)
  else limits ok
    W->>E: read events by (waveId, seq); fold -> Wave_State
    W->>W: decide(state, command, env)
    alt decide returns an error
      W-->>C: Error_Code (value; no event appended; any consumption kept)
    else decide returns events
      W->>E: append event(s): next seq from waves row, server ts, actor, in-payload idempotencyKey
      W->>Wr: patch seq / counts / bytes / lastTs
      W->>K: write (waveId, actor, key) -> Outcome  (keyed internal calls)
      W->>R: consume accepted-only caps (agent / demo writes)
      W-->>C: Outcome (ids, revision, seq, Claim_Result, …)
    end
  end
  Note over E,C: eventsSince reads the waves row for lastSeq, then a bounded (waveId, seq > afterSeq) range
```

A rejection returns an `Error_Code` **as a value**, not as a thrown error. Throwing would roll the transaction back and undo any Rate Limiter write, so a rate-rejected call would not count against the limits — but the requirements say every call of an Appending Public_Operation counts (glossary; Requirement 22.3, 22.6). For those calls the limiter is consumed **before** the fold, so even a rule-rejected call counts; returning the Error_Code as a value commits that consumption while appending no event, which keeps the Event_Log unchanged (Requirement 3.2, 3.4) and the count correct. The one thing that still *throws* is a true infrastructure fault (a Convex write conflict), which Convex retries.

Each mutation is one Convex transaction; Convex runs it serializably and retries on conflict up to `UDF_EXECUTOR_OCC_MAX_RETRIES` times (default **4**, so up to 5 executions; 100 ms initial backoff — `knobs.rs`, commit 270b2adbaf8f, 2026-11-25). That is what makes gap-free `seq` and single-winner claims hold under concurrency without a lock. Because every write to one wave reads and extends that wave's log, every write to the same wave conflicts with every other, so bursts to one wave serialize and some retry (see Concurrency and retries in the Testing Strategy, and the retry factor in the Cost budget).

### Check order

For every Operation, in this fixed order. Steps 1–5 are **pre-fold** and cheap; the fold happens only at step 6, only for a call that passed:

1. **Session resolution** (Public_Operations): resolve `sessionId` to a `sessions` row (or none), and read the wave's `waves` row (`owner`, `demo`, `archived`, `deleting`, `lastSeq`, `eventCount`, `bytes`, `createdTs`). No fold.
2. **Idempotency pre-check** (internal post/edit with a key): O(1) lookup in `idempotencyKeys` by `(waveId, actor, key)`. On a hit, return the stored Outcome and stop — before any limit or rule, and even after the actor left, the wave was archived or a limit was reached (Requirement 26.3, 26.4). Consumes no limit, appends nothing, does not fold.
3. **Existence** (wave level): if no `waves` row has the Wave_Id, or its `deleting` flag is set, return `not_found` (Requirement 5.6, 18.8, 23.3). A missing entry is decided later, by `decide` at step 7.
4. **Owner check** (Appending Public_Operations only): if the `waves` row has no `owner` (only the Canonical_Demo_Wave) or the session is not `waves.owner`, return `not_owner` (Requirement 4.5, 24.10). This is a named wrapper step, **not** part of `decide`, because no event records the owner — the owner lives in the `waves` row. It runs before the archive and participant gates, so a non-owner call to an archived wave returns `not_owner`.
5. **Limits** (Requirement 22), visitor limits first and stopping at the first rejection, global limits only after the visitor limits pass:
   - Appending Public_Operations consume the Visitor_Write_Limit (and, for creates, the per-visitor create limits) and then the matching global cap. These count **every** call (22.3, 22.6), so they are consumed here, before the fold.
   - `createDemoWave` consumes both Visitor_Demo_Limit buckets for the Visitor_Session it is called with (22.1). It then `check`s Global_Demo_Write_Limit without consuming it (22.10; a creation counts toward Global_Demo_Limit instead), and only then consumes Global_Demo_Limit (22.4). Because the check comes first, a creation refused for a used-up Global_Demo_Write_Limit spends no Global_Demo_Limit allowance. Either global cap returns `limit_reached`, and "Run the demo" then falls back to the Canonical_Demo_Wave.
   - Internal Operations acting as an Agent_Participant in a non-demo wave (Global_Agent_Write_Limit, 22.7), and internal Operations that join, leave, post, edit, claim, release, complete or deliver in a Demo_Wave (Global_Demo_Write_Limit, 22.10), count **accepted** calls only. Here Wave_Core only `check`s the cap (no consume) and returns `limit_reached` if it is already used up; the consume happens at step 8 on acceptance. Claim-expiry checks are none of these kinds, so they neither check nor consume either cap.
   - The Non_Demo_Total is read (not consumed), and an Operation that would append to a non-demo wave is rejected with `limit_reached` if the total is at or over `Max_Non_Demo_Total_Bytes` (22.8; soft cap, see Data Models).
6. **Fold** the wave's log to Wave_State (the first read of the log; reached only by calls that passed 1–5).
7. **Acceptance rules** (`decide`, Requirements 5–15 and 21), in the sub-order: wave-level gates `wave_archived` (5.9) → for a join, `too_many_participants` (6.7) → participant active (`not_in_wave`) → the target entry exists (`not_found` for an entry the Operation acts on that doesn't exist; Requirements 3.3, 12.6) → kind/text/link/Based_On validation (`invalid_input`) and permission (`not_allowed`) → task state (`not_a_task`, `not_claimed`, `not_claimer`, `task_completed`, `edit_conflict`, `not_stale`, `flag_changed`) → size caps (`wave_full`, evaluated against the events the rules would append). The first failing rule decides the code. A losing claim is **not** a rejection here (see Error Handling). For an internal Operation there is no owner gate, so a left agent posting to an archived wave is rejected with `wave_archived` (the archive gate precedes the `not_in_wave` participant check).
8. **Append** events (each carrying any `idempotencyKey` in its payload), patch the `waves` row, write the `idempotencyKeys` row for a keyed internal call, and consume the accepted-only caps (Global_Agent_Write_Limit, Global_Demo_Write_Limit).

## Components and Interfaces

### The shared package: `@ghostwave/shared`

Pure TypeScript, no Convex imports, so it runs in the browser, in Convex functions, and in tests. It exports:

- **Types:** `Event`, `EventType`, per-type `Payload`, `WaveState`, `Participant`, `Entry`, `Revision`, `TaskState`, `StaleFlag`, `StaleReason`, `ReadSet`, `Command`, `Outcome`, `ErrorCode`, `ClaimResult`.
- **`fold(events): WaveState`** — applies `apply` over events in seq order from `EMPTY_STATE`; throws `LogError` on an invalid log (Requirement 2). Reads no clock, randomness, network or storage (2.1).
- **`apply(state, event): WaveState`** — one event, pure and non-mutating (Requirement 2.2, 2.4).
- **`decide(state, command, env): { events: NewEvent[] } | { error: ErrorCode, extra? }`** — the single implementation of the acceptance rules. `state` is the folded Wave_State; `command` is the Operation and its arguments; `env` carries the server `now`, the acting `actor` and the next `seq`. It returns the event payloads to append (without the storage-stamped `seq`/`ts`, which Wave_Core adds) or an Error_Code. Wave_Core and the tests both call `decide`. In tests, `decide` only filters generated inputs: the Valid_Log generator keeps the commands it accepts. Rule properties compute their expected values from an independent oracle that scans the raw events, never from the production `decide`, `apply` or `fold` (see Testing Strategy).
- **`replay(events, n): WaveState`** — `fold` of the first `clamp(n, 0, events.length)` events (Requirement 16).
- **`agentView(events, agentId, n): AgentViewState`** — `replay` at N with each Ghost_Entry and Ghost_Revision marked; throws for `you` (Requirement 17).
- **`serializeLog(events)` / `parseLog(text)`** — JSON Lines round trip (Requirements 19, 20).
- **`mergeClientLog(current, incoming): Event[]`** — keeps exactly events `1..k`, the longest gap-free prefix, from batches in any order with duplicates (Requirement 18.5).
- **`serializedSize(event): number`** — the Log_Serializer's UTF-8 byte length of one event, used by the serializer and by the byte-cap accounting.
- **`LIMITS`** — every constant from the requirements' Limits table.
- **`isValidLog(events)` / `assertValidLog(events)`** — the Valid_Log check `fold` uses and the test generators reuse.
- **`arbitraryCommands(...)` and `mutateToInvalid(log)`** — the Valid_Log generator (built on `decide` + `apply`) and the invalid-log generator, described in Testing Strategy.

`fold` is a reducer, so `apply`-of-event-N over `fold`-of-(N−1) equals `fold`-of-N by construction (Requirement 2.4); replay and the prefix properties then hold without a second code path. Stale status and ghost marks are computed inside `fold`/`agentView` when state is read; nothing stale is stored (Requirements 14.6, 15; ADR 0005).

### The backend: `convex/`

The backend wraps the shared package with storage, transactions, sessions, rate limits and scheduling, and exposes three seams for the later specs, built with `convex-helpers` custom functions:

- **`publicMutation` / `publicQuery`** take a `sessionId` (via `convex-helpers` `SessionIdArg`), resolve the Visitor_Session, and — for mutations that change a wave — act as the Human_Participant (`you`). These are the browser's Public_Operations (Requirement 3.5).
- **`internalMutation` / `internalQuery`** are server-only (`internalMutationGeneric`), callable from wave-agents' MCP endpoint, scripted agents, scheduled jobs, test scripts on the Dev deployment, and the Operator via `npx convex run` (Requirement 3.6, 3.9). They may act as any participant under the acceptance rules (3.8).

Every Operation returns a typed `Outcome`: success data, a `ClaimResult`, or an `ErrorCode` with a message (Requirement 3.2, 3.7). Rejections are returned as values (see the write flow).

#### Public_Operations (browser)

`ensureSession`, `createWave`, `listMyWaves`, `openWave`, `getOwnership`, `postEntry`, `editEntry`, `claimTask`, `releaseTask`, `completeTask`, `reviewFlag`, `archiveWave` (Requirement 3.5; `ensureSession` issues or recognizes the Visitor_Session, and `getOwnership` answers Requirement 3.11). Every one that changes a wave consumes the session's `Visitor_Write_Limit`, checks `session == owner` (`not_owner` otherwise) in the wrapper before folding, and acts as `you` (Requirement 4.5, 4.6).

#### Internal_Operations (wave-agents, jobs, Operator)

`createDemoWave` (used consistently; there is no separate `demoMutation`), `joinWave`, `leaveWave`, `postEntry`, `editEntry`, `claimTask` (with optional entries to deliver), `releaseTask`, `completeTask`, `deliver`, the internal lookup queries below, `getCanonicalWaveId`, and the Operator Operations `createCanonicalDemoWave`, `deleteWave` and `resetLimit`. `claimTask` delivers its listed entries in the same Operation, after the `task.claimed` (Requirement 9.6). Internal post/edit accept an optional `idempotencyKey` (Requirement 26). `createDemoWave` takes the caller's Visitor_Session and records it as the Demo_Wave's Owner; wave-agents' browser-facing "Run the demo" Operation calls it with the visitor's session (glossary; Requirement 22.9).

**What bounds the callers of Internal_Operations.** Internal_Operations are reachable only by server-side code that holds credentials (Requirement 3.9): wave-agents' MCP endpoint (its own API-key auth, plus `Global_Agent_Write_Limit` on accepted non-demo agent writes and `Global_Demo_Write_Limit` on accepted joins, leaves, posts, edits, claims, releases, completions and deliveries in Demo_Waves), Wave_Core's own scheduled jobs (self-bounded), the scripted demo path (wrapped by the public "Run the demo" Operation, which is per-visitor and globally demo-capped), and the Operator. The per-wave event and byte caps bound each fold to ≤ 1 MiB, and the usage-limit disable threshold (Cost budget) is the deployment-wide backstop. Because the accepted-only caps `check` before the fold, a flood of internal writes that would be *rejected by `decide`* (for example malformed input from a credentialed caller) still folds each time without consuming the cap; this residual is bounded only by the per-wave fold size and the disable threshold, and is accepted because internal access requires credentials.

`deleteWave(waveId)` removes everything for one wave — its events, its `waves` row, its `idempotencyKeys` rows and any scheduled expiry checks — and subtracts the wave's bytes from the non-demo byte total. When the wave is the Canonical_Demo_Wave it also clears `globals.canonicalWaveId`. It uses the resumable, `deleting`-flagged delete described under Scheduled jobs. It is the Operator's tool for Requirement 23.4 (non-demo waves are kept until the Operator deletes them).

`resetLimit(name, key?)` is an Operator Operation that calls `rateLimiter.reset(ctx, name, { key })` (confirmed in the rate-limiter README, 2026-12-05) to clear a named visitor or global limit — for example to un-stick the public demo if one session or the global write cap is exhausted during judging (Requirement 22.13).

`createCanonicalDemoWave()` is the Operator Operation that creates the Canonical_Demo_Wave (Requirement 3.6, 24.9). It appends `wave.created` with the title "Launch brief", the Demo flag false and the current Rules_Version, inserts a `waves` row with no `owner`, and records the Wave_Id in the `globals` row as `canonicalWaveId`. If `canonicalWaveId` already names a stored wave, it returns that Wave_Id and appends nothing, so only one Canonical_Demo_Wave exists; to re-seed, the Operator first removes the old one with `deleteWave`. The Operator then fills the wave with the Reference_Scene through the ordinary Internal_Operations (join, post, claim, deliver, edit), using wave-agents' fixture. The creation and the fill are subject to the non-demo caps like any other non-demo writes (Requirement 22.5, 22.7, 22.8). Because the row has no `owner`, every Appending Public_Operation on the wave returns `not_owner` at check-order step 4 (Requirement 24.10), `getOwnership` returns false, and `listMyWaves` never lists it. Anyone can still open it read-only with `openWave` (Requirement 4.7).

**How wave-agents and wave-ui learn its Wave_Id.** `getCanonicalWaveId` is a small internal query that returns `globals.canonicalWaveId`, or nothing before the Operator has created the wave. When a demo cap stops `createDemoWave`, wave-agents' "Run the demo" Operation calls `getCanonicalWaveId` and returns that Wave_Id to the browser as the read-only fallback. wave-ui opens the Wave_Id named in that Outcome, so it needs no configuration of its own. An environment variable was the alternative. The query was chosen because a re-seed then changes one stored value and needs no redeploy of the Convex functions or the Netlify site.

#### Queries and live loading

- **`openWave(waveId)`** is a one-shot load with **no** session argument: it returns the wave's events in seq order, read-only, for any caller (Requirement 4.7, 5.5). Because it takes only `waveId`, Convex serves repeated opens of the same wave (shared `?at=N` replay links) from the query cache, which costs no database I/O. If the wave's `waves` row is absent or has `deleting` set, it returns `not_found` (Requirement 5.6, 18.8, 23.3). It does **not** return an owner flag; ownership is a separate query (Requirement 3.7, 3.11). A wave is at most 1 MiB, well under the 16 MiB return-value limit, so a single load is normal; `openWave` pages by the `(waveId, seq)` index only when `eventCount` exceeds a page threshold (default 1,000 events), letting the Client_Log fill and render incrementally within Initial_Load_Time.
- **`getOwnership(waveId)`** is a small session-scoped query that returns whether the caller's session owns the wave. Splitting ownership out of `openWave` keeps `openWave` cacheable and session-free while the browser still learns whether to show edit controls. Requirement 3.11 defines this query; it returns false for a wave with no Owner, such as the Canonical_Demo_Wave.
- **`eventsSince(waveId, afterSeq)`** is the live subscription. It first reads the wave's `waves` row for `lastSeq` (and `deleting`), then returns a **bounded** index range `withIndex("by_wave_seq", q => q.eq("waveId", id).gt("seq", afterSeq))`. If `deleting` is set or the row is absent, it returns `not_found`. If `lastSeq - afterSeq` is greater than one page (the 1,000-event page threshold), it returns a `reload` signal instead of a range, telling the browser to re-run `openWave`; otherwise it returns at most one page of events past `afterSeq`. This caps each `eventsSince` run at one page of reads, so a far-behind cursor can never pull the whole log through the live path. The browser subscribes with `afterSeq` set to the highest contiguous seq it already holds and **advances `afterSeq`** as events arrive, re-subscribing; each advance is a new subscription whose first run reads only the events past the new cursor. The cost of meeting Requirement 18.4 (each Live_Update ≤ the new events' Serialized_Size + Max_Update_Overhead) is one query run per advance: without advancing, a fixed-`afterSeq` subscription would re-return a tail that grows past Max_Update_Overhead. Advancing trades that for one small, cache-missing query per batch. Reconnect after a drop re-subscribes from the last contiguous seq and receives everything appended while away, or a `reload` signal if it fell more than a page behind (Requirement 18.6).
- **`listMyWaves(sessionId)`** returns the session's wave summaries from the `waves` rows it owns, via the `by_owner_lastTs` index, newest last-event first, skipping rows with `deleting` set (Requirement 5.4).

The browser keeps the Client_Log from the `openWave` load plus `eventsSince` updates and computes replay, Agent_View and export locally (Requirement 18.7, 19.6).

#### Agent lookups for wave-agents

wave-agents needs to find a participant's claimed tasks, a task's linked entries, and entries that mention an agent (ADR 0004). With fold-in-mutation these are internal queries (`claimsOf`, `entriesForTask`, `mentionsOf`) that fold the wave and filter the Wave_State in memory: `fold` already materializes task claimers, `taskId` links and `mentions`, so no extra index is needed and no `mentions` index exists. The cost is one fold per lookup (≤ 1 MiB read, the same bound as a write). wave-agents calls these from its MCP endpoint, which is a Convex **action**; a query invoked from an action with `ctx.runQuery` routes through the same query-cache path as a client subscription (`ActionCallbacks::execute_query` → `run_query_at_ts` → `cache_manager.get` in the open-source backend, commit 270b2adbaf8f, 2026-11-25), so a repeated lookup on an unchanged wave is served from cache and costs no database I/O. These are listed among the Internal_Operations in Requirement 3.6.

#### Visitor sessions and ownership (D2)

Each browser profile holds one session token and Wave_Core maps it to a `sessions` row. The session that creates a wave, or that a Demo_Wave is created for, is the wave's Owner (Requirement 4.4). A token Wave_Core did not issue maps to no row and is treated as no session (Requirement 4.3).

`convex-helpers` provides the plumbing but not the issuance. Its `SessionProvider` generates the id **on the client** (`idGenerator` defaults to `crypto.randomUUID`, and `react/sessions.ts` at tag 0.1.135 makes no server call to mint it). A client-minted id can't satisfy Requirement 4.3, because any id the client invents would be accepted on first use. So Wave_Core issues the token itself through a custom flow (ADR 0012):

- **`ensureSession(token?)`** is a public mutation that takes the browser's stored token, if any:
  - With a token that matches a live `sessions` row, it refreshes `lastSeen` (at most once a day, below) and returns the same token.
  - With no token, or a token that matches no row (never issued, or swept), it inserts a `sessions` row with a server-generated token (`crypto.getRandomValues`, ≥128 bits, base32-encoded — above the 96-bit floor; the Convex runtime provides Web Crypto, confirmed 2026-12-05) and returns it. An unknown token is therefore treated as no session (Requirement 4.3) and quietly replaced by a new one rather than refused; the Outcome is always `{ sessionId }`, so wave-ui gets a usable session on every page load.
  wave-ui calls `ensureSession` on every page load, passing whatever it has in `localStorage`, and stores the returned token. The browser never generates the token.
- **Two tabs on a first visit.** The browser mints at most once by guarding on `localStorage`: a tab reads the stored token first and calls the issuing form only when none is stored, then writes the token back. A tab opened second reads the token the first tab stored (and a `storage` event lets an already-open tab adopt it), so both tabs share one token. If two tabs on a brand-new profile still race and each mints a token, both rows are valid sessions; the profile keeps whichever token `localStorage` holds last, and the other row is an orphan swept at end of life. The only visible effect of that rare race is that a wave created under the dropped token loses its edit control in this profile; viewing still works for anyone with the link.
- **A global issuance limit** (Rate Limiter, fixed window; see the Rate Limiter table for its value and period) caps newly minted sessions across the deployment, so session creation can't be used to run up storage. It is consumed only when a new token is minted, never on a refresh, so ordinary page reloads never count against it. When it is used up, `ensureSession` returns `rate_limited` with the seconds to wait, and the browser retries after that delay.
- **`lastSeen`** is refreshed by `ensureSession` only, and at most once per day (the mutation skips the patch when `lastSeen` is within a day), so routine page loads don't each cost a session write. No other Operation refreshes it.
- **A cron** (`sessionSweep`, daily) reads the `by_lastSeen` index in pages and deletes `sessions` rows whose `lastSeen` is older than **`Visitor_Session_Lifetime` plus one day**. The extra day means the once-a-day `lastSeen` refresh can never make a session expire sooner than the promised 60 days: a session last refreshed up to a day before its true last use is still kept for the full lifetime measured from that refresh. A visitor whose row is swept, or who clears site data, gets a fresh session on the next `ensureSession` and loses edit access to earlier waves (a known limit in the requirements). ADR 0012 is updated to match.

#### Scheduled jobs

- **Claim expiry** (Requirement 11), **scheduler-based, not a cron**. When a claim is appended, the claim mutation schedules an expiry check with `ctx.scheduler.runAfter(Claim_Idle_Timeout, …)` and records the returned `_scheduled_functions` id together with the claim's seq in an **`expiries` row keyed by `(waveId, taskId)`** (scheduling from a mutation is atomic with it, confirmed 2026-12-05). Keeping these in their own table rather than on the `waves` row means the hot per-wave row does not grow with claims, and the number of rows for a wave is bounded by the number of **tasks** in the wave (each task has at most one current claim), not the number of participants. The check is passed the `taskId` and that **claim seq**. When it runs it folds the wave and:
  - exits without rescheduling if the wave is gone or `deleting`, the wave is archived, the task's current claim is no longer the one with that claim seq (released, completed, expired or re-claimed), or the claimer is the Human_Participant (Requirement 11.3);
  - reschedules to `lastActorEventTs + Claim_Idle_Timeout` **only if** `lastActorEventTs + Claim_Idle_Timeout > now` — that is, only when the claimer has appended an event within the last Claim_Idle_Timeout (Requirement 11.2) — updating the stored id; when the inequality does not hold the claim is idle and the check proceeds to expire it rather than rescheduling;
  - otherwise appends `claim.expired` (actor `system`) and deletes the `expiries` row — unless appending would break the archive rule or a cap, in which case it keeps the claim and appends nothing (Requirement 11.4). The caps that apply are the wave's event and byte caps and, for a non-demo wave, the Non_Demo_Total. An expiry check is not one of the Operations that Global_Demo_Write_Limit counts (22.10), so it neither checks nor consumes that cap.

  `releaseTask`, `completeTask`, `leaveWave`, `archiveWave` and `deleteWave` cancel the stored scheduled id (`ctx.scheduler.cancel`) and delete the `expiries` row, so the chain ends promptly and leaves no orphan scheduled functions. The stored claim seq is a second guard if a cancel races a fire. The chain always terminates: the reschedule condition is a strict "idle deadline is still in the future", and on archive or wave deletion the check stops rescheduling.
- **Demo cleanup** (Requirement 23), resumable with a `deleting` flag. A cron (`demoCleanup`, every 30 minutes — so one failed tick still leaves the next within Cleanup_Tolerance of 1 hour) finds Demo_Waves older than `Demo_Wave_Lifetime` via the `by_demo_createdTs` index, and also resumes any wave already marked `deleting` (from an earlier tick or a `deleteWave`). It skips the Canonical_Demo_Wave (Requirement 23.5): that wave's `wave.created` has the Demo flag false, so its row has `demo: false` and the `by_demo_createdTs` range, which reads only `demo == true`, never returns it. Only an Operator `deleteWave` removes it. For each wave, in the first transaction it **reads the wave's `expiries` rows, cancels their scheduled ids, and sets the `waves` row's `deleting` flag** — one atomic step. Once `deleting` is set, `openWave`, `eventsSince` and every mutation treat the wave as `not_found` (Requirement 23.3, 18.8), so no new events or expiry checks can be added while deletion is in progress. It then deletes the wave's events in pages (and its `idempotencyKeys` and `expiries` rows), rescheduling itself when it nears the per-transaction write limits (the resumable pattern from the Convex docs), and **deletes the `waves` row last**. A tick that fails or is cut short leaves `deleting` set and resumes on the next run, still inside Cleanup_Tolerance for realistic demo sizes. `deleteWave` uses this same flagged, paged delete.
- **Non-demo total sweep** (`totalSweep`, every `Total_Sweep_Interval`, 30 minutes; Requirement 22.12). Recomputes the Non_Demo_Total from the `waves` rows and writes it to the `globals` row (see Data Models for why this is a soft cap).
- **Canonical_Demo_Wave.** The Operator creates it once with `createCanonicalDemoWave` and fills it with the Reference_Scene (see Internal_Operations); demo cleanup skips it (above). When the public "Run the demo" Operation cannot create a fresh Demo_Wave — the visitor's `Visitor_Demo_Limit`, the `Global_Demo_Limit`, or the `Global_Demo_Write_Limit` is used up — wave-agents opens this wave read-only with replay instead, so a judge always sees the scene. The trade-off, stated plainly: a visitor who hits the cap sees a fixed, pre-run recording (read-only, scrubable replay) rather than agents acting live; the behavior shown (blocked duplicate claim, correction, stale flag) is the same, but it is not a fresh run.

#### Reused component: Rate Limiter

`@convex-dev/rate-limiter`, mounted in `convex.config.ts`, registered in tests with its `register(t, "rateLimiter")` helper. `limit()` and `check()` both return `{ ok, retryAfter }` with **`retryAfter` in milliseconds**; Wave_Core converts it to the seconds Requirement 3.3 wants with `Math.ceil(retryAfter / 1000)`. We never pass `throws: true`, because a thrown limiter error would roll back the transaction and the consumption with it; instead we read `ok` and return a value. `check()` inspects a limit without consuming; `limit()` consumes; `reset()` clears a limit for a key (all confirmed in the rate-limiter README, 2026-12-05).

Limit definitions:

| Requirement limit | Component config | Key | Consumed |
|---|---|---|---|
| Visitor_Demo_Limit (3/min and 30/day) | two token-bucket limits | `sessionId` | every demo-create call |
| Visitor_Wave_Limit (10/hour) | token bucket | `sessionId` | every non-demo create call |
| Visitor_Write_Limit (60/min) | token bucket | `sessionId` | every Appending Public_Operation |
| Global_Demo_Limit (150/day) | fixed window, `period: 24h`, sharded | global (one key) | every demo-create call that passes the Global_Demo_Write_Limit check |
| Global_Wave_Limit (100/day) | fixed window, `period: 24h`, sharded | global | every non-demo create call |
| Global_Write_Limit (3,000/day) | fixed window, `period: 24h`, sharded | global | every Appending Public_Operation |
| Global_Agent_Write_Limit (3,000/day) | fixed window, `period: 24h`, sharded | global | **accepted** non-demo agent writes only (`check` pre-fold, `limit` on accept) |
| Global_Demo_Write_Limit (20,000/day) | fixed window, `period: 24h`, sharded | global | **accepted** Internal_Operations that join, leave, post, edit, claim, release, complete or deliver in a Demo_Wave (`check` pre-fold, `limit` on accept). `createDemoWave` only `check`s it, before consuming Global_Demo_Limit (22.10). Claim-expiry checks neither check nor consume it |
| Session_Issuance_Limit (1,000/hour) | fixed window, `period: 1h`, sharded | global | every **newly minted** session (not refreshes) |

Each 24-hour global cap is one `Cap_Window` (Requirement 22 glossary): a fixed window used up when the window has counted the cap. That is why up to about twice a cap can pass within a rolling 24 hours around a window boundary, which the requirements already call out. Sharding the global limits keeps them transactional under bursts (the component checks a random shard; it never exceeds the cap).

**Consume timing follows what each limit counts.** The requirements' "counts every call" limits (`Visitor_Write_Limit`, `Global_Write_Limit`, and the per-create limits) are consumed with `limit()` at check-order step 5, before the fold, so a call counts even when `decide` will reject it (22.3, 22.6). The "accepted only" limits — `Global_Agent_Write_Limit` (22.7) and `Global_Demo_Write_Limit` (22.10, counting joins, leaves, posts, edits, claims, releases, completions and deliveries in Demo_Waves) — are `check()`ed at step 5 (returning `limit_reached` if already used up, without folding) and `limit()`-consumed at step 8 only when `decide` accepts, so only accepted writes count. `createDemoWave` also `check()`s `Global_Demo_Write_Limit` but never consumes it. `Session_Issuance_Limit` is consumed only on the path that mints a new token. The Operator `resetLimit` Operation calls `reset()` on any of these keys.

**Can one session block the demo?** The round-2 review noted that one session can spend `Global_Write_Limit` (3,000/day) in about 50 minutes at `Visitor_Write_Limit` (60/min), and five sessions can spend `Global_Demo_Limit` (150/day) in about 10 minutes. Three things keep the demo visible under that: the Operator `resetLimit` Operation clears an exhausted cap in one call; the canonical "Launch brief" wave is served read-only when demo creation is capped, so judges still see the scene; and the caps count per `Cap_Window`, so they refill. This is a deliberate trade: the caps exist to bound spend through judging (Requirement 22), and the fallback keeps the scene viewable rather than raising the caps high enough to remove the bound.

## Data Models

### Stored tables (Convex schema)

Only `events` is the source of truth. `waves` is the per-wave row (part derived, part bookkeeping), `sessions` is session bookkeeping, `idempotencyKeys` and `expiries` are per-wave side tables, and `globals` is one soft-cap counter.

```mermaid
erDiagram
  waves ||--o{ events : "has (by waveId, seq)"
  waves ||--o{ idempotencyKeys : "has (by waveId, actor, key)"
  waves ||--o{ expiries : "has (by waveId, taskId)"
  sessions |o--o{ waves : "owns"
```

#### `events` — the log (source of truth)

| Field | Type | Notes |
|---|---|---|
| `waveId` | `string` | the wave's public Wave_Id |
| `seq` | `number` | 1..n, gap-free per wave (Requirement 1.3, 1.4) |
| `ts` | `number` | ms since epoch, monotonic non-decreasing (1.6, 1.7) |
| `actor` | `string` | Participant_Id, or `system` for `claim.expired` only (1.8, 1.9) |
| `type` | `EventType` | one of the 13 types |
| `payload` | per-type object | validated by a `zodToConvex` validator per type; `entry.posted` and `entry.edited` payloads carry an optional `idempotencyKey` |

The `wave.created` payload also carries a **`rulesVersion`** integer (see "Rules versioning" below).

**Index:** `by_wave_seq` on `["waveId", "seq"]` — the only index this table needs. It serves the ordered one-shot load, the `eventsSince` live range, the per-wave seq lookup and the paginated deletes. No redundant index (each index is priced as another copy of the table; confirmed 2026-12-05). The Log_Serializer writes exactly `waveId, seq, ts, actor, type, payload` and drops Convex's `_id`/`_creationTime` (Requirement 19.2, 19.4).

Entry_Id is derived from the seq of the entry's `entry.posted` event (`e<seq>`), so two waves that run the same Operations get equal Entry_Ids (Requirement 7.2; this is what makes the 3.10 and 24.8 equalities hold).

#### `idempotencyKeys` — the keyed-retry index

| Field | Type | Notes |
|---|---|---|
| `waveId` | `string` | |
| `actor` | `string` | Participant_Id of the keyed post/edit's Actor |
| `key` | `string` | the Idempotency_Key |
| `outcome` | object | the first accepted call's full Outcome (Entry_Id, revision, seq) |

**Index:** `by_wave_actor_key` on `["waveId", "actor", "key"]`.

A keyed internal post/edit records a row here **for every accepted call**, including a same-text edit that appends no event (Requirement 8.4). That is why idempotency cannot live only in the log: a same-text edit is accepted but writes no `entry.edited`, so there is no event to carry its key, yet Requirement 26.3 and 26.7 still require a later retry of that key to return the earlier Outcome for the life of the wave. The row is the O(1) lookup at check-order step 2, read before any fold or limit (Requirement 26.3, 26.4, 26.6). When the call *does* append an event, the key is **also** written into that event's payload, so the audit trail in the log shows which key produced the entry; the `idempotencyKeys` row is the authority for the retry answer. A rejected keyed call writes no row and no event, so a later call with the same key is new (Requirement 26.5). Rows are matched only within the same `(waveId, actor)` (26.6), kept for the life of the wave (26.7), and deleted with the wave (`deleteWave` and demo cleanup remove them).

#### `waves` — the per-wave row (part derived, part bookkeeping)

| Field | Type | Derived? | Notes |
|---|---|---|---|
| `waveId` | `string` | — | indexed `by_waveId` |
| `owner` | `Id<"sessions">`, optional | **no** | ownership (Requirement 4.4, 4.5); the log carries no owner. Absent only on the Canonical_Demo_Wave, which has no Owner, so every owner check on it fails with `not_owner` (24.10) |
| `createdTs` | `number` | **no** | for demo cleanup; the log's first `ts` need not equal creation time |
| `deleting` | `boolean` | **no** | set by cleanup / `deleteWave`; treated as `not_found` everywhere |
| `title` | `string` | yes | from `wave.created` |
| `demo` | `boolean` | yes | from `wave.created` |
| `archived` | `boolean` | yes | from `wave.archived` presence |
| `lastSeq` | `number` | yes | the seq counter; read and patched on each write to assign the next seq (ADR 0002 allows this counter) |
| `eventCount` | `number` | yes | = `lastSeq`; enforces `Max_Events_Per_Wave` (21.1) |
| `bytes` | `number` | yes | running Serialized_Size; enforces the byte caps (21.2, 21.3) |
| `lastTs` | `number` | yes | for the wave-list ordering |

**Indexes:** `by_waveId` (ownership check, open, cleanup lookup), `by_owner_lastTs` on `["owner", "lastTs"]` (the wave list, newest last-event first), `by_demo_createdTs` on `["demo", "createdTs"]` (demo cleanup). Every query above names the index it uses.

This row holds no entry text, participants, read sets or stale status. Those are read by folding the log. The **derived** fields marked above are a cache of `fold`, and a required property (Property 12) checks that `title`, `demo`, `archived`, `eventCount`, `bytes`, `lastSeq` and `lastTs` always equal what `fold` and the serializer compute from the wave's events (Requirement 2.5, 5.10). Property 12 does **not** cover `owner`, `createdTs` or `deleting`: the log does not record them, so there is nothing in `fold` to check them against; they are bookkeeping the backend owns. The Human_Participant, entries, revisions, claims, reads and stale flags all come from `fold`, so there is nothing else to keep in sync by hand. Pending claim expiries are no longer stored here; they live in the `expiries` table.

#### `expiries` — pending claim-expiry checks

| Field | Type | Notes |
|---|---|---|
| `waveId` | `string` | |
| `taskId` | `string` | at most one current claim per task |
| `claimSeq` | `number` | the seq of the `task.claimed` this check guards |
| `scheduledId` | `Id<"_scheduled_functions">` | the scheduled check to cancel on release/complete/leave/archive/delete |

**Index:** `by_wave_task` on `["waveId", "taskId"]`. The number of rows for a wave is bounded by the number of **tasks** in the wave, not the number of participants. Keeping these off the `waves` row stops that hot row from growing with claims.

#### `sessions` — Visitor_Session

| Field | Type | Notes |
|---|---|---|
| `token` | `string` | ≥128-bit random, issued by `ensureSession`; indexed `by_token` |
| `createdTs` | `number` | |
| `lastSeen` | `number` | refreshed at most once per day |

**Indexes:** `by_token` on `["token"]` (session resolution) and `by_lastSeen` on `["lastSeen"]` (the daily `sessionSweep` reads rows older than its cutoff through it, in pages).

A request with a `token` that matches no row is treated as no session (Requirement 4.3). A row untouched for longer than `Visitor_Session_Lifetime` is swept by the `sessionSweep` cron and then also treated as absent (Requirement 4.2).

#### `globals` — the Non_Demo_Total (soft cap) and the canonical Wave_Id

One row, `{ nonDemoTotalBytes, canonicalWaveId? }`. `nonDemoTotalBytes` is the Non_Demo_Total checked against `Max_Non_Demo_Total_Bytes` (Requirement 22.8). `canonicalWaveId` names the Canonical_Demo_Wave; only `createCanonicalDemoWave` sets it and only `deleteWave` clears it, and `getCanonicalWaveId` reads it.

**Choice: a soft cap, recomputed by a cron.** A strict cap would make every non-demo write read-and-write one shared counter, so under Convex's optimistic concurrency every non-demo write across the whole deployment would conflict with every other and retry (up to the 4 OCC retries). That is a deployment-wide hotspot for a bound that only guards abuse. Instead, non-demo writes **read** `nonDemoTotalBytes` (a read, which does not conflict with other reads and is cache-friendly) and reject with `limit_reached` when it is already at or over the cap; the `totalSweep` cron (every `Total_Sweep_Interval`) and `deleteWave` are the only writers of `nonDemoTotalBytes`. The trade is that the total lags by up to one `Total_Sweep_Interval`, so the true total can overshoot the cap by at most the non-demo growth in that interval before new non-demo writes are refused. Because `Max_Non_Demo_Total_Bytes` is a safety ceiling, not an exact accounting figure, this is acceptable; Requirements 22.8 and 22.12 and the requirements' Known limits state the approximation. `createDemoWave` and demo writes ignore this counter (demos are capped per-wave and swept).

**Alternative considered: a sharded byte budget.** Keep N rows, each holding a share of `Max_Non_Demo_Total_Bytes`; each non-demo write decrements a random shard by the event's bytes and rejects with `limit_reached` when the chosen shard would go negative, and `deleteWave` credits a shard back (the pattern the Rate Limiter uses for its sharded windows). This spreads the write hotspot across shards, so it avoids the single-row conflict and tracks the total exactly (no cron lag). Two reasons the soft cap wins here: a random-shard decrement can reject a write while budget remains on other shards (an unlucky shard empties first), so it produces **false** `limit_reached` results, which "prefer quality / honest numbers" argues against; and it is still an approximation of the exact 22.8 check (bytes are variable and the rejection is per-shard), so it would need the same approximation wording that 22.8 now has. The soft cap's only error is a bounded overshoot, never a false refusal while budget remains, so it is the more honest behavior for a ceiling that only guards abuse.

### Rules versioning

`fold` validates each past event against the current acceptance rules and `LIMITS` (Requirement 2.12). That means tightening a rule or lowering a limit would make an **already-stored** wave raise a Log_Error on its next fold, even though the wave was legal when written — a wave that holds a 7,000-character entry would start failing if `Max_Entry_Chars` were lowered to 5,000. Two defenses, both adopted:

- **A `rulesVersion` integer in the `wave.created` payload.** `fold` and `decide` read it from event #1 and validate the whole wave under the rule set and limits of that version. `@ghostwave/shared` keeps the frozen rule sets by version (`RULES[version]`), and the current `CURRENT_RULES_VERSION` stamps new waves. A wave is therefore always folded under the rules it was created with, so old waves keep folding cleanly after a rule change.
- **A loosen-only discipline once production holds data.** Within a version, limits may only be relaxed, never tightened, and rules may only be made more permissive; any tightening gets a new `rulesVersion` that applies to new waves only. This is an operational rule recorded here and enforced by the regression test below.

A **regression test** folds a committed set of logs captured from earlier builds (a `fixtures/logs/` directory of exported JSON Lines, one per build/version) and asserts each folds without a Log_Error under the current code. Adding a log to that directory before each release makes an accidental tightening fail the build.

### Wave_Id and randomness

`createWave`, `createDemoWave` and `createCanonicalDemoWave` generate the Wave_Id with `crypto.getRandomValues`, base32-encoded, ≥128 bits — above the 96-bit floor (Requirement 4.8). `fold` uses no randomness or clock (Requirement 2.1); only the write path reads the server clock, for `ts`, and the Convex runtime freezes `Date.now()` for the duration of a function call, so one Operation stamps one consistent time (confirmed 2026-12-05).

### Serialized_Size accounting

`serializedSize(event)` in the shared package is the authoritative byte measure (the Log_Serializer's UTF-8 line length). The backend adds each new event's `serializedSize` to `waves.bytes` in the same transaction, so the byte caps are enforced from the row without a second pass (Requirement 21). Property 12 checks `waves.bytes` equals the serializer's total over the log.

## Property-based testing applicability

`wave-core` is a strong fit for property-based testing. `fold`, `apply`, `decide`, `replay`, `agentView`, `serializeLog`, `parseLog` and `mergeClientLog` are pure functions over structured inputs with universal properties: a round trip (serialize/parse), prefix invariants (replay equals fold of a prefix), set membership (ghosts versus Read_Set), idempotence (repeat Delivery, keyed retry, re-join), a single-winner invariant (claims), and a derived-row relation (the derived fields of the `waves` row equal `fold`). The requirements mark **28** acceptance criteria "(property)" and require them all as tests (Requirement 25). PBT applies, so the Correctness Properties section below is included.

Parts that are **not** property tests, covered by other strategies in the Testing Strategy: the live-update latency and load-time limits (measured integration checks), the concurrency criteria 1.11 and 9.10 (Dev-deployment integration), claim-expiry and demo-cleanup timing (fake-timer example tests), and the Reference_Scene including its two-wave equality 24.8 (one example test, Requirement 25.6).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The requirements mark 28 acceptance criteria "(property)"; each is covered by exactly one property below, assigned to exactly one test layer in the Testing Strategy. The remaining properties validate closely related clauses that are not marked but are naturally universal. Each property is checked by one property-based test (fast-check, ≥100 cases), tagged `Feature: wave-core, Property N: <title>`.

### Property 1: Gap-free sequence numbers

*For all* sets of Operations on one wave and every serial order of them, the wave's events have seq values exactly 1 to n with no gaps and no duplicates.

**Validates: Requirements 1.3, 1.4**

### Property 2: Atomic operations get consecutive seqs

*For all* Operation sequences, the events appended by a single Operation have consecutive seq values.

**Validates: Requirements 1.5**

### Property 3: Timestamps never decrease

*For all* Valid_Logs, each event's `ts` is greater than or equal to the `ts` of the event before it.

**Validates: Requirements 1.6, 1.7**

### Property 4: Fold is pure and non-mutating

*For all* Valid_Logs, `fold` returns a value without mutating the events passed to it and without reading the clock, randomness, the network or stored data (checked by freezing those sources and by deep-equality of the input before and after).

**Validates: Requirements 2.1, 2.2**

### Property 5: Fold is deterministic

*For all* pairs of deep-equal Valid_Logs, two calls of `fold` return deep-equal Wave_States.

**Validates: Requirements 2.3**

### Property 6: Fold is Apply folded over the prefix

*For all* Valid_Logs E and every N from 1 to the length of E, `fold` of the first N events equals `apply` of event N to `fold` of the first N − 1 events, with `fold` of zero events equal to the Empty_State.

**Validates: Requirements 2.4**

### Property 7: Invalid logs raise a located Log_Error

*For all* event lists produced by the invalid-log generator (bad numbering, mixed `waveId`, a decreasing `ts`, or an event that breaks an acceptance rule or the event cap), `fold` raises a Log_Error naming the seq of the first offending event and, for a rule break, the rule.

**Validates: Requirements 2.11, 2.12**

### Property 8: Produced logs are always valid

*For all* Operation sequences, `fold` of the Event_Log that Wave_Core produced raises no Log_Error.

**Validates: Requirements 2.13**

### Property 9: `system` actor iff `claim.expired`

*For all* Valid_Logs, an event has actor `system` if and only if its type is `claim.expired`.

**Validates: Requirements 1.8, 1.9**

### Property 10: Rejected operations change nothing

*For all* Operation sequences, each rejected Operation returns one Error_Code and leaves the Event_Log unchanged.

**Validates: Requirements 3.1, 3.2, 3.4**

### Property 11: The write path is deterministic across waves

*For all* Operation sequences applied to two new waves, Wave_Core returns equal Outcomes and appends events that are equal apart from `waveId` and `ts`.

**Validates: Requirements 3.10, 7.2**

### Property 12: The per-wave row equals fold

*For all* Operation sequences, the `waves` row's `title`, `demo`, `archived`, `eventCount`, `lastSeq`, `lastTs` and `bytes` equal the title, Demo flag, archived status, event count, last seq, last `ts` and Serialized_Size computed from the wave's events, and the row stores no entry text, participant, read-set or stale status.

**Validates: Requirements 2.5, 5.10**

### Property 13: Only the owner may change a wave

*For all* Appending Public_Operations and sessions, Wave_Core appends an event only when the session owns the wave, and otherwise returns `not_owner` and appends nothing.

**Validates: Requirements 4.5, 4.6**

### Property 14: An archived wave is frozen

*For all* Operation sequences applied after a wave is archived, every Appending Operation is rejected with `wave_archived` and appends nothing, except that archiving an already-archived wave returns success and appends nothing (Requirement 5.8) and a keyed internal retry returns its stored Outcome and appends nothing (Requirement 26.4).

**Validates: Requirements 5.9**

### Property 15: Participant names are unique

*For all* Valid_Logs, no two participants in a wave have names that are equal ignoring case.

**Validates: Requirements 6.3**

### Property 16: Re-joining is idempotent

*For all* Operation sequences, a join Operation whose Participant_Id is already an active participant returns success, appends no event and leaves the participant set unchanged.

**Validates: Requirements 6.5**

### Property 17: Leaving releases every claim

*For all* Valid_Logs, immediately after an Agent_Participant leaves, that agent holds no claim, and a `claim.released` precedes the `participant.left` for each task it held.

**Validates: Requirements 6.8**

### Property 18: Operations require an active participant

*For all* Operation sequences, an Operation other than a join that acts as a participant who is not active is rejected with `not_in_wave` and appends nothing.

**Validates: Requirements 6.10**

### Property 19: A held task defaults the entry's taskId

*For all* Operation sequences, when an Agent_Participant holding a Current_Task posts a finding, draft or message with no `taskId`, the appended entry's `taskId` is the Current_Task.

**Validates: Requirements 7.7**

### Property 20: An agent may edit only its own entries

*For all* Operation sequences, an edit by an Agent_Participant of an entry it did not post is rejected with `not_allowed`, and the Human_Participant may edit any entry.

**Validates: Requirements 8.2, 8.3**

### Property 21: Same-text edits are no-ops

*For all* Operation sequences, an edit Operation whose text equals the entry's current revision text returns the current revision number and appends no event, whichever revision the edit names.

**Validates: Requirements 8.4**

### Property 22: Stale edits conflict

*For all* Operation sequences, an edit Operation that names a revision other than the current one and whose text differs from the current text is rejected with `edit_conflict` and the current revision number, and appends nothing.

**Validates: Requirements 8.5**

### Property 23: Edits change only text and Based_On

*For all* Valid_Logs, an entry's kind, Author, `taskId`, `mentions` and `refs` are the same at every revision; only text and Based_On differ.

**Validates: Requirements 8.7**

### Property 24: Revisions are immutable once written

*For all* Valid_Logs E and event numbers N ≤ M, every revision present in Replay of E at N appears with the same text in Replay of E at M.

**Validates: Requirements 8.8**

### Property 25: Exactly one claim wins

*For all* sets of claims by distinct participants on one open task and every serial order of them, the Event_Log contains exactly one `task.claimed` for the task, by the first claim in that order, and one `claim.rejected` naming that claimer for each other claim.

**Validates: Requirements 9.2, 9.8, 9.9**

### Property 26: A lost claim is a result, not an error

*For all* Operation sequences, a claim that loses returns a Claim_Result `{ ok: false, reason, by }` with no Error_Code, and records a `claim.rejected`.

**Validates: Requirements 9.4**

### Property 27: Claiming a held-by-self task is idempotent

*For all* Operation sequences, a claim Operation by a participant on a task it already holds returns `{ ok: true }` and appends no `task.claimed`.

**Validates: Requirements 9.5**

### Property 28: Delivery records reads in request order, once

*For all* Operation sequences, the `entry.read` events a Delivery Operation appends appear in the order the entries were requested, with each entry recorded once even if listed more than once.

**Validates: Requirements 12.2, 12.3**

### Property 29: Repeating a delivery adds nothing

*For all* Operation sequences, a Delivery Operation that repeats the same entries with no edit to them in between appends no events.

**Validates: Requirements 12.4**

### Property 30: A delivery unions the read set

*For all* Valid_Logs and Deliveries, the agent's Read_Set after a Delivery equals its Read_Set before plus the returned revisions, and posting or editing adds the written revision to the author agent's Read_Set.

**Validates: Requirements 12.5, 12.8**

### Property 31: Based_On pairs are always in the author's Read_Set

*For all* Valid_Logs, each Based_On pair of a revision written by an Agent_Participant is in that agent's Read_Set at the seq before the revision's event, and the Human_Participant's Based_On is always empty.

**Validates: Requirements 13.7, 13.10**

### Property 32: Default Based_On matches the rule

*For all* Operation sequences, each Based_On that Wave_Core filled in by default equals the list computed from the agent's reads since its current claim (or since its latest join when it holds no claim), one pair per entry at the highest revision those reads name, excluding the entry being edited.

**Validates: Requirements 13.1, 13.2, 13.3, 13.11**

### Property 33: Stale is exactly a superseded Based_On

*For all* Valid_Logs and event numbers N, `fold` marks a revision stale at N exactly when a pair in its Based_On names a revision that is superseded at N; an entry whose current revision's Based_On names only current revisions has no Stale_Flag.

**Validates: Requirements 14.1, 14.2, 14.4**

### Property 34: Each Stale_Reason points at the read behind it

*For all* Valid_Logs, each Stale_Reason gives the changed entry's Entry_Id, the revision built on, the changed entry's current revision, the participant who built on the old revision, and the seq of that participant's Read_Event for the old revision.

**Validates: Requirements 14.3**

### Property 35: Reviewed state tracks the shown revisions

*For all* Valid_Logs, a Stale_Flag is reviewed exactly when the latest `flag.reviewed` for that revision of the entry records every Stale_Reason's changed entry at its current revision; a later revision of any changed entry returns the flag to not reviewed, and a reviewed flag stays stale and present in the Wave_State.

**Validates: Requirements 15.3, 15.4, 15.5**

### Property 36: Replay depends only on the prefix

*For all* Valid_Logs E and F that share their first N events, Replay of E at N equals Replay of F at N.

**Validates: Requirements 16.4**

### Property 37: Replay at the end equals the live fold

*For all* Valid_Logs E with n events, Replay of E at n equals `fold` of E.

**Validates: Requirements 16.1, 16.5**

### Property 38: Ghosts are exactly the unread revisions

*For all* Valid_Logs, Agent_Participants A and event numbers N, Agent_View marks a revision as not a ghost exactly when it is in Read_Set(A, N), gives each such revision the seq of its Read_Event, and removes no entry or revision.

**Validates: Requirements 17.1, 17.2, 17.4**

### Property 39: Agent_View depends only on the prefix

*For all* Valid_Logs E and F that share their first N events and any Agent_Participant A, Agent_View of E for A at N equals Agent_View of F for A at N.

**Validates: Requirements 17.5**

### Property 40: Reads never un-happen

*For all* Valid_Logs and event numbers N ≤ M, a revision that is not a ghost in the Agent_View for A at N is not a ghost in the Agent_View for A at M.

**Validates: Requirements 17.6**

### Property 41: Client_Log holds the longest gap-free prefix

*For all* batches of a wave's events received by the Client_Log in any order and with duplicates, the Client_Log holds exactly events 1 to k, where k is the largest seq for which events 1 to k have all arrived.

**Validates: Requirements 18.5**

### Property 42: The serializer is deterministic

*For all* pairs of deep-equal event lists, the Log_Serializer produces identical text (one line per event in seq order, exactly the six fields with `ts` as a number, UTF-8, every line ended by a line feed).

**Validates: Requirements 19.1, 19.2, 19.3, 19.4, 19.5**

### Property 43: Serialize then parse is identity

*For all* Valid_Logs E, parsing the Log_Serializer's output for E returns events deep-equal to E.

**Validates: Requirements 20.1, 20.6**

### Property 44: The round trip preserves fold

*For all* Valid_Logs E, `fold` of the parsed, re-serialized events equals `fold` of E.

**Validates: Requirements 20.7**

### Property 45: The round trip preserves the text

*For all* Valid_Logs E, serializing the parsed events produces text equal to the Log_Serializer's output for E.

**Validates: Requirements 20.8**

### Property 46: Waves stay within their caps

*For all* Operation sequences, every wave holds at most `Max_Events_Per_Wave` events and at most its byte cap (`Max_Demo_Wave_Bytes` for a Demo_Wave, else `Max_Wave_Bytes`), and an Operation that would exceed either is rejected with `wave_full`.

**Validates: Requirements 21.1, 21.2, 21.3, 21.4**

### Property 47: A keyed retry appends nothing

*For all* Operation sequences, a post or edit that carries an Idempotency_Key the same Actor already used in an earlier accepted post or edit in the same wave appends no event and returns the earlier Operation's Outcome, even when the arguments differ.

**Validates: Requirements 26.3, 26.8**

## Error Handling

### One result channel for domain outcomes, throws only for faults

A rejected Operation returns an `Outcome` whose shape is `{ error: ErrorCode, message, ...extra }`. It does **not** throw. Returning a value lets the transaction commit, which keeps the Rate Limiter's consumption (so a rejected Appending Public_Operation still counts, Requirement 22.3, 22.6) while appending no event and patching nothing, so the Event_Log and the `waves` row are unchanged (Requirement 3.1, 3.4; Property 10). `extra` carries the data each code promises: the current revision for `edit_conflict`, the current Stale_Flag for `flag_changed`, the seconds until retry for `rate_limited` (from `Math.ceil(retryAfter / 1000)`), and the `by` claimer is part of the (non-error) Claim_Result.

The backend *throws* only for an infrastructure fault — chiefly a Convex write conflict — which Convex retries automatically. Callers read `outcome.error` for domain failures; they never have to catch a `ConvexError` for one.

A lost claim is neither a throw nor an error: `claimTask` returns `{ ok: false, reason, by }` (reason `already_claimed` or `already_completed`) and still appends `claim.rejected` (Requirement 9.2–9.4, Property 26). The `already_*` reasons are therefore **not** rejection Error_Codes and are not in `decide`'s rejection chain; they are the result of an *accepted* claim. Because that accepted claim still appends a `claim.rejected` event, it is still subject to the wave-level gates: a claim on a task in an archived wave is rejected with `wave_archived`, and one that has no room for the `claim.rejected` event is rejected with `wave_full` (the gates run before the claim rule produces its event). This is the one place the design separates "rejected Operation" (an Error_Code, nothing appended) from "accepted Operation with a negative result" (a Claim_Result, an event appended), matching D7.

### Error codes

The Error_Codes split by where they are decided:

- **Pre-fold wrapper steps** (not in `decide`): wave-level `not_found` (the `waves` row is absent or `deleting`, check-order step 3) and `not_owner` (the session is not `waves.owner`, or the row has no `owner` as on the Canonical_Demo_Wave, step 4). Ownership is a wrapper check, **not** a `decide` rule, because no event records the owner — it lives in the `waves` row — so `decide`, which sees only the folded log, cannot decide it.
- **Limits** (steps 5/8): `rate_limited` (visitor limits, with the seconds to wait) and `limit_reached` (global caps and the non-demo byte total).
- **`decide` rules** (step 7, against the folded Wave_State): `wave_archived`, `too_many_participants`, `not_in_wave`, entry-level `not_found` (the entry the Operation acts on doesn't exist, Requirements 3.3 and 12.6), `invalid_input` (field named), `not_allowed`, `not_a_task`, `not_claimed`, `not_claimer`, `task_completed`, `edit_conflict`, `not_stale`, `flag_changed`, `wave_full`. `decide` does **not** emit `not_owner`, `rate_limited` or `limit_reached`, and it emits `not_found` only for a missing entry, because the wave-level check runs before the fold. `already_*` are Claim_Result reasons, not codes.

The fixed check order (in Architecture) means the first failing step decides the code. Two cases the review asked to pin down:

- **A non-owner posts to an archived wave** → `not_owner`. The owner check (step 4) runs before the fold and the archive gate, so a non-owner never learns the wave's archived state.
- **A left agent posts to an archived wave** (an internal Operation, which has no owner gate) → `wave_archived`. The archive gate is the first `decide` rule (step 7), ahead of the `not_in_wave` participant check, so the frozen-wave answer takes precedence over the left-participant answer.

### Validation at the trust boundary

Three layers, outermost first:

1. **Convex argument validators** (`convex-helpers` custom functions over Convex validators) check only **loose transport types** — that a field is a string, a number, an array — not lengths or formats. Keeping them loose is deliberate: a malformed Appending Public_Operation must still reach check-order step 5 and consume its limit, so that it counts against the visitor and global write caps (Requirement 22.3) before being rejected. If a length check lived in the arg validator it would throw and roll back the consumption, letting a flood of malformed calls escape the caps.
2. **The shared `decide` function** does **all** length, format and domain checks against the folded Wave_State and returns `invalid_input` naming the field (Requirement 3.2, 3.3), including every length against `LIMITS`, the `idempotencyKey` length (Requirement 26.2), Participant_Id format, link counts and uniqueness, kind, whitespace-only text, Based_On membership, task state, active participant and revision currency. The same code runs inside `isValidLog`, so a log Wave_Core produced always folds (Property 8).
3. **The Convex transaction** gives the stateful guarantees: the serializable read-then-append makes single-winner claims and gap-free seq hold under concurrency (Properties 1, 25), with no application lock.

Untrusted text (entry text, titles, names, roles) is stored as data and never interpolated into a query; Convex's document API is parameterized by construction. Text length counts UTF-16 code units, matching the requirements' Limits note.

### Degraded and boundary conditions

- **Write conflict under load:** Convex retries the mutation; seq and claims stay correct (Properties 1, 25). No special handling.
- **Scheduler can't append `claim.expired`** (archived wave or a cap reached): the check keeps the claim and appends nothing (Requirement 11.4); the chain ends on archive or deletion.
- **Wave deleted while open:** `openWave`/`eventsSince` return `not_found` as soon as the `waves` row's `deleting` flag is set (before any event is deleted), and the Client_Log reports it (Requirement 18.8, 23.3).
- **Cleanup partial failure:** deletion sets `deleting` and cancels scheduled checks in the first transaction, then paginates event (and `idempotencyKeys`/`expiries`) deletes and deletes the `waves` row last; a failed tick leaves `deleting` set and resumes on the next 30-minute tick, inside Cleanup_Tolerance for realistic sizes.
- **Soft byte total lag:** the true non-demo total can overshoot `Max_Non_Demo_Total_Bytes` by at most one `Total_Sweep_Interval` of non-demo growth before new non-demo writes get `limit_reached`.
- **Byte/event cap reached:** further appends get `wave_full`; the wave stays readable and exportable.

## Testing Strategy

### Two property layers, each property in exactly one

1. **Pure property tests (`@ghostwave/shared`).** fast-check + Vitest over `fold`, `apply`, `replay`, `agentView`, `serializeLog`, `parseLog` and `mergeClientLog`, with no Convex. They own the log-shaped properties: **3, 4, 5, 6, 7, 9, 15, 17, 23, 24, 31, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45**. Their Valid_Logs come from the shared generator below.
2. **Backend property tests (`convex/`).** `convex-test` gives an in-memory Convex backend; fast-check drives Operation sequences through the real mutations and queries, with the Rate Limiter component registered via its `register(t, "rateLimiter")` helper. They own the write-path and derived-row properties, which describe Operation outcomes rather than `fold` alone: **1, 2, 8, 10, 11, 12, 13, 14, 16, 18, 19, 20, 21, 22, 25, 26, 27, 28, 29, 30, 32, 46, 47**. Properties 1, 2 and 8 are here because they are about what Wave_Core produces (seq assignment, and that produced logs fold cleanly); **Property 19** is here (moved from the pure layer in round 2) because it is about what a post Operation does, not about `fold`; Properties 16, 21, 22, 27, 28 and 29 are here and are phrased over Operation sequences for the same reason.

Every property number 1–47 appears in exactly one of those two lists. A meta-test asserts that each number has one tagged test, so a dropped or duplicated property fails the build.

### The oracle is independent of the code under test

The round-1 design made the production `fold`/`decide` double as the test model. Round 2 corrects that: a test that checks `fold` against `fold` is tautological. So the expected value in every **rule** property — the claim, stale, Agent_View, edit, Based_On and idempotency properties (13, 20, 21, 22, 23, 24, 25, 26, 27, 30, 31, 32, 33, 34, 35, 38, 39, 40, 47) — is computed by **independent test-only code that reads the generated event stream directly**, never by calling the production `decide` or `fold`. For example:

- the stale properties recompute "stale at N" by scanning each revision's recorded Based_On against the later revisions in the event list;
- the Agent_View properties recompute Read_Set(A, N) by collecting the agent's `entry.read`/authored revisions from the events up to N;
- the single-winner claim property recounts `task.claimed`/`claim.rejected` directly from the events;
- the idempotency property remembers, in test code, the first Outcome it saw for each `(actor, key)` and asserts the retry returns it.

This independent reference is the "model" in the model-based sense (the simple, obviously-correct implementation checked against the real one). Where a property genuinely *is* a property of `fold` itself (purity, determinism, the `apply`-fold relation, replay/round-trip identities — 3, 4, 5, 6, 36, 37, 42, 43, 44, 45), the test asserts an algebraic relation (two calls agree, a round trip is identity, a prefix matches), not a comparison against a second copy of the same logic, so there is nothing tautological to avoid.

### The two generators (in the shared package)

- **Valid_Log generator.** A pure generator that **picks random candidate commands and keeps the ones `decide` accepts**: starting from the Empty_State it draws a random Operation (create, join, leave, post, edit, claim, release, complete, deliver, review, archive, and a time-advance/expiry step), runs `decide`, and — if `decide` accepts — applies the returned events with `apply` to grow the log, discarding a rejected draw and drawing again. It yields a Valid_Log. Using `decide` to *filter inputs* is not tautological: `decide` decides which generated commands are legal, while the oracle above decides the expected *output*, and they are kept separate. The generator is pure (no Convex), so the pure layer consumes its logs directly as the `Valid_Log` arbitrary.
- **Invalid-log generator.** Takes a Valid_Log and applies one defect — renumber a seq, change one event's `waveId`, lower one `ts`, or splice in an event that breaks a named acceptance rule or the event cap — then records the expected first-offending seq and rule. Property 7 feeds `fold` these and checks the Log_Error's location and rule.

Both generators report input coverage with **`fc.statistics`**, tallying the count of each event type produced, so a run that never generates (say) `claim.expired` or `flag.reviewed` is visible rather than silently passing. CI prints the statistics and the review checks that every event type and the keyed same-text-edit case appear.

### The model-based backend generator

The backend properties that quantify over "Operation sequences" share one fast-check model-based generator built with `fc.commands` / `fc.asyncModelRun`. Each command is an Operation with generated arguments, and includes **keyed same-text edits** so Property 47's oracle covers the no-event accepted-retry case. Following fast-check's API, a command's `check(model)` is a **precondition only** and does not change the model; `run(model, real)` applies the Operation to the real Wave_Core (through `convex-test`) and asserts the Outcome and the resulting log against the independent reference model described above (not against a second call of the production `fold`/`decide`). The model advances using the test-only reference computation. The generated sequences include competing claims, edits, Deliveries, leaves, rejoins, a fake-timer expiry command, flag reviews and keyed retries (Requirement 25.3), and report event-type coverage with `fc.statistics`. This is the oracle for Property 11 (two waves agree) and Property 12 (the derived fields of the row equal `fold`).

### Concurrency and retries

Every write to one wave reads and extends that wave's log, so every write to the same wave conflicts with every other; Convex serializes them and retries a conflicting mutation up to **4** times (`UDF_EXECUTOR_OCC_MAX_RETRIES`, default 4 — up to 5 executions — 100 ms initial backoff; open-source backend `knobs.rs`, commit 270b2adbaf8f, 2026-11-25). Each retry re-executes the whole mutation, so it folds the wave again; the Cost budget counts that. The caller contract:

- **Claims are safe to retry** as-is: a repeat claim of a task the caller already holds returns `{ ok: true }` and appends nothing (Requirement 9.5, Property 27), so a retried claim never double-claims.
- **Posts and edits are safe to retry only with an Idempotency_Key.** Without a key, a retry after a lost response would append a second entry. So wave-agents and the scripted demo **always pass an `idempotencyKey`** on post and edit; the keyed retry returns the first Outcome and appends nothing (Requirement 26, Property 47). This is stated as the seam contract in "Interfaces the later specs build on".

### Example, edge, and timing tests

- **Error_Code edge cases** (5.3, 5.6, 6.2, 6.4, 6.7, 7.3–7.10, 8.6, 9.3, 9.7, 10.3–10.6, 12.6, 12.7, 13.5, 13.6, 13.8, 15.2, 15.7, 15.8, 16.2, 16.3, 17.7, 18.8, 20.2–20.5, 22.8, 23.3, 26.2) as example tests.
- **Claim expiry** (Requirement 11.1–11.3) and **demo cleanup** (Requirement 23) as example tests with `vi.useFakeTimers()`, `vi.advanceTimersByTime`, `t.finishInProgressScheduledFunctions()` and `t.finishAllScheduledFunctions(vi.runAllTimers)` (the convex-test fake-timer pattern, confirmed 2026-12-05), asserting that a stalled claim expires, an active claim does not, a human claim never expires, the expiry chain stops on archive and deletion, and a deleted demo's `waves` row and events are gone.
- **Demo caps and the Canonical_Demo_Wave** as example tests: `createDemoWave` returns `limit_reached` once Global_Demo_Write_Limit is used up, and a stalled claim in a Demo_Wave still expires then (22.10); `createCanonicalDemoWave` appends `wave.created` with the title "Launch brief" and the Demo flag false (24.9); every Appending Public_Operation on that wave returns `not_owner` (24.10); demo cleanup leaves it in place (23.5).
- **The Reference_Scene** (Requirement 24) as one example test, including the 15-event order (24.1), the `already_claimed` result (24.2), the Based_On and Stale_Flag (24.3–24.5), the Agent_View ghost marks (24.6), Reviewer's read (24.7), and the two-wave equality (24.8) — which is an **example** check (two scripted runs produce logs equal apart from `waveId` and `ts`), not a property; the general two-wave property is Property 11.

### Rules-version regression test

A test folds every log in `fixtures/logs/` — exported JSON Lines captured from earlier builds, one per `rulesVersion` and build — and asserts each folds without a Log_Error under the current `@ghostwave/shared`. Because `fold` dispatches on each wave's `rulesVersion`, a rule or limit change that would break an older wave fails this test. A log is added to the directory before each release.

### Dev-deployment integration tests

- **Concurrency** (Requirement 25.7): criteria 1.11 and 9.10 run against the **Dev** deployment only, and must create *real* contention — 20 separate `npx convex run` calls would serialize over the CLI and the network and never collide. So the test makes **one** `npx convex run` call to an internal **action** that starts the 20 Operations inside the deployment and awaits them together: `await Promise.all([...20 ctx.runMutation(internal...post/claim...)])` (equivalently, the action schedules 20 `ctx.scheduler.runAfter(0, …)` calls and then polls for completion). Because the 20 mutations run concurrently in the deployment against one wave, they actually conflict and exercise the OCC retry path. The action then asserts gap-free seqs 1..n (1.11) and exactly one `task.claimed` with 19 `claim.rejected` naming the winner (9.10). `npx convex run` targets the Dev deployment by default and can call internal functions (confirmed 2026-12-05). No secret enters the repo: the script authenticates with a Dev-scoped deploy key created by `npx convex deployment token create ci-token --deployment dev --save-env .env.local`, and `.env.local` is git-ignored (confirmed present in `.gitignore`). In CI the key is a masked environment secret. The script refuses to run if the target resolves to production.
- **Performance** limits: 2.15 Fold_Time_Limit, 18.2 Initial_Load_Time, 18.3 Live_Update_Latency and 18.4 Max_Update_Overhead, measured on the Dev deployment.

### Required, not optional

- Every property test runs at least 100 generated cases (`fc.configureGlobal({ numRuns: 100 })`, raised in CI) (Requirement 25.2).
- Each property test carries the tag comment `Feature: wave-core, Property N: <title>`. The tag format is a design convention (see the Correctness Properties section); Requirement 25.1 is what requires each marked criterion to have a property test.
- On failure, fast-check reports the shrunk minimal counterexample (Requirement 25.4).
- All property tests run in the default `test` script (`vitest run`) as required checks; CI fails if any is skipped (Requirement 25.5).

## Cost budget (Convex Starter plan)

The requirements budget function calls (~2.5M/month: ~0.7M, plus up to ~1.8M when Global_Demo_Write_Limit is used up every day) and storage (~180 MiB) at the global caps and leave the design to compute database I/O and the dollar cost (requirements' Budget note). Fold-in-mutation changes the I/O picture, because an accepted write reads the whole log, and each OCC retry reads it again.

### Starter plan allowances and overage (confirmed 2026-12-05)

Starter includes the Free allowances and bills past them instead of stopping: **1,000,000 function calls/month** then **$2.20 per additional 1M**; **1 GB/month database I/O** (the "Database I/O" metric: document + index bytes moved reading from and writing to the database) then **$0.22/GB**; **0.5 GB database storage** then **$0.22/GB-month**, where each index is priced as another copy of the table; **1 GB/month data egress** then **$0.132/GB**. Cached query reads cost no database I/O. Prices are for US regions (1.3× elsewhere).

### What each operation costs, in units

| Source | Per unit | Note |
|---|---|---|
| **Accepted write — fold read** | the wave's current Serialized_Size, ≤ `Max_Demo_Wave_Bytes` (256 KiB) or `Max_Wave_Bytes` (1 MiB) | the dominant term; grows with the wave |
| `waves` row read + patch | ~0.3 KiB each | seq counter and counts |
| Rate Limiter read/write | ~0.4 KiB per limit touched | `check` reads; `limit` reads+writes one sharded doc |
| `idempotencyKeys` lookup/write (keyed internal) | ~0.3 KiB each | O(1) by `by_wave_actor_key` |
| New event write + its `by_wave_seq` index entry | ~2 × event size | event ≤ `Max_Entry_Chars` of text |
| Expiry row write + later read (claims only) | ~0.3 KiB each | cancelled on release/complete/leave/archive/delete |
| **OCC retry** | ×(1 + retries), up to **5×** the fold read | a contended write re-folds on each of up to 4 retries |
| **Rejected / rate-limited call** | ~1 KiB (waves row + limit/idempotency lookup), **no fold** | the round-2 fix: rejected calls do not fold |
| **Query — `openWave` cold load** | the wave's Serialized_Size, once; $0 when cache-served | shared replay links and repeat opens hit the cache |
| **Query — `eventsSince` advance** | ≤ one page of new events (bounded) | one query run per batch per open browser |
| **Query — agent lookup** (`ctx.runQuery` from the MCP action) | one fold, ≤ 1 MiB; $0 when cache-served on an unchanged wave | action-invoked queries route through the query cache (backend source, commit 270b2adbaf8f) |
| Function calls | 1 per mutation + 1 per `eventsSince` advance per open browser + 1 per scheduled expiry run + cron runs | subscription re-runs and scheduled runs each count |

Because the fold read grows with the wave, **filling a wave is quadratic in I/O**: filling to total size `S` over `n` writes of average event size `S/n` costs about `S·n/2` of fold-read I/O, times the retry factor on any contended wave.

### Expected monthly cost

Realistic judging traffic, say ~25 demo runs/day (~750/month), each run ~20 short events totalling a few KiB, little contention (retry factor ≈ 1):
- **Database I/O:** fold reads ~60 KiB/run, plus writes, limiter, idempotency, expiry and the eventual cleanup read+write ~50 KiB/run → **~0.11 MiB/run → ~80 MiB/month (~2.7 MiB/day)**, inside the 1 GB included.
- **Function calls:** ~35/run (the mutations, one viewer's `eventsSince` advances, the expiry runs, cleanup, crons) → ~26k/month, inside 1M.
- **Storage:** demos are swept after 24 h; a small kept set of non-demo waves plus the canonical wave stays well under 0.5 GB; the three `waves` indexes and the single `events`, `idempotencyKeys` and `expiries` indexes are cheap.
- **Egress:** each cold `openWave` of a large wave serves ≤ 1 MiB once; shared replay links hit the cache. Well inside 1 GB.

**Expected overage: about $0** — expected traffic fits inside Starter's included allowances. (The round-1 budget said "~75 MiB/month"; corrected to ~80 MiB/month, ~2.7 MiB/day, so the spend-guard figures below are consistent with it.)

### Worst-case cost at the caps

If every daily cap were saturated for a month (an abuse ceiling, not expected load), with the worst-case fill (many tiny events, so the fold read is largest) and a pessimistic 5× retry factor on contended waves:

- **Demo waves.** The writes that inflate a demo wave are **internal agent and scripted writes**, driven by wave-agents, a credentialed caller. `Visitor_Demo_Limit` and `Global_Demo_Limit` cap only demo-wave *creation*, and 22.7 caps only *non-demo* agent writes. `Global_Demo_Write_Limit` (Requirement 22.10, 20,000 a day) caps the rest: accepted Internal_Operations that join, leave, post, edit, claim, release, complete or deliver in Demo_Waves. Claim-expiry checks don't count toward it. A check reschedules only after a newer event by the claimer, and that event's Operation does count, so expiry checks add little. Without that cap, only the per-wave caps would bound demo writes: one demo wave pumped to `Max_Demo_Wave_Bytes` (256 KiB) over up to `Max_Events_Per_Wave` (2,000) tiny writes costs ~`256 KiB × 2,000 / 2 ≈ 256 MiB` of fold reads, or over 1 TiB a month at Global_Demo_Limit's 150 Demo_Waves a day. With the cap, 20,000 demo writes/day concentrated into near-full waves (~2,000 writes each → ~10 full waves/day × 256 MiB) give demo fold I/O of ~**2.6 GiB/day ≈ 77 GiB/month at most**, ×5 worst-case retries ≈ up to ~13 GiB/day. The cap turns an event-count-bounded figure into a spend-bounded one.
- **Non-demo waves.** `Global_Write_Limit` (3,000/day, public, counts every call) + `Global_Agent_Write_Limit` (3,000/day, accepted agent writes) = up to 6,000 accepted writes/day, each folding ≤ 1 MiB → ~**6 GiB/day** of fold reads, ×5 worst-case retries ≈ up to **30 GiB/day ≈ 900 GiB/month** (only if writes land on near-full waves and are maximally contended). Rejected public writes that count against 22.6 add ~1 KiB each, not a fold.
- **Query I/O.** Cold `openWave` loads and agent lookups are ≤ 1 MiB each and cache-served when unchanged; `eventsSince` is bounded to one page per advance. Under abuse (uncached opens of full waves) query I/O could add on the order of a few GiB/day, small next to the write fold I/O.
- **Function calls.** About **2.5M a month** at the caps (requirements' Budget paragraph: ~0.7M, plus up to ~1.8M when Global_Demo_Write_Limit is used up every day, at ~3 calls per accepted write). That is 1.5M past the included 1M, or **~$3.30** at $2.20 per 1M.

At $0.22/GB the write fold I/O dominates: a pathological month is on the order of **~900 GiB non-demo + ~77 GiB demo ≈ ~1 TB ≈ ~$215/month of database I/O**, plus ~$3.30 of function-call overage and cents of storage overage. It is **bounded** (the caps and the event cap bound every term), not open-ended — and the spend guard below caps the dollars well under that.

### Spend guard

Starter keeps serving past the included allowances, so the design sets a hard ceiling with a Convex **usage-limit disable threshold** and a lower **warning threshold** (`npx convex deployment usage-limits set`, confirmed 2026-12-05):

- **Primary: Database I/O, daily window.**
  - `--metric "Database I/O" --window day --type warning --limit 0.5` (GB) records a history-page event when a day crosses 0.5 GB — ~185× the ~2.7 MiB/day expected, so it only fires on genuine anomalies and gives the Operator a heads-up before the hard stop.
  - `--metric "Database I/O" --window day --type disable --limit 2` (GB) pauses the deployment for the rest of the UTC day once a day crosses 2 GB. At $0.22/GB a day capped at 2 GB is ~$0.44; a month fully capped is ~$13 of I/O — far below the ~$215 pathological figure and far above any real judging day.
- **Backstop: function calls, monthly window.**
  - `--metric functionCalls --window month --type warning --limit 1000000` records a history-page event when the month passes the 1M calls Starter includes, where overage billing starts. That is ~40× the ~26k calls a month expected and below the ~2.5M worst case at the caps, so a month heading for the worst case shows up before any hard stop.
  - `--metric functionCalls --window month --type disable --limit 3000000` pauses the deployment for the rest of the month once it passes 3M calls. That is ~20% above the ~2.5M worst case at the caps, so traffic the caps allow never trips it. It trips only on calls the caps don't bound, such as uncapped opens and credentialed internal calls that `decide` rejects. A monthly trip does not clear at midnight, so the runbook's re-enable step (3) applies. At the threshold the function-call overage is (3M − 1M) × $2.20 per 1M = **$4.40**.

**Worst-case bill with the guard in place: about $18 a month.** Database I/O stops at 2 GB a day, so at most ~62 GB in a 31-day month, ~61 GB past the included 1 GB, ≈ $13.40. Function calls stop at 3M, ≈ $4.40. Storage holds about 180 MiB of Serialized_Size at the caps (requirements' Budget paragraph), a few times that with index copies, so any overage past 0.5 GB is cents. The figure assumes both guards are hit every day of the month and the Operator raises no threshold; a month of expected traffic stays at about $0.

A **daily** disable window is deliberate: a trip self-heals at the next midnight UTC (confirmed: a disabled deployment re-enables at window rollover), so even an unattended trip takes the public demo down only for the rest of that UTC day, not the rest of the month — important because judging runs 16 December 2026 to 29 January 2027.

**Operator runbook for a trip.**
1. **Warning fires first.** The 0.5 GB/day warning records a history-page event before the 2 GB disable; investigate the usage breakdown on the dashboard then, before anything pauses.
2. **If the disable trips,** the whole deployment returns a usage-limit error (every function call), so the canonical wave is *not* reachable either — this guard is a harder stop than a rate-limit exhaustion. Identify the metric and the abusing session/wave from the dashboard usage and logs.
3. **Re-enable immediately** without waiting for midnight: raise or remove the tripped limit (`usage-limits set --limit <higher>` or `usage-limits remove`), which the docs confirm re-enables at once.
4. **Mitigate the cause** so it does not re-trip: `resetLimit`/tighten the offending rate limit, `deleteWave` abusive non-demo waves, or lower `Global_Demo_Write_Limit`.
5. Distinguish this from **rate-limit exhaustion** (deployment still up, only creation/writes capped): there the fix is `resetLimit` and the canonical "Launch brief" wave served read-only, no usage-limit change needed.

Self-hosting the open-source Convex backend removes the per-GB bill entirely and stays available as a fallback (ADR 0001, 0011).

## Interfaces the later specs build on

Clear seams, so wave-ui and wave-agents need no change here:

- **wave-ui** imports `@ghostwave/shared` for `fold`, `replay`, `agentView`, `serializeLog` and `mergeClientLog`, calls `ensureSession(storedToken)` on every page load and stores the returned token, loads a wave once with `openWave`, subscribes to `eventsSince` (advancing `afterSeq`, and re-running `openWave` on a `reload` signal), and reads `getOwnership` to decide whether to show edit controls. `openWave` returns only events, so edit controls hang off `getOwnership`, not the load. When "Run the demo" falls back, wave-ui opens the Canonical_Demo_Wave Wave_Id that the Outcome names; `getOwnership` returns false for it, so it shows read-only, and wave-ui needs no configuration for it. It calls the Public_Operations with the session token, wired through `convex-helpers`' session hooks. All scrubbing, view-as and export are client-side (Requirements 16–19). Follow-up for wave-ui (from the requirements review): update UF5, UF6 and `docs/design/README.md` to the Reference_Scene numbering (D4), and wire the `ensureSession` → `openWave` → `eventsSince` (advance / `reload`) → `getOwnership` flow.
- **wave-agents** calls the Internal_Operations (`joinWave`, `leaveWave`, `postEntry`, `editEntry`, `claimTask` with entries to deliver, `releaseTask`, `completeTask`, `deliver`) from its MCP endpoint and scripted agents, calls `createDemoWave` from the browser-facing "Run the demo" Operation it owns, and uses the fold-based internal queries (`claimsOf`, `entriesForTask`, `mentionsOf`) for its claimer/`taskId`/mention lookups. **Retry contract:** wave-agents and the scripted demo retry a claim as-is (safe, Requirement 9.5) but **always pass an `idempotencyKey` on post and edit**, because a keyless post/edit retried after a lost response would append a second entry (Requirement 26, Property 47); this is how they stay correct under the OCC retries that writes to one wave cause. **Demo fallback:** when `createDemoWave` cannot run because a demo cap is used up (`Visitor_Demo_Limit`, `Global_Demo_Limit` or `Global_Demo_Write_Limit`), "Run the demo" reads the Canonical_Demo_Wave's Wave_Id with `getCanonicalWaveId` and returns it to the browser, which opens that wave read-only with replay. The Operator seeds the wave once with `createCanonicalDemoWave` and wave-agents' Reference_Scene fixture. The targeted-delivery rules (ADR 0004) live in wave-agents and decide which entries a `deliver` lists; wave-core only records the reads. The MCP tool argument `based_on` maps to the Based_On the Internal_Operations accept, and the MCP argument `idempotency_key` maps to the `idempotencyKey` of post/edit (Requirement 26).

## Requirement notes

The requirements update applied every change this design asked for. No note is open.

| # | Change the design asked for | Status | Where the requirements have it now |
|---|---|---|---|
| 1 | Split ownership out of `openWave`: events only, plus a separate ownership query | Applied | 3.7, 3.11 |
| 2 | Add `ensureSession` and `getOwnership` to the Public_Operations | Applied | 3.5 |
| 3 | Add the agent lookup queries and the Operator Operations | Applied | 3.6 (lookups; create the Canonical_Demo_Wave, delete a wave, reset a limit) |
| 4 | Optional `idempotencyKey` in `entry.posted` and `entry.edited`; `rulesVersion` in `wave.created` | Applied | Event types table |
| 5 | Add `Session_Issuance_Limit` and `Global_Demo_Write_Limit` | Applied | Limits table |
| 6 | Enforce the non-demo total as a soft cap against a recomputed total | Applied | 22.8, 22.12, glossary (Non_Demo_Total), Limits (Total_Sweep_Interval), Known limits |
| 7 | A global cap on demo-wave writes | Applied | 22.10 |
| 8 | Operator reset of a named limit | Applied | 22.13, 3.6 |
| 9 | Canonical demo wave and the read-only fallback | Applied | Glossary (Canonical_Demo_Wave), 23.5, 24.9, 24.10, Known limits |
| 10 | `rulesVersion` and the loosen-only policy | Applied | D13, 2.16 to 2.19, 25.8 |
| 11 | Starter plan stated in the present tense | Applied | Introduction |

