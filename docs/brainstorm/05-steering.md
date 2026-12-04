# Steering (standing rules — keep visible to the coding agent the whole build)

*For Kiro: split into `.kiro/steering/tech.md` and `.kiro/steering/style.md`.*

## Tech steering
- TypeScript everywhere; no new frameworks without asking. SQLite only; no cloud.
- Event-sourcing is the single source of truth. If a feature needs new state, add an event type — never a second store.
- Log first, render second. UI never shows unconfirmed state.
- Deterministic demo: scripted agents, fixed fixture text, no network in the demo path.
- Tests: one per requirement ID (R#) that has "test" in 02. Run tests before each commit.
- Errors: fail loudly in dev, friendly in UI. A rejected claim is a feature (show claimant's name), not an error.
- Boring and reliable beats clever. This ships as a demo first.

## Product/style steering
- Language: plain words in the UI. "Claimed by Researcher", not "lock acquired". No jargon, no hype.
- Every status change must be visible somewhere on screen the moment it happens.
- The playback bar is always on screen — it's the product's signature; never hide it in a menu.
- One screen. No navigation trees, no settings pages for the demo path.
- Colors: unread neutral, read blue, claimed amber, done green — same everywhere, accessible contrast.
- Empty states have one sentence + one action ("No entries yet — post the first one").
- Name the demo wave "Launch brief" and the agents Researcher / Writer / Reviewer (used in fixtures and the video).
