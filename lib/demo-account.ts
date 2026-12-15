/**
 * Demo přihlášení: personalizované jméno role (`zajemce.jana`, `clen.petr`, `kurator.marek`, `provozovatel`)
 * a heslo `demo` pro všechny.
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth/[...path]/route.ts)
 * přihlášení přeloží na skrytý technický e-mail demo účtu a skutečné heslo z env `DEMO_PASSWORD`
 * (v kódu není). Účty zakládá automaticky lib/demo-auth-store.ts (build i první přihlášení).
 * Skryté aliasy: `demo` (provozovatel), `demo1`, `demo2` (dřívější jména).
 */
export const DEMO_PASSWORD_INPUT = "demo";

export type DemoRole = "applicant" | "member" | "curator" | "admin";

/** Profil demo účtu (jméno odpovídá přihlašovacímu jménu). */
export type DemoProfile = {
  position: string;
  /** Obor z lib/rules.ts INDUSTRIES; výchozí „IT a software“. */
  industry?: string;
  company: string;
  bio: string;
};

export type DemoAccount = {
  login: string;
  email: string;
  name: string;
  role: DemoRole;
  /** Popisek tlačítka „Vyzkoušet jako …“ (role a křestní jméno). */
  label: string;
  description: string;
  profile: DemoProfile;
};

// Jedna role = jeden účet; přihlašovací jméno = role + křestní jméno (malá písmena bez diakritiky, tečka),
// provozovatel jen `provozovatel`. E-maily jsou technické (uživatel je nevidí ani nezadává).
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    login: "zajemce.jana",
    email: "zajemce.jana@bizlunch-demo.cz",
    name: "Jana Svobodová",
    role: "applicant",
    label: "zájemkyně Jana",
    description: "vyplní přihlášku do klubu a čeká na schválení",
    profile: {
      position: "Ředitelka digitalizace",
      company: "Nemocnice Horní Lipová",
      industry: "Zdravotnictví",
      bio: "Digitalizace nemocnice, nemocniční informační systém a e-recepty. Hledám lidi, kteří to už zvládli.",
    },
  },
  {
    login: "clen.petr",
    email: "clen.petr@bizlunch-demo.cz",
    name: "Petr Novotný",
    role: "member",
    label: "člen Petr",
    description: "pozvánka ke stolu, potvrzený oběd, hodnocení po obědě",
    profile: {
      position: "Konzultant",
      company: "Datové poradenství s.r.o.",
      bio: "Konzultant pro zavádění AI ve zdravotnictví. Rád poznám lidi z nemocnic a laboratoří.",
    },
  },
  {
    login: "kurator.marek",
    email: "kurator.marek@bizlunch-demo.cz",
    name: "Marek Dvořák",
    role: "curator",
    label: "kurátor Marek",
    description: "schvaluje přihlášky, skládá stoly a posílá pozvánky",
    profile: {
      position: "Kurátor klubu",
      company: "Pracovní oběd",
      industry: "Jiné",
      bio: "Skládám stoly tak, aby se u nich potkali lidé, kteří si mají co říct.",
    },
  },
  {
    login: "provozovatel",
    email: "provozovatel@bizlunch-demo.cz",
    name: "Provozovatel BizLunch",
    role: "admin",
    label: "provozovatel",
    description: "nahlášení, blokování, čísla klubu, přegenerování dema",
    profile: {
      position: "Provozovatel",
      company: "BizLunch",
      bio: "Správce platformy: nahlášení, blokování a statistiky.",
    },
  },
];

/** Skrytá přihlašovací jména kvůli zpětné kompatibilitě (na stránce se neukazují). */
export const DEMO_LOGIN_ALIASES: Record<string, string> = { demo: "provozovatel", demo1: "clen.petr", demo2: "provozovatel" };

/** Technické e-maily dřívějších demo účtů (zůstávají v DB) → přihlašovací jméno; dál se počítají jako demo účty. */
export const LEGACY_DEMO_EMAILS: Record<string, string> = {
  "demo@bizlunch-demo.cz": "clen.petr",
  "demo-admin@bizlunch-demo.cz": "provozovatel",
};

/** Demo účet podle přihlašovacího jména (`clen.petr`, `provozovatel`, aliasy `demo`, `demoN`), case-insensitive; jinak undefined. */
export function demoAccountByLogin(login: string | null | undefined) {
  const normalized = (login ?? "").trim().toLowerCase();
  const target = DEMO_LOGIN_ALIASES[normalized] ?? normalized;
  return DEMO_ACCOUNTS.find((a) => a.login === target);
}

/** Demo účet podle e-mailu (case-insensitive, i dřívější technické e-maily), jinak undefined. */
export function demoAccountByEmail(email: string | null | undefined) {
  const normalized = (email ?? "").trim().toLowerCase();
  const legacy = LEGACY_DEMO_EMAILS[normalized];
  return DEMO_ACCOUNTS.find((a) => a.email === normalized || a.login === legacy);
}

/**
 * Jméno demo účtu (nebo alias) a heslo `demo` → e-mail demo účtu a `demoPassword`, plus účet (`account`).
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
