import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { demoAccountByEmail } from "@/lib/demo-account";

// Ukázková data pro každého uživatele: obědy ostatních jsou sdílené ze seed.sql. Kdo ještě nemá profil,
// dostane po přihlášení vyplněný ukázkový profil (ať nekončí na dokončení registrace); kdo se ještě neúčastní
// žádného obědu ani o žádný nežádal, dostane vlastní vypsaný oběd se schváleným účastníkem a čekající žádostí
// a svou čekající žádost o cizí oběd. Demo účty (lib/demo-account.ts) navíc proběhlý oběd k ohodnocení
// a demo provozovatel příznak správce. Idempotentní: zámek na uživatele + kontrola dat.

type User = { id: string; name: string; email: string };

export async function ensureDemoData(user: User) {
  const demo = demoAccountByEmail(user.email);
  if (await hasData(user.id, !!demo)) return;
  await db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${"demo:" + user.id}))`);

    // Demo účet má profil podle lib/demo-account.ts (jméno odpovídá přihlašovacímu jménu), ostatní obecný.
    const name = demo?.name ?? (user.name || user.email.split("@")[0]);
    const admin = demo?.role === "admin";
    const profile = demo?.profile ?? {
      position: "Konzultant",
      company: "Ukázková firma s.r.o.",
      bio: "Ukázkový profil – uprav si ho v Profilu.",
    };
    await tx.execute(sql`
      INSERT INTO profiles (user_id, name, position, company, industry, bio, interests, city, districts, email, is_admin)
      VALUES (${user.id}, ${name}, ${profile.position}, ${profile.company}, 'IT a software',
        ${profile.bio}, '{AI,Startupy}', 'Praha', '{Anděl,Karlín}', ${user.email}, ${admin})
      ON CONFLICT (user_id) DO NOTHING`);
    // Demo provozovatel je vždy správce (i když profil už existoval).
    if (admin) await tx.execute(sql`UPDATE profiles SET is_admin = true WHERE user_id = ${user.id} AND NOT is_admin`);

    const busy = await tx.execute(sql`
      SELECT 1 FROM lunch_participants WHERE user_id = ${user.id}
      UNION ALL SELECT 1 FROM lunch_requests WHERE user_id = ${user.id}
      LIMIT 1`);

    // Demo účet: proběhlý oběd (hostitelka ze seedu), kde je schváleným účastníkem a může ho ohodnotit.
    if (demo && !(await hasPastLunch(user.id, tx))) {
      const past = await tx.execute<{ id: string }>(sql`
        INSERT INTO lunches (host_id, date, time, city, district, place_text, capacity, tags, note, status)
        SELECT user_id, current_date - 2, '12:00', 'Praha', 'Anděl', 'Bistro U Zahrádky', 3,
          '{"Inspirace z jiného oboru"}', 'Proběhlý ukázkový oběd: datové týmy a AI v praxi.', 'done'
        FROM profiles WHERE user_id = 'seed-01'
        RETURNING id`);
      const pastId = past.rows[0]?.id;
      if (pastId) {
        await tx.execute(sql`
          INSERT INTO lunch_requests (lunch_id, user_id, message, status)
          VALUES (${pastId}::uuid, ${user.id}, 'Rád se přidám, AI v praxi mě zajímá.', 'approved')`);
        await tx.execute(sql`
          INSERT INTO lunch_participants (lunch_id, user_id) VALUES (${pastId}::uuid, 'seed-01'), (${pastId}::uuid, ${user.id})`);
      }
    }
    if (busy.rows.length > 0) return;

    const lunch = await tx.execute<{ id: string }>(sql`
      INSERT INTO lunches (host_id, date, time, city, district, place_text, capacity, tags, note)
      VALUES (${user.id}, current_date + 4, '12:00', 'Praha', 'Karlín', 'Bistro Na Nábřeží', 3,
        '{"Sdílení zkušeností","Inspirace z jiného oboru"}', 'Ukázkový oběd: rád proberu AI v praxi a jak ji zavádět ve firmě.')
      RETURNING id`);
    const lunchId = lunch.rows[0].id;
    await tx.execute(sql`INSERT INTO lunch_participants (lunch_id, user_id) VALUES (${lunchId}, ${user.id})`);

    // Ukázková účastnice (schválená) a ukázkový zájemce (čeká na schválení), pokud jsou ukázkové profily v DB.
    await tx.execute(sql`
      INSERT INTO lunch_requests (lunch_id, user_id, message, status)
      SELECT ${lunchId}::uuid, user_id, 'Ráda přijdu, AI ve zdravotnictví mě zajímá.', 'approved' FROM profiles WHERE user_id = 'seed-03'
      UNION ALL
      SELECT ${lunchId}::uuid, user_id, 'Mohu se přidat? Rád poznám lidi z IT.', 'pending' FROM profiles WHERE user_id = 'seed-02'`);
    await tx.execute(sql`
      INSERT INTO lunch_participants (lunch_id, user_id) SELECT ${lunchId}::uuid, user_id FROM profiles WHERE user_id = 'seed-03'`);

    // Moje žádost o cizí oběd (mentoring), čeká na hostitele.
    await tx.execute(sql`
      INSERT INTO lunch_requests (lunch_id, user_id, message)
      SELECT id, ${user.id}, 'Dobrý den, rád bych probral právní stránku zakládání startupu.'
      FROM lunches WHERE id = '40000000-0000-4000-8000-000000000004' AND status = 'open'`);
  });
}

type Executor = Pick<ReturnType<typeof db>, "execute">;

async function hasData(userId: string, demo: boolean, executor: Executor = db()) {
  const result = await executor.execute(sql`
    SELECT 1 FROM profiles WHERE user_id = ${userId} AND (
      EXISTS (SELECT 1 FROM lunch_participants WHERE user_id = ${userId})
      OR EXISTS (SELECT 1 FROM lunch_requests WHERE user_id = ${userId}))`);
  if (result.rows.length === 0) return false;
  return !demo || (await hasPastLunch(userId, executor));
}

async function hasPastLunch(userId: string, executor: Executor) {
  const result = await executor.execute(sql`
    SELECT 1 FROM lunch_participants p JOIN lunches l ON l.id = p.lunch_id
    WHERE p.user_id = ${userId} AND l.date < current_date AND l.status <> 'cancelled' LIMIT 1`);
  return result.rows.length > 0;
}

/** Je uživatel demo účet? Podle e-mailu v Neon Auth (e-mail v profilu si uživatel může přepsat). */
export async function isDemoUser(userId: string) {
  const result = await db().execute<{ email: string }>(sql`SELECT email FROM neon_auth."user" WHERE id::text = ${userId}`);
  return !!demoAccountByEmail(result.rows[0]?.email);
}
