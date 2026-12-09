/**
 * Demo přihlášení: jméno `demo1`, `demo2` (jedno číslo = jedna role) a heslo `demo` pro všechny.
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth/[...path]/route.ts)
 * přihlášení přeloží na skrytý technický e-mail demo účtu a skutečné heslo z env `DEMO_PASSWORD`
 * (v kódu není). Účty zakládá automaticky lib/demo-auth-store.ts (build i první přihlášení).
 * Původní `demo` / `demo` funguje dál jako alias pro provozovatele.
 */
export const DEMO_PASSWORD_INPUT = "demo";

export type DemoRole = "member" | "admin";

export type DemoAccount = {
  login: string;
  email: string;
  name: string;
  role: DemoRole;
  label: string;
  description: string;
};

// Pořadí: hlavní uživatel appky = demo1, provozovatel = poslední číslo.
// E-maily jsou technické (uživatel je nevidí ani nezadává); doména je stávající doména demo účtů.
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    login: "demo1",
    email: "demo@bizlunch-demo.cz",
    name: "Demo člen",
    role: "member",
    label: "člen",
    description: "profil, vypsaný a proběhlý oběd, žádosti",
  },
  {
    login: "demo2",
    email: "demo-admin@bizlunch-demo.cz",
    name: "Demo provozovatel",
    role: "admin",
    label: "provozovatel",
    description: "nahlášení, blokování, statistiky",
  },
];

/** Skrytá přihlašovací jména kvůli zpětné kompatibilitě (na stránce se neukazují). */
export const DEMO_LOGIN_ALIASES: Record<string, string> = { demo: "demo2" };

/** Demo účet podle přihlašovacího jména (`demo1`, `demo2`, alias `demo`), case-insensitive; jinak undefined. */
export function demoAccountByLogin(login: string | null | undefined) {
  const normalized = (login ?? "").trim().toLowerCase();
  const target = DEMO_LOGIN_ALIASES[normalized] ?? normalized;
  return DEMO_ACCOUNTS.find((a) => a.login === target);
}

/** Demo účet podle e-mailu (case-insensitive), jinak undefined. */
export function demoAccountByEmail(email: string | null | undefined) {
  const normalized = (email ?? "").trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.email === normalized);
}

/**
 * `demoN` / `demo` (a alias `demo` / `demo`) → e-mail demo účtu a `demoPassword`, plus účet (`account`).
 * Bez `demoPassword`, se špatným heslem nebo pro jiné jméno beze změny (`account` undefined).
 */
export function resolveDemoLogin(
  email: string,
  password: string,
  demoPassword: string | undefined,
): { email: string; password: string; account?: DemoAccount } {
  const account = demoAccountByLogin(email);
  if (demoPassword && account && password === DEMO_PASSWORD_INPUT) {
    return { email: account.email, password: demoPassword, account };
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
