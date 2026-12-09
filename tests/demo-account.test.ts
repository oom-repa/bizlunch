import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, demoAccountByEmail, demoAccountByLogin, demoAdminMayModerate, isSeedUserId, resolveDemoLogin } from "../lib/demo-account.ts";

const member = DEMO_ACCOUNTS.find((a) => a.role === "member")!;
const admin = DEMO_ACCOUNTS.find((a) => a.role === "admin")!;

test("demoN podle rolí: demo1 = člen, poslední číslo = provozovatel", () => {
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => a.login),
    DEMO_ACCOUNTS.map((_, i) => `demo${i + 1}`),
  );
  assert.equal(DEMO_ACCOUNTS[0], member);
  assert.equal(DEMO_ACCOUNTS.at(-1), admin);
  assert.equal(new Set(DEMO_ACCOUNTS.map((a) => a.email)).size, DEMO_ACCOUNTS.length);
});

test("demoN / demo se přeloží na technický e-mail a DEMO_PASSWORD", () => {
  assert.deepEqual(resolveDemoLogin("demo1", "demo", "smyslene-heslo"), { email: member.email, password: "smyslene-heslo", account: member });
  assert.deepEqual(resolveDemoLogin(" Demo2 ", "demo", "x"), { email: admin.email, password: "x", account: admin });
  assert.equal(demoAccountByEmail(admin.email.toUpperCase())?.role, "admin");
  assert.equal(demoAccountByEmail("jan@firma.cz"), undefined);
});

test("původní demo / demo je alias provozovatele", () => {
  assert.equal(demoAccountByLogin("demo"), admin);
  assert.deepEqual(resolveDemoLogin("demo", "demo", "x"), { email: admin.email, password: "x", account: admin });
});

test("ostatní přihlášení i chybějící heslo demo účtu projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "heslo123", "x"), { email: "jan@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("demo1", "spatne", "x"), { email: "demo1", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo9", "demo", "x"), { email: "demo9", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo-admin", "demo", "x"), { email: "demo-admin", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo1", "demo", undefined), { email: "demo1", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
});

test("demo provozovatel moderuje jen ukázková data, skutečné účty ne", () => {
  assert.equal(demoAdminMayModerate("seed-08", false), true);
  assert.equal(demoAdminMayModerate("skutecny-uzivatel-id", true), true);
  assert.equal(demoAdminMayModerate("skutecny-uzivatel-id", false), false);
  assert.equal(demoAdminMayModerate(null, false), false);
  assert.equal(isSeedUserId("seed-01"), true);
  assert.equal(isSeedUserId("abc-seed-01"), false);
});
