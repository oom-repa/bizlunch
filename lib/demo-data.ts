import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { demoAccountByEmail } from "@/lib/demo-account";

// Ukázková data pro každého uživatele. Stoly, členové a přihlášky ostatních jsou sdílené ze seed.sql.
// Kdo ještě nemá profil, dostane po přihlášení vyplněný ukázkový profil (ať nekončí na dokončení registrace);
// do klubu se ale musí přihlásit přihláškou. Demo člen (lib/demo-account.ts) je navíc schválený člen
// s potvrzeným nadcházejícím stolem, čekající pozvánkou a proběhlým stolem k ohodnocení. Demo kurátor má příznak
// kurátora, demo provozovatel správce. Demo zájemkyně přihlášku vyplní sama.
// Idempotentní: zámek na uživatele + kontrola dat.

type User = { id: string; name: string; email: string };

/** Stoly ze seed.sql, ke kterým se přidá demo člen. */
const SEED_TABLES = {
  accepted: "41000000-0000-4000-8000-000000000001",
  invited: "41000000-0000-4000-8000-000000000002",
  past: "41000000-0000-4000-8000-000000000007",
};

export async function ensureDemoData(user: User) {
  const demo = demoAccountByEmail(user.email);
  if (await hasData(user.id, demo?.role === "member")) return;
  await db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${"demo:" + user.id}))`);

    // Demo účet má profil podle lib/demo-account.ts (jméno odpovídá přihlašovacímu jménu), ostatní obecný.
    const name = demo?.name ?? (user.name || user.email.split("@")[0]);
    const admin = demo?.role === "admin";
    const curator = demo?.role === "curator";
    const profile = demo?.profile ?? {
      position: "Konzultant",
      company: "Moje firma s.r.o.",
      industry: "IT a software",
      bio: "Doplňte si v Profilu, co děláte a koho byste rádi potkali.",
    };
    await tx.execute(sql`
      INSERT INTO profiles (user_id, name, position, company, industry, bio, interests, city, districts, email, is_admin, is_curator)
      VALUES (${user.id}, ${name}, ${profile.position}, ${profile.company}, ${profile.industry ?? "IT a software"},
        ${profile.bio}, '{"Zdravotnické technologie",AI}', 'Praha', '{Anděl,Karlín}', ${user.email}, ${admin}, ${curator})
      ON CONFLICT (user_id) DO NOTHING`);
    // Demo provozovatel je vždy správce a demo kurátor kurátor (i když profil už existoval).
    if (admin) await tx.execute(sql`UPDATE profiles SET is_admin = true WHERE user_id = ${user.id} AND NOT is_admin`);
    if (curator) await tx.execute(sql`UPDATE profiles SET is_curator = true WHERE user_id = ${user.id} AND NOT is_curator`);
    if (demo?.role !== "member") return;

    // Demo člen: schválená přihláška…
    await tx.execute(sql`
      INSERT INTO club_applications (user_id, about, work, want_to_meet, topic, status, decided_by, decided_at)
      VALUES (${user.id}, 'Konzultant pro AI ve zdravotnictví.', 'Pomáhám nemocnicím zavádět AI a datové nástroje.',
        'Lidi z nemocnic, laboratoří a pojišťoven.', 'IT ve zdravotnictví', 'approved', 'seed-kurator', now() - interval '14 days')
      ON CONFLICT (user_id) DO NOTHING`);
    // …potvrzený nadcházející stůl, čekající pozvánka a proběhlý stůl k ohodnocení (stoly ze seed.sql, pokud jsou v DB).
    await tx.execute(sql`
      INSERT INTO lunch_invitations (lunch_id, user_id, status, responded_at)
      SELECT id, ${user.id}, CASE WHEN id = ${SEED_TABLES.invited}::uuid THEN 'invited' ELSE 'accepted' END,
        CASE WHEN id = ${SEED_TABLES.invited}::uuid THEN NULL ELSE now() - interval '1 day' END
      FROM lunches WHERE id IN (${SEED_TABLES.accepted}::uuid, ${SEED_TABLES.invited}::uuid, ${SEED_TABLES.past}::uuid)
      ON CONFLICT DO NOTHING`);
    await tx.execute(sql`
      INSERT INTO lunch_participants (lunch_id, user_id)
      SELECT lunch_id, user_id FROM lunch_invitations WHERE user_id = ${user.id} AND status = 'accepted'
      ON CONFLICT DO NOTHING`);
  });
}

type Executor = Pick<ReturnType<typeof db>, "execute">;

/** Má uživatel profil (a demo člen navíc přihlášku)? */
async function hasData(userId: string, member: boolean, executor: Executor = db()) {
  const result = await executor.execute(sql`
    SELECT 1 FROM profiles WHERE user_id = ${userId}
      AND (${!member}::boolean OR EXISTS (SELECT 1 FROM club_applications WHERE user_id = ${userId}))`);
  return result.rows.length > 0;
}

/** Je uživatel demo účet? Podle e-mailu v Neon Auth (e-mail v profilu si uživatel může přepsat). */
export async function isDemoUser(userId: string) {
  const result = await db().execute<{ email: string }>(sql`SELECT email FROM neon_auth."user" WHERE id::text = ${userId}`);
  return !!demoAccountByEmail(result.rows[0]?.email);
}
