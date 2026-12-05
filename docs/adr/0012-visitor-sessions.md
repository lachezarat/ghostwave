# 0012. Visitor sessions are tokens issued by Wave_Core

- **Status:** Accepted
- **Date:** 2026-12-05

## Context

The public site has no accounts. A wave must still be changeable only from the browser that created it (requirement D2, Requirement 4), so each browser needs an identity that:
- the server, not the browser, mints — so a forged token can be rejected (Requirement 4.3),
- survives reloads for the judging period,
- gives the rate limiter a per-visitor key.

The brainstorm named Convex Auth's anonymous sign-in as the reuse candidate. Convex Auth 2.0.0 removed it: the CHANGELOG says "The anonymous method, TOTP, and the API for custom OAuth providers are no longer exported" ([CHANGELOG](https://github.com/get-convex/convex-auth/blob/main/CHANGELOG.md), checked 2026-12-05). Current is 2.1.0, still without it.

`convex-helpers` has session helpers, but its `SessionProvider` generates the id **on the client** by default (`idGenerator` defaults to `crypto.randomUUID`; `react/sessions.ts` at tag 0.1.135 makes no server call to mint it). A client-minted id can't satisfy Requirement 4.3, because any id the browser invented would be accepted on first use.

## Decision

Wave_Core issues the token itself and uses `convex-helpers` only for the arg plumbing.

- An **`ensureSession(token?)`** public mutation takes the browser's stored token, if any, and always returns a usable one (`{ sessionId }`):
  - a token matching a live `sessions` row is refreshed (see `lastSeen`) and returned unchanged;
  - no token, or a token matching no row (never issued, or swept), causes a new `sessions` row with a server-generated token (`crypto.getRandomValues`, at least 128 bits, base32-encoded — above the 96-bit floor in Requirement 4.8; the Convex runtime provides Web Crypto) to be inserted and returned.
  So an unknown token is treated as no session (Requirement 4.3) and quietly replaced rather than refused. wave-ui calls `ensureSession` on **every page load**, passing whatever it has in `localStorage`, and stores the result. The browser never generates the token, and passes it as `sessionId` on later calls, carried by `convex-helpers`' `SessionIdArg` and session hooks.
- **Two tabs on a first visit** agree on one token by guarding on `localStorage`: a tab reads the stored token first and calls the issuing form only when none is stored, then writes it back; a `storage` event lets an already-open tab adopt it. If two tabs on a brand-new profile still race and each mints a token, both rows are valid; the profile keeps whichever token `localStorage` holds last and the other row is swept at end of life. The only visible effect is that a wave created under the dropped token loses its edit control in that profile.
- The session that creates a wave, or that a Demo_Wave is created for, is recorded as the wave's Owner. Only the Owner can change the wave from a browser; anyone with the link can view it read-only (Requirement 4.4–4.7).
- A **global issuance limit** (`Session_Issuance_Limit`, Convex Rate Limiter, fixed window, suggested 1,000 newly minted sessions per hour across the deployment) is consumed only when a **new** token is minted, never on a refresh, so ordinary page reloads never count against it. When it is used up, `ensureSession` returns `rate_limited` with the seconds to wait and the browser retries.
- `lastSeen` is refreshed by `ensureSession` only, and at most once a day (the mutation skips the patch when `lastSeen` is within a day), so routine page loads don't each cost a session write. No other Operation refreshes it.
- A daily **cron** (`sessionSweep`) deletes rows whose `lastSeen` is older than **`Visitor_Session_Lifetime` plus one day**. The extra day means the once-a-day `lastSeen` refresh can never make a session expire sooner than the promised 60 days: a session last refreshed up to a day before its true last use is still kept for the full lifetime measured from that refresh.

## Alternatives considered

- **Convex Auth anonymous sign-in:** removed in 2.0.0.
- **A client-generated `convex-helpers` session id:** can't meet Requirement 4.3.
- **A per-wave secret in the link:** would give the rate limiter no per-visitor key, and anyone with the link could change the wave.

## Consequences

- A visitor who clears site data, or whose row is swept after the lifetime (60 days of inactivity, plus the one-day sweep buffer), gets a new session, loses edit access to earlier waves, and gets fresh per-visitor limits. The global caps bound the total (Requirement 22).
- Anyone with a wave's link can view the wave.
- `ensureSession` runs on every page load (a refresh is a single row read plus, at most once a day, one small patch), and there is one `sessions` table with a `by_token` index. A new row is written only when a token is minted, which the issuance limit caps.
