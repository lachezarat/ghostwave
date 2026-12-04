# Review: wave-core requirements

- **Document:** `.kiro/specs/wave-core/requirements.md`
- **Date:** 2026-12-04
- **Reviewers:** two `goldfish` runs in parallel, one with the comprehension lens and one with the consistency lens, each briefed with only the file path and the lens.
- **Verdicts:** both "approve after fixes". Neither found a Blocker.

## Findings both reviewers raised

| Finding | Severity | What changed |
|---|---|---|
| The default Based_On said "the highest revision of each entry named in the reads". The glossary defines an entry's highest revision as its current revision, so a literal reading built Writer's draft on finding v2 and the demo lost its stale flag. | Major | D3 and 13.1 to 13.2 now say: one pair per entry named in the reads, each with the highest revision those reads name. 13.1 names the `task.claimed` event that began the current claim. |
| 1.8 gave `system` as the actor of every scheduled event, but the scripted agents also run as Convex scheduled functions (ADR 0007). | Major (comprehension), Nit (consistency) | `system` is now only the actor of `claim.expired` (1.8, 1.9, glossary). Any Operation that acts as a participant records that participant. |
| 3.9 and 24.8 needed equal logs on two waves, but Entry_Ids only had to be unique. | Major, Nit | Entry_Ids are derived from the seq of `entry.posted` (7.2, glossary). |
| The Reference_Scene fixed 14 events, while UF3, ADR 0004 and F19 expect role briefs and reads at join time. | Major | The scene can be extended by wave-agents. Criterion 1 applies to the scene as written, and criteria 2 to 8 must hold for an extended fixture. The video's real-agent runs are out of this requirement. |
| Demo_Wave creation had no entry point and no Owner, so a visitor could get `not_owner` on the demo's stale-flag actions. | Major, Nit | wave-agents owns the "Run the demo" Operation (glossary). The session a Demo_Wave is created for is its Owner (D2, 4.4). Scripted steps acting as the Human_Participant count toward no visitor limit (22.9). |
| "Reject" meant both an Error_Code and a lost claim. | Major, Nit | Added Claim_Result and Rejected Operation to the glossary. A lost claim is an accepted Operation (D7, 9.4). |
| "Appending Operation" depended on the outcome, so no-op calls escaped the owner check and the write limits. | Major, Nit | Appending Public_Operations are now defined by kind, and every call counts (glossary, 4.5, 22.3, 22.6). |
| Error_Code definitions didn't match their uses (`not_allowed`, `not_found` vs `invalid_input`). | Nit | The Error_Code list in 3.3 now describes each use. |
| The Valid_Log definition missed the seq, `ts` and `waveId` rules, and 13.11 couldn't be checked from a log. | Nit | Valid_Log and 2.11 now include them. 13.11 quantifies over Operation sequences. |
| 2.6 required a role and a join seq for You, who has neither. | Nit | The Human_Participant has an empty role and a latest-join seq of 1 (glossary). |

## Comprehension findings

| Finding | Severity | What changed |
|---|---|---|
| Success data was undefined: Wave_Id on create, Entry_Id on post, Owner status on open. | Major | Added 3.7. |
| "On a deployed Wave_Core" and "at the same moment" were undefined, and Requirement 25 didn't cover those checks. | Major | They now run from a test script on the Dev deployment that starts every call before awaiting any (1.11, 9.10, 25.7). Test scripts on the dev deployment are listed as Internal_Operation callers. |
| The latency, update-size and load-time limits didn't say where they're measured. | Major | The Limits table now gives the start, end and setup for each. Added Live_Update to the glossary. |
| A review could mark a second correction as reviewed if it landed before the click. | Nit | A review now names the revisions the Human_Participant was shown, and is refused with `flag_changed` when they're no longer current (D10, 15.1 and 15.2). |
| Undefined or overloaded terms: `?at=`, "revision task", "why-stale panel", "muted", "custom", "acceptance rules", "counters", "deliver" for browsers, "assigned". | Nit | Each is defined or replaced. Browsers are now "sent" events. Only a Delivery creates reads. D9 says a task that mentions an agent counts as assigned to it. |
| "Defaults the design may tune" conflicted with Accepted ADRs. The limits lacked units and counting rules. | Nit | Values from Accepted ADRs are marked fixed. Limits are Shared_Package constants. Units and the participant count rule are stated. |
| "You" read as the reader in decisions and criteria. It was also unclear who may export. | Nit | Decisions and criteria now say Human_Participant or Owner. Any browser that has a wave open may export (19.1). |

## Consistency findings

| Finding | Severity | What changed |
|---|---|---|
| A repeated claim that lists entries to deliver couldn't return them, and the success shape conflicted with 12.1. | Major | 9.5 appends no `task.claimed` on a repeated claim, and 9.6 still delivers. The Claim_Result carries the delivered entries. |
| Writer never received the task, so the task would show as a ghost in the view as Writer, unlike the mock. No ADR 0004 rule explained Writer's read of the finding. | Major | In step 3 the finding mentions Writer. In step 4 a Delivery gives Writer the task and then the finding. The scene now has 15 events. 24.4 and 24.6 were updated. |
| D4 implied a simple offset from the mock's numbers. | Major | D4 maps the mock's #6, #7 and #8 to #12, #13 and #14. UF5, UF6 and `docs/design/README.md` still use the mock numbers. |
| The global caps didn't fit the Free plan figures in ADR 0001. | Major | The caps were lowered, an agent write cap was added, and the byte cap now blocks growth as well as new waves. The Limits section shows the arithmetic: about 0.7M function calls in 30 days and at most about 140 MiB stored. |
| Deleting non-demo waves conflicted with Accepted ADR 0002, and the ISO `ts` in the export conflicted with ADR 0002's "no conversion". | Major | Only Demo_Waves are deleted, as ADR 0011 already says (D11, Requirement 23). Kept was removed. The export writes `ts` as the stored number (19.2). |
| D1 and D3 stated different rules from the criteria. | Nit | D1 now states the same-text exception. D3 records that a passed Based_On may widen the default, which ADR 0005 doesn't mention. |
| Claim expiry conflicted with the archive rule and the caps. | Nit | 11.4: the claim stays when `claim.expired` can't be appended. D8 says claims in an archived wave stay as they are. |
| "Wave" meant one task, and Task is also an entry kind. | Nit | A wave is now "one shared piece of work". |
| The feature coverage table missed F11 and F20. | Nit | Both added. |

## Rejected or deferred

- **Matrix and flow edits** (consistency 4 and 15): changing F9 and F11 to "core, ui" in `docs/product/feature-matrix.md`, and renumbering UF5 and UF6, are outside this spec. They're listed as follow-ups for wave-ui.
- **Leaving a full wave** (consistency 11): an agent can't leave a wave that is at Max_Events_Per_Wave. Kept as is: nothing else can happen in a full wave either.
- **Role-brief reads in the default Based_On** (consistency 5): briefs a wave-agents fixture delivers after a join are included in the default. They only flag work if someone edits a brief, which is the intended behavior.

## Follow-ups

- **scout:** re-check the Convex Free plan figures behind the Limits table before the design phase. That means function calls, storage and transfer per month, and how live query updates count toward them. Context7 confirmed the transaction limits (16 MiB read, 1 second of user code per query or mutation) and Convex Auth's Anonymous provider on 2026-12-04. None of these platform figures appear in the requirements.
- **wave-ui:** update UF5, UF6 and `docs/design/README.md` to the Reference_Scene's numbering (D4).
- **ADRs:** once the user confirms, record D2 (visitor sessions), D3 (Based_On defaults) and D8 (`wave.archived`) in ADRs. ADR 0004 and ADR 0005 can then move toward Accepted.
