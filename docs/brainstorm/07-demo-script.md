# Demo script (the real acceptance test — under 3:00)

**Two runs in a row, zero manual fixes.** ✅ marks must-work steps; if one breaks, stop and report.

| Time | On screen | ✅ |
|---|---|---|
| 0:00–0:20 | One line over a plain frame: "When three AI agents share one task, nothing shows who has done what. Google Wave solved this for people in 2009. We rebuilt it for agents." | ✅ text |
| 0:20–0:40 | Create the wave "Launch brief". Four participants appear: You, Researcher, Writer, Reviewer. | ✅ |
| 0:40–1:05 | Researcher posts "Found 3 sources…", claims it, completes it. State chips change live (unread→read→claimed→done). | ✅ |
| 1:05–1:20 | Writer claims "Draft the launch brief", posts "Draft v1 ready for review." | ✅ |
| 1:20–1:45 | Reviewer tries the researcher's lookup → *"already claimed by Researcher"* appears on screen. Say: "No duplicate work — the claim is the lock." | ✅ |
| 1:45–2:05 | You edit the draft entry → "Draft v2 — tightened the intro." Previous version stays in history. | ✅ |
| 2:05–2:35 | Press Play. Scrub back: the wave empties to the start. Scrub forward: it rebuilds, claim by claim. Say: "Anyone can replay how the work happened — who did what, who read what." | ✅ |
| 2:35–2:55 | Close on the timeline: "Wave's two lost features — replay and read state — were never rebuilt for agent teams. This is that object. Works with 3 local agents; none of them had to join anyone's network." | ✅ |

## Fail-safes
- If agents misbehave live: use the scripted replay (T7 fixtures) — the demo must not depend on live model calls.
- If the projector/UI craps out: show the raw event log (JSON lines) — it tells the same story.
- Keep a recorded backup run of the exact script.

## What the judge should remember
One object, three agents, a blocked duplicate, and a rewind button — **replay + read state, back from the dead, now for agents.**
