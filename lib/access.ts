import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { profiles } from "@/lib/schema";

export async function getProfile(userId: string) {
  const [profile] = await db().select().from(profiles).where(eq(profiles.userId, userId));
  return profile ?? null;
}

/** Přihlášený uživatel a jeho profil (profil může chybět – dokončení registrace). */
export async function currentAccount() {
  const user = await currentUser();
  if (!user) return null;
  return { user, profile: await getProfile(user.id) };
}

/** Přihlášený uživatel s vyplněným profilem; jinak přesměrování. Zablokovaný účet nesmí nic dělat. */
export async function requireProfile() {
  const account = await currentAccount();
  if (!account) redirect("/auth/sign-in");
  if (!account.profile) redirect("/profil");
  if (account.profile.banned) throw new Error("Účet je zablokovaný správcem.");
  return account.profile;
}

export async function requireAdmin() {
  const profile = await requireProfile();
  if (!profile.isAdmin) throw new Error("Jen pro správce");
  return profile;
}
