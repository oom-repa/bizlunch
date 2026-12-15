import { randomBytes, scrypt } from "node:crypto";
import { DEMO_ACCOUNTS, type DemoAccount } from "./demo-account.ts";

/**
 * Automatické založení demo účtů (lib/demo-account.ts) přímo v databázi, bez registrace.
 *
 * Neon Auth (Managed Better Auth) má uživatele ve schématu `neon_auth` téže databáze: `neon_auth."user"`
 * a heslo v `neon_auth.account` (`"providerId" = 'credential'`). Zakládáme je přímo SQL: nepotřebuje to
 * Origin z trusted domains ani běžící appku, obchází veřejnou registraci (ALLOWED_EMAILS, webhook) a e-mail
 * rovnou označí jako ověřený. Hash hesla je ve formátu Better Auth (`@better-auth/utils/password`):
 * `<salt hex>:<scrypt klíč hex>`, scrypt N=16384, r=16, p=1, 64 B, heslo NFKC, sůl jako hex řetězec.
 *
 * Idempotentní: chybějící uživatel/heslo se doplní, heslo se přepíše jen když neodpovídá `DEMO_PASSWORD`
 * (změna env), e-mail se označí jako ověřený. K tomu profil s rolí (provozovatel = `is_admin`, kurátor = `is_curator`).
 * Volá se při buildu (scripts/demo-setup.mjs) a jako pojistka při přihlášení demo účtu (app/api/auth).
 * Soubor importuje i Node skript, proto jen relativní importy s příponou .ts a čisté typy.
 */

const SCRYPT = { N: 16384, r: 16, p: 1, dkLen: 64 };

function scryptKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password.normalize("NFKC"),
      salt,
      SCRYPT.dkLen,
      { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 128 * SCRYPT.N * SCRYPT.r * 2 },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
}

/** Hash hesla ve formátu Better Auth. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scryptKey(password, salt)).toString("hex")}`;
}

/** Odpovídá heslo hashi ve formátu Better Auth? Neplatný hash = false. */
export async function verifyPassword(hash: string | null | undefined, password: string) {
  const [salt, key] = (hash ?? "").split(":");
  if (!salt || !key) return false;
  return (await scryptKey(password, salt)).toString("hex") === key;
}

/** Jedno spojení s databází (pg Client nebo PoolClient); kvůli transakci nestačí Pool. */
export type DbConnection = {
  query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
};

/** Volitelné sloupce `neon_auth."user"` (podle pluginů Better Auth) a jejich hodnota pro demo účet. */
const OPTIONAL_USER_COLUMNS: Record<string, unknown> = { role: "user", banned: false };

/** Založí / opraví jeden demo účet (uživatel, heslo, ověřený e-mail, profil s rolí). Vrátí id uživatele. */
export async function ensureDemoAccount(client: DbConnection, account: DemoAccount, demoPassword: string) {
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`demo-account:${account.email}`]);

    const found = await client.query(`SELECT id::text AS id FROM neon_auth."user" WHERE lower(email) = $1`, [account.email]);
    let userId = found.rows[0]?.id as string | undefined;
    if (userId) {
      await client.query(`UPDATE neon_auth."user" SET "emailVerified" = true, "updatedAt" = now() WHERE id::text = $1 AND NOT "emailVerified"`, [userId]);
    } else {
      const existing = await client.query(
        `SELECT column_name FROM information_schema.columns WHERE table_schema = 'neon_auth' AND table_name = 'user'`,
      );
      const names = new Set(existing.rows.map((r) => String(r.column_name)));
      const optional = Object.entries(OPTIONAL_USER_COLUMNS).filter(([column]) => names.has(column));
      const columns = ["name", "email", ...optional.map(([column]) => `"${column}"`)];
      const values = [account.name, account.email, ...optional.map(([, value]) => value)];
      const inserted = await client.query(
        `INSERT INTO neon_auth."user" (id, ${columns.join(", ")}, "emailVerified", "createdAt", "updatedAt")
         VALUES (gen_random_uuid(), ${values.map((_, i) => `$${i + 1}`).join(", ")}, true, now(), now())
         RETURNING id::text AS id`,
        values,
      );
      userId = String(inserted.rows[0].id);
    }

    const credential = await client.query(
      `SELECT id::text AS id, password FROM neon_auth.account WHERE "userId"::text = $1 AND "providerId" = 'credential'`,
      [userId],
    );
    const row = credential.rows[0];
    if (!row) {
      await client.query(
        `INSERT INTO neon_auth.account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
         SELECT gen_random_uuid(), u.id::text, 'credential', u.id, $2, now(), now() FROM neon_auth."user" u WHERE u.id::text = $1`,
        [userId, await hashPassword(demoPassword)],
      );
    } else if (!(await verifyPassword(row.password as string | null, demoPassword))) {
      await client.query(`UPDATE neon_auth.account SET password = $2, "updatedAt" = now() WHERE id::text = $1`, [
        row.id,
        await hashPassword(demoPassword),
      ]);
    }

    // Profil s rolí a jménem účtu (lib/demo-account.ts); zbytek ukázkových dat (přihláška, pozvánky, stoly) doplní
    // lib/demo-data.ts při přihlášení.
    const admin = account.role === "admin";
    const curator = account.role === "curator";
    await client.query(
      `INSERT INTO profiles (user_id, name, position, company, industry, bio, interests, city, districts, email, is_admin, is_curator)
       VALUES ($1, $2, $3, $4, $5, $6, '{"Zdravotnické technologie",AI}', 'Praha', '{Anděl,Karlín}', $7, $8, $9)
       ON CONFLICT (user_id) DO NOTHING`,
      [
        userId,
        account.name,
        account.profile.position,
        account.profile.company,
        account.profile.industry ?? "IT a software",
        account.profile.bio,
        account.email,
        admin,
        curator,
      ],
    );
    // Role se nastavuje v kódu: provozovatel je vždy správce, kurátor vždy kurátor, ostatní ne; demo účty nejsou zablokované.
    await client.query(
      `UPDATE profiles SET is_admin = $2, is_curator = $3, banned = false WHERE user_id = $1 AND (is_admin <> $2 OR is_curator <> $3 OR banned)`,
      [userId, admin, curator],
    );

    await client.query("COMMIT");
    return userId;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  }
}

/** Všechny demo účty (build). */
export async function ensureDemoAccounts(client: DbConnection, demoPassword: string) {
  for (const account of DEMO_ACCOUNTS) await ensureDemoAccount(client, account, demoPassword);
}
