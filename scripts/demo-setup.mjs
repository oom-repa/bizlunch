// Ukázková data a demo účty při buildu (po migracích), bez ručního kroku. Idempotentní.
// 1) seed.sql – fiktivní profily a obědy (ON CONFLICT DO NOTHING)
// 2) demo účty zajemce.jana, clen.petr, kurator.marek, provozovatel (lib/demo-account.ts) přímo v neon_auth s heslem z DEMO_PASSWORD + profil s rolí
// Na Vercelu jen při produkčním buildu (jako migrace). Chyba build nezastaví: pojistkou je založení při přihlášení.
import { readFile } from "node:fs/promises";
import pg from "pg";
import { ensureDemoAccounts } from "../lib/demo-auth-store.ts";

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log(`demo-setup: přeskočeno (VERCEL_ENV=${process.env.VERCEL_ENV})`);
  process.exit(0);
}
if (!process.env.DATABASE_URL) {
  console.log("demo-setup: přeskočeno (chybí DATABASE_URL)");
  process.exit(0);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL.replace("-pooler.", ".") });
try {
  await client.connect();
  await client.query(await readFile(new URL("../seed.sql", import.meta.url), "utf8"));
  console.log("demo-setup: seed hotovo");
  if (process.env.DEMO_PASSWORD) {
    await ensureDemoAccounts(client, process.env.DEMO_PASSWORD);
    console.log("demo-setup: demo účty hotovo");
  } else {
    console.warn("demo-setup: chybí DEMO_PASSWORD, demo účty přeskočeny");
  }
} catch (error) {
  console.warn("demo-setup: selhalo (účty se založí při prvním přihlášení):", error);
} finally {
  await client.end().catch(() => {});
}
