# Kiro build log · Kiroween 2026

Raw material for the Devpost "How we used Kiro" write-up and the blog post. Entries are tagged by Kiro feature. The format and the `/kiro-log` command are in `.kiro/skills/kiro-log/SKILL.md`.

### 2026-12-04 08:26 · Brainstorm before Kiro
- **Kiro:** none yet
- **What we did:** Brainstormed the idea outside Kiro and saved eight briefing docs (brief, requirements, design, tasks, steering, data contracts, demo script, prior art) as context.
- **Result:** "Wave for Agents": Google Wave's playback and read state rebuilt for AI agent teams, aimed at the Resurrection category.

### 2026-12-04 08:35 · First Kiro pass: rules vs. plan
- **Kiro:** IDE
- **What we did:** Asked Kiro to read the official rules and the briefing docs, then suggest how to continue.
- **Result:** The plan added `/.kiro` as task T8 near the end, but the rules require it at the repo root to show specs, hooks and steering, so the specs should drive the build from the start. Also missing: a LICENSE, a hosted URL for judges, a video under 3:00. The data contract had no event for reads, joins or rejected claims, though requirements R1, R9 and R10 depend on them.
- **Takeaway:** Read the rules with the agent before writing a spec.

### 2026-12-04 09:30 · Prior-art check overturned the brief's novelty claims
- **Kiro:** IDE, subagent
- **What we did:** Ran two subagents in parallel: a research agent to verify prior art and citations, and the introspect agent for Kiro feature facts.
- **Result:** Per-message read receipts for agents already exist (MCP Agent Mail; Zulip since 6.0). Claim-based duplicate blocking exists (Claude Code agent teams, Beads, AgentRoom). A Google Wave revival for agents exists (wavelet). The brief cited Motif's arXiv ID (2607.10531) for AgentRoom, which is really 2608.23740. The open gap: replaying what each agent knew when it acted.
- **Takeaway:** Have the agent verify a brainstorm's claims with sources before turning them into a spec.

### 2026-12-04 09:37 · A build log that maintains itself
- **Kiro:** steering, skill, hook
- **What we did:** Added an always-on steering rule (when to log), a `kiro-log` skill (entry format, `/kiro-log` to distill), and a UserPromptSubmit command hook that copies each prompt into a local raw log.
- **Result:** No extra agent turns: the shell hook costs no credits and the skill loads only when needed. From the hook docs: IDE 1.0 can't create manual hooks, and file-save hooks fire only on agent edits.
- **Quote:** "can we add a skills/rule that updates this file while we are chatting?"

### 2026-12-04 10:19 · Competitor and open-protocol research
- **Kiro:** subagent, MCP
- **What we did:** Ran two research subagents in parallel: one on competitors, one on Matrix and other open protocols. The competitor subagent aborted, so the main agent reran those searches through the Parallel search MCP server.
- **Result:** Group chats of people and agents are now common (Grok Bot, OpenAI dots, Dust, Slack Code, Ando, Alook). Grok Bot's docs use the same Researcher/Writer/Reviewer launch example as our demo and warn that parallel handoffs create duplicate work. None we found replays what each agent knew. Matrix fits as an open transport, but it keeps only each user's latest read receipt, has no compare-and-set for claims, and only lets authors edit.
- **Takeaway:** When a subagent fails, the same MCP tools still work from the main chat.

### 2026-12-04 13:37 · Goldfish and scout, two custom agents after Google's EGM
- **Kiro:** custom agent, steering
- **What we did:** Added two custom agents in `.kiro/agents/`, adapted from Google's Elephant-Goldfish Model. `goldfish` is a read-only reviewer that sees only the document under review. `scout` is a web researcher that can write only to `docs/research/` and must ask before it starts a billable research run. A `review-loop` steering file makes the main chat the lead (the "elephant") and says when to call each agent.
- **Result:** Both agents were available as workspace agents in the same session, with no restart. Scout's first job runs as a background workflow that verifies the competitor research.
- **Takeaway:** Brief a fresh-eyes reviewer with only a file path and a lens. Any explanation in the brief defeats the point.
- **Quote:** "at least lead/reviewer maybe?"

### 2026-12-04 13:37 · Deep research through MCP: what's new and what isn't
- **Kiro:** MCP
- **What we did:** Ran an Exa agent run (high effort, 60 searches, $0.50) that filled an output schema for 19 products, and started a Parallel deep-research run (ultra) on replay, stale work and failure attribution.
- **Result:** The Exa run found no product that replays a multi-agent session as one agent saw it. The other pieces exist separately: enforced claims (Claude Code agent teams, AgentRoom), playback (Agent Replay, OpenHands) and stale-input checks (Auditable AI). Those last leads are unverified until scout checks them. The evaluation angle has numbers behind it: the best automated method names the agent behind a multi-agent failure 53.5% of the time and the step 14.2% of the time (Who&When, ICML 2025).
- **Takeaway:** Give a research run an exclusion list of what you already know and a schema for the answer, so it spends its budget on new leads.

### 2026-12-04 13:37 · Named Ghostwave, repo public
- **Kiro:** IDE, hook
- **What we did:** Picked the name Ghostwave, created the public repo `lachezarat/ghostwave` with an MIT license, and moved the pre-Kiro brainstorm to `docs/brainstorm/` with an "archived" note.
- **Result:** After a session restart, the UserPromptSubmit hook captured prompts as planned. Its raw log stays local through `.gitignore`. A name search found other GhostWaves (an iOS exploit kit from November 2026, a radar company, a Halloween-themed music player), none in this space.
- **Quote:** "headline: Ghostwave"

### 2026-12-04 13:53 · Scout's first run: every feature has prior art
- **Kiro:** custom agent, MCP
- **What we did:** Sent the `scout` custom agent, as a background workflow, to verify the Exa leads and fold in the finished Parallel deep-research report. It wasn't allowed to start new billable runs.
- **Result:** Scout overturned the Exa run's main conclusion. MafiaScope (arXiv 2607.10645) already replays a multi-agent Mafia game from one agent's view, and SpecManager already badges documents "stale" when an upstream one changes. Every one of Ghostwave's six features has prior art; none of the tools checked combine them around one task shared by humans and agents. The main session checked MafiaScope, SpecManager, agentplay and Agent Room against their own pages. Report: `docs/research/2026-12-04-competitors.md`.
- **Takeaway:** A second pass told to prove the team wrong found what a broad search run missed.

### 2026-12-04 14:42 · Convex confirmed, Matrix moved to the end
- **Kiro:** IDE
- **What we did:** Confirmed Convex as the backend and moved Matrix to a read-only mirror, built after the core works.
- **Result:** Convex covers what Matrix can't: transactions that let only the first claim win, a stored history of every read, and free hosting through six weeks of judging. Matrix stays in the plan because federation was Wave's third signature feature.
- **Quote:** "convex is confirmed btw."

### 2026-12-04 14:42 · Reuse scan before the spec
- **Kiro:** MCP
- **What we did:** Searched Convex's docs through Context7 and the web through the Parallel search MCP server for components to reuse. Read wavelet's 20 design notes (ADRs) and Agent Room's MCP tool list.
- **Result:** Convex has an official MCP component (`@convex-dev/mcp`, alpha) that serves an MCP endpoint from the deployment itself, so Ghostwave may not need a separate MCP server. Also reusable: the rate limiter and presence components, plus design lessons. From wavelet: post each agent's role brief into the log, deliver messages by rules, and cap runaway turns. From Agent Room: a long-poll listen tool, and hooks that wake agents.
- **Takeaway:** Check for components before writing infrastructure.
- **Quote:** "no need to reinvent things that already work"

### 2026-12-04 14:42 · A picture of the app before the spec
- **Kiro:** IDE
- **What we did:** Drew the main screen as an SVG mock, and the architecture and demo scene as Mermaid diagrams. Kiro showed them inline as artifacts, and they're saved in `docs/design/`.
- **Result:** The mock shows the moment the pitch is built on. Viewed as Writer, the correction Writer never read appears as a ghost, and the draft built on the old number is flagged stale.
- **Quote:** "what type of presentation i can create to better understand visual the problem, solution and how the app will work"

### 2026-12-04 16:08 · A 13-slide pitch deck through the Flora MCP server
- **Kiro:** MCP, skill
- **What we did:** Connected the Flora MCP server after an auth step and a restart. Following its `flora-batch-generate` skill, we made a style guide board with GPT Image 2.5 Sunburst. Slides 1–2 were made with the board as a reference. After the user checked them, 11 more were made in one batch, each using the board and slides 1–2 as references. Kiro opened every slide to check its text.
- **Result:** 13 slides with a consistent editorial-Halloween look for $1.07, in `docs/pitch/`. Each comparison-table mark was checked against the prompt, and all were correct. Two nits remain: invented dates on two slides, and one quote that says "knew" instead of "read". Slides with 3 references cost $0.081, not the $0.064 list price.
- **Takeaway:** Generate a style board first and pass it as a reference to every slide; letting the model choose layouts gave better slides than our hand-made SVG mock.
- **Quote:** "focus on prompting because the mock u created is terrible, let the model choose layouts"

### 2026-12-04 16:28 · UI brainstorm in three quick rounds with the image model
- **Kiro:** MCP
- **What we did:** Used the same Flora project and the deck's style board to explore the main screen. Round 1 tried four directions (editorial paper, dark mode, swimlanes, a Google Wave homage). Round 2 tested the user's layout: navigation on the left, chat bubbles in the middle, waves on the right, and swimlanes as a Timeline toggle. Round 3 regenerated the two screens that drifted, using the good round 2 screens as references.
- **Result:** Ten mocks for $0.74, kept in `docs/design/ui/` as visual direction, not final design. Passing finished screens back in as references fixed drift better than adding more rules to the prompt.
- **Quote:** "keep in mind this is very quick visual brainstorming and not something that will end up using at 100%"

### 2026-12-04 20:24 · DESIGN.md, ADRs and product docs before the spec
- **Kiro:** steering, hook, MCP
- **What we did:** Looked up Google's DESIGN.md spec, shadcn theming and assistant-ui through web search and Context7, then wrote a spec-compliant `DESIGN.md` (22 colors, 12 type levels, 40 component tokens, with shadcn variable mapping), 11 ADRs, a feature matrix, core user flows and a screens inventory. Added a `fileMatch` steering file for UI files and a PostFileSave hook that lints DESIGN.md.
- **Result:** Google's linter reports 0 errors. Its one warning is a mismatch between the spec and the published CLI (`motion`). The research changed one choice: assistant-ui supports only system, user and assistant roles, so ADR 0010 uses shadcn's June 2026 chat components for the group chat.
- **Quote:** "for the chat UI we use assistant-ui, idk.."

### 2026-12-04 21:14 · wave-core requirements, checked by two goldfish
- **Kiro:** spec, subagent, custom agent, MCP, PBT
- **What we did:** Ran the requirements-first spec workflow for `wave-core`: 25 EARS requirements and 12 settled decisions. They cover identity without accounts, edit rights, the default Based_On when an agent holds no claim, and event numbering. Kiro checked Convex's transaction limits and Convex Auth's anonymous sign-in through Context7. It then ran two `goldfish` reviewers in parallel, with the comprehension and consistency lenses, each given only the file path and the lens.
- **Result:** Both reviewers found, independently, that the default Based_On wording read with the spec's own glossary built Writer's draft on finding v2, so the demo's stale flag would never appear. They also caught global caps that didn't fit the Free plan figures in ADR 0001, non-demo wave deletion that conflicted with Accepted ADR 0002, and a Reference_Scene in which Writer would see the task as a ghost, unlike the mock. All 30 findings were fixed or recorded in `docs/reviews/2026-12-04-wave-core-requirements.md`. The 27 criteria marked "(property)" must be property-based tests (Requirement 25).
- **Takeaway:** A reviewer with no context reads definitions literally. That is how one glossary entry was found to break the demo's main moment.
- **Quote:** "lets do the spec now"

### 2026-12-04 21:25 · Database reads, not function calls, are the tight Free plan limit
- **Kiro:** spec, MCP
- **What we did:** Checked the wave-core requirements' budget against the Convex limits page read through the Parallel search MCP server earlier today.
- **Result:** The budget counts function calls and storage. The Free plan also caps database I/O at 1 GB a month (docs.convex.dev/production/state/limits, checked 2026-12-04). A design where every write re-reads the whole wave would exceed that long before the function-call budget runs out. Carried into the design phase as a constraint.

### 2026-12-05 09:49 · Log quality over the Free plan: Starter hosting, fold in every write
- **Kiro:** spec, MCP
- **What we did:** The first design kept database I/O inside the Free plan with projection tables. The user asked why the free tier should shape the design. Production moved to Convex Cloud's Starter plan, and the design went back to the Accepted ADRs: every mutation folds the wave's log and checks one shared set of rules. ADRs 0001 and 0011 were updated, and ADR 0012 records server-issued visitor sessions.
- **Result:** One copy of the rules instead of three. Checking Convex Auth's CHANGELOG showed that 2.0.0 removed anonymous sign-in, and reading the `convex-helpers` source through Context7 showed that its SessionProvider creates ids in the browser, so the spec issues session tokens from the server. Agent posts and edits gained idempotency keys so retries over HTTP never duplicate entries. The worst-case bill at the caps is about $18 a month with Convex usage limits set.
- **Quote:** "prefer to focus on quality of logs"

### 2026-12-05 09:49 · Two goldfish rounds on the wave-core design
- **Kiro:** custom agent, spec, PBT
- **What we did:** Ran `goldfish` with the design and consistency lenses in parallel, fixed the findings, then ran both again on the revision.
- **Result:** Round 1 found two Blockers: the projection tables quietly reversed Accepted ADRs 0002 and 0003, and rejected calls threw an error that rolled back the rate limiter, so they never counted. Round 2 found two more: the write path folded the whole wave before checking limits, so rate-limited calls still read up to 1 MiB; and a keyed edit that appends no event left no record of its key. Round 2 also caught that using the production `fold` as the property-test oracle was tautological, so rule properties now compute expected values straight from the events. Notes are in `docs/reviews/2026-12-04-wave-core-design.md`.
- **Takeaway:** Re-review after a fix. The first fix introduced the next round's Blockers.

### 2026-12-05 12:34 · wave-core tasks: required property tests, reviewed for readiness
- **Kiro:** spec, custom agent, PBT, MCP
- **What we did:** Generated the wave-core task list with every property-based test required, not optional, so "Run all tasks" can't skip them. Ran `goldfish` with the readiness and consistency lenses in parallel, applied the fixes, then corrected four design points the task list exposed.
- **Result:** Neither review found a Blocker. The main gaps were undefined Operation argument shapes, and a model harness built before the rate limits that would later make it fail. Checking the rate-limiter 0.4.3 source through Context7 showed the planned limit test would have thrown on sharded limits. Checking the Convex bundler source showed it skips files with more than one dot in the name, so test helpers are named `*.testkit.ts` and never deploy. Notes are in `docs/reviews/2026-12-04-wave-core-tasks.md`.
- **Takeaway:** Drafting tasks is a design review of its own: four design mistakes came out before any code was written.
