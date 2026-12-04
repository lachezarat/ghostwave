# Ghostwave: competitor and prior-art check

## 1. Brief

Date: 2026-12-04. Purpose: decide what Ghostwave can claim in its specs, README, video and blog.

Ghostwave features under test: (1) enforced claims, (2) playback scrubber over the whole wave, (3) agent's-eye replay, (4) stale flags, (5) agents join through MCP and the log exports as JSON Lines, (6) recorded waves used for evaluation (failure attribution, re-run from step N).

Questions:
1. Verify the closest products against primary sources: status, first release, traction, and features 1-6.
2. Does any product or paper already ship feature 3 or feature 4 for a team that shares one task?
3. Verify the TraceElephant figures (65.9% agent, 30.3% step) against the paper.
4. Fold in the Parallel run's evaluation findings.
5. Name three honest differentiators and the claims Ghostwave must not make.

Tools and effort:
- Existing Exa agent run `agent_run_e224ae62ca8d4c19acdb98a70bf21927` (effort high, 60 searches, $0.50), used as leads only [1].
- Existing Parallel deep research `trun_6de17b53cc5d45448074344d0a1ca220` (processor ultra). It had completed (2026-12-04 11:35 UTC) at my first status check [2].
- My own checks: about 10 Parallel web searches, 1 Exa search, about 15 page fetches. No new billable runs. The GitHub API timed out, so star counts come from Exa's fetch of each GitHub page on 2026-12-04.

## 2. Summary

- None of features 1-6 is new on its own. Each has shipped or published prior art: enforced claims (Claude Code agent teams, AgentRoom), whole-session scrubbers (agentplay, ORG-2, kaleidoskop), MCP plus a JSONL log (AgentRoom), and re-running from a checkpoint (LangGraph, CrewAI).
- Agent's-eye replay already exists in one research tool. MafiaScope (arXiv 2607.10645, MIT code) has an "impersonate mode" that follows one agent's available information along a timeline and branches from saved states, for games of Mafia. I found nothing that does this for humans and agents sharing one cooperative task. This overturns the Exa run's "none found" lead.
- Stale flags exist. SpecManager, a Claude Code plugin, badges downstream documents "stale" along the dependency chain when an approved upstream document is reopened. agent-coherence warns Claude Code sessions about stale reads and refuses stale writes. REVISE, PlanFence and STORM are 2026 papers on the same problem.
- TraceElephant checks out (ACL 2026 long paper). 65.9% (agent) and 30.3% (step) are the best static method, with ground truth, on full traces. The same method scores 54% and 17% without inputs and metadata, so the stated gains of 22% and 76% are relative.
- The honest pitch is the combination around one shared task: agent's-eye replay for a human-agent team, stale flags that point back into that replay, and one log holding claims, reads and edits. Ghostwave must not claim to be the first Wave revival for agents (wavelet did it), or first at claims, replay, stale detection, MCP or JSONL.

## 3. Findings

### Q1. Closest products

Y = ships it, P = partial, N = not found in the primary source. "Repo" dates are GitHub creation dates, not release dates.

| Product | Status, first release | Traction | 1 Claims | 2 Scrubber | 3 Agent's-eye | 4 Stale | 5 MCP / JSONL | 6 Eval |
|---|---|---|---|---|---|---|---|---|
| Claude Code agent teams [3][4] | Early access: experimental research preview, off by default. Released 2026-02-05 | No feature usage published | Y: "file locking" stops two teammates claiming one task | N | N: live transcript per teammate | N: dependencies only block and unblock | P: teammates load MCP tools; mailboxes are JSON files | N |
| Agent Replay [5] | Open-source project, Apache-2.0. Repo 2026-08-24 | 0★, 1 contributor | N | P: CLI playback, no model calls | N: single agent; logs LLM inputs | P: "stale memory" detector | P: JSON and OTLP export; no MCP | P: 10 deterministic failure detectors and a "suggested replay point"; fork is roadmap Phase 3 |
| Auditable AI [6][7][8] | Open-source project, Apache-2.0. Repo 2026-06-16 | 31★ | N | N: "replay" re-checks one decision | P: `d.read()` plus a dependency snapshot per decision | Y per decision: ROLLBACK when live state no longer justifies it | N found | Y attribution: step locators incl. Who&When judges. N re-run |
| MCP Agent Mail [9][10] | Open-source project. Python repo 2025-10-23, now deprecated; Rust rewrite repo 2026-02-05 | 2,245★ Python, 298★ Rust | P: advisory leases are granted even on conflict; optional pre-commit hook blocks commits | P: Rust TUI has a timeline view, no playback | N: per-recipient delivery cursors exist | N | P: MCP yes; exports Git, SQLite and static bundles | N |
| AgentRoom paper [11] | Paper. arXiv v1 2026-08-24, accepted at NeurIPS 2026 | n/a | Y for files: `room_claim` "rejects if another agent already holds the path"; unclaimed writes still land | N | N | N | Y: MCP tools and an append-only JSONL message log | P: evaluates the protocol, not recorded runs |
| MindRoom [12] | Open-source project, Apache-2.0. Repo 2026-01-19 | 420★ | N found | N: durable history, live tool traces | N | N | P: agents are Matrix users; an MCP gateway shares their tools | N |
| Dust Pods [13][14][15] | Shipped 2026-05-29, no flag | Dust: "3,000+ global organizations" (vendor) | N found: tasks are assigned and started | N | N | N | N found | N |
| OpenHands replay [16]-[19] | Open-source project. Merged 2025-01-18 (headless) and 2025-03-24 (web, behind a feature flag). Now on the legacy V0 docs page | 94,840★ (whole repo) | N | P: re-executes recorded actions | N | N | P: JSON trajectory file | P: "reproduce and optionally, continue"; no attribution |
| LangGraph time travel [20][21] | Open-source project, MIT. Repo 2023-08-09 | 45,796★ | N | P: `get_state_history` API; no viewer on the page | N | N | N | Y re-run: replay and fork from a checkpoint re-execute later nodes. N attribution |
| Agent Room, robinAKL (added) [22] | Open-source project, MIT; hosted beta. Repo 2026-04-13 | 116★ | P: a claim takes a "fenced execution lease"; README doesn't say a second claim is rejected | N: transcript and report export | N | N | P: agents join over MCP; Redis state with a 24 h TTL by default | N: a second agent verifies each task |
| wavelet (main session) [23] | Open-source project, MIT, v0.6.0-beta | n/a | N (README) | N (README) | P: per-participant delivery cursors | Not checked | Y MCP; replayable log | Not checked |

Corrections to the Exa leads [1]:
- Its summary says no primary source shows a multi-agent session replayed from one agent's knowledge state. MafiaScope does (Q2).
- MCP Agent Mail's GitHub license field reads "Other", not MIT. The Python version is no longer maintained.
- Every "first seen" field was "unknown". The dates above fill them in.
- Agent Replay has 0 stars and one contributor. Treat it as a design reference, not a competitor with users.
- "AgentRoom" (the NeurIPS paper) and "Agent Room" (robinAKL, agent-room.com) are different projects. Agent Room is closer to Ghostwave's pitch: agents from several vendors and humans in one room over MCP, with a task board.

### Q2. Prior art for agent's-eye replay and stale flags

How I searched: Parallel web search with about 20 queries (for example "agent's eye view replay", "impersonate mode agent perspective", "per-agent read set reconstruction", "replay shared document as each agent saw it", "stale read detection multi-agent", "invalidate downstream agent outputs", "stale badge dependency changed"), one Exa semantic search, and the leads in [1] and [2]. I read the primary page for each hit. "Not found" means not found in these searches.

Feature 3, closest first:
- **MafiaScope** [24]: paper and MIT code, arXiv v1 2026-07-12, v3 2026-10-30. The game engine "controls which messages reach each player". In the viewer, "impersonate mode focuses on one agent's information and reports", panels are aligned to "the messages available at each step", and "counterfactual replay branches from saved states". This is agent's-eye replay of a multi-agent session, in an adversarial game rather than a shared task.
- **agentplay** [25]: Apache-2.0, 376★, repo 2026-10-14. A scrubber over coding-agent sessions (Claude Code, Codex, Kiro and others) with an "agent lens" that re-scopes the view to one subagent, and a map of files "seen, read or edited". It covers one session and its subagents, not a team.
- **S-Bus** [30]: arXiv 2605.17076. A per-agent DeliveryLog "automatically reconstructs each agent's read set at commit time". No replay UI.
- Raw material that others record but don't replay per agent: kaleidoskop rebuilds which agents received each event in a JSONL replay [28]; MCP Agent Mail Rust keeps per-recipient delivery cursors [10]; MAP-Graph stores `read_by` edges [48]; TraceElephant logs each step's `input_context` [39].
- Not found: a replay of a cooperative task shared by humans and agents, filtered to what one agent had received or read. The Parallel run reached the same conclusion [2].

Feature 4, closest first:
- **SpecManager** [31]: Claude Code plugin, MIT, 27★, repo 2026-05-24. An agent squad works through PRD, architecture, plan and build documents. "Reopen an earlier document and every later one that depended on it gets a gentle 'stale — worth a re-read' badge that follows the chain of dependencies." This is Ghostwave's feature 4 at document level.
- **agent-coherence** [32]: 15★, repo 2026-03-04, site lists v0.16.1 as shipped. It tracks the version each agent last read and refuses stale writes with `stale_view`. Its Claude Code plugin injects "Stale read: … was updated by agent … you previously saw v1".
- **CrewAI** checkpoint forks invalidate downstream tasks after an edited task output [47].
- 2026 papers: REVISE intersects a revision with recorded dependencies to find affected work [33]; PlanFence catches agents acting on plans built from superseded records [34]; STORM rejects writes whose dependencies changed [35]; Concord marks stale observations in an agent's context [36].
- Smaller tools: FreshCtx and since revalidate inputs before actions, over MCP [36]; AgentMash warns about stale reads [37]; Auditable returns ROLLBACK [8].
- Not found: stale flags shown on a replay timeline that link the changed entry, the agent that read the old revision, and the work built on it.

Claim prior art found along the way: Cully ("Concurrent claims have one winner") and SpecWeave (claims with leases plus an append-only `ledger.jsonl`) [37].

### Q3. TraceElephant

Primary source: Chen et al., "Seeing the Whole Elephant: A Benchmark for Failure Attribution in LLM-based Multi-Agent Systems", ACL 2026 long paper, Anthology 2026.acl-long.912 [38]; arXiv 2604.22708, 2026-04-24 [39].

- The paper says: "with complete trace information, it achieves an average attribution accuracy of 65.9% at the agent level and 30.3% at the step level. This represents an improvement of 22% in agent-level accuracy and 76% in step-level accuracy over the performance on output-only traces (i.e., similar to Who&When benchmark)" [38].
- Both figures belong to one method, Static Agentic, with ground truth available. The paper notes that every method scores lower without ground truth.
- The ablation table gives Static Agentic 0.66 and 0.30 on full traces, and 0.54 and 0.17 without inputs and metadata. Those ratios match the stated 22% and 76%, so the gains are relative, not percentage points. The Anthology abstract says "up to 76.5%".
- Re-running candidates in the supplied environment (Dynamic Agentic) lifts step accuracy to 33.3%, which the paper calls a 10% improvement.
- Data: 220 annotated failures from 380 runs of Captain-Agent, Magentic-One and SWE-Agent. Because SWE-Agent is a single-agent scaffold, the attribution unit is a "functional component", not always an agent.

Verdict: the rillor summary [40] is right in substance. Safe wording: "With full traces, the best static method identified the responsible agent 65.9% of the time and the decisive step 30.3% of the time, up from about 54% and 17% with output-only traces." I couldn't open the rillor page (timeout).

### Q4. Evaluation findings from the Parallel run [2]

Forking a recorded run:
- Yes: LangGraph (`update_state` creates a fork, later nodes re-run) and CrewAI (forks accept edited inputs or task outputs).
- Partial: Microsoft Agent Framework (resume from checkpoints); LangSmith, Langfuse, Phoenix, Braintrust, Weave and Google ADK (playground or dataset reruns, not team-state forks); clay-good/agent-replay (its `fork` copies a prefix but "does not execute anything") [49].
- Not established: AgentOps, Galileo, Patronus, OpenAI Agents SDK.

Failure attribution:
- Products turn traces into datasets and scores (LangSmith, Langfuse, Phoenix, Braintrust, Weave, ADK). Patronus Percival localizes errors to spans. None establishes causal attribution to an agent and a step.
- Research: Who&When; AgentTrace (94.9% Hit@1, but on 550 synthetic traces with injected bugs); a contamination study showing the first visible divergence is often downstream of the cause. MAST and TRAIL label failure modes, which is a different task.
- Added by me: TraceElephant's re-execution setting [38]; AgentDebugX, an EMNLP 2026 demo that turns a diagnosis into a re-run from a checkpoint and keeps both branches [44]; Hindsight, an open-source project with deterministic replay and counterfactual attribution [45]; AGDebugger (CHI 2025), which resets and edits earlier agent messages [43]; Auditable's step locators [6].

The run's three suggested evaluation features:
1. **Agent-knowledge contract tests.** Log agent, entry ID, entry revision and a context hash for each read. Test that a reconstructed view never shows a future event and that every cited revision existed.
2. **Stale-dependency regressions with human labels.** Count "stale at commit" separately from "became stale later", and score flag precision and recall against human confirmations.
3. **Frozen-prefix repair trials.** Fork just before a suspected step, change one input, run only the suffix, and compare outcomes. A success supports the hypothesis but doesn't prove it.

Two cautions from the run: keep "what the agent was shown", "what it says it relied on" and "what changing it does" apart; and remember that re-execution repeats LLM and API calls, which LangGraph's docs also warn about [20].

Number check: the Parallel report quotes Who&When at 55.17% (agent) and 25.51% (step). Those are GPT-4o table values from two different settings. The main session's figures, 53.5% and 14.2%, are the abstract's headline [41]. Use the abstract figures in public copy.

### Q5. Differentiators and claims to avoid

Three differentiators, with wording that holds up:
1. **Agent's-eye replay for a shared human-agent task.** "Replay the wave as any one agent saw it: only the entries and messages it had received or read by that moment." Support: "As of 2026-12-04 we found this for Mafia games (MafiaScope) and for one coding session's subagents (agentplay), not for a team sharing one task."
2. **Stale flags that point back into the replay.** "When an entry changes, Ghostwave flags the work built on the old revision and jumps the scrubber to the read behind it." Name SpecManager and agent-coherence as the document-level and file-level versions. The new part is the link between the flag, the read and the timeline.
3. **One log for claims, reads and edits.** Every claim, read, edit and flag is an event in the wave, so one JSONL export serves live work, replay and evaluation. It keeps the input record TraceElephant found matters: without inputs and metadata, the best static method's step accuracy fell from 30% to 17% [38]. Support: "None of the tools we checked combined enforced claims, agent's-eye replay and stale flags."

Claims to avoid:
- "First to revive Google Wave for AI agents." wavelet coordinates Claude Code agents over MCP with Wave's wave/wavelet/blip model [23].
- "First" or "only" for enforced claims (Claude Code agent teams [3], AgentRoom [11], Cully [37]), playback scrubbers (agentplay [25], ORG-2 [27], kaleidoskop [28], Traycer's Agent office timeline [29], ReDel [46]), MCP-joined rooms (Agent Room [22], MCP Agent Mail [9]) or JSONL logs (AgentRoom [11], Mozaik [28], SpecWeave [37]).
- "Nobody replays from an agent's perspective" (MafiaScope [24]) or "nobody flags stale work" (SpecManager [31], agent-coherence [32], CrewAI [47]).
- Any attribution accuracy for Ghostwave. TraceElephant's numbers describe full traces in general, not Ghostwave.
- "Deterministic replay" or "exact re-run from step N". A re-run calls the models again [20].
- "Shows what the agent knew or understood". It shows what the agent received or read, not what the model used [2].

## 4. Unverified or not accessible

- GitHub API timed out. Star counts come from Exa's page fetch on 2026-12-04 and may lag.
- Claude Code agent teams: no usage figures published (not found).
- Agent Room (robinAKL): whether a second claim on a leased task is rejected. The README says "fenced execution lease"; I didn't read its protocol doc.
- kaleidoskop: its "selective live replay" reads as planned, not shipped. Repo date and stars not checked.
- Traycer, ORG-2, Cully, SpecWeave, AgentMash: read from docs only; status and traction not checked.
- OpenHands V1: replay not found in current docs; only the legacy V0 page lists it.
- Auditable: the repo carries an "mcp" topic, but I found no MCP server in the docs I read.
- Taken from the Parallel run without re-fetching: CrewAI, MAP-Graph, PACMI, AgentTrace, Galileo, LangSmith, Langfuse and the other observability tools.
- wavelet: whether its delivery cursors back a per-agent view was not checked beyond the main session's README read.
- rillor.com: page timed out, so its wording comes from the brief.

## 5. Sources

1. Exa agent run output, `docs/research/raw/2026-12-04-exa-competitors.json` (`agent_run_e224ae62ca8d4c19acdb98a70bf21927`), accessed 2026-12-04.
2. Parallel deep research, https://platform.parallel.ai/view/task-run/trun_6de17b53cc5d45448074344d0a1ca220, completed 2026-12-04 11:35 UTC.
3. https://code.claude.com/docs/en/agent-teams, accessed 2026-12-04.
4. https://www.anthropic.com/news/claude-opus-4-6, 2026-02-05.
5. https://github.com/agent-experience/agent-replay, accessed 2026-12-04.
6. https://github.com/yzhao062/auditable, accessed 2026-12-04.
7. https://auditable.run/, accessed 2026-12-04.
8. https://auditable-ai.readthedocs.io/en/latest/realtime-replay/, accessed 2026-12-04.
9. https://github.com/Dicklesworthstone/mcp_agent_mail, accessed 2026-12-04.
10. https://github.com/Dicklesworthstone/mcp_agent_mail_rust, accessed 2026-12-04.
11. https://arxiv.org/abs/2608.23740, v1 2026-08-24, v2 2026-11-12.
12. https://github.com/mindroom-ai/mindroom, accessed 2026-12-04.
13. https://docs.dust.tt/changelog/pods-a-shared-workspace-for-your-team-and-your-agents, 2026-05-29.
14. https://docs.dust.tt/docs/user-documentation/pods/tasks, accessed 2026-12-04.
15. https://dust.tt/, accessed 2026-12-04.
16. https://github.com/All-Hands-AI/OpenHands/pull/6215, merged 2025-01-18.
17. https://github.com/All-Hands-AI/OpenHands/pull/6348, merged 2025-03-24.
18. https://docs.openhands.dev/openhands/usage/v0/advanced/V0_configuration-options, accessed 2026-12-04.
19. https://github.com/OpenHands/OpenHands, accessed 2026-12-04.
20. https://docs.langchain.com/oss/python/langgraph/use-time-travel, accessed 2026-12-04.
21. https://github.com/langchain-ai/langgraph, accessed 2026-12-04.
22. https://github.com/robinAKL/agent-room, accessed 2026-12-04.
23. https://git.sr.ht/~ninjapanzer/wavelet, verified by the main session, 2026-12-04.
24. https://arxiv.org/abs/2607.10645 (v1 2026-07-12, v3 2026-10-30); code https://github.com/karpovilia/mafiascope.
25. https://github.com/Entelligence-AI/agentplay, accessed 2026-12-04.
26. https://github.com/Cerlancism/agent-timeline, accessed 2026-12-04 (similar viewer, 5★, repo 2026-11-02).
27. https://www.org2.ai/docs/replay and https://github.com/org2AI/ORG2, accessed 2026-12-04.
28. https://jigjoy.ai/blog/multi-agent-ai-replay-system and https://github.com/jigjoy-ai/kaleidoskop, accessed 2026-12-04.
29. https://docs.traycer.ai/concepts/agent-to-agent, accessed 2026-12-04.
30. https://arxiv.org/html/2605.17076 (S-Bus), accessed 2026-12-04.
31. https://github.com/joanseg/specmanager, accessed 2026-12-04.
32. https://agent-coherence.dev/, https://github.com/cohexa-ai/agent-coherence, https://github.com/Cohexa-ai/agent-coherence-plugin, accessed 2026-12-04.
33. https://arxiv.org/html/2609.00643 (REVISE), accessed 2026-12-04.
34. https://arxiv.org/html/2609.03340 (PlanFence), accessed 2026-12-04.
35. https://arxiv.org/html/2605.20563 (STORM), accessed 2026-12-04.
36. https://github.com/FFFFFFFANG1/Concord, https://github.com/Hyperwise-LLC/freshctx, https://github.com/LNSHRIVAS/since, accessed 2026-12-04.
37. https://docs.cully.net/team-workflows, https://spec-weave.com/docs/guides/agent-teams-and-swarms, https://agentmash.dev/how, accessed 2026-12-04.
38. https://aclanthology.org/2026.acl-long.912 and https://aclanthology.org/2026.acl-long.912.pdf, ACL 2026 (July 2026).
39. https://arxiv.org/abs/2604.22708 (2026-04-24), https://arxiv.org/html/2604.22708v1, https://github.com/TraceElephant/TraceElephant.
40. https://rillor.com/insights/why-multi-agent-llm-systems-fail/report, secondary; not accessible (timeout) on 2026-12-04.
41. https://arxiv.org/abs/2505.00212 (Who&When), verified by the main session.
42. https://arxiv.org/abs/2503.13657 (MAST), verified by the main session.
43. https://dl.acm.org/doi/10.1145/3706598.3713581 (AGDebugger, CHI 2025), 2025-04-25.
44. https://aclanthology.org/2026.emnlp-demos.52.pdf (AgentDebugX), 2026-10-09.
45. https://github.com/HassanHassnain/hindsight-agents, accessed 2026-12-04.
46. https://aclanthology.org/2024.emnlp-demo.17.pdf (ReDel, EMNLP 2024 demo).
47. https://docs.crewai.com/en/concepts/checkpointing, via [2], not re-fetched.
48. https://arxiv.org/abs/2608.10509 (MAP-Graph), via [2], not re-fetched.
49. https://github.com/clay-good/agent-replay, via [2], not re-fetched.
