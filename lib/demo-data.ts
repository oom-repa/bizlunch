import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

// Ukázková data pro každého uživatele: obědy ostatních jsou sdílené ze seed.sql. Kdo ještě nemá profil,
// dostane po přihlášení vyplněný ukázkový profil (ať nekončí na dokončení registrace); kdo se ještě neúčastní
// žádného obědu ani o žádný nežádal, dostane vlastní vypsaný oběd se schváleným účastníkem a čekající žádostí
// a svou čekající žádost o cizí oběd. Idempotentní: zámek na uživatele + kontrola dat.

type User = { id: string; name: string; email: string };

export async function ensureDemoData(user: User) {
  if (await hasData(user.id)) return;
  await db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${"demo:" + user.id}))`);

    const name = user.name || user.email.split("@")[0];
    await tx.execute(sql`
      INSERT INTO profiles (user_id, name, position, company, industry, bio, interests, city, districts, email)
      VALUES (${user.id}, ${name}, 'Konzultant', 'Ukázková firma s.r.o.', 'IT a software',
        'Ukázkový profil – uprav si ho v Profilu.', '{AI,Startupy}', 'Praha', '{Anděl,Karlín}', ${user.email})
      ON CONFLICT (user_id) DO NOTHING`);

    const busy = await tx.execute(sql`
      SELECT 1 FROM lunch_participants WHERE user_id = ${user.id}
      UNION ALL SELECT 1 FROM lunch_requests WHERE user_id = ${user.id}
      LIMIT 1`);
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

async function hasData(userId: string, executor: Executor = db()) {
  const result = await executor.execute(sql`
    SELECT 1 FROM profiles WHERE user_id = ${userId} AND (
      EXISTS (SELECT 1 FROM lunch_participants WHERE user_id = ${userId})
      OR EXISTS (SELECT 1 FROM lunch_requests WHERE user_id = ${userId}))`);
  return result.rows.length > 0;
}
