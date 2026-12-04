# Ghostwave visuals

Working visuals for the spec. All three show the same demo scene: three agents and a human work on a launch brief, and a correction slips past Writer.

## The screen

![Ghostwave screen mock: the wave viewed as Writer, stopped at event 8](screen-mock.svg)

The wave is replayed as Writer and stopped at event 8. Writer read the $2M finding at event 6, so its draft uses $2M. The correction at event 7 appears as a ghost because Writer never read it. The draft is flagged stale, and the flag links back to Writer's read. Only the event log on the right is stored. Every view on the screen is computed from it.

## How it works

```mermaid
flowchart LR
  subgraph agents["Agents"]
    K["Kiro custom agents<br/>Researcher · Writer · Reviewer"]
    S["Scripted demo agents<br/>run by the Convex scheduler"]
  end
  H(["You, in the browser"])
  subgraph convex["Convex backend"]
    M["MCP endpoint"]
    F["Mutations, one transaction each<br/>post · claim · read · edit · complete"]
    E[("Event log<br/>append-only table")]
  end
  subgraph web["Web app on Netlify"]
    P["fold(events): one TypeScript function"]
    L["Live wave"]
    R["Replay scrubber"]
    V["View as one agent"]
    T["Stale flags"]
  end
  X["Matrix room<br/>later: read-only mirror"]
  K -- "MCP tools" --> M
  M --> F
  S --> F
  H -- "post · edit" --> F
  F -- "append" --> E
  E -- "live query" --> P
  P --> L & R & V & T
  E -. "mirror" .-> X
```

## The demo scene

```mermaid
sequenceDiagram
  actor You
  participant R as Researcher
  participant W as Writer
  participant V as Reviewer
  participant G as Ghostwave
  You->>G: Post task "Research the launch market"
  R->>G: Claim the task
  G-->>R: Claimed
  V->>G: Claim the same task
  G-->>V: Rejected: already claimed by Researcher
  R->>G: Post finding v1: market size $2M
  R->>G: Mark the task done
  W->>G: Read finding v1, start drafting
  You->>G: Correct the finding to v2: $5M, not $2M
  W->>G: Post Draft v1, built on finding v1
  G-->>You: Draft v1 flagged stale
  Note over You,G: Scrub back to the draft and choose "View as Writer".<br/>The correction shows as a ghost: Writer never read it.
```
