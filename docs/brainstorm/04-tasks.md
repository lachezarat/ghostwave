# Tasks, in order

Each task: build it, check "done when", commit as `T#`.

- **T1 — Scaffold + event log.** Node+TS core, SQLite, `events` table (append-only), health endpoint. *Done when:* an event can be appended and read back; test covers ordering.
- **T2 — Wave API.** Create wave; post entry; claim/release/complete; edit (append-only). 409 on double claim. *Done when:* R2, R4, R11 pass by test.
- **T3 — Human UI, live.** One screen: participants + entries + state chips, live updates. *Done when:* two browser tabs reflect each other's changes; R1, R3, R14 pass.
- **T4 — Playback.** Timeline slider + play/pause over event sequence; frozen-view state; read-only while scrubbing. *Done when:* R6–R8, R15 pass.
- **T5 — Agent runner (scripted).** Three agents (researcher, writer, reviewer) as Node scripts calling the API with fixture outputs; claims + completions visible. *Done when:* the script drives the demo scene from 07 end-to-end.
- **T6 — Duplicate scene.** Reviewer attempts the researcher's lookup; rejection "already claimed by Researcher" appears and is recorded. *Done when:* R10 passes and the rejection is visible in playback.
- **T7 — Demo fixtures + reset.** One command resets to a clean wave; fixtures preload the demo content. *Done when:* `reset && run-demo` reproduces the exact scene twice in a row.
- **T8 — Kiro layer.** Commit specs (this folder → `.kiro/specs/`), steering (05 → `.kiro/steering/`), and one hook (e.g., run tests when core changes). *Done when:* repo has `/.kiro` committed and no secrets.
- **T9 — Polish.** Empty states, keyboard play/scrub, status colors consistent, loading/error states, title/icon. *Done when:* R14, R15 pass and a stranger can use it without explanation.
- **T10 — Demo run.** Script (07) rehearsed twice with timing; record video. *Done when:* under 3:00, zero manual fixes.

Order matters: T6 depends on T5; T10 only starts when T7 is green.
