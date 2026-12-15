// Čistá logika a číselníky (bez DB a bez aliasu @/, aby šly testovat přes node --test).

export const INDUSTRIES = [
  "IT a software",
  "Finance a bankovnictví",
  "Zdravotnictví",
  "Právo",
  "Marketing a média",
  "Výroba a průmysl",
  "Obchod a retail",
  "Nemovitosti a stavebnictví",
  "Vzdělávání a věda",
  "Veřejná správa",
  "Neziskový sektor",
  "Jiné",
] as const;

/** Záměr obědu. */
export const LUNCH_TAGS = [
  "Networking v oboru",
  "Hledám spoluzakladatele",
  "Jen pokec",
  "Mentoring",
  "Sdílení zkušeností",
  "Inspirace z jiného oboru",
] as const;

/** Nabídka zájmů v profilu (lze doplnit vlastní). */
export const INTERESTS = [
  "Startupy",
  "AI",
  "Produktový management",
  "Leadership",
  "Udržitelnost",
  "Investice",
  "Design",
  "Sport",
  "Cestování",
  "Zdravotnické technologie",
] as const;

export const CITIES: Record<string, string[]> = {
  Praha: ["Anděl", "Karlín", "Holešovice", "Vinohrady", "Pankrác", "Dejvice", "Staré Město", "Nové Město", "Chodov"],
  Brno: ["Centrum", "Královo Pole", "Žabovřesky", "Trnitá"],
  Ostrava: ["Centrum", "Poruba"],
};

/** Témata klubových stolů; první je výchozí. */
export const CLUB_TOPICS = [
  "IT ve zdravotnictví",
  "Finance a investice",
  "Startupy a zakladatelé",
  "Průmysl a výroba",
  "Marketing a obchod",
] as const;

/** Velikost stolu: kurátor skládá obědy 6–8 lidí (menší jde také, kdyby někdo vypadl). */
export const TABLE_MIN = 4;
export const TABLE_MAX = 8;
export const TABLE_DEFAULT = 6;

/** Role v klubu podle profilu a stavu přihlášky. */
export type ClubRole = "admin" | "curator" | "member" | "applicant" | "visitor";

export function clubRole(
  p: { isAdmin: boolean; isCurator: boolean } | null,
  applicationStatus: "pending" | "approved" | "rejected" | null,
): ClubRole {
  if (!p) return "visitor";
  if (p.isAdmin) return "admin";
  if (p.isCurator) return "curator";
  if (applicationStatus === "approved") return "member";
  return applicationStatus ? "applicant" : "visitor";
}

/** Kurátor (a provozovatel) skládá stoly a schvaluje přihlášky. */
export function canCurate(p: { isAdmin: boolean; isCurator: boolean } | null) {
  return !!p && (p.isAdmin || p.isCurator);
}

/** Na stůl lze pozvat jen člena bez štítku prodeje a bez blokace. */
export function canInvite(p: { salesFlags: number; banned: boolean }) {
  return !isShadowbanned(p);
}

/** Míra potvrzení pozvánek (potvrzené / všechny rozhodnuté i čekající), v procentech. */
export function acceptanceRate(statuses: string[]) {
  return statuses.length ? Math.round((statuses.filter((s) => s === "accepted").length / statuses.length) * 100) : 0;
}

export const REPORT_REASONS = ["Snaha něco prodat", "Nevhodné chování", "Nepřišel/a", "Jiné"] as const;

/** Od tolika nahlášení prodeje (z hodnocení po obědě) dostane profil štítek a zmizí z feedu. */
export const SALES_FLAG_LIMIT = 2;

export function isShadowbanned(p: { salesFlags: number; banned: boolean }) {
  return p.banned || p.salesFlags >= SALES_FLAG_LIMIT;
}

/** Stav obědu po schválení dalšího účastníka (host se do kapacity počítá). */
export function statusAfterApprove(capacity: number, participantsAfter: number) {
  return participantsAfter >= capacity ? "full" : "open";
}

export function lunchKind(capacity: number) {
  return capacity === 2 ? "1:1" : `Skupina do ${capacity}`;
}

/** Fill rate: obsazená místa / nabídnutá místa (bez zrušených obědů). */
export function fillRate(rows: { capacity: number; participants: number }[]) {
  const seats = rows.reduce((s, r) => s + r.capacity, 0);
  const taken = rows.reduce((s, r) => s + Math.min(r.participants, r.capacity), 0);
  return seats ? Math.round((taken / seats) * 100) : 0;
}

/** Vlastní tagy z textu „a, b, c“ + zaškrtnuté z nabídky, bez duplicit. */
export function mergeTags(checked: string[], custom: string) {
  const extra = custom.split(",").map((t) => t.trim()).filter(Boolean);
  return [...new Set([...checked, ...extra])];
}

/** Dnešní datum v Praze jako YYYY-MM-DD. */
export function todayPrague(now = new Date()) {
  return now.toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });
}

/** Oběd lze hodnotit, když proběhl (ručně označený nebo už je po datu). */
export function isPast(lunch: { status: string; date: string }, today = todayPrague()) {
  return lunch.status === "done" || (lunch.status !== "cancelled" && lunch.date < today);
}

/**
 * Platné změny stavu hostitelem: jen otevřený/plný oběd. „Proběhl“ nejdřív v den obědu,
 * „zrušit“ jen oběd, který ještě neproběhl (dnes nebo později).
 */
export function canSetStatus(lunch: { status: string; date: string }, to: "done" | "cancelled", today = todayPrague()) {
  if (lunch.status !== "open" && lunch.status !== "full") return false;
  return to === "done" ? lunch.date <= today : lunch.date >= today;
}

export function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "numeric" });
}

export function formatTime(time: string) {
  return time.slice(0, 5);
}
