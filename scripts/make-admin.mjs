// Udělá z uživatele s vyplněným profilem správce: npm run db:make-admin -- email@example.cz
import pg from "pg";

const email = process.argv[2];
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rowCount } = await client.query(
  `UPDATE profiles SET is_admin = true WHERE user_id IN (SELECT id::text FROM neon_auth."user" WHERE email = $1)`,
  [email],
);
await client.end();
console.log(rowCount ? `admin: ${email}` : `uživatel ${email} nemá profil`);
