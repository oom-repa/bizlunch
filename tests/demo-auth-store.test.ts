import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword as betterAuthHash, verifyPassword as betterAuthVerify } from "@better-auth/utils/password";
import { DEMO_ACCOUNTS } from "../lib/demo-account.ts";
import { type DbConnection, ensureDemoAccount, hashPassword, verifyPassword } from "../lib/demo-auth-store.ts";

test("hash hesla je kompatibilní s Better Auth oběma směry", async () => {
  const ours = await hashPassword("tajne-demo-heslo");
  assert.match(ours, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.equal(await betterAuthVerify(ours, "tajne-demo-heslo"), true);
  assert.equal(await betterAuthVerify(ours, "jine"), false);
  const theirs = await betterAuthHash("tajne-demo-heslo");
  assert.equal(await verifyPassword(theirs, "tajne-demo-heslo"), true);
  assert.equal(await verifyPassword(theirs, "jine"), false);
  assert.equal(await verifyPassword(null, "x"), false);
  assert.equal(await verifyPassword("bez-dvojtecky", "x"), false);
});

/** Falešné spojení: zapisuje SQL a odpovídá podle stavu „databáze“. */
function fakeDb(state: { user?: string; password?: string }) {
  const log: string[] = [];
  const client: DbConnection = {
    async query(text, values = []) {
      log.push(text);
      if (text.includes('SELECT id::text AS id FROM neon_auth."user"')) return { rows: state.user ? [{ id: state.user }] : [] };
      if (text.includes("information_schema.columns")) return { rows: ["id", "name", "email", "role"].map((column_name) => ({ column_name })) };
      if (text.includes('INSERT INTO neon_auth."user"')) {
        assert.ok(text.includes('"role"'));
        state.user = "u-1";
        return { rows: [{ id: state.user }] };
      }
      if (text.includes("FROM neon_auth.account")) return { rows: state.password ? [{ id: "a-1", password: state.password }] : [] };
      if (text.includes("INSERT INTO neon_auth.account") || text.includes("UPDATE neon_auth.account")) state.password = String(values[1]);
      return { rows: [] };
    },
  };
  return { client, log };
}

test("chybějící demo účet se založí s ověřeným e-mailem, heslem a rolí", async () => {
  const state: { user?: string; password?: string } = {};
  const { client, log } = fakeDb(state);
  const admin = DEMO_ACCOUNTS.find((a) => a.role === "admin")!;
  assert.equal(await ensureDemoAccount(client, admin, "demo-heslo-123"), "u-1");
  assert.equal(await verifyPassword(state.password, "demo-heslo-123"), true);
  assert.ok(log.some((q) => q.includes('INSERT INTO neon_auth."user"') && q.includes('"emailVerified"')));
  assert.ok(log.some((q) => q.includes("INSERT INTO profiles")));
  assert.equal(log[0], "BEGIN");
  assert.equal(log.at(-1), "COMMIT");
});

test("existující účet se správným heslem se nepřepíše, se starým heslem ano", async () => {
  const member = DEMO_ACCOUNTS.find((a) => a.role === "member")!;
  const state = { user: "u-9", password: await hashPassword("spravne-heslo") };
  const first = fakeDb(state);
  await ensureDemoAccount(first.client, member, "spravne-heslo");
  assert.ok(!first.log.some((q) => q.includes('INSERT INTO neon_auth."user"') || q.includes("UPDATE neon_auth.account")));

  const second = fakeDb(state);
  await ensureDemoAccount(second.client, member, "nove-heslo-123");
  assert.ok(second.log.some((q) => q.includes("UPDATE neon_auth.account")));
  assert.equal(await verifyPassword(state.password, "nove-heslo-123"), true);
});

test("chyba vrátí transakci zpět", async () => {
  const log: string[] = [];
  const client: DbConnection = {
    async query(text) {
      log.push(text);
      if (text.includes('FROM neon_auth."user"')) throw new Error("schéma neon_auth chybí");
      return { rows: [] };
    },
  };
  await assert.rejects(ensureDemoAccount(client, DEMO_ACCOUNTS[0], "x-heslo-123"), /neon_auth/);
  assert.equal(log.at(-1), "ROLLBACK");
});

test("personalizovaný účet dostane jméno a profil podle přihlašovacího jména", async () => {
  const member = DEMO_ACCOUNTS.find((a) => a.login === "clen.petr")!;
  const calls: { text: string; values: unknown[] }[] = [];
  const client: DbConnection = {
    async query(text, values = []) {
      calls.push({ text, values });
      if (text.includes("information_schema.columns")) return { rows: [] };
      if (text.includes('INSERT INTO neon_auth."user"')) return { rows: [{ id: "u-2" }] };
      return { rows: [] };
    },
  };
  await ensureDemoAccount(client, member, "demo-heslo-123");
  const user = calls.find((c) => c.text.includes('INSERT INTO neon_auth."user"'))!;
  assert.deepEqual(user.values, [member.name, member.email]);
  const profile = calls.find((c) => c.text.includes("INSERT INTO profiles"))!;
  assert.deepEqual(profile.values.slice(0, 4), ["u-2", member.name, member.profile.position, member.profile.company]);
  assert.equal(profile.values[5], member.profile.bio);
  assert.deepEqual(profile.values.slice(-2), [false, false]);
});

test("kurátor dostane příznak kurátora, provozovatel správce", async () => {
  for (const [role, expected] of [
    ["curator", [false, true]],
    ["admin", [true, false]],
  ] as const) {
    const account = DEMO_ACCOUNTS.find((a) => a.role === role)!;
    const calls: { text: string; values: unknown[] }[] = [];
    const client: DbConnection = {
      async query(text, values = []) {
        calls.push({ text, values });
        if (text.includes('INSERT INTO neon_auth."user"')) return { rows: [{ id: "u-3" }] };
        return { rows: [] };
      },
    };
    await ensureDemoAccount(client, account, "demo-heslo-123");
    const update = calls.find((c) => c.text.startsWith("UPDATE profiles"))!;
    assert.deepEqual(update.values.slice(1), expected);
  }
});
