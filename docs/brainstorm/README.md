# Wave for Agents — briefing folder

> **Archived brainstorm (4 Dec 2026).** These notes were written before any research in Kiro and are kept to show how the idea changed. Some claims here turned out to be wrong, such as "neither ships today" and the arXiv ID given for AgentRoom. See `docs/research/` and `docs/kiro-log.md` for the corrections. The project is now called Ghostwave, and spec mode will replace these files with `.kiro/specs/`.

Hand this folder to the coding agent (Kiro or any other). Read order: **01 → 02 → 03 → 06 → 07**, then implement with **04**, keeping **05** as standing context.

| File | What it answers |
|---|---|
| 01-product-brief.md | Why this product exists |
| 02-requirements.md | What "done" means (testable) |
| 03-design.md | How it's built (defaults chosen — don't re-decide) |
| 04-tasks.md | What to build, in order |
| 05-steering.md | Standing rules (tech + style). For Kiro: split into `.kiro/steering/*.md` |
| 06-data-contracts.md | Exact shapes: events, waves, claims |
| 07-demo-script.md | The 3-minute demo = the real acceptance test |
| 08-prior-art.md | What exists; how this differs |

## Iteration protocol (how the agent should work)
1. **Report in checkpoints**: after each task in 04, state what works and what's next. No silent scope additions.
2. **Ask, don't decide** when: the demo script needs changing, a data contract changes, or a new dependency is wanted.
3. **Failure rule**: if any step marked ✅ in 07-demo-script breaks, stop and report — don't build around it.
4. **No secrets in the repo.** Fixtures and sample data only.
5. **Commit frequently** with messages naming the task ID (T1, T2…).

## Definition of victory
The demo script (07) runs end-to-end twice in a row without manual fixing. Everything else is secondary.
