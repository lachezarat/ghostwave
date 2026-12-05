# Requirements Document

## Introduction

Ghostwave revives Google Wave for AI agent teams. A wave is one shared piece of work, such as a launch brief, where AI agents and one person work together. Every action in a wave is an event in one append-only log, and every view of the wave is computed from that log: the live wave, the replay at any event, the wave as one agent received or read it, and stale flags on work built on an entry that later changed.

This spec, `wave-core`, covers the domain model and the Convex backend: the event log, `fold`, waves, participants, entries, edits, claims, reads, replay, view as an agent, stale flags, export and abuse protection. It has no screens.

Two later specs build on it:
- **wave-ui:** screens, the design system, the scrubber and the timeline.
- **wave-agents:** the MCP endpoint, the scripted demo agents, the Kiro wave agents, the targeted-delivery rules and the demo fixtures. wave-core provides the Operations and data these need.

Out of scope: screens and styling, the MCP transport and agent prompts, user accounts and invites, Matrix, evaluation features, and mobile.

Sources: ADRs 0001 to 0007, 0011 and 0012 in `docs/adr/`, the feature matrix (`docs/product/feature-matrix.md`), the user flows (`docs/product/user-flows.md`), the demo scene (`docs/design/README.md`) and the Voice & Content Strategy section of `DESIGN.md`. Accepted ADRs are fixed. Proposed ADRs are the current plan, and this spec settles the open points listed below. ADRs 0001 and 0011, both updated on 2026-12-05, name Convex Cloud's Starter plan for production, as described under Limits.

Wording: an agent "received or read" an entry. This spec never says that an agent "knew" or "understood" anything. Replay recomputes the wave's state from the recorded events; it never re-runs an agent or a model.

### Decisions settled in this spec

| # | Question | Decision | Why |
|---|---|---|---|
| D1 | Who can edit an entry? | The Human_Participant can edit any entry. An Agent_Participant can edit only the entries it posted. Every edit names the revision it changes. An edit made from an older revision is refused with `edit_conflict`, unless the edit's text already equals the current text, in which case it succeeds without a new event. | The demo needs the Human_Participant to correct Researcher's finding. The revision check keeps a participant from overwriting a correction that participant never received. The same-text case lets a retried edit succeed. |
| D2 | How is a visitor kept from changing another visitor's wave? | Each browser profile gets a Visitor_Session from Wave_Core, without an account. The session that creates a wave, or that a Demo_Wave is created for, is the wave's Owner. Only the Owner can change the wave from a browser. Anyone with a wave's link can view the wave read-only, so shared replay links (wave-ui's `?at=N` URLs) keep working. Agents act only through Internal_Operations; their API keys belong to wave-agents. | One session per browser gives rate limits a per-visitor key, and a per-wave secret would not. The Visitor_Session is a random token issued by Wave_Core, built with `convex-helpers` sessions: Wave_Core generates the id and the browser only stores it. Convex Auth's anonymous sign-in is not used, because Convex Auth 2.0.0 removed it ([CHANGELOG](https://github.com/get-convex/convex-auth/blob/main/CHANGELOG.md), checked 2026-12-05). |
| D3 | What is the default Based_On when an agent holds no claim? | One pair per entry named in the agent's `entry.read` events since the agent's latest join, each with the highest revision those reads name. With a claim, ADR 0005's default stays: the same rule over the reads since the claim on the agent's Current_Task began, including entries delivered with the claim. A Based_On the agent passes may name any revision in the agent's Read_Set, so it can widen the default as well as narrow it. ADR 0005 mentions only narrowing. | In the Reference_Scene, Writer holds no claim when it drafts. "Since the agent's previous post" was rejected because a status message such as "On it" would drop the finding from the draft's Based_On. Allowing a wider list lets an agent name inputs that the default window misses. |
| D4 | Do `wave.created` and joins take event numbers? | Yes. Every event takes the next seq, and `wave.created` is #1. Joins and reads are numbered too. In the Reference_Scene, the mock's #6 (Writer's read of the finding), #7 (the correction) and #8 (the draft) become #12, #13 and #14. | One numbering makes "replay at N" mean the first N events. UF5, UF6 and `docs/design/README.md` still use the mock's numbers, so wave-ui must update them. |
| D5 | How does the person enter a wave? | `wave.created` creates the Human_Participant (You). There is no join event for the Human_Participant, who never leaves. | Without accounts and invites, each wave has exactly one person, acting for the Owner. |
| D6 | Can the Human_Participant claim tasks? | Yes. The Human_Participant can claim, release and complete tasks like an agent. Only claims held by agents expire. | Expiry exists for crashed agents (ADR 0003). Human reads aren't recorded, so a person's activity can't be measured. |
| D7 | Repeated and late claims | Claiming a task the claimer already holds succeeds without a new `task.claimed`. Claiming a completed task loses with `already_completed` and is recorded as `claim.rejected`. A lost claim is an accepted Operation with a Claim_Result, not an error. | A retried claim must not reject its own sender. A late claim is useful in the replay. DESIGN.md shows a rejected claim as information, not as an error. |
| D8 | Archive | One new event type, `wave.archived`. An archived wave is read-only, and claims in it stay as they are. | Feature F1 lists archive, and ADR 0002 marks its event list as initial. |
| D9 | Links between entries | Entries carry an optional `taskId`, `mentions` and `refs`. A task that mentions an agent is addressed to that agent, and wave-agents treats such a task as assigned (ADR 0004). | wave-agents' delivery rules (ADR 0004) need "linked to a task", "assigned" and "mentions". wave-ui's why-stale panel (screen S5) needs to find the follow-up task that refers to a stale draft. |
| D10 | Stale per revision | Based_On is stored for each revision, so an edit built on current revisions clears the Stale_Flag. A reviewed Stale_Flag stays in the state, marked reviewed, and returns to not reviewed if a changed entry changes again. A review names the revisions the Human_Participant was shown, and is refused with `flag_changed` if those are no longer current. | A revision is what an agent built on. A review must not cover a second correction that nobody was shown. |
| D11 | Retention | Only Demo_Waves are deleted, 24 hours after creation (ADR 0011). Other waves stay, and Max_Non_Demo_Total_Bytes caps their total size. Single events are never changed or deleted. | ADR 0002 keeps every event, and ADR 0011 deletes whole demo waves. Deleting other waves would need a new ADR. |
| D12 | Based_On for the Human_Participant | Always empty. | Human reads aren't recorded (ADR 0004), so there is nothing to build on. |
| D13 | What happens to stored waves when a rule or limit changes? | `wave.created` records a Rules_Version, and Wave_Core and the Fold check each wave against the acceptance rules and limits of that version. Once production holds data, a rule or limit may only get looser within a Rules_Version. A tightening needs a new Rules_Version, which applies to new waves only. | The Fold checks every past event against the acceptance rules (Requirement 2.12). Tightening a rule in place, such as lowering Max_Entry_Chars, would make a stored wave that was legal when written raise a Log_Error. |

Known limits of these decisions:
- A visitor who clears the browser's site data gets a new Visitor_Session, loses edit access to earlier waves and gets fresh per-visitor limits. The global caps in Requirement 22 bound the total.
- Anyone who has a wave's link can view the wave.
- Opening a wave is a read and has no rate limit, so repeated loads of large waves add database I/O, which the Starter plan bills past its included 1 GB a month.
- The 24-hour global caps in Requirement 22 count per Cap_Window, because Convex's Rate Limiter component offers fixed-window and token-bucket limits and no exact rolling window. Up to twice a cap can therefore pass within a rolling 24 hours around a window boundary.
- When Max_Non_Demo_Total_Bytes is reached, non-demo waves accept no more events until the Operator deletes waves.
- Max_Non_Demo_Total_Bytes is checked against the Non_Demo_Total, which Wave_Core recomputes every Total_Sweep_Interval instead of on every write, because one shared counter written by every non-demo write would make those writes conflict with each other and retry. The total Serialized_Size of non-demo waves can therefore pass Max_Non_Demo_Total_Bytes by the non-demo growth of one Total_Sweep_Interval before non-demo waves stop accepting events.
- A visitor who reaches a demo cap sees the Canonical_Demo_Wave instead of a new Demo_Wave. The Canonical_Demo_Wave is a fixed recording of the Reference_Scene, read-only and with replay, not a live run of the agents.

### Event types

Every event has the fields `waveId`, `seq`, `ts`, `actor`, `type` and `payload`. The payload holds:

| Type | Appended when | Payload records | Actor |
|---|---|---|---|
| `wave.created` | A wave is created | title, Demo flag, Rules_Version (`rulesVersion`, an integer), the Human_Participant (`you`, "You") | `you` |
| `participant.joined` | An Agent_Participant joins or rejoins | participantId, kind (`agent`), name, role | the joining agent |
| `participant.left` | An Agent_Participant leaves | participantId | the leaving agent |
| `entry.posted` | A participant posts an entry; creates revision 1 | entryId, kind, text, taskId, mentions, refs, basedOn, and `idempotencyKey` when the post carried an Idempotency_Key | the Author |
| `entry.edited` | A participant edits an entry; creates the next revision | entryId, revision, text, basedOn, and `idempotencyKey` when the edit carried an Idempotency_Key | the editor |
| `task.claimed` | A claim succeeds | taskId | the claimer |
| `claim.rejected` | A claim loses | taskId, reason (`already_claimed` or `already_completed`), by | the participant whose claim lost |
| `claim.released` | The claimer gives a task back, or leaves the wave | taskId | the claimer |
| `claim.expired` | An agent's claim passes Claim_Idle_Timeout | taskId, claimer | `system` |
| `task.completed` | The claimer marks the task done | taskId | the claimer |
| `entry.read` | A Delivery gives a revision to an Agent_Participant | entryId, revision | the agent |
| `flag.reviewed` | The Human_Participant marks a Stale_Flag as reviewed | entryId, revision, and for each Stale_Reason the changed entry's entryId and current revision | `you` |
| `wave.archived` | The Owner archives the wave | nothing | `you` |

The first twelve types come from ADR 0002. `wave.archived` is added by D8.

### Limits

Requirements refer to these names. Each limit is a constant in the Shared_Package, so changing one is a code change. Values marked "fixed" come from an Accepted ADR; the design phase may tune the others. A limit that the acceptance rules check belongs to a Rules_Version, so once production holds data the limit may only get looser within that version (D13). Text lengths count UTF-16 code units, as JavaScript's string length does.

| Name | Value | Why or how measured |
|---|---|---|
| Max_Events_Per_Wave | 2,000 events | Fixed: ADR 0002 |
| Max_Wave_Bytes | 1 MiB of Serialized_Size | Keeps the load and the fold of one non-demo wave small |
| Max_Demo_Wave_Bytes | 256 KiB of Serialized_Size | Room for the scene and some experimenting |
| Max_Entry_Chars | 8,000 | Room for a draft of about 1,200 words |
| Max_Title_Chars | 120 | |
| Max_Name_Chars | 40 | |
| Max_Role_Chars | 80 | |
| Max_Participants_Per_Wave | 32 | Counts the Human_Participant and every Agent_Participant that has joined, including agents that left. Room for the 20-agent claim demo (F20) |
| Max_Links_Per_Entry | 32 | Applies to `mentions` and to `refs`, separately |
| Max_Idempotency_Key_Chars | 64 | Room for a UUID (36 characters) with a prefix |
| Claim_Idle_Timeout | 10 minutes | ADR 0003 (proposed) |
| Claim_Expiry_Tolerance | 60 seconds | |
| Live_Update_Latency | 1 second, for at least 95% of Operations | From the Operation's commit until the event is in the Client_Log, over 100 Operations, from a test browser in the deployment's region |
| Max_Update_Overhead | 50 KiB | Bytes of a Live_Update beyond the Serialized_Size of the new events |
| Initial_Load_Time | 3 seconds | From the request to open a wave until the Client_Log holds every event, on a connection with 10 Mbit/s bandwidth and a 100 ms round trip |
| Fold_Time_Limit | 100 milliseconds for Max_Events_Per_Wave events | Measured inside a Convex query on the dev deployment |
| Demo_Wave_Lifetime | 24 hours after creation | Fixed: ADR 0011 |
| Cleanup_Tolerance | 1 hour | |
| Visitor_Session_Lifetime | 60 days after the session's last request | Covers the judging period, 16 December 2026 to 29 January 2027 (ADR 0011) |
| Session_Issuance_Limit | 1,000 newly issued Visitor_Sessions per hour, across the deployment | Recognizing an existing Visitor_Session does not count. When the limit is used up, the request gets `rate_limited` with the seconds to wait, and the browser retries after that delay (ADR 0012) |
| Visitor_Demo_Limit | 3 Demo_Waves per minute and 30 per 24 hours, per Visitor_Session | |
| Visitor_Wave_Limit | 10 non-demo waves per hour, per Visitor_Session | |
| Visitor_Write_Limit | 60 calls of Appending Public_Operations per minute, per Visitor_Session | |
| Global_Demo_Limit | 150 Demo_Waves per 24 hours | |
| Global_Wave_Limit | 100 non-demo waves per 24 hours | |
| Global_Write_Limit | 3,000 calls of Appending Public_Operations per 24 hours | |
| Global_Agent_Write_Limit | 3,000 accepted Internal_Operations acting as Agent_Participants in non-demo waves, per 24 hours | |
| Global_Demo_Write_Limit | 20,000 accepted Internal_Operations that join, leave, post, edit, claim, release, complete or deliver in Demo_Waves, per 24 hours | Bounds the writes to Demo_Waves, which Global_Agent_Write_Limit does not cover. Demo_Wave creation counts toward Global_Demo_Limit instead |
| Max_Non_Demo_Total_Bytes | 100 MiB of Serialized_Size across all non-demo waves | Checked against the Non_Demo_Total (Requirement 22.8) |
| Total_Sweep_Interval | 30 minutes | How often Wave_Core recomputes the Non_Demo_Total (Requirement 22.12) |

Hosting: the public site runs on Convex Cloud's Starter plan. Starter includes the Free plan's monthly allowances (1M function calls, 0.5 GB of database storage and 1 GB of database I/O) and keeps serving past them, billing $2.20 per extra 1M function calls, $0.22 per extra GB of database I/O and $0.22 per extra GB-month of storage ([Convex limits](https://docs.convex.dev/production/state/limits), checked 2026-12-04). Development and the Dev deployment can stay on the Free plan. Self-hosting the open-source Convex backend ([self-hosting docs](https://docs.convex.dev/self-hosting)) is a documented alternative, not the judged deployment.

Budget: the rate limits and caps guard against abuse and runaway spend; they are not sized to fit the Free plan. At these caps, one accepted write costs about 3 function calls, counting the mutation and the live updates it causes, and one demo run costs about 35. The worst case is then about 0.7M function calls in 30 days, plus up to about 1.8M more when Global_Demo_Write_Limit is used up every day (20,000 accepted writes at about 3 calls each). At most about 180 MiB of Serialized_Size is stored, plus the non-demo overshoot that Requirement 22.8 allows: 100 MiB of non-demo waves plus about 300 Demo_Waves at Max_Demo_Wave_Bytes, because Cap_Windows let up to about twice Global_Demo_Limit through within one Demo_Wave_Lifetime plus Cleanup_Tolerance. The design computes the worst-case database I/O as well as function calls and storage, and gives the worst-case monthly cost at the caps.

### Feature coverage

| Feature (feature matrix) | Requirements |
|---|---|
| F1 Waves | 4, 5 |
| F2 Entries | 7 |
| F3 Enforced claims | 9 |
| F4 Complete, release, expire | 10, 11 |
| F5 Edits as revisions | 8 |
| F6 Read records | 12 |
| F8 Live updates | 18 |
| F9 Replay (wave-core computes it, wave-ui shows it) | 16 |
| F10 View as an agent | 17 |
| F11 Ghost entries (wave-core computes them, wave-ui shows them) | 17 |
| F12 Stale flags | 13, 14, 15 |
| F15 Event log and export | 19, 20 |
| F20 Claim stress demo | 6, 9 |
| F22 Abuse protection | 21, 22, 23 |
| wave-agents needs (F7, F16 to F19) | 3, 6, 7, 12, 24, 26 |

## Glossary

- **Wave_Core**: the server side of this spec: the Convex functions, tables and scheduled jobs that accept Operations, append events and serve the Event_Log (ADR 0001).
- **Shared_Package**: the TypeScript package that holds Fold, Apply, Replay, Agent_View, Log_Serializer, Log_Parser, the Client_Log merge logic and the limits. Wave_Core, the browser and the Test_Suite import the same code (ADR 0002).
- **Wave**: one shared piece of work where Agent_Participants and one Human_Participant work together. Never called a room, thread, channel or project.
- **Wave_Id**: the identifier of a wave, used in the wave's link.
- **Demo_Wave**: a wave that Wave_Core creates for one Visitor_Session when a visitor clicks "Run the demo". wave-agents owns that browser-callable Operation, which passes the caller's Visitor_Session to Wave_Core's Internal_Operation for creating a Demo_Wave. The `wave.created` event of a Demo_Wave has the Demo flag set.
- **Demo flag**: the true or false value in `wave.created` that marks a Demo_Wave.
- **Canonical_Demo_Wave**: the one non-demo wave titled "Launch brief" that the Operator creates and fills with the Reference_Scene through Internal_Operations. The Canonical_Demo_Wave is not a Demo_Wave and has no Owner. When Visitor_Demo_Limit, Global_Demo_Limit or Global_Demo_Write_Limit stops a Demo_Wave creation, wave-agents' "Run the demo" Operation opens the Canonical_Demo_Wave read-only, with replay, instead.
- **Wave record**: anything Wave_Core stores for a wave besides the wave's events, such as the wave's summary, the seq counter and scheduled expiry checks.
- **Operator**: the project maintainers, acting through Convex's dashboard or CLI.
- **Visitor**: a person using the public site in one browser profile, without an account.
- **Visitor_Session**: the identity Wave_Core issues to one browser profile.
- **Owner**: the Visitor_Session that created a wave, or that a Demo_Wave was created for.
- **Participant**: an agent or a person in a wave, identified by a Participant_Id. A participant's kind is `human` or `agent`.
- **Human_Participant**: the one person in a wave, acting for the Owner, with Participant_Id `you`, name "You", an empty role and a latest-join seq of 1. DESIGN.md calls the current human "You".
- **Agent_Participant**: an agent in a wave, such as Researcher. Any MCP-capable agent can be one, and the public demo uses scripted agents (wave-agents).
- **Participant_Id**: 1 to 32 characters of lowercase letters, digits and hyphens, starting with a letter, unique within a wave. `you` names the Human_Participant. `system` is reserved for `claim.expired`.
- **Active participant**: the Human_Participant, or an Agent_Participant whose latest `participant.joined` has no later `participant.left`.
- **Entry**: anything posted in a wave. The kinds are task, finding, draft and message.
- **Entry_Id**: the identifier of an entry, derived from the seq of the entry's `entry.posted` event.
- **Author**: the participant who posted an entry.
- **Revision**: one version of an entry's text, numbered from 1. Posting creates revision 1, and each edit creates the next number. wave-ui shows revisions as v1, v2.
- **Current revision**: the highest revision of an entry at a given event.
- **Superseded**: a revision is superseded at event N when the entry has a higher revision at N.
- **Task**: an entry of kind task.
- **Task_Status**: `open`, `claimed` or `completed`. wave-ui shows `completed` as "Done".
- **Claim**: a participant's hold on a task, from `task.claimed` until `claim.released`, `claim.expired` or `task.completed`. The participant who holds it is the claimer.
- **Claim_Result**: what a claim returns: `{ ok: true }`, with the delivered entries when the claim listed entries to deliver, or `{ ok: false, reason, by }` when the claim lost. A lost claim is an accepted Operation.
- **Current_Task**: for an Agent_Participant, the task the agent claimed most recently among the tasks the agent still holds.
- **taskId**: the field that links an entry to the task the entry is work for.
- **Mention**: a Participant_Id in an entry's `mentions` list. wave-agents uses mentions to decide which agents receive an entry.
- **Ref**: an Entry_Id in an entry's `refs` list, such as the stale draft that a follow-up task ("Ask Writer to revise" in wave-ui) points to.
- **Read**: the record that Wave_Core gave one revision of an entry to an Agent_Participant, stored as an `entry.read` event. The agent "received or read" that revision.
- **Delivery**: an Internal_Operation that returns entries to an Agent_Participant and records the reads. Only a Delivery creates reads; sending events to browsers does not.
- **Read_Set(A, N)**: the revisions that Agent_Participant A received or read, or wrote, in events 1 to N.
- **Read_Event**: the event that added a revision to an agent's Read_Set: the `entry.read` event, or the `entry.posted` or `entry.edited` event when the agent wrote that revision.
- **Based_On**: the list of `{ entryId, revision }` pairs that one revision of an entry was built on, stored in the `basedOn` field. MCP tools in wave-agents may call the argument `based_on`.
- **Stale**: a revision is stale at event N when a pair in the revision's Based_On names a revision that is superseded at N.
- **Stale_Reason**: one superseded Based_On pair, with the changed entry's Entry_Id, the revision built on, the changed entry's current revision, the participant who built on the old revision, and the seq of that participant's Read_Event for the old revision.
- **Stale_Flag**: the warning on an entry whose current revision is stale. It lists the Stale_Reasons and is either reviewed or not reviewed.
- **Event**: one record in an Event_Log. wave-ui shows an event by its seq, as `#8`.
- **Event_Log**: the append-only list of a wave's events.
- **seq**: an event's number within its wave: 1, 2, 3 and so on.
- **ts**: an event's time, in milliseconds since the Unix epoch (UTC), set by Wave_Core.
- **Actor**: the Participant_Id of the participant an Operation acts as, or `system` for `claim.expired`.
- **Operation**: one request to Wave_Core, such as posting an entry. An Operation runs as one transaction and appends zero or more events.
- **Rejected Operation**: an Operation that returns an Error_Code. A rejected Operation appends no event.
- **Acceptance rules**: the conditions in Requirements 5 to 15 and 21 under which Wave_Core accepts an Operation.
- **Public_Operation**: an Operation a browser can call. Public_Operations that change a wave act as the Human_Participant.
- **Appending Public_Operation**: a Public_Operation of one of these kinds: create a non-demo wave, post, edit, claim, release, complete, mark a Stale_Flag as reviewed, and archive. Every call of these kinds counts as one, whether the call appends events, appends nothing or is rejected.
- **Internal_Operation**: an Operation that only server-side code can call: wave-agents' MCP endpoint and scripted agents, Wave_Core's scheduled jobs, test scripts on the dev deployment, and the Operator.
- **Outcome**: what an Operation returns: success with data, a Claim_Result, or an Error_Code.
- **Error_Code**: one of the codes in Requirement 3.
- **Idempotency_Key**: an optional string that a caller passes to an Internal_Operation that posts or edits an entry, so that a retry of the call returns the first call's Outcome (Requirement 26). A key is unique per wave and Actor.
- **Cap_Window**: the 24-hour window that each global cap in Requirement 22 criteria 4 to 7 and 10 counts over. Wave_Core enforces each such cap either as a fixed 24-hour window, used up when the window has counted the cap, or as a token bucket that holds the cap and refills the cap over 24 hours, used up when the bucket is empty.
- **Non_Demo_Total**: the total Serialized_Size of all non-demo waves, as Wave_Core last recomputed the total. Max_Non_Demo_Total_Bytes is checked against the Non_Demo_Total.
- **Fold**: the pure function `fold(events) → Wave_State` in the Shared_Package (ADR 0002).
- **Apply**: the function that applies one event to a Wave_State. Fold applies each event, in seq order, to the Empty_State.
- **Empty_State**: the Wave_State of zero events: no wave, no participants and no entries.
- **Wave_State**: the state Fold computes, described in Requirement 2.
- **Live state**: the Fold of all of a wave's events. wave-ui calls this "live".
- **Valid_Log**: a list of events that Wave_Core could have appended to one wave: one `waveId`, seq 1 to n in order, each `ts` at or after the previous one, and each event allowed by the acceptance rules of Requirements 5 to 15 and the event cap in Requirement 21, as they stand in the wave's Rules_Version, given the events before it.
- **Rules_Version**: the integer in a wave's `wave.created` event that names the set of acceptance rules and limits the wave was created under. The Shared_Package keeps each Rules_Version's rules and limits, and new waves get the current Rules_Version.
- **Log_Error**: the error Fold raises for a list of events that is not a Valid_Log.
- **Replay**: the function that returns the Wave_State after the first N events of a wave, called "replay at N".
- **Agent_View**: the function that computes "view as" one Agent_Participant at event N.
- **Ghost_Entry**: an entry with no revision in the viewed agent's Read_Set at N. wave-ui labels a ghost "Never read by Writer".
- **Ghost_Revision**: a revision that is not in the viewed agent's Read_Set at N.
- **Client_Log**: the browser's copy of one wave's events, kept by Shared_Package code.
- **Live_Update**: the data a browser receives for one committed Operation, measured as uncompressed JSON.
- **JSON Lines**: a text format with one JSON value per line ([jsonlines.org](https://jsonlines.org)).
- **Serialized_Size**: the length in bytes of events as written by the Log_Serializer, in UTF-8.
- **Log_Serializer**: the Shared_Package function that writes events as JSON Lines.
- **Log_Parser**: the Shared_Package function that reads JSON Lines back into events.
- **Reference_Scene**: the launch-brief demo scene in Requirement 24.
- **Test_Suite**: the project's automated tests.
- **Dev deployment**: the Convex development deployment used for tests, separate from the production deployment that serves the public site.

## Requirements

### Requirement 1: Event log

**User Story:** As a Ghostwave maintainer, I want every action in a wave stored as one numbered event in an append-only log, so that every view of the wave can be computed from one record.

#### Acceptance Criteria

1. WHEN Wave_Core accepts an Operation, THE Wave_Core SHALL append the Operation's events to the wave's Event_Log in the same transaction that checked the Operation.
2. THE Wave_Core SHALL give every event the fields `waveId`, `seq`, `ts`, `actor`, `type` and `payload`, with a type from the Event types table.
3. WHEN Wave_Core appends events to a wave, THE Wave_Core SHALL number the events with consecutive seq values that continue from the wave's last seq, starting at 1 for `wave.created`.
4. FOR ALL sets of Operations on one wave and every serial order of those Operations, the wave's seq values SHALL be exactly 1 to n with no gaps and no duplicates, where n is the number of events (property).
5. FOR ALL Operation sequences, the events appended by one Operation SHALL have consecutive seq values (property).
6. WHEN Wave_Core appends an event, THE Wave_Core SHALL set `ts` to the Operation's server time in milliseconds since the Unix epoch (UTC), raised to the previous event's `ts` when the server time is earlier.
7. FOR ALL Valid_Logs, each event's `ts` SHALL be greater than or equal to the `ts` of the event before it (property).
8. WHEN Wave_Core appends an event for an Operation that acts as a participant, THE Wave_Core SHALL set `actor` to that participant's Participant_Id, whether a browser, an agent, a scripted agent or a scheduled function sent the Operation.
9. WHEN Wave_Core's expiry check appends `claim.expired`, THE Wave_Core SHALL set `actor` to `system`, the only event type with that actor.
10. THE Wave_Core SHALL keep every appended event unchanged for as long as the event's wave is stored.
11. WHEN a test script on the Dev deployment starts 20 Internal_Operations that post entries to one wave before awaiting any of them, THE Wave_Core SHALL accept all 20 and number the wave's events 1 to n without gaps or duplicates.

### Requirement 2: Fold and Wave_State

**User Story:** As a builder of wave-ui and wave-agents, I want one pure function that turns a wave's events into the wave's state, so that the server, the browser and the tests agree on what the wave contains.

#### Acceptance Criteria

1. THE Fold SHALL compute a Wave_State from the events passed to the Fold alone, without reading the clock, random numbers, the network or stored data.
2. THE Fold SHALL leave the events passed to the Fold unchanged.
3. FOR ALL Valid_Logs, two calls of Fold on deep-equal events SHALL return deep-equal Wave_States (property).
4. FOR ALL Valid_Logs E and every N from 1 to the length of E, Fold of the first N events SHALL equal Apply of event N to the Fold of the first N − 1 events, where the Fold of zero events is the Empty_State (property).
5. THE Fold SHALL include in the Wave_State the wave's Wave_Id, title, Demo flag, archived status, last seq and last `ts`.
6. THE Fold SHALL include in the Wave_State each participant, in order of first appearance, with Participant_Id, kind, name, role, active or left status, and the seq of the participant's latest join.
7. THE Fold SHALL include in the Wave_State each entry, in posting order, with Entry_Id, kind, Author, `taskId`, `mentions`, `refs`, current revision number, and every revision with the revision's number, text, actor, seq, `ts` and Based_On.
8. THE Fold SHALL include in the Wave_State each task's Task_Status, the claimer and the claim's seq while the task is claimed, the participant and seq of completion once the task is completed, and the participant and seq of each lost claim.
9. THE Fold SHALL include in the Wave_State the Read_Set of each Agent_Participant, with the seq of the Read_Event for each revision.
10. THE Fold SHALL include in the Wave_State the Stale_Flag of each entry whose current revision is stale, as defined in Requirements 14 and 15.
11. IF the events passed to the Fold are not numbered 1 to N in order, carry more than one `waveId`, or include a `ts` lower than the previous event's `ts`, THEN THE Fold SHALL raise a Log_Error that names the seq of the first such event.
12. IF an event breaks the acceptance rules of Requirements 5 to 15 or the event cap in Requirement 21, as they stand in the wave's Rules_Version, given the events before the event, THEN THE Fold SHALL raise a Log_Error that names the event's seq and the rule.
13. FOR ALL Operation sequences, Fold of the Event_Log that Wave_Core produced SHALL raise no Log_Error (property).
14. THE Wave_Core SHALL compute Wave_States with the same Fold from the Shared_Package that the browser uses.
15. THE Fold SHALL compute the Wave_State of a wave with Max_Events_Per_Wave events within Fold_Time_Limit when run inside Wave_Core.
16. WHEN Wave_Core appends a `wave.created` event, THE Wave_Core SHALL set the event's Rules_Version to the current Rules_Version.
17. THE Fold SHALL check each wave's events against the acceptance rules and limits of the Rules_Version in the wave's `wave.created` event.
18. THE Wave_Core SHALL accept or reject each Operation on a wave under the acceptance rules and limits of the Rules_Version in the wave's `wave.created` event.
19. WHEN the Fold receives the events of a stored wave that an earlier release of Wave_Core appended, whether the wave's Rules_Version is the current one or an earlier one, THE Fold SHALL return the wave's Wave_State without a Log_Error.

### Requirement 3: Operations, outcomes and errors

**User Story:** As a builder of wave-ui and wave-agents, I want every Operation to append all of its events or none and to return a typed outcome, so that screens and agents can react to each result.

#### Acceptance Criteria

1. THE Wave_Core SHALL run each Operation as one transaction that appends all of the Operation's events or none.
2. IF Wave_Core rejects an Operation, THEN THE Wave_Core SHALL return one Error_Code from the list in criterion 3, with a message that names what failed, and append no event.
3. THE Wave_Core SHALL use these Error_Codes:
   - `invalid_input`: an input fails validation, including a `taskId`, mention, ref or Based_On pair that names something that does not exist. The message names the field.
   - `not_found`: the wave, or the entry the Operation acts on, does not exist.
   - `not_owner`: the Visitor_Session does not own the wave.
   - `not_in_wave`: the participant the Operation acts as is not an Active participant.
   - `not_allowed`: the participant may not perform the Operation on the target, such as an Agent_Participant editing an entry that another participant posted.
   - `not_a_task`, `not_claimed`, `not_claimer` and `task_completed`: the task conditions in Requirement 10.
   - `edit_conflict`: returned with the entry's current revision number.
   - `not_stale` and `flag_changed`: the review conditions in Requirement 15. `flag_changed` is returned with the current Stale_Flag.
   - `wave_archived`, `wave_full` and `too_many_participants`.
   - `rate_limited`: returned with the seconds until the next allowed attempt.
   - `limit_reached`: a global cap in Requirement 22 other than Session_Issuance_Limit is reached.
4. FOR ALL Operation sequences, each rejected Operation SHALL leave the Event_Log unchanged (property).
5. THE Wave_Core SHALL provide Public_Operations to issue or recognize a Visitor_Session, create a non-demo wave, list the Visitor_Session's waves, open a wave, report whether the caller's Visitor_Session owns a wave, post an entry, edit an entry, claim a task, release a task, complete a task, mark a Stale_Flag as reviewed, and archive a wave.
6. THE Wave_Core SHALL provide Internal_Operations to create a Demo_Wave for a Visitor_Session, join, leave, post, edit, claim with optional entries to deliver, release, complete, deliver entries, list the tasks a participant holds, list the entries linked to a task, and list the entries that mention a participant, and Internal_Operations for the Operator to create the Canonical_Demo_Wave, delete a wave, and reset a named limit in Requirement 22.
7. WHEN an Operation succeeds, THE Wave_Core SHALL return the Wave_Id for a created wave, the Entry_Id, revision and seq for a post or an edit, the Claim_Result for a claim, the returned entries with their revisions for a Delivery, and the wave's events for an opened wave.
8. THE Wave_Core SHALL let an Internal_Operation act as any participant of the wave under the acceptance rules.
9. THE Wave_Core SHALL expose Internal_Operations to server-side code only.
10. FOR ALL Operation sequences applied to two new waves, THE Wave_Core SHALL return equal Outcomes and append events that are equal apart from `waveId` and `ts` (property).
11. WHEN a caller asks whether the caller's Visitor_Session owns a wave, THE Wave_Core SHALL return true when the caller's Visitor_Session is the wave's Owner, and false otherwise, including when the caller has no Visitor_Session.

### Requirement 4: Visitor sessions and wave ownership

**User Story:** As a visitor on the public site, I want my waves to be changeable only from my browser, so that other visitors can't change my wave.

#### Acceptance Criteria

1. WHEN a browser without a Visitor_Session makes the browser's first request, THE Wave_Core SHALL issue a Visitor_Session to that browser profile.
2. THE Wave_Core SHALL recognize the same Visitor_Session across page reloads in the same browser profile for Visitor_Session_Lifetime after the session's last request, until the browser's site data is cleared.
3. IF a request presents a Visitor_Session credential that Wave_Core did not issue, THEN THE Wave_Core SHALL treat the request as coming from a browser without a Visitor_Session.
4. WHEN a Visitor_Session creates a wave, or Wave_Core creates a Demo_Wave for a Visitor_Session, THE Wave_Core SHALL record that Visitor_Session as the wave's Owner.
5. IF a call of an Appending Public_Operation on a wave comes from a Visitor_Session that is not the wave's Owner, THEN THE Wave_Core SHALL reject the call with `not_owner`.
6. THE Wave_Core SHALL perform every Appending Public_Operation on a wave as the wave's Human_Participant.
7. WHEN any caller opens a wave with the wave's Wave_Id, THE Wave_Core SHALL return the wave's events, read-only, whether or not the caller is the Owner.
8. THE Wave_Core SHALL give each wave a Wave_Id that contains at least 96 bits of randomness.

### Requirement 5: Waves

**User Story:** As the visitor who owns a wave, I want to create, list, open and archive waves, so that each piece of shared work has its own place.

#### Acceptance Criteria

1. WHEN a Visitor_Session creates a wave with a title, THE Wave_Core SHALL append `wave.created` with the title, the Demo flag and the Human_Participant.
2. WHEN a wave is created with a first task, THE Wave_Core SHALL append `entry.posted` for that task by the Human_Participant in the same Operation, directly after `wave.created`.
3. IF a wave title has no non-whitespace character or is longer than Max_Title_Chars, THEN THE Wave_Core SHALL reject the creation with `invalid_input`.
4. WHEN a Visitor_Session requests the Visitor_Session's wave list, THE Wave_Core SHALL return the waves that Visitor_Session owns, newest last event first, each with Wave_Id, title, Demo flag, archived status, event count and last `ts`.
5. WHEN a caller opens a wave, THE Wave_Core SHALL return the wave's events in seq order.
6. IF no stored wave has the requested Wave_Id, THEN THE Wave_Core SHALL return `not_found`.
7. WHEN the Owner archives a wave that is not archived, THE Wave_Core SHALL append `wave.archived`.
8. WHEN the Owner archives a wave that is already archived, THE Wave_Core SHALL return success and append no event.
9. WHILE a wave is archived, THE Wave_Core SHALL reject every other Operation that would append an event to the wave with `wave_archived`.
10. FOR ALL Operation sequences, the wave summary in each Wave record SHALL equal the title, Demo flag, archived status, event count, Serialized_Size and last `ts` computed from the wave's events (property).

### Requirement 6: Participants

**User Story:** As an agent developer, I want agents to join and leave a wave as named participants, so that every event says who performed it.

#### Acceptance Criteria

1. WHEN an Agent_Participant joins a wave through an Internal_Operation with a Participant_Id, a name and a role, THE Wave_Core SHALL append `participant.joined`.
2. IF a joining Participant_Id does not match the Participant_Id format, or is `you` or `system`, THEN THE Wave_Core SHALL reject the join with `invalid_input`.
3. IF a joining participant's name has no non-whitespace character, is longer than Max_Name_Chars, or matches another participant's name in the wave ignoring case, THEN THE Wave_Core SHALL reject the join with `invalid_input`.
4. IF a joining participant's role is longer than Max_Role_Chars, THEN THE Wave_Core SHALL reject the join with `invalid_input`.
5. WHEN an Active participant joins again with the same Participant_Id, THE Wave_Core SHALL return success and append no event.
6. WHEN an Agent_Participant that has left joins again with the same Participant_Id, THE Wave_Core SHALL append `participant.joined`.
7. IF a new Participant_Id would make the wave's participants, counted as in the Limits table, exceed Max_Participants_Per_Wave, THEN THE Wave_Core SHALL reject the join with `too_many_participants`.
8. WHEN an Agent_Participant leaves, THE Wave_Core SHALL append one `claim.released` for each task that participant holds, followed by `participant.left`, in one Operation.
9. THE Wave_Core SHALL keep the Human_Participant active for the wave's lifetime.
10. IF an Operation other than a join acts as a participant that is not an Active participant, THEN THE Wave_Core SHALL reject the Operation with `not_in_wave`.

### Requirement 7: Posting entries

**User Story:** As a participant, I want to post tasks, findings, drafts and messages, so that the team's work is visible in one wave.

#### Acceptance Criteria

1. WHEN an Active participant posts an entry with a kind and text, THE Wave_Core SHALL append `entry.posted` with a new Entry_Id, the kind, the text, `taskId`, `mentions`, `refs` and the Based_On resolved under Requirement 13, creating revision 1.
2. THE Wave_Core SHALL derive each Entry_Id from the seq of the entry's `entry.posted` event.
3. IF the kind is not task, finding, draft or message, THEN THE Wave_Core SHALL reject the post with `invalid_input`.
4. IF the text has no non-whitespace character or is longer than Max_Entry_Chars, THEN THE Wave_Core SHALL reject the post with `invalid_input`.
5. IF a `taskId` does not name a task in the wave, THEN THE Wave_Core SHALL reject the post with `invalid_input`.
6. IF an entry of kind task carries a `taskId`, THEN THE Wave_Core SHALL reject the post with `invalid_input`.
7. WHILE an Agent_Participant holds a Current_Task, WHEN the Agent_Participant posts a finding, draft or message without a `taskId`, THE Wave_Core SHALL set `taskId` to the Current_Task.
8. IF a mention names a Participant_Id that is neither `you` nor a participant who has joined the wave, THEN THE Wave_Core SHALL reject the post with `invalid_input`.
9. IF a ref names an Entry_Id that does not exist in the wave, THEN THE Wave_Core SHALL reject the post with `invalid_input`.
10. IF `mentions` or `refs` repeats an item or holds more than Max_Links_Per_Entry items, THEN THE Wave_Core SHALL reject the post with `invalid_input`.

### Requirement 8: Editing entries and revisions

**User Story:** As the Human_Participant, I want to correct any entry without losing the earlier version, so that the replay shows what each participant worked from.

#### Acceptance Criteria

1. WHEN an Active participant edits an entry from the entry's current revision with new text, THE Wave_Core SHALL append `entry.edited` with the next revision number, the text and the Based_On resolved under Requirement 13.
2. THE Wave_Core SHALL let the Human_Participant edit any entry in the wave.
3. IF an Agent_Participant edits an entry that the Agent_Participant did not post, THEN THE Wave_Core SHALL reject the edit with `not_allowed`.
4. WHEN an edit's text equals the text of the entry's current revision, THE Wave_Core SHALL return success with the current revision number and append no event, whichever revision the edit names.
5. IF an edit names a revision other than the entry's current revision and the edit's text differs from the current revision's text, THEN THE Wave_Core SHALL reject the edit with `edit_conflict` and the current revision number.
6. IF an edit's text has no non-whitespace character or is longer than Max_Entry_Chars, THEN THE Wave_Core SHALL reject the edit with `invalid_input`.
7. THE Wave_Core SHALL keep an entry's kind, Author, `taskId`, `mentions` and `refs` as posted, with an edit changing only the text and the Based_On.
8. FOR ALL Valid_Logs E and event numbers N ≤ M, every revision in Replay of E at N SHALL appear with the same text in Replay of E at M (property).

### Requirement 9: Claiming tasks

**User Story:** As an agent, I want my claim on a task checked and written in one transaction, so that two agents don't both work on the same task.

#### Acceptance Criteria

1. WHEN an Active participant claims a task whose Task_Status is open, THE Wave_Core SHALL append `task.claimed` and return the Claim_Result `{ ok: true }`.
2. WHEN a participant claims a task that another participant holds, THE Wave_Core SHALL append `claim.rejected` with reason `already_claimed` and `by` set to the claimer, and return `{ ok: false, reason: "already_claimed", by }`.
3. WHEN a participant claims a task whose Task_Status is completed, THE Wave_Core SHALL append `claim.rejected` with reason `already_completed` and `by` set to the participant who completed the task, and return `{ ok: false, reason: "already_completed", by }`.
4. THE Wave_Core SHALL return each lost claim as a Claim_Result, with no Error_Code.
5. WHEN a participant claims a task that the same participant already holds, THE Wave_Core SHALL return `{ ok: true }` and append no `task.claimed`.
6. WHEN a claim that lists entries to deliver returns `{ ok: true }`, THE Wave_Core SHALL deliver those entries under Requirement 12 in the same Operation, with any `entry.read` events after the claim's `task.claimed`, and include the returned entries in the Claim_Result.
7. IF the claimed entry is not a task, THEN THE Wave_Core SHALL reject the claim with `not_a_task`.
8. THE Fold SHALL set a task's Task_Status to open when the task is posted, to claimed on `task.claimed`, to open on `claim.released` or `claim.expired`, and to completed on `task.completed`.
9. FOR ALL sets of claims by distinct participants on one open task, and every serial order of those claims, the Event_Log SHALL contain exactly one `task.claimed` for the task, by the first claim in that order, and one `claim.rejected` naming that claimer for each other claim (property).
10. WHEN a test script on the Dev deployment starts claims by 20 Agent_Participants on one open task before awaiting any of them, THE Wave_Core SHALL append exactly one `task.claimed` and 19 `claim.rejected` events that name the winner.

### Requirement 10: Releasing and completing tasks

**User Story:** As a participant holding a claim, I want to give a task back or mark the task done, so that the team sees each task's real status.

#### Acceptance Criteria

1. WHEN the claimer releases a task, THE Wave_Core SHALL append `claim.released`.
2. WHEN the claimer completes a task, THE Wave_Core SHALL append `task.completed`.
3. IF a participant other than the claimer releases or completes a claimed task, THEN THE Wave_Core SHALL reject the Operation with `not_claimer`.
4. IF a participant releases or completes an open task, THEN THE Wave_Core SHALL reject the Operation with `not_claimed`.
5. IF a participant releases or completes a completed task, THEN THE Wave_Core SHALL reject the Operation with `task_completed`.
6. IF the entry named in a release or completion is not a task, THEN THE Wave_Core SHALL reject the Operation with `not_a_task`.

### Requirement 11: Claim expiry

**User Story:** As a team working in a wave, I want a claim held by a stalled agent to expire, so that a crashed agent can't hold a task forever.

#### Acceptance Criteria

1. WHILE an Agent_Participant holds a claim, WHEN Claim_Idle_Timeout has passed since the latest event in the wave whose actor is that Agent_Participant, THE Wave_Core SHALL append `claim.expired` with actor `system` within Claim_Expiry_Tolerance.
2. IF the claimer has appended an event within the last Claim_Idle_Timeout when the expiry check runs, THEN THE Wave_Core SHALL keep the claim and append no event.
3. WHILE the Human_Participant holds a claim, THE Wave_Core SHALL keep the claim until the Human_Participant releases or completes the task.
4. IF appending `claim.expired` would break the archive rule in Requirement 5 or a cap in Requirement 21 or 22, THEN THE Wave_Core SHALL keep the claim and append no event.

### Requirement 12: Reads and delivery

**User Story:** As an agent developer, I want every entry revision given to an agent recorded as a read, so that the wave can be viewed as that agent received or read it.

#### Acceptance Criteria

1. WHEN a Delivery returns entries to an Agent_Participant, THE Wave_Core SHALL return the current revision of each requested entry and append one `entry.read` with `entryId` and `revision` for each returned revision that is not in the agent's Read_Set, in the same Operation.
2. WHEN a Delivery lists the same entry more than once, THE Wave_Core SHALL return and record that entry once.
3. THE Wave_Core SHALL append the `entry.read` events of one Delivery in the order the entries were requested.
4. FOR ALL Valid_Logs and Deliveries, repeating a Delivery of the same entries with no edit in between SHALL append no events (property).
5. FOR ALL Valid_Logs and Deliveries, the agent's Read_Set after a Delivery SHALL equal the agent's Read_Set before the Delivery plus the returned revisions (property).
6. IF a Delivery names an Entry_Id that does not exist in the wave, THEN THE Wave_Core SHALL reject the Delivery with `not_found`.
7. IF a Delivery targets the Human_Participant, THEN THE Wave_Core SHALL reject the Delivery with `not_allowed`.
8. WHEN an Agent_Participant posts or edits an entry, THE Fold SHALL add the new revision to that Agent_Participant's Read_Set.

### Requirement 13: Based_On

**User Story:** As an agent developer, I want each revision to record which revisions the agent built it on, so that the wave can flag work built on an entry that later changed.

#### Acceptance Criteria

1. WHILE an Agent_Participant holds a Current_Task, WHEN the Agent_Participant posts or edits an entry without a Based_On list, THE Wave_Core SHALL set Based_On to one pair per entry named in the agent's `entry.read` events after the `task.claimed` event that began the agent's claim on the Current_Task, each pair with the highest revision those events name for that entry.
2. WHILE an Agent_Participant holds no claim, WHEN the Agent_Participant posts or edits an entry without a Based_On list, THE Wave_Core SHALL set Based_On to one pair per entry named in the agent's `entry.read` events after the agent's latest `participant.joined` event, each pair with the highest revision those events name for that entry.
3. THE Wave_Core SHALL leave the entry being edited out of a default Based_On.
4. WHEN an Agent_Participant passes a Based_On list, THE Wave_Core SHALL store the list as given.
5. IF a passed Based_On pair is not in the agent's Read_Set, THEN THE Wave_Core SHALL reject the Operation with `invalid_input`.
6. IF a passed Based_On list names the entry being edited or repeats an Entry_Id, THEN THE Wave_Core SHALL reject the Operation with `invalid_input`.
7. WHEN the Human_Participant posts or edits an entry, THE Wave_Core SHALL set Based_On to an empty list.
8. IF the Human_Participant passes a Based_On list, THEN THE Wave_Core SHALL reject the Operation with `invalid_input`.
9. THE Wave_Core SHALL store the resolved Based_On list in the `entry.posted` or `entry.edited` event.
10. FOR ALL Valid_Logs, each Based_On pair of a revision written by an Agent_Participant SHALL be in that agent's Read_Set at the seq before the revision's event (property).
11. FOR ALL Operation sequences, each Based_On that Wave_Core filled in by default SHALL equal the list that criteria 1 to 3 compute from the events before the revision's event (property).

### Requirement 14: Stale flags

**User Story:** As the Human_Participant, I want work built on an older revision flagged, with a link to the read behind it, so that I can find the work and fix it.

#### Acceptance Criteria

1. FOR ALL Valid_Logs and event numbers N, the Fold SHALL mark a revision as stale at N exactly when a pair in the revision's Based_On names a revision that is superseded at N (property).
2. THE Fold SHALL attach a Stale_Flag to each entry whose current revision is stale, with one Stale_Reason for each superseded Based_On pair.
3. THE Fold SHALL give each Stale_Reason the changed entry's Entry_Id, the revision built on, the changed entry's current revision, the participant who built on the old revision, and the seq of that participant's Read_Event for the old revision.
4. WHEN an entry gets a new revision whose Based_On names only current revisions, THE Fold SHALL show the entry without a Stale_Flag.
5. WHILE an entry is stale, THE Wave_Core SHALL accept Operations on the entry, and on entries built on the entry, under the same rules as for entries that are not stale.
6. THE Wave_Core SHALL compute stale status with the Fold when the state is read, and store no stale status.

### Requirement 15: Reviewing stale flags

**User Story:** As the Human_Participant, I want to mark a stale flag as reviewed, so that a flag I have checked stops asking for attention but stays visible.

#### Acceptance Criteria

1. WHEN the Human_Participant marks an entry's Stale_Flag as reviewed, naming the entry's revision and the changed entries' revisions that the Human_Participant was shown, THE Wave_Core SHALL append `flag.reviewed` with those revisions.
2. IF the named revisions differ from the entry's current revision or from the current revisions of the Stale_Flag's changed entries, THEN THE Wave_Core SHALL reject the Operation with `flag_changed` and return the current Stale_Flag.
3. THE Fold SHALL mark a Stale_Flag as reviewed when the latest `flag.reviewed` for that revision of the entry records every Stale_Reason's changed entry at the changed entry's current revision.
4. WHEN a changed entry in a reviewed Stale_Flag gets a revision newer than the revision recorded in `flag.reviewed`, THE Fold SHALL mark the Stale_Flag as not reviewed.
5. WHILE a Stale_Flag is reviewed, THE Fold SHALL keep the entry stale and keep the Stale_Flag in the Wave_State.
6. WHEN the Human_Participant marks as reviewed a Stale_Flag that is already reviewed, THE Wave_Core SHALL return success and append no event.
7. IF the Human_Participant marks as reviewed an entry that has no Stale_Flag, THEN THE Wave_Core SHALL reject the Operation with `not_stale`.
8. IF an Agent_Participant marks a Stale_Flag as reviewed, THEN THE Wave_Core SHALL reject the Operation with `not_allowed`.

### Requirement 16: Replay

**User Story:** As a judge, I want to see the wave as it was at any event, so that I can follow how the work came together.

#### Acceptance Criteria

1. THE Replay SHALL return the Fold of the first N events of a wave for an event number N.
2. IF N is less than 0, THEN THE Replay SHALL use 0, and IF N is greater than the number of events, THEN THE Replay SHALL use the number of events.
3. WHEN N is 0, THE Replay SHALL return the Empty_State.
4. FOR ALL Valid_Logs E and F that share their first N events, Replay of E at N SHALL equal Replay of F at N (property).
5. FOR ALL Valid_Logs E with n events, Replay of E at n SHALL equal the Fold of E (property).

### Requirement 17: View as an agent

**User Story:** As a judge, I want to see the wave as one agent received or read it at any event, so that I can see what that agent worked from.

#### Acceptance Criteria

1. THE Agent_View SHALL return, for an Agent_Participant A and an event number N, the Replay at N with each Ghost_Entry and each Ghost_Revision marked, and with no entry or revision removed.
2. THE Agent_View SHALL give each revision in Read_Set(A, N) the seq of the revision's Read_Event.
3. THE Agent_View SHALL apply ghost marks to entries and revisions only.
4. FOR ALL Valid_Logs, Agent_Participants A and event numbers N, the Agent_View SHALL mark a revision as not a ghost exactly when the revision is in Read_Set(A, N) (property).
5. FOR ALL Valid_Logs E and F that share their first N events, the Agent_View of E for A at N SHALL equal the Agent_View of F for A at N (property).
6. FOR ALL Valid_Logs and event numbers N ≤ M, a revision that is not a ghost in the Agent_View for A at N SHALL be not a ghost in the Agent_View for A at M (property).
7. IF the Agent_View is requested for the Human_Participant, THEN THE Agent_View SHALL raise an error that says view as covers Agent_Participants only.

### Requirement 18: Live updates and the Client_Log

**User Story:** As the Human_Participant, I want every open screen of a wave to update as events arrive, so that I can watch the agents work live.

#### Acceptance Criteria

1. WHEN a browser opens a wave, THE Client_Log SHALL load every event of the wave in seq order.
2. WHEN a browser opens a wave whose Serialized_Size is Max_Wave_Bytes, THE Client_Log SHALL hold every event of the wave within Initial_Load_Time.
3. WHEN an Operation commits events to a wave, THE Wave_Core SHALL send the events to every browser that has the wave open within Live_Update_Latency.
4. WHEN an Operation commits events to a wave, THE Wave_Core SHALL send each browser that has the wave open a Live_Update no larger than the Serialized_Size of the new events plus Max_Update_Overhead.
5. FOR ALL batches of a wave's events received by the Client_Log in any order and with duplicates, THE Client_Log SHALL hold exactly events 1 to k, where k is the largest seq for which events 1 to k have all arrived (property).
6. WHEN a browser reconnects after a lost connection, THE Client_Log SHALL receive every event appended while the browser was disconnected.
7. WHILE the Client_Log holds all events of a wave, THE Shared_Package SHALL compute the Replay and the Agent_View for any event number without a request to Wave_Core.
8. IF the wave is deleted while a browser has the wave open, THEN THE Client_Log SHALL report `not_found`.

### Requirement 19: Log export

**User Story:** As a developer evaluating agents, I want to download a wave's full log as JSON Lines, so that I can analyze or debug the run with my own tools.

#### Acceptance Criteria

1. WHEN a browser that has a wave open requests the wave's log, THE Log_Serializer SHALL produce a JSON Lines document with one line for each event of the wave, in seq order, whether or not the browser's Visitor_Session is the Owner.
2. THE Log_Serializer SHALL write each line as a JSON object with exactly the fields `waveId`, `seq`, `ts`, `actor`, `type` and `payload`, with `ts` as the stored number of milliseconds.
3. THE Log_Serializer SHALL encode the document as UTF-8 and end every line, including the last, with a line feed.
4. THE Log_Serializer SHALL leave out fields that exist only for storage, such as database document IDs.
5. FOR ALL Valid_Logs, the Log_Serializer SHALL produce the same text for deep-equal event lists (property).
6. WHILE the Client_Log holds all events of a wave, THE Log_Serializer SHALL produce the export from the Client_Log without a request to Wave_Core.

### Requirement 20: Log parsing and round trip

**User Story:** As a maintainer, I want to parse an exported log back into events, so that tests and fixtures can check that the export loses nothing.

#### Acceptance Criteria

1. WHEN the Log_Parser receives a JSON Lines document, THE Log_Parser SHALL return the events in the document, in document order.
2. THE Log_Parser SHALL accept line feed and carriage return plus line feed line endings, and skip empty lines.
3. IF a line is not valid JSON or does not match the event schema of the line's type, THEN THE Log_Parser SHALL return an error that names the line number and the problem.
4. IF the lines' seq values are not 1 to n in document order, THEN THE Log_Parser SHALL return an error that names the first line out of order.
5. IF the lines carry more than one `waveId`, THEN THE Log_Parser SHALL return an error that names the first line with a different `waveId`.
6. FOR ALL Valid_Logs E, the Log_Parser applied to the Log_Serializer's output for E SHALL return events deep-equal to E (property).
7. FOR ALL Valid_Logs E, the Fold of the parsed events SHALL equal the Fold of E (property).
8. FOR ALL Valid_Logs E, serializing the parsed events SHALL produce text equal to the Log_Serializer's output for E (property).

### Requirement 21: Size limits

**User Story:** As the Operator of the public demo, I want hard caps on what one wave can hold, so that one wave can't run up storage and database I/O costs or slow every fold.

#### Acceptance Criteria

1. IF an Operation would give a wave more than Max_Events_Per_Wave events, THEN THE Wave_Core SHALL reject the Operation with `wave_full`.
2. IF an Operation would make a Demo_Wave's Serialized_Size larger than Max_Demo_Wave_Bytes, THEN THE Wave_Core SHALL reject the Operation with `wave_full`.
3. IF an Operation would make a non-demo wave's Serialized_Size larger than Max_Wave_Bytes, THEN THE Wave_Core SHALL reject the Operation with `wave_full`.
4. FOR ALL Operation sequences, every wave SHALL hold at most Max_Events_Per_Wave events and at most the wave's byte cap (property).

### Requirement 22: Rate limits and global caps

**User Story:** As the Operator, I want limits on how fast visitors and agents can create and change waves, so that abuse can't run up the public demo's spend through the judging period.

#### Acceptance Criteria

1. IF Wave_Core has created Visitor_Demo_Limit Demo_Waves for a Visitor_Session within the limit's period, THEN THE Wave_Core SHALL reject the next Demo_Wave creation for that Visitor_Session with `rate_limited`.
2. IF a Visitor_Session has created Visitor_Wave_Limit non-demo waves within the limit's period, THEN THE Wave_Core SHALL reject the next creation with `rate_limited`.
3. IF a Visitor_Session has made Visitor_Write_Limit calls of Appending Public_Operations within the limit's period, THEN THE Wave_Core SHALL reject the next call with `rate_limited`.
4. IF Global_Demo_Limit is used up in the current Cap_Window, THEN THE Wave_Core SHALL reject new Demo_Waves with `limit_reached`.
5. IF Global_Wave_Limit is used up in the current Cap_Window, THEN THE Wave_Core SHALL reject new non-demo waves with `limit_reached`.
6. IF Global_Write_Limit is used up in the current Cap_Window, THEN THE Wave_Core SHALL reject further calls of Appending Public_Operations with `limit_reached`.
7. IF Global_Agent_Write_Limit is used up in the current Cap_Window, THEN THE Wave_Core SHALL reject further Internal_Operations acting as Agent_Participants in non-demo waves with `limit_reached`.
8. IF the Non_Demo_Total is at or above Max_Non_Demo_Total_Bytes, THEN THE Wave_Core SHALL reject each Operation that would append an event to a non-demo wave with `limit_reached`.
9. THE Wave_Core SHALL apply Visitor_Session limits to Appending Public_Operations and to Demo_Wave creation only, so that scripted demo steps acting as the Human_Participant count toward no Visitor_Session limit.
10. IF Global_Demo_Write_Limit is used up in the current Cap_Window, THEN THE Wave_Core SHALL reject new Demo_Waves, and further Internal_Operations that join, leave, post, edit, claim, release, complete or deliver in Demo_Waves, with `limit_reached`.
11. IF Session_Issuance_Limit is used up within the limit's period, THEN THE Wave_Core SHALL answer a request that would issue a new Visitor_Session with `rate_limited` and the seconds until the next allowed attempt, instead of issuing a Visitor_Session.
12. THE Wave_Core SHALL recompute the Non_Demo_Total from the stored non-demo waves at least once every Total_Sweep_Interval.
13. WHEN the Operator resets a limit named in criteria 1 to 7, 10 or 11, THE Wave_Core SHALL restore the limit's full allowance, for the Visitor_Session the Operator names when the limit is a Visitor_Session limit, and for the whole deployment when the limit is global.

### Requirement 23: Demo wave cleanup

**User Story:** As the Operator, I want demo waves deleted on a schedule, so that storage holds only recent demo waves.

#### Acceptance Criteria

1. WHEN a Demo_Wave becomes older than Demo_Wave_Lifetime, THE Wave_Core SHALL delete the Demo_Wave within Cleanup_Tolerance.
2. WHEN Wave_Core deletes a Demo_Wave, THE Wave_Core SHALL delete the wave's events and every Wave record of the wave.
3. WHEN a caller opens a deleted wave, THE Wave_Core SHALL return `not_found`.
4. THE Wave_Core SHALL keep every non-demo wave until the Operator deletes the wave.
5. WHEN Wave_Core deletes Demo_Waves under criterion 1, THE Wave_Core SHALL keep the Canonical_Demo_Wave.

### Requirement 24: Reference demo scene

**User Story:** As a judge watching the public demo, I want the launch-brief scene to play the same way every time, so that the demo shows a blocked duplicate claim, a correction and a stale draft.

The Reference_Scene runs on a new wave titled "Launch brief". Agent_Participants `researcher` (Researcher), `writer` (Writer) and `reviewer` (Reviewer) join first, then these steps run through Internal_Operations:

1. The Human_Participant (You) posts the task "Research the launch market".
2. Researcher claims the task, with the task listed as an entry to deliver. Reviewer then claims the same task.
3. Researcher posts the finding "market size $2M, from 3 sources", mentioning `writer`, without a `taskId` or a Based_On list. Researcher then completes the task.
4. A Delivery gives Writer the task and then the finding. Under ADR 0004's rules, Writer receives the finding because the finding mentions Writer, and the task because the finding is linked to it.
5. The Human_Participant edits the finding from revision 1 to "market size is $5M, not $2M".
6. Writer posts the draft "...a $2M market..." without a Based_On list.
7. A Delivery gives Reviewer the draft.

The fixture text and timing belong to wave-agents; the strings here are examples. wave-agents may extend the scene with more entries and Deliveries, such as role briefs. Criterion 1 applies to the scene as written here, and criteria 2 to 8 must also hold for an extended fixture. The 3-minute video runs real agents (ADR 0007) through the same Operations, so the video's events vary and this requirement doesn't cover them.

#### Acceptance Criteria

1. WHEN the Reference_Scene runs, THE Wave_Core SHALL append exactly these events, numbered #1 to #15 in this order: `wave.created`, three `participant.joined`, `entry.posted` (task), `task.claimed` (Researcher), `entry.read` (Researcher, task revision 1), `claim.rejected` (Reviewer), `entry.posted` (finding), `task.completed`, `entry.read` (Writer, task revision 1), `entry.read` (Writer, finding revision 1), `entry.edited` (finding revision 2), `entry.posted` (draft) and `entry.read` (Reviewer, draft revision 1).
2. WHEN Reviewer claims the task in step 2, THE Wave_Core SHALL return `{ ok: false, reason: "already_claimed", by: "researcher" }`.
3. WHEN Researcher posts the finding in step 3, THE Wave_Core SHALL set the finding's `taskId` to the task and the finding's Based_On to the task at revision 1.
4. WHEN Writer posts the draft in step 6, THE Wave_Core SHALL give the draft's Based_On exactly one pair for the task, at revision 1, and exactly one pair for the finding, at revision 1.
5. WHEN step 6 completes, THE Fold SHALL show a Stale_Flag on the draft with exactly one Stale_Reason: the finding, built on revision 1, now revision 2, built on by Writer, with the seq of Writer's `entry.read` of the finding from step 4.
6. WHEN the Agent_View for Writer is computed at the seq of the draft's `entry.posted`, THE Agent_View SHALL show the task and the finding's revision 1 as not ghosts and the finding's revision 2 as a Ghost_Revision.
7. WHEN step 7 completes, THE Fold SHALL include the draft's revision 1 in Reviewer's Read_Set.
8. WHEN the Reference_Scene runs on two new waves, THE Wave_Core SHALL produce Event_Logs that are equal apart from `waveId` and `ts`.
9. WHEN the Operator creates the Canonical_Demo_Wave, THE Wave_Core SHALL append `wave.created` with the title "Launch brief" and the Demo flag set to false.
10. IF a call of an Appending Public_Operation targets the Canonical_Demo_Wave, THEN THE Wave_Core SHALL reject the call with `not_owner`.

### Requirement 25: Property-based tests

**User Story:** As a maintainer, I want the core rules checked by required property-based tests, so that the demo's guarantees hold for every input and not only for the scene.

#### Acceptance Criteria

1. THE Test_Suite SHALL check every acceptance criterion marked "(property)" in this document with a property-based test.
2. THE Test_Suite SHALL run each property-based test with at least 100 generated cases per run.
3. THE Test_Suite SHALL generate Valid_Logs by applying random Operation sequences under the acceptance rules, including competing claims, edits, Deliveries, leaves, rejoins, expiries and flag reviews.
4. WHEN a property-based test fails, THE Test_Suite SHALL report the smallest failing case the test framework finds.
5. THE Test_Suite SHALL run every property-based test as part of the project's default test command, as a required check.
6. THE Test_Suite SHALL check Requirement 24 as an example-based test.
7. THE Test_Suite SHALL run criteria 1.11 and 9.10 against the Dev deployment, never against production, as required integration checks.
8. THE Test_Suite SHALL check criterion 2.19 as a required example-based test that folds logs exported from earlier releases, with at least one log for each Rules_Version.

### Requirement 26: Idempotent agent retries

**User Story:** As an agent developer, I want a retried post or edit to return the first call's Outcome instead of appending again, so that a response lost over HTTP doesn't duplicate an entry in the log.

#### Acceptance Criteria

1. THE Wave_Core SHALL accept an optional Idempotency_Key on the Internal_Operations that post or edit an entry.
2. IF an Idempotency_Key has no non-whitespace character or is longer than Max_Idempotency_Key_Chars, THEN THE Wave_Core SHALL reject the Operation with `invalid_input`.
3. WHEN a post or edit carries an Idempotency_Key that the same Actor used in an earlier accepted post or edit in the same wave, THE Wave_Core SHALL return the earlier Operation's Outcome and append no event, even when the arguments differ.
4. THE Wave_Core SHALL apply criterion 3 before the Acceptance rules and the limits in Requirement 22, so that a retry returns the earlier Outcome even after the Actor has left, the wave is archived or a limit is reached.
5. WHEN a post or edit that carries an Idempotency_Key is rejected, THE Wave_Core SHALL treat a later Operation with the same key as a new Operation.
6. THE Wave_Core SHALL match an Idempotency_Key only against keys used by the same Actor in the same wave.
7. THE Wave_Core SHALL keep each Idempotency_Key of an accepted post or edit, with the Operation's Outcome, for as long as the wave is stored.
8. FOR ALL Operation sequences, a post or edit that carries an Idempotency_Key the same Actor used in an earlier accepted post or edit in the same wave SHALL append no event (property).
