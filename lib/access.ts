import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureDemoData } from "@/lib/demo-data";
import { canCurate, clubRole } from "@/lib/rules";
import { clubApplications, profiles } from "@/lib/schema";

export async function getProfile(userId: string) {
  const [profile] = await db().select().from(profiles).where(eq(profiles.userId, userId));
  return profile ?? null;
}

export async function getApplication(userId: string) {
  const [application] = await db().select().from(clubApplications).where(eq(clubApplications.userId, userId));
  return application ?? null;
}

/** Přihlášený uživatel, jeho profil, přihláška do klubu a role v klubu. */
export async function currentAccount() {
  const user = await currentUser();
  if (!user) return null;
  await ensureDemoData(user); // novému uživateli ukázkový profil, demo účtům ukázková data (lib/demo-data.ts)
  const profile = await getProfile(user.id);
  const application = profile ? await getApplication(user.id) : null;
  return { user, profile, application, role: clubRole(profile, application?.status ?? null) };
}

/** Přihlášený uživatel s vyplněným profilem; jinak přesměrování. Zablokovaný účet nesmí nic dělat. */
export async function requireProfile() {
  const account = await currentAccount();
  if (!account) redirect("/auth/sign-in");
  if (!account.profile) redirect("/profil");
  if (account.profile.banned) throw new Error("Účet je zablokovaný správcem.");
  return account.profile;
}

/** Člen klubu (schválená přihláška), kurátor nebo provozovatel; ostatní na úvodní stránku s přihláškou. */
export async function requireMember() {
  const profile = await requireProfile();
  const application = await getApplication(profile.userId);
  if (!canCurate(profile) && application?.status !== "approved") redirect("/");
  return profile;
}

/** Kurátor klubu nebo provozovatel. */
export async function requireCurator() {
  const profile = await requireProfile();
  if (!canCurate(profile)) throw new Error("Jen pro kurátora klubu");
  return profile;
}

export async function requireAdmin() {
  const profile = await requireProfile();
  if (!profile.isAdmin) throw new Error("Jen pro správce");
  return profile;
}
