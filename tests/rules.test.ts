import assert from "node:assert/strict";
import { test } from "node:test";
import { fillRate, isPast, isShadowbanned, mergeTags, statusAfterApprove, todayPrague } from "../lib/rules.ts";

test("oběd 3+3: po schválení dvou lidí je stále otevřený, šestým se naplní", () => {
  assert.equal(statusAfterApprove(6, 3), "open");
  assert.equal(statusAfterApprove(6, 6), "full");
  assert.equal(statusAfterApprove(2, 2), "full");
});

test("dvě nahlášení prodeje = shadowban", () => {
  assert.equal(isShadowbanned({ salesFlags: 1, banned: false }), false);
  assert.equal(isShadowbanned({ salesFlags: 2, banned: false }), true);
  assert.equal(isShadowbanned({ salesFlags: 0, banned: true }), true);
});

test("fill rate z obsazených míst", () => {
  assert.equal(fillRate([{ capacity: 2, participants: 2 }, { capacity: 6, participants: 3 }]), 63);
  assert.equal(fillRate([]), 0);
});

test("tagy bez duplicit", () => {
  assert.deepEqual(mergeTags(["AI"], "AI, golf , "), ["AI", "golf"]);
});

test("proběhlý oběd", () => {
  assert.equal(isPast({ status: "open", date: "2026-01-01" }, "2026-01-02"), true);
  assert.equal(isPast({ status: "cancelled", date: "2026-01-01" }, "2026-01-02"), false);
  assert.equal(isPast({ status: "done", date: "2026-01-05" }, "2026-01-02"), true);
  assert.match(todayPrague(), /^\d{4}-\d{2}-\d{2}$/);
});
