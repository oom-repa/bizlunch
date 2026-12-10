import { pool } from "@/lib/db";
import type { DemoAccount } from "@/lib/demo-account";
import { ensureDemoAccount } from "@/lib/demo-auth-store";

// Pojistka k buildu (scripts/demo-setup.mjs): před prvním přihlášením demo účtu v procesu ho založí / opraví.
const ensured = new Set<string>();

export async function ensureDemoAccountOnLogin(account: DemoAccount, demoPassword: string) {
  const key = `${account.email}:${demoPassword}`;
  if (ensured.has(key)) return;
  const client = await pool().connect();
  try {
    await ensureDemoAccount(client, account, demoPassword);
    ensured.add(key);
  } finally {
    client.release();
  }
}
