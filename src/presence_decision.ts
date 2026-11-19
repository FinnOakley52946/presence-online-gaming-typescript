export type AssetState = "pending" | "approved";
export type PresenceDecision = "review_pending" | "offline" | "no_review";

export function decideAssetQueue(playerId: string, assetState: AssetState, presence: { identity: string }[]): PresenceDecision {
  const online = presence.some((player) => player.identity === playerId);
  if (!online) return "offline";
  return assetState === "pending" ? "review_pending" : "no_review";
}
