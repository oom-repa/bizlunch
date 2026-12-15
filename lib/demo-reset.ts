import { DEMO_ACCOUNTS, LEGACY_DEMO_EMAILS } from "./demo-account.ts";
import { type DbConnection, ensureDemoAccounts } from "./demo-auth-store.ts";

/**
 * „Přegenerovat demo data“ (issue #10): smaže všechna demo data a nahraje výchozí sadu ze seed.sql znovu,
 * s daty relativními k dnešku, a obnoví demo účty pro všechny role.
 *
 * Demo data = vše, co patří ukázkovým profilům (`seed-…`) a demo účtům (lib/demo-account.ts, i dřívější e-maily):
 * jejich profily, přihlášky, stoly/obědy, které hostí (včetně pozvánek, účastníků, hodnocení, nahlášení a odpovědí
 * k nim), a jejich vlastní záznamy jinde. Data skutečných účtů mimo ukázkové stoly zůstávají; tabulka `feedback`
 * (zpětná vazba testerů, jde i do repa zpětné vazby) zůstává celá.
 *
 * Uživatelé demo účtů v neon_auth zůstávají (sezení platí dál); profil s rolí jim vrátí ensureDemoAccounts
 * a ukázková data člena (přihláška, pozvánky) lib/demo-data.ts při dalším zobrazení stránky.
 * Soubor importuje i Node skript, proto jen relativní importy s příponou .ts.
 */

/** Technické e-maily všech demo účtů (i dřívější). */
export function demoEmails() {
  return [...new Set([...DEMO_ACCOUNTS.map((a) => a.email), ...Object.keys(LEGACY_DEMO_EMAILS)])];
}

/** SQL mazání v pořadí podle cizích klíčů; `demo_ids` a `demo_lunches` jsou dočasné tabulky. */
export const DELETE_STATEMENTS = [
  `DELETE FROM lunch_feedback WHERE lunch_id IN (SELECT id FROM demo_lunches) OR user_id IN (SELECT user_id FROM demo_ids)`,
  `DELETE FROM post_reviews WHERE lunch_id IN (SELECT id FROM demo_lunches)
     OR from_user IN (SELECT user_id FROM demo_ids) OR about_user IN (SELECT user_id FROM demo_ids)`,
  `DELETE FROM reports WHERE lunch_id IN (SELECT id FROM demo_lunches)
     OR reporter_id IN (SELECT user_id FROM demo_ids) OR about_user IN (SELECT user_id FROM demo_ids)`,
  `DELETE FROM lunch_invitations WHERE lunch_id IN (SELECT id FROM demo_lunches) OR user_id IN (SELECT user_id FROM demo_ids)`,
  `DELETE FROM lunch_participants WHERE lunch_id IN (SELECT id FROM demo_lunches) OR user_id IN (SELECT user_id FROM demo_ids)`,
  `DELETE FROM lunch_requests WHERE lunch_id IN (SELECT id FROM demo_lunches) OR user_id IN (SELECT user_id FROM demo_ids)`,
  `DELETE FROM lunches WHERE id IN (SELECT id FROM demo_lunches)`,
  `DELETE FROM club_applications WHERE user_id IN (SELECT user_id FROM demo_ids)`,
  `DELETE FROM membership_interest WHERE user_id IN (SELECT user_id FROM demo_ids)`,
  `DELETE FROM lunch_demands WHERE user_id IN (SELECT user_id FROM demo_ids)`,
  `DELETE FROM profiles WHERE user_id IN (SELECT user_id FROM demo_ids)`,
];

/**
 * Smaže demo data a nahraje `seedSql` v jedné transakci, pak obnoví demo účty (bez `demoPassword` jen profily
 * při příštím přihlášení). Vrátí počet smazaných ukázkových profilů a stolů.
 */
export async function resetDemoData(client: DbConnection, seedSql: string, demoPassword: string | undefined) {
  let counts = { profiles: 0, lunches: 0 };
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('demo-reset'))");
    const hasAuth = await client.query(`SELECT 1 FROM information_schema.tables WHERE table_schema = 'neon_auth' AND table_name = 'user'`);
    await client.query(
      `CREATE TEMP TABLE demo_ids ON COMMIT DROP AS
       SELECT user_id FROM profiles WHERE user_id LIKE 'seed-%'`,
    );
    if (hasAuth.rows.length > 0) {
      await client.query(`INSERT INTO demo_ids SELECT id::text FROM neon_auth."user" WHERE lower(email) = ANY($1::text[])`, [demoEmails()]);
    }
    await client.query(
      `CREATE TEMP TABLE demo_lunches ON COMMIT DROP AS SELECT id FROM lunches WHERE host_id IN (SELECT user_id FROM demo_ids)`,
    );
    const p = await client.query(`SELECT count(*)::int AS n FROM profiles WHERE user_id IN (SELECT user_id FROM demo_ids)`);
    const l = await client.query(`SELECT count(*)::int AS n FROM demo_lunches`);
    counts = { profiles: Number(p.rows[0]?.n ?? 0), lunches: Number(l.rows[0]?.n ?? 0) };
    for (const statement of DELETE_STATEMENTS) await client.query(statement);
    await client.query(seedSql);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  }
  if (demoPassword) await ensureDemoAccounts(client, demoPassword);
  return counts;
}
