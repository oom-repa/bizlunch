// „Přegenerovat demo data“ ručně (lokálně): smaže demo data a nahraje výchozí sadu znovu (lib/demo-reset.ts).
import { readFile } from "node:fs/promises";
import pg from "pg";
import { resetDemoData } from "../lib/demo-reset.ts";

if (!process.env.DATABASE_URL) {
  console.error("demo-reset: chybí DATABASE_URL");
  process.exit(1);
}
const client = new pg.Client({ connectionString: process.env.DATABASE_URL.replace("-pooler.", ".") });
await client.connect();
try {
  const seedSql = await readFile(new URL("../seed.sql", import.meta.url), "utf8");
  const counts = await resetDemoData(client, seedSql, process.env.DEMO_PASSWORD);
  console.log(`demo-reset: smazáno ${counts.profiles} ukázkových profilů a ${counts.lunches} stolů, výchozí data nahrána`);
} finally {
  await client.end();
}
