/**
 * Demo přihlášení pro každou roli: jméno („demo“, „demo-admin“) a heslo „demo“.
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth/[...path]/route.ts)
 * dvojici přeloží na skutečný demo účet s fiktivními daty. Heslo demo účtů (pro oba stejné)
 * je jen v env `DEMO_PASSWORD`, v kódu není.
 */
export const DEMO_PASSWORD_INPUT = "demo";

export type DemoRole = "member" | "admin";

export const DEMO_ACCOUNTS = [
  {
    login: "demo",
    email: "demo@bizlunch-demo.cz",
    role: "member" as DemoRole,
    label: "člen",
    description: "profil, vypsaný a proběhlý oběd, žádosti",
  },
  {
    login: "demo-admin",
    email: "demo-admin@bizlunch-demo.cz",
    role: "admin" as DemoRole,
    label: "provozovatel",
    description: "nahlášení, blokování, statistiky",
  },
];

export const DEMO_LOGIN = DEMO_ACCOUNTS[0].login;
export const DEMO_EMAIL = DEMO_ACCOUNTS[0].email;

/** Demo účet podle e-mailu (case-insensitive), jinak undefined. */
export function demoAccountByEmail(email: string | null | undefined) {
  const normalized = (email ?? "").trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.email === normalized);
}

/** `demo` / `demo`, `demo-admin` / `demo` → e-mail demo účtu a `demoPassword`; bez `demoPassword` nebo jinak beze změny. */
export function resolveDemoLogin(email: string, password: string, demoPassword: string | undefined) {
  const account = DEMO_ACCOUNTS.find((a) => a.login === email.trim().toLowerCase());
  if (demoPassword && account && password === DEMO_PASSWORD_INPUT) {
    return { email: account.email, password: demoPassword };
  }
  return { email, password };
}

/** Fiktivní profil ze seed.sql (nemá přihlášení). */
export function isSeedUserId(userId: string | null | undefined) {
  return !!userId && userId.startsWith("seed-");
}

/**
 * Smí demo provozovatel (veřejný účet) moderovat cíl? Jen fiktivní data: profil ze seedu nebo demo účet.
 * Skutečné účty a jejich data jen čte. `targetUserId` null = nahlášení bez profilu (rozhoduje hostitel obědu).
 */
export function demoAdminMayModerate(targetUserId: string | null | undefined, targetIsDemo: boolean) {
  return targetIsDemo || isSeedUserId(targetUserId);
}
