import test from "node:test";
import assert from "node:assert/strict";
import { decideAssetQueue } from "./presence_decision.ts";

test("an online player with a pending asset enters the review queue", () => {
  const result = decideAssetQueue("p-7", "pending", [{ identity: "p-7" }, { identity: "p-9" }]);
  assert.equal(result, "review_pending");
});
