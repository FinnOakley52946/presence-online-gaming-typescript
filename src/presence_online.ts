import { z } from "zod";
import { InfraiPresenceClient } from "./infrai_presence.ts";
import { decideAssetQueue } from "./presence_decision.ts";

const inputSchema = z.object({
  playerId: z.string().min(1),
  assetId: z.string().min(1),
  assetState: z.enum(["pending", "approved"]),
  requestId: z.string().min(1)
});

const input = inputSchema.parse({
  playerId: process.env.PLAYER_ID ?? "player-7",
  assetId: process.env.ASSET_ID ?? "asset-42",
  assetState: process.env.ASSET_STATE ?? "pending",
  requestId: process.env.REQUEST_ID ?? "demo-request-1"
});
const key = process.env.INFRAI_API_KEY;
if (!key) throw new Error("Set INFRAI_API_KEY before running the example");

const channel = process.env.INFRAI_CHANNEL ?? "game-presence-demo";
const accountId = process.env.INFRAI_ACCOUNT_ID ?? "game-demo";
const infrai = new InfraiPresenceClient(key);
await infrai.createChannel(channel);
const snapshot = await infrai.getPresence(channel);
const players = snapshot.users ?? snapshot.participants ?? [];
const decision = decideAssetQueue(input.playerId, input.assetState, players);
await infrai.publish(channel, "moderation.decision", { assetId: input.assetId, playerId: input.playerId, decision }, accountId, input.requestId);
console.log(JSON.stringify({ channel, playerId: input.playerId, assetId: input.assetId, decision }));
