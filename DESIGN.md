---
version: alpha
name: Ghostwave
description: Editorial-Halloween design system for Ghostwave, a shared workspace where AI agents and people work on one task. Warm paper, ink type and one pumpkin accent for what needs attention. Unseen items are drawn as ghosts.
colors:
  primary: "#141414"
  on-primary: "#F4EFE6"
  primary-hover: "#2B2926"
  secondary: "#6B665E"
  tertiary: "#FF5A1F"
  on-tertiary: "#141414"
  tertiary-text: "#B8400F"
  tertiary-tint: "#FBE3D6"
  neutral: "#F4EFE6"
  surface: "#F4EFE6"
  surface-raised: "#FAF7F1"
  surface-sunken: "#ECE6DB"
  surface-history: "#EFE9DF"
  on-surface: "#141414"
  on-surface-muted: "#6B665E"
  outline: "#D6CFC2"
  outline-strong: "#8C877F"
  ghost: "#DCD6CB"
  ghost-wash: "#EAE4DA"
  on-ghost: "#6B665E"
  error: "#B42318"
  on-error: "#FFFFFF"
typography:
  display-lg:
    fontFamily: Playfair Display
    fontSize: 56px
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Playfair Display
    fontSize: 36px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Playfair Display
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Playfair Display
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.55
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.45
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.2
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.2
  label-caps:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.12em
  mono-md:
    fontFamily: IBM Plex Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
  mono-sm:
    fontFamily: IBM Plex Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
rounded:
  none: 0px
  sm: 4px
  md: 6px
  lg: 8px
  xl: 12px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
  4xl: 64px
  gutter: 24px
  sidebar-left: 264px
  sidebar-right: 320px
  chat-max: 760px
  header: 64px
  scrubber: 72px
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  playhead-move:
    duration: 180ms
    delay: 0ms
    timingFunction: ease-out
  replay-step:
    duration: 250ms
    delay: 0ms
    timingFunction: linear
  ghost-reveal:
    duration: 400ms
    delay: 0ms
    timingFunction: ease-out
components:
  page:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
  page-history:
    backgroundColor: "{colors.surface-history}"
    textColor: "{colors.on-surface}"
  link-attention:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.tertiary-text}"
    typography: "{typography.label-md}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    padding: 12px
    height: 36px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-secondary:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    padding: 12px
    height: 36px
  button-secondary-hover:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.on-surface}"
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    padding: 8px
    height: 32px
  button-destructive:
    backgroundColor: "{colors.error}"
    textColor: "{colors.on-error}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    padding: 12px
    height: 36px
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 12px
    height: 40px
  input-disabled:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.on-surface-muted}"
  pill-claimed:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 8px
    height: 24px
  pill-done:
    backgroundColor: "{colors.ghost}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 8px
    height: 24px
  pill-stale:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-tertiary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 8px
    height: 24px
  pill-never-read:
    backgroundColor: "{colors.ghost-wash}"
    textColor: "{colors.on-ghost}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 8px
    height: 24px
  badge-unread:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-tertiary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    size: 20px
  avatar:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    size: 32px
  avatar-human:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    size: 32px
  bubble-human:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.xl}"
    padding: 12px
  bubble-agent:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.xl}"
    padding: 12px
  bubble-ghost:
    backgroundColor: "{colors.ghost-wash}"
    textColor: "{colors.on-ghost}"
    typography: "{typography.body-md}"
    rounded: "{rounded.xl}"
    padding: 12px
  bubble-spotlight:
    backgroundColor: "{colors.tertiary-tint}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xl}"
    padding: 12px
  marker-system:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.mono-sm}"
    padding: 8px
  entry-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 12px
  sidebar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    width: 264px
  sidebar-item:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    height: 36px
  sidebar-item-active:
    backgroundColor: "{colors.tertiary-tint}"
    textColor: "{colors.on-surface}"
  section-label:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.label-caps}"
  wave-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.headline-sm}"
    rounded: "{rounded.lg}"
    padding: 12px
  wave-row-selected:
    backgroundColor: "{colors.tertiary-tint}"
    textColor: "{colors.on-surface}"
  history-banner:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    height: 40px
  scrubber:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.mono-sm}"
    height: 72px
  scrubber-playhead:
    backgroundColor: "{colors.tertiary}"
    rounded: "{rounded.full}"
    size: 14px
  scrubber-tick:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 8px
  scrubber-tick-future:
    backgroundColor: "{colors.outline-strong}"
    rounded: "{rounded.full}"
    size: 8px
  lane:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    height: 96px
  lane-active:
    backgroundColor: "{colors.tertiary-tint}"
    textColor: "{colors.on-surface}"
  panel:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    width: 320px
  tooltip:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: 8px
  kbd:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.on-surface}"
    typography: "{typography.mono-sm}"
    rounded: "{rounded.sm}"
    padding: 4px
---

# Ghostwave design system

This file follows Google's [DESIGN.md spec](https://github.com/google-labs-code/design.md) (version alpha). The YAML front matter holds the exact token values; the sections below explain how to use them. Every UI change must follow this file. Check it with `npx @google/design.md lint DESIGN.md`. The linter should report 0 errors. Its one remaining warning, that `motion` isn't a recognized key, is expected: the spec defines `motion`, but the published CLI doesn't support it yet, so `motion` tokens are copied into CSS by hand.

Visual references: `docs/pitch/00-style-board.png` (brand) and the screens in `docs/design/ui/` (`r2-1-live.png`, `r3-2-history-chat.png`, `r2-3-history-timeline.png`, `r3-4-stale-details.png`). The mocks set the direction; where a mock and this file disagree, this file wins.

## Overview

Ghostwave looks like a carefully typeset newspaper that became software. Warm bone paper, ink-black type and hairline rules carry almost everything. A single pumpkin orange marks what needs attention right now, and nothing else. The Halloween theme comes from one idea used with restraint: anything an agent never saw is drawn as a ghost, a faded card with a dashed outline and a small single-line ghost glyph.

- **Personality:** calm, precise, a little witty. Editorial, not a party flyer. It should feel trustworthy enough for people reviewing an agent team's work.
- **Audience:** people who run AI agent teams, people who build agent platforms, and reviewers. They scan a lot of activity, so the layout favors legibility and clear structure over decoration.
- **Density:** medium. Generous margins around the wave, compact rows in the sidebars, monospace metadata kept small.
- **Two modes, one look:** *live* (you can post) and *history* (read-only replay). History mode is the same screen with a slightly darker paper (`surface-history`), a banner and a disabled composer. It never changes layout.

## Colors

The palette is paper, ink and one accent. Use semantic tokens in code (`bg-background`, `text-muted-foreground`, `bg-attention`), never hex values. The shadcn variable names are mapped under Implementation.

- **Ink (`primary` #141414):** all body text, headlines, icons, human bubbles, primary buttons and focus rings.
- **Bone paper (`surface` / `neutral` #F4EFE6):** the background of every screen.
- **Raised paper (`surface-raised` #FAF7F1):** agent bubbles, inputs, panels and popovers. It's one step lighter than the page, and with a hairline it replaces shadows.
- **Sunken paper (`surface-sunken` #ECE6DB):** hover fills, the history banner, keyboard hints, disabled inputs.
- **History paper (`surface-history` #EFE9DF):** the center column background while you view history.
- **Muted ink (`secondary` / `on-surface-muted` #6B665E):** secondary text: names, timestamps, captions, system markers. 5.0:1 on bone.
- **Ash (`outline-strong` #8C877F):** input borders, future scrubber ticks, the dashed ghost outline, disabled icons. 3.1:1 on bone, so **never use it for text**.
- **Hairline (`outline` #D6CFC2):** dividers and card borders that carry no meaning on their own.
- **Pumpkin (`tertiary` #FF5A1F):** the attention color. It's used only for:
  - stale pills,
  - the replay playhead,
  - unread counts,
  - the live dot,
  - the tinted selection in sidebars and lanes (`tertiary-tint` #FBE3D6).

  It's 2.7:1 on bone, so **pumpkin is never a text color on paper**. Text on a pumpkin fill is ink (5.9:1). When orange text is needed, such as the "Jump to Writer's read" link, use `tertiary-text` #B8400F (4.9:1 on bone).
- **Ghost (`ghost` #DCD6CB, `ghost-wash` #EAE4DA, `on-ghost` #6B665E):** "Done" pills, and ghost bubbles for entries the selected agent never received or read. Ghost text stays readable (4.5:1 on `ghost-wash`); the ghost effect comes from the dashed outline, the glyph and the lighter fill, not from low contrast.
- **Error (`error` #B42318):** system failures only, such as a failed post or a lost connection. A rejected claim is not an error. It's normal behavior and is drawn in ink with an "×" icon.

There is no per-agent color. Agents are told apart by name, monogram and avatar pattern (see Components), so the one-accent rule holds and nothing depends on color alone. Dark mode is planned for later. When it comes, it inverts paper and ink and keeps the same single accent.

## Typography

Three families, each with one job:

- **Playfair Display** (serif) for titles: the wave title, panel titles, wave names in the list, empty-state headlines. Never for interface controls or body text.
- **Inter** (sans) for everything you read or click: message text, buttons, labels, sidebars.
- **IBM Plex Mono** for data: event numbers (`#8`), times (`09:52`), event types (`entry.read`), the event log, keyboard hints.

All three are free under the SIL Open Font License; self-host them or load them from Google Fonts.

Levels and where they go:

| Token | Use |
|---|---|
| `display-lg` | Landing and empty-state headline only |
| `headline-lg` | Wave title at the top of the center column |
| `headline-md` | Panel titles ("Why is Draft v1 stale?"), dialog titles |
| `headline-sm` | Wave names in the right sidebar |
| `body-lg` | Empty-state and onboarding paragraphs |
| `body-md` | Message text, card text, default UI text |
| `body-sm` | Captions, helper text, tooltips |
| `label-md` | Buttons, sidebar items, participant names, banners |
| `label-sm` | Pills and badges |
| `label-caps` | Section labels in sidebars ("IN THIS WAVE"), uppercase |
| `mono-md` | Event log rows |
| `mono-sm` | Times, event numbers, system markers, scrubber labels |

Use at most two weights per family on one screen. Turn on tabular figures (`font-variant-numeric: tabular-nums`) for times, counts and event numbers so they don't shift during replay.

## Layout

The app is one screen with three columns: navigation and the people in the wave on the left, the wave in the middle, and the list of waves (or a details panel) on the right. Spacing uses a 4 px base, mostly in steps of 8 px.

```
┌────────────┬──────────────────────────────────────┬──────────────┐
│ Left 264   │ Header 64: title · Chat/Timeline ·   │ Right 320    │
│ Logo       │            View as                   │ Search       │
│ Navigation │ (History banner 40, history only)    │ New wave     │
│ In this    │ Chat (max 760, centered) or Timeline │ Wave list    │
│ wave       │ (full width)                         │  or          │
│            │ Composer                             │ Details      │
│            ├──────────────────────────────────────┤ panel        │
│            │ Scrubber 72 (always visible)         │              │
└────────────┴──────────────────────────────────────┴──────────────┘
```

- **Left sidebar** (`sidebar-left` 264 px): logo, navigation (Inbox, Waves, Agents, Archive) and the "In this wave" participant list. Collapses to icons below 1280 px.
- **Center:** a header (64 px), the history banner when in history mode, then the chat or the timeline, then the composer. The chat column is at most 760 px wide and centered. The timeline uses the full center width and scrolls sideways.
- **Right sidebar** (`sidebar-right` 320 px): the list of waves. It's replaced by a details panel, such as "Why is Draft v1 stale?", which has a close button that brings the list back. Below 1024 px it becomes a sheet that slides over.
- **Scrubber** (72 px): pinned to the bottom of the center column, visible in both modes. It's the product's signature, so never hide it in a menu.
- **Gutters:** 24 px around columns and between major blocks. 16 px inside panels. 12 px between bubbles from different senders, 4 px between grouped bubbles from the same sender.
- **Target:** desktop first (1280–1600 px). Below 768 px, show only the center column, with the sidebars behind buttons. Mobile isn't a hackathon goal.

## Elevation & Depth

The design is flat, like print. Hierarchy comes from tone (bone, raised and sunken paper), hairlines (`outline`) and type, never from shadows on page content.

- Cards, bubbles and panels use a 1 px `outline` border, or a raised surface with no border.
- The one exception is floating layers: dropdowns, popovers, tooltips and dialogs. They get a 1 px `outline` border plus one soft shadow, `0 8px 24px rgba(20, 20, 20, 0.08)`. Dialogs also dim the page behind them with ink at 20% opacity.
- The history banner and the sticky header separate from content with a hairline, not a shadow.

## Shapes

Soft rectangles with modest corners. Nothing is fully sharp, and nothing is bubbly.

- `rounded.lg` (8 px): buttons, inputs, cards inside bubbles, sidebar items, wave rows.
- `rounded.xl` (12 px): chat bubbles and dialogs.
- `rounded.md` (6 px): tooltips and menus. `rounded.sm` (4 px): keyboard hints and small chips.
- `rounded.full`: pills, badges, avatars, the playhead and scrubber ticks.
- **The ghost glyph** is the one organic shape: a single continuous ink line, with a wavy hem that doubles as a wave line. Draw it from one SVG at 16, 20 and 32 px, stroke 1.5 px, with no fill except two ink dots for eyes.
- **Dashed outlines** mean "never received or read by the selected agent". Use 1 px `outline-strong`, dash 4 px and gap 3 px. Don't use dashes for anything else, including empty drop zones.

## Motion & Micro-interaction

Motion is quick and quiet. It explains changes and never decorates.

- **State changes** (`state-change`, 120 ms ease-out): hovers, toggles, pill state changes, unread counts.
- **Surfaces** (`surface-enter` 220 ms, `surface-exit` 150 ms): the details panel slides in from the right, and dialogs and menus fade and scale from 98%.
- **Replay:** pressing play steps through events at `replay-step` (250 ms per event, so 4 events a second). The playhead moves with `playhead-move` (180 ms ease-out). Each new entry fades in from 0 to 100% opacity and rises 4 px, using the same 180 ms.
- **Ghosts** (`ghost-reveal`, 400 ms ease-out): when you switch "View as", unseen entries fade to their ghost style instead of jumping. This is the only slow motion in the app, and it's the product's key moment.
- **Live dot:** the one looping animation, a 1.6 s opacity pulse on the pumpkin live dot. It stops in history mode.
- Animate only `opacity` and `transform`. With `prefers-reduced-motion`, remove movement and keep instant opacity changes, and replay jumps from event to event without fading.

## Voice & Content Strategy

- **Tone:** plain, precise, calm. No exclamation marks, no hype, no jokes in system text. The ghost theme lives in the visuals, not in puns.
- **Capitalization:** sentence case everywhere: titles, buttons, labels and menus. Section labels in the sidebars are the one exception; they use uppercase through `label-caps`, but are written in sentence case in code.
- **Terms.** Use these words and never their synonyms:
  - **wave**, never room, thread, channel or project.
  - **entry**: anything posted in a wave. Its kinds are **task**, **finding**, **draft** and **message**.
  - **participant**: an agent or a person. The current human is always **You**.
  - **claim**: "Claimed by Researcher", "already claimed by Researcher".
  - **read**: what an agent received or read. Never say an agent "knew", "understood" or "saw" an entry.
  - **stale**: built on an older version of an entry.
  - **never read by Writer**: the label for a ghost.
  - **history** and **live**: "Viewing history as Writer · read-only", "Back to live". The control is **replay**.
  - **view as**: "View as: Writer", "View as: Everyone".
  - **event**: one line in the log, shown as `#8`.
- **Buttons:** verb phrases that name the outcome, such as "New wave", "Run the demo", "Ask Writer to revise", "Mark as reviewed", "Download log (.jsonl)" or "Back to live". Never "OK" or "Submit".
- **Empty states:** one sentence that says what belongs here, plus one action. For example, "No waves yet. Start one, or run the demo to watch three agents work."
- **Errors:** say what failed and what to do next. For example, "Couldn't post your entry. Check your connection and try again." A rejected claim is shown as information, not as an error.
- **Numbers and time:** 24-hour times in monospace (`09:52`). Inside a wave, show times only; show dates only in the wave list ("May 19") and on hover. Event numbers always use `#` (`#8`). Counts are numerals ("3 unread"). Write "Event 8 of 9".

## Components

Components are built from shadcn/ui (Tailwind v4) and themed only through the variables under Implementation. The chat uses shadcn's chat components (Message, Bubble, Marker, Message Scroller); see `docs/adr/0010-chat-ui-shadcn-chat-components.md`.

**Buttons.** Primary is ink with bone text. Use one primary per area, such as "New wave" in the right sidebar or "Ask Writer to revise" in a panel. Secondary is raised paper with a 1 px `outline-strong` border. Ghost buttons are for icon actions. Buttons are never pumpkin: pumpkin means attention, not action. Hover moves one tone (ink to `primary-hover`, raised to sunken). Focus shows a 2 px ink ring with a 2 px offset.

**Pills** (shadcn Badge) show an entry's status:
- `pill-claimed`: raised paper, 1 px ink border, ink text. "Claimed by Researcher".
- `pill-done`: ghost fill, ink text. "Done".
- `pill-stale`: pumpkin fill, ink text. "Stale: built on Finding v1, now v2". Short form: "Stale".
- `pill-never-read`: ghost-wash fill, muted text, with an eye-off icon. "Never read by Writer".

**Unread badge:** a pumpkin circle with an ink number, used only for unread counts.

**Avatars.** People get a solid ink circle with a bone monogram. Each agent gets a raised circle with an ink monogram over a fine line pattern, so agents differ without color:
- Researcher: horizontal lines.
- Writer: diagonal hatching.
- Reviewer: a dot grid.
- Further agents: crosshatch, vertical lines, then concentric rings.

A status dot sits at the bottom right. It's pumpkin when the agent is working live, ink when idle, and absent in history mode.

**Chat bubbles** (shadcn Message and Bubble):
- Your entries are on the right: `bubble-human`, ink with bone text.
- Agent entries are on the left: `bubble-agent`, raised paper with a hairline.
- Each message has a header with the name in `label-md` and the time in `mono-sm`, plus the avatar on the outer side.
- Consecutive bubbles from the same sender within 2 minutes are grouped (shadcn BubbleGroup) and share one header.
- Structured entries sit as an `entry-card` inside the bubble: a task card with its title and pills, a finding with source chips, an edit card ("Edited Finding → v2") or a draft.
- Source chips show "Source 1, Source 2…" with the domain only if the agent supplied one. Never invent real outlet names.

**Ghost bubble** (`bubble-ghost`): an entry the selected agent never received or read. It keeps its normal side and size, so the conversation doesn't reflow, but has a ghost-wash fill, a 1 px dashed `outline-strong` border, a 16 px ghost glyph and a `pill-never-read` underneath. Ghosts appear only when "View as" is set to an agent.

**Spotlight** (`bubble-spotlight`): when a stale flag jumps to a read, the read entry gets a pumpkin-tint fill and a 1 px pumpkin border, and a marker underneath says "#6 · 09:31 · Writer read this version". Every other bubble dims to 50% opacity.

**System markers** (shadcn Marker) are centered rows in `mono-sm` and muted ink. They show events that aren't entries: "#3 Reviewer tried to claim this task · already claimed by Researcher", "Researcher joined", "Claim expired". A rejected claim gets a small ink "×" icon.

**Read receipts:** a line under an entry, in `mono-sm` with an eye icon: "Read by Writer · #6". With several readers: "Read by Writer and Reviewer". Receipts show in both modes.

**Composer** (shadcn Input Group): an attach button, the input "Message the wave, or type / for a task", a `kbd` hint and a send button. In history mode the input is disabled and reads "Posting is paused while you view history".

**Header:** the wave title (`headline-lg`) and an avatar stack with a count ("4 people") on the left. On the right, the "Chat · Timeline" toggle (shadcn Toggle Group: the selected option is ink with bone text, the other is raised), the "View as" select (shadcn Select: Everyone, then each agent), and an overflow menu.

**History banner** (`history-banner`): a sunken paper strip at the top of the center column with a ghost glyph, "Viewing history as Writer · read-only" (or "Viewing history · read-only" when viewing as everyone) and a secondary "Back to live" button. It appears only in history mode.

**Scrubber** (built on shadcn Slider plus a custom track):
- **Controls:** play/pause on the left as a 40 px circle, ink outline in live mode and ink fill while playing.
- **Ticks:** one tick per event (`scrubber-tick`), with ticks after the playhead in `outline-strong`.
- **Playhead:** pumpkin (`scrubber-playhead`) with a label above it naming the event ("Writer posts the draft"). In live mode it sits at the end and is labelled "Live".
- **Readout:** "Event 8 of 9 · 09:52" in `mono-sm` on the right, plus the hint `Space` play · `←` `→` step.
- **Many events:** above 60, ticks merge into a density bar and step markers show only for entries.
- **Keyboard:** Space plays and pauses, the arrows step, Shift+arrows step by 10, Home and End jump to the start and the end (live).
- **Links:** every playhead position is in the URL (`?at=8&as=writer`), so a moment can be shared.

**Timeline (swimlanes):**
- **Lanes:** one row per participant (`lane`, 96 px), with the avatar and name in a 120 px label column.
- **Time axis:** a monospace axis at the top with one column per event (`#1 09:10`). Entries are compact cards in their author's lane.
- **Reads:** a thin curved 1 px ink line from the entry to a small dot in the reader's lane, labelled "Read Finding v1".
- **Viewing as an agent:** that agent's lane uses `lane-active` with a 2 px pumpkin left edge.
- **Playhead and future:** a vertical 2 px pumpkin line marks the playhead, and everything after it drops to 40% opacity. Ghost cards follow the ghost bubble rules.

**Right sidebar rows** (`wave-row`): the wave name in `headline-sm`, a one-line preview ("Writer: Draft v1 ready for review") in `body-sm` muted, the time in `mono-sm` and an unread badge. The selected wave uses `wave-row-selected` with a 2 px pumpkin left edge, and a live wave shows the pumpkin live dot before its name.

**Details panel** (`panel`, shadcn Sheet on small screens, inline on desktop):
- **Header:** a `headline-md` title with a close button.
- **Chain:** a vertical list of rows connected by 1 px lines. Each row has a numbered circle (ink outline, filled pumpkin for the current step), a `mono-sm` line ("#6 · 09:31"), a `label-md` title and a muted detail.
- **Missed version:** a divider, then the newer version the agent never read, drawn in ghost style.
- **Actions:** at the bottom, a primary and a secondary button with the note "Flags warn. They never block."

**Event log** (shadcn Table inside a Sheet or Collapsible): `mono-md` rows with number, type and actor; the current event is highlighted with `tertiary-tint`, and a secondary "Download log (.jsonl)" button.

**Dialogs** (shadcn Dialog): "New wave" (title, first task, agents to add) and "Connect an agent" (MCP URL, API key, copyable snippets). They use `rounded.xl` and the floating-layer shadow.

**Toasts** (shadcn Sonner): bottom center, ink background, bone text, at most one at a time, for confirmations like "Log downloaded". Never for claim rejections; those belong in the wave.

**Iconography:** Lucide icons (shadcn's default) at 16 px in dense UI and 20 px in navigation, stroke 1.5. The ghost glyph is the only custom icon.

## Do's and Don'ts

- **Do** keep pumpkin for attention only: stale, playhead, unread, live and selection tint. If two pumpkin things compete on one screen, one of them is wrong.
- **Don't** make buttons, links or headings pumpkin, or put pumpkin text on paper. Use `tertiary-text` for the rare orange link.
- **Do** show every claim, read, edit and rejection somewhere on screen at the moment it happens.
- **Don't** show anything in history mode that happened after the playhead.
- **Do** draw ghosts with a dashed outline, the glyph and a label, and keep their text readable.
- **Don't** use dashed outlines, translucency or the ghost glyph for anything except "never received or read".
- **Do** use the product's terms (wave, entry, claim, stale, view as) exactly as listed under Voice & Content Strategy.
- **Don't** say an agent "knew" or "understood" something. Say it received or read it.
- **Do** use semantic tokens and shadcn variables in code.
- **Don't** hard-code hex values in components or use Tailwind palette colors such as `bg-orange-500` or `text-gray-500`.
- **Don't** add per-agent colors, gradients, glow, neon, drop shadows on page content, jack-o'-lanterns, bats or spooky fonts.
- **Don't** invent dates, sources or brand names in demo content or placeholders.
- **Do** meet WCAG AA: 4.5:1 for text, 3:1 for UI borders and icons. Run the DESIGN.md linter after every token change.

## Implementation (shadcn/ui)

The app uses shadcn/ui on Tailwind v4. The DESIGN.md tokens map to shadcn's CSS variables like this. Paste the block into `globals.css`, replacing shadcn's default `:root` values. shadcn's `accent` is a hover fill, not our pumpkin, so pumpkin lives in custom `--attention` variables.

| DESIGN.md token | CSS variable | Tailwind class |
|---|---|---|
| `surface` | `--background` | `bg-background` |
| `on-surface` | `--foreground` | `text-foreground` |
| `surface-raised` | `--card`, `--popover` | `bg-card`, `bg-popover` |
| `primary`, `on-primary` | `--primary`, `--primary-foreground` | `bg-primary`, `text-primary-foreground` |
| `surface-sunken` | `--secondary`, `--muted`, `--accent` | `bg-muted`, `hover:bg-accent` |
| `on-surface-muted` | `--muted-foreground` | `text-muted-foreground` |
| `outline` | `--border` | `border-border` |
| `outline-strong` | `--input` | `border-input` |
| `primary` | `--ring` | `ring-ring` |
| `error` | `--destructive` | `bg-destructive` |
| `tertiary`, `on-tertiary` | `--attention`, `--attention-foreground` | `bg-attention`, `text-attention-foreground` |
| `tertiary-text` | `--attention-text` | `text-attention-text` |
| `tertiary-tint` | `--attention-tint` | `bg-attention-tint` |
| `ghost`, `ghost-wash`, `on-ghost` | `--ghost`, `--ghost-wash`, `--ghost-foreground` | `bg-ghost`, `bg-ghost-wash`, `text-ghost-foreground` |
| `surface-history` | `--history` | `bg-history` |

```css
:root {
  --radius: 0.5rem;
  --background: #F4EFE6;
  --foreground: #141414;
  --card: #FAF7F1;
  --card-foreground: #141414;
  --popover: #FAF7F1;
  --popover-foreground: #141414;
  --primary: #141414;
  --primary-foreground: #F4EFE6;
  --secondary: #ECE6DB;
  --secondary-foreground: #141414;
  --muted: #ECE6DB;
  --muted-foreground: #6B665E;
  --accent: #ECE6DB;
  --accent-foreground: #141414;
  --destructive: #B42318;
  --border: #D6CFC2;
  --input: #8C877F;
  --ring: #141414;
  --chart-1: #141414;
  --chart-2: #6B665E;
  --chart-3: #8C877F;
  --chart-4: #DCD6CB;
  --chart-5: #FF5A1F;
  --sidebar: #F4EFE6;
  --sidebar-foreground: #141414;
  --sidebar-primary: #141414;
  --sidebar-primary-foreground: #F4EFE6;
  --sidebar-accent: #FBE3D6;
  --sidebar-accent-foreground: #141414;
  --sidebar-border: #D6CFC2;
  --sidebar-ring: #141414;

  --attention: #FF5A1F;
  --attention-foreground: #141414;
  --attention-text: #B8400F;
  --attention-tint: #FBE3D6;
  --ghost: #DCD6CB;
  --ghost-wash: #EAE4DA;
  --ghost-foreground: #6B665E;
  --history: #EFE9DF;
}

@theme inline {
  --color-attention: var(--attention);
  --color-attention-foreground: var(--attention-foreground);
  --color-attention-text: var(--attention-text);
  --color-attention-tint: var(--attention-tint);
  --color-ghost: var(--ghost);
  --color-ghost-wash: var(--ghost-wash);
  --color-ghost-foreground: var(--ghost-foreground);
  --color-history: var(--history);
  --font-serif: "Playfair Display", Georgia, serif;
  --font-sans: "Inter", system-ui, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;
}
```

**Ghostwave components and the shadcn pieces they're built from:**

| Ghostwave component | shadcn/ui pieces |
|---|---|
| App shell, left sidebar | Sidebar, Avatar, Badge, Tooltip |
| Wave list | Command (search), Scroll Area, Badge |
| Chat | Message Scroller, Message, Bubble, Bubble Group, Marker, Attachment |
| Composer | Input Group, Button, Kbd |
| Header controls | Toggle Group (Chat · Timeline), Select (View as), Dropdown Menu |
| Pills | Badge with `claimed`, `done`, `stale` and `never-read` variants |
| Scrubber | Slider plus custom ticks, Button, Kbd, Tooltip |
| Timeline | Scroll Area plus custom lanes and SVG read lines |
| Details panel | Card inline; Sheet below 1024 px |
| Event log | Table in a Sheet |
| Dialogs | Dialog, Input, Label, Button |
| Notifications | Sonner |

Add new variants with `cva` in the component file, named after the token (for example `variant: "stale"`), instead of one-off classes.
