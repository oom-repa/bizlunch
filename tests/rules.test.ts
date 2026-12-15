import assert from "node:assert/strict";
import { test } from "node:test";
import {
  acceptanceRate,
  canCurate,
  canInvite,
  canSetStatus,
  CLUB_TOPICS,
  clubRole,
  fillRate,
  isPast,
  isShadowbanned,
  mergeTags,
  statusAfterApprove,
  todayPrague,
} from "../lib/rules.ts";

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

test("hostitel: budoucí oběd nejde označit za proběhlý, ukončený oběd už stav nemění", () => {
  const today = "2026-12-05";
  assert.equal(canSetStatus({ status: "open", date: "2026-12-06" }, "done", today), false);
  assert.equal(canSetStatus({ status: "full", date: "2026-12-05" }, "done", today), true);
  assert.equal(canSetStatus({ status: "open", date: "2026-12-06" }, "cancelled", today), true);
  assert.equal(canSetStatus({ status: "open", date: "2026-12-01" }, "cancelled", today), false);
  assert.equal(canSetStatus({ status: "cancelled", date: "2026-12-01" }, "done", today), false);
  assert.equal(canSetStatus({ status: "done", date: "2026-12-06" }, "cancelled", today), false);
});

test("klub: role podle profilu a přihlášky", () => {
  const plain = { isAdmin: false, isCurator: false };
  assert.equal(clubRole(null, null), "visitor");
  assert.equal(clubRole(plain, null), "visitor");
  assert.equal(clubRole(plain, "pending"), "applicant");
  assert.equal(clubRole(plain, "rejected"), "applicant");
  assert.equal(clubRole(plain, "approved"), "member");
  assert.equal(clubRole({ isAdmin: false, isCurator: true }, null), "curator");
  assert.equal(clubRole({ isAdmin: true, isCurator: false }, null), "admin");
  assert.equal(canCurate(plain), false);
  assert.equal(canCurate({ isAdmin: false, isCurator: true }), true);
  assert.equal(CLUB_TOPICS[0], "IT ve zdravotnictví");
});

test("klub: s nahlášeným prodejem nebo blokací nejde pozvat ke stolu", () => {
  assert.equal(canInvite({ salesFlags: 1, banned: false }), true);
  assert.equal(canInvite({ salesFlags: 2, banned: false }), false);
  assert.equal(canInvite({ salesFlags: 0, banned: true }), false);
});

test("klub: stůl pro 6 se pátým potvrzením nenaplní, šestým ano; míra potvrzení", () => {
  assert.equal(statusAfterApprove(6, 5), "open");
  assert.equal(statusAfterApprove(6, 6), "full");
  assert.equal(acceptanceRate(["accepted", "invited", "declined", "accepted"]), 50);
  assert.equal(acceptanceRate([]), 0);
});
