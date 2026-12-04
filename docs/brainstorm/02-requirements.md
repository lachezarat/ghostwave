# Requirements (acceptance criteria)

Format: WHEN <trigger> THE SYSTEM SHALL <behavior>. Each has a test. All must be demoable.

## Core: shared wave with read/claim state
- **R1** — WHEN a wave is open, THE SYSTEM SHALL show every entry (message/artifact) and, per participant, its state: unread / read / claimed / done.
- **R2** — WHEN a participant claims an entry, THE SYSTEM SHALL mark it claimed with that participant's name and reject other claims with: "already claimed by <name>". Test: two agents claim the same entry; second gets the rejection.
- **R3** — WHEN the claimer marks an entry done or releases it, THE SYSTEM SHALL update the state for all participants within 1 second.
- **R4** — WHEN an agent posts an entry, THE SYSTEM SHALL append it to the wave and mark it unread for every other participant. Test: post as A, check B's state is unread.
- **R5** — WHEN the human edits an entry, THE SYSTEM SHALL keep the previous version accessible via playback (edit history), not overwrite it silently.

## Playback
- **R6** — WHEN the human presses play, THE SYSTEM SHALL replay the wave's events in chronological order, showing entries appear and states change.
- **R7** — WHEN the human drags the scrubber to position T, THE SYSTEM SHALL show the wave exactly as it was at T (entries and states). Test: scrub back; the later entries disappear; scrub forward; they return.
- **R8** — Playback SHALL be read-only: nothing can be posted while scrubbed into the past. Test: input disabled with a "viewing history" state shown.

## Agents
- **R9** — WHEN an agent starts a task in the wave, THE SYSTEM SHALL record it as a participant that can read, claim, post and complete entries.
- **R10** — WHEN two agents run the same lookup designed for the demo, THE SYSTEM SHALL block the duplicate via R2 and record the rejection in the event log (visible in playback).
- **R11** — EVERY state change SHALL be recorded as an event before the UI shows it (log first, then render). Test: kill the UI mid-demo, restart; no state lost.

## Non-functional
- **R12** — The app runs locally with one command; data in a single local store (SQLite or file-based event log).
- **R13** — All demo-critical flows work offline (no required network calls).
- **R14** — Empty states exist for: no waves, open wave with no entries, playback at position 0.
- **R15** — Keyboard: play/pause (space), scrub (arrows) work without a mouse.

## Non-goals (do NOT build)
- Federation between servers (design for it, don't build it).
- User accounts, permissions, invites.
- Real LLM calls in the critical demo path — use scripted agents with fixed outputs (an optional LLM mode is allowed if it can't break the demo).
- Mobile layout. Chat-app features (typing indicators, reactions, threads-in-threads).
