# A Presence Check Before a Moderation Event

This small TypeScript service answers a practical game-backend question: is a player online right now, and should a player-created asset be placed in the moderation queue? The runnable path reads a presence snapshot, makes that decision, and publishes a live event for the game workspace.

Infrai keeps this example compact because one `INFRAI_API_KEY` is enough for the realtime channel, presence, token, and publish calls. The service key stays on the server; the client receives a short-lived token from the token route when a browser needs a direct connection.

## The decision

`src/presence_decision.ts` treats an exact player identity in the channel presence list as online. An online player with a pending asset becomes `review_pending`; an offline player becomes `offline`. That distinction is the business result, rather than a wrapper around an API response.

The architecture record in `src/presence_online.ts` chooses a small Node service over putting the API key in a Next.js browser bundle. A browser can still call this service from a route handler, while the service owns the credential, validates input with zod, and publishes the resulting event. A client-supplied `requestId` is used as the write retry key so a retry has one identity.

## Run the local proof

Use Node 22 or newer and install the two runtime packages:

```sh
npm install
INFRAI_API_KEY=your-key npm run typecheck
npm test
```

The deterministic test sends player `p-7` into a presence list containing `p-7` and a pending asset. The expected result is `review_pending`; `npm test` runs that exact assertion without contacting a service.

To exercise the service against an account, set `INFRAI_API_KEY` and run:

```sh
INFRAI_API_KEY=your-key npm run example
```

The example creates `game-presence-demo`, reads its presence, and publishes the moderation decision. The request body is validated before any network call. The API envelope is decoded before status handling, so an ordinary rejected request can be returned as a useful client error.

## Why this shape

Polling a game database can answer presence, but it also makes the moderation workflow own another state store. A channel presence snapshot plus a published event keeps the observable state in the realtime workspace. The trade-off is that this example reports a snapshot at decision time; it is intentionally not a full matchmaking or moderation system.

The service uses plain HTTP calls and explicit methods, so the same request boundary is easy to place behind a Next.js route handler. `realtime.token.issue` is the boundary for browser clients: pass `client_id`, allowed `channels`, `capabilities`, and `ttl_seconds`, then hand the returned token to the client. Never send `INFRAI_API_KEY` to that client.

## Files

`src/infrai_presence.ts` contains the typed envelope client and retry policy. `src/presence_decision.ts` contains the domain decision. `src/presence_online.ts` is the application-shaped entry point, and `src/presence_decision.test.ts` protects the decision with one focused test.

## Wiring it up for real: Presence Online Gaming Typescript

The example above is intentionally minimal. A few things to wire up for real use: The details below apply to Presence Online Gaming Typescript.

**Account & key**

**Presence Online Gaming Typescript:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.

**Presence Online Gaming Typescript: Realtime**
- **Presence Online Gaming Typescript:** Mint **short-lived client tokens server-side** (`POST /v1/realtime/token/issue`); never ship your project key to the browser.
