import { GITHUB_TIMEOUT_MS } from "./feedback-limit.ts";

// Zpětná vazba: popisky, text issue a odeslání do soukromého repa zpětné vazby.
// Bez importů přes @/, ať jde testovat přímo přes node --test.

export const FEEDBACK_KINDS = { bug: "Chyba", idea: "Nápad", impression: "Dojem", answer: "Odpověď" } as const;
export type Kind = keyof typeof FEEDBACK_KINDS;

/** Cookie s `?od=jmeno` z odkazu pro konkrétního člověka. */
export const SOURCE_COOKIE = "od";
export const APP_NAME = "bizlunch";
export const DEFAULT_FEEDBACK_REPO = "oom-repa/zpetna-vazba";

export type FeedbackReport = {
  kind: Kind;
  message: string;
  who?: string;
  source?: string;
  pageUrl?: string;
  appVersion?: string;
  account?: string;
  role?: string;
  userAgent?: string;
  viewport?: string;
  lastError?: string;
};

export function isKind(value: unknown): value is Kind {
  return typeof value === "string" && value in FEEDBACK_KINDS;
}

/** Název a tělo issue. Obsah, který uživatel do appky vložil, se nepřikládá – jen jeho zpráva a technický kontext. */
export function formatIssue(r: FeedbackReport) {
  const firstLine = r.message.split("\n")[0].trim();
  const short = firstLine.length > 70 ? `${firstLine.slice(0, 67)}…` : firstLine;
  const title = `[${APP_NAME}] ${FEEDBACK_KINDS[r.kind]}: ${short || "(bez textu)"}`;
  const rows: [string, string | undefined][] = [
    ["Typ", FEEDBACK_KINDS[r.kind]],
    ["Kdo", r.who],
    ["Odkaz od (?od=)", r.source],
    ["Stránka", r.pageUrl],
    ["Verze (commit)", r.appVersion],
    ["Účet", r.account],
    ["Role", r.role],
    ["Prohlížeč", r.userAgent],
    ["Okno", r.viewport],
  ];
  const table = rows
    .filter(([, v]) => v)
    .map(([k, v]) => `| ${k} | ${String(v).replace(/\|/g, "\\|").replace(/\n/g, " ")} |`)
    .join("\n");
  const body = [
    r.message || "(bez textu)",
    "",
    "| | |",
    "|---|---|",
    table,
    r.lastError ? `\nPoslední chyba z konzole:\n\n\`\`\`\n${r.lastError}\n\`\`\`` : "",
  ].join("\n");
  return { title, body };
}

/** Založí issue v repu zpětné vazby. Bez tokenu nic nedělá (hlášení zůstane jen v DB). Vrací URL issue nebo "". */
export async function sendToGitHub(r: FeedbackReport, env: Record<string, string | undefined> = process.env): Promise<string> {
  const token = env.FEEDBACK_GITHUB_TOKEN;
  if (!token) return "";
  const repo = env.FEEDBACK_GITHUB_REPO || DEFAULT_FEEDBACK_REPO;
  const { title, body } = formatIssue(r);
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": APP_NAME,
      },
      body: JSON.stringify({ title, body, labels: [APP_NAME] }),
    });
    if (!res.ok) {
      console.error("zpětná vazba: GitHub vrátil", res.status);
      return "";
    }
    return ((await res.json()) as { html_url?: string }).html_url ?? "";
  } catch (e) {
    console.error("zpětná vazba: GitHub nedostupný", e);
    return "";
  }
}
