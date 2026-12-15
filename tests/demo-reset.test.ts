import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { DEMO_ACCOUNTS } from "../lib/demo-account.ts";
import type { DbConnection } from "../lib/demo-auth-store.ts";
import { DELETE_STATEMENTS, demoEmails, resetDemoData } from "../lib/demo-reset.ts";

const seedSql = await readFile(new URL("../seed.sql", import.meta.url), "utf8");

test("výchozí sada neobsahuje testovací zbytky", () => {
  const data = seedSql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");
  assert.doesNotMatch(data, /\bTEST\b|E2E|Testov|Zkušebn|lorem|asdf|xxx/i);
  assert.doesNotMatch(data, /'[^']*\bDemo\b[^']*'/); // žádné „Ivana Demo“ apod.
  // Data obědů jsou relativní k dnešku, ne pevná.
  assert.doesNotMatch(data, /'20\d\d-\d\d-\d\d'/);
  for (const name of DEMO_ACCOUNTS.map((a) => a.name)) assert.doesNotMatch(name, /test|demo|zkušeb/i);
});

test("přegenerování: v jedné transakci smaže demo data, nahraje seed a obnoví demo účty", async () => {
  const log: string[] = [];
  const client: DbConnection = {
    async query(text, values = []) {
      log.push(text);
      if (text.includes("information_schema.tables")) return { rows: [{ "?column?": 1 }] };
      if (text.includes("INSERT INTO demo_ids")) assert.deepEqual(values[0], demoEmails());
      if (text.includes("count(*)")) return { rows: [{ n: 3 }] };
      if (text.includes('INSERT INTO neon_auth."user"')) return { rows: [{ id: "u-1" }] };
      return { rows: [] };
    },
  };
  const counts = await resetDemoData(client, seedSql, "demo-heslo-123");
  assert.deepEqual(counts, { profiles: 3, lunches: 3 });
  assert.equal(log[0], "BEGIN");
  const commit = log.indexOf("COMMIT");
  const seedAt = log.indexOf(seedSql);
  assert.ok(seedAt > 0 && seedAt < commit, "seed až po smazání, před commitem");
  for (const statement of DELETE_STATEMENTS) {
    const at = log.indexOf(statement);
    assert.ok(at > 0 && at < seedAt, statement);
  }
  // profily až nakonec (po všem, co na ně odkazuje)
  assert.ok(log.indexOf(DELETE_STATEMENTS.at(-1)!) > log.indexOf(DELETE_STATEMENTS[0]));
  // demo účty pro všechny role po commitu
  const profileInserts = log.slice(commit).filter((q) => q.includes("INSERT INTO profiles"));
  assert.equal(profileInserts.length, DEMO_ACCOUNTS.length);
  // zpětná vazba testerů se nemaže
  assert.ok(!log.some((q) => /DELETE FROM feedback\b/.test(q)));
});

test("přegenerování: chyba vrátí vše zpět", async () => {
  const log: string[] = [];
  const client: DbConnection = {
    async query(text) {
      log.push(text);
      if (text.startsWith("DELETE FROM lunches")) throw new Error("zámek");
      return { rows: [] };
    },
  };
  await assert.rejects(resetDemoData(client, "SELECT 1", undefined), /zámek/);
  assert.equal(log.at(-1), "ROLLBACK");
  assert.ok(!log.includes("COMMIT"));
});

test("demo e-maily zahrnují všechny role i dřívější účty", () => {
  const emails = demoEmails();
  for (const a of DEMO_ACCOUNTS) assert.ok(emails.includes(a.email));
  assert.ok(emails.includes("demo@bizlunch-demo.cz"));
});
