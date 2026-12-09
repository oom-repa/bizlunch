import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, DEMO_EMAIL, demoAccountByEmail, demoAdminMayModerate, isSeedUserId, resolveDemoLogin } from "../lib/demo-account.ts";

test("demo / demo se přeloží na demo účet člena", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.deepEqual(resolveDemoLogin(" Demo ", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
});

test("demo-admin / demo se přeloží na demo účet provozovatele", () => {
  const admin = DEMO_ACCOUNTS.find((a) => a.role === "admin")!;
  assert.equal(admin.login, "demo-admin");
  assert.deepEqual(resolveDemoLogin("demo-admin", "demo", "x"), { email: admin.email, password: "x" });
  assert.equal(demoAccountByEmail(admin.email.toUpperCase())?.role, "admin");
  assert.equal(demoAccountByEmail("jan@firma.cz"), undefined);
});

test("ostatní přihlášení i chybějící heslo demo účtu projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "heslo123", "x"), { email: "jan@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("demo", "spatne", "x"), { email: "demo", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo-admin", "spatne", "x"), { email: "demo-admin", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", undefined), { email: "demo", password: "demo" });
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
