import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, demoAccountByEmail, demoAccountByLogin, demoAdminMayModerate, isSeedUserId, resolveDemoLogin } from "../lib/demo-account.ts";

const member = DEMO_ACCOUNTS.find((a) => a.role === "member")!;
const admin = DEMO_ACCOUNTS.find((a) => a.role === "admin")!;

test("personalizovaná jména: role + křestní jméno, jedna role = jeden účet", () => {
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => a.login),
    ["zajemce.jana", "clen.petr", "kurator.marek", "provozovatel"],
  );
  for (const a of DEMO_ACCOUNTS) assert.match(a.login, /^[a-z]+(\.[a-z]+)?$/);
  assert.equal(new Set(DEMO_ACCOUNTS.map((a) => a.role)).size, DEMO_ACCOUNTS.length);
  assert.equal(new Set(DEMO_ACCOUNTS.map((a) => a.email)).size, DEMO_ACCOUNTS.length);
  assert.equal(DEMO_ACCOUNTS[1], member);
  assert.equal(DEMO_ACCOUNTS.at(-1), admin);
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => a.role),
    ["applicant", "member", "curator", "admin"],
  );
});

test("zobrazované jméno odpovídá přihlašovacímu", () => {
  for (const a of DEMO_ACCOUNTS.filter((x) => x.login.includes("."))) {
    const first = a.login.split(".")[1];
    assert.ok(a.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").startsWith(first), a.login);
  }
  assert.match(member.name, /^Petr /);
  assert.match(member.label, /Petr/);
  assert.match(admin.name, /^Provozovatel/);
});

test("jméno / demo se přeloží na technický e-mail a DEMO_PASSWORD", () => {
  assert.deepEqual(resolveDemoLogin("clen.petr", "demo", "smyslene-heslo"), { email: member.email, password: "smyslene-heslo", account: member });
  assert.deepEqual(resolveDemoLogin(" Provozovatel ", "demo", "x"), { email: admin.email, password: "x", account: admin });
  assert.equal(demoAccountByEmail(admin.email.toUpperCase())?.role, "admin");
  assert.equal(demoAccountByEmail("jan@firma.cz"), undefined);
});

test("skryté aliasy: demo = provozovatel, demo1 = člen, demo2 = provozovatel", () => {
  assert.equal(demoAccountByLogin("demo"), admin);
  assert.equal(demoAccountByLogin("demo1"), member);
  assert.equal(demoAccountByLogin("DEMO2"), admin);
  assert.deepEqual(resolveDemoLogin("demo", "demo", "x"), { email: admin.email, password: "x", account: admin });
});

test("dřívější technické e-maily se dál počítají jako demo účty", () => {
  assert.equal(demoAccountByEmail("demo@bizlunch-demo.cz"), member);
  assert.equal(demoAccountByEmail("Demo-Admin@bizlunch-demo.cz"), admin);
});

test("ostatní přihlášení i chybějící heslo demo účtu projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "heslo123", "x"), { email: "jan@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("clen.petr", "spatne", "x"), { email: "clen.petr", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo9", "demo", "x"), { email: "demo9", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo-admin", "demo", "x"), { email: "demo-admin", password: "demo" });
  assert.deepEqual(resolveDemoLogin("clen.petr", "demo", undefined), { email: "clen.petr", password: "demo" });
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
