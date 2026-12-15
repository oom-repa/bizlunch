import Link from "next/link";
import { resolveReport, setBanned } from "@/app/actions";
import { SalesLabel } from "@/components/no-selling";
import { RegenerateDemo } from "@/components/regenerate-demo";
import { requireAdmin } from "@/lib/access";
import { FEEDBACK_KINDS } from "@/lib/feedback";
import { adminOverview } from "@/lib/queries";
import { acceptanceRate, fillRate, isPast } from "@/lib/rules";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  await requireAdmin();
  const { demo } = await searchParams;
  const data = await adminOverview();
  const active = data.lunches.filter((l) => l.status !== "cancelled");
  const happened = active.filter((l) => isPast(l) && l.participants >= 2);
  const metrics = [
    ["Uživatelé", data.users],
    ["Členové klubu", data.club.members],
    ["Přihlášky ke schválení", data.club.pending],
    ["Zájem o členství", data.club.interest],
    ["Stoly a obědy", active.length],
    ["Uskutečněné", happened.length],
    ["Fill rate", `${fillRate(active)} %`],
    ["Potvrzené pozvánky", `${acceptanceRate(data.club.invitationStatuses)} %`],
  ];

  return (
    <div>
      <h1 className="h1">Administrace</h1>
      <div className="mb-4">
        <RegenerateDemo back="/admin" done={demo === "obnoveno"} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map(([label, value]) => (
          <div key={label} className="card">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Fill rate = obsazená místa / nabídnutá místa (bez zrušených). Potvrzené pozvánky = potvrzené / všechny poslané pozvánky.
        Přihlášky a stoly spravuje <Link href="/kurator" className="underline">kurátor</Link>.
      </p>

      <h2 className="h2">Odpovědi po obědě</h2>
      <div className="grid grid-cols-3 gap-3">
        {[
          ["Odpovědí", data.survey.answers],
          ["Šli by znovu", data.survey.again],
          ["Zaplatili by členství", data.survey.pay],
        ].map(([label, value]) => (
          <div key={label} className="card">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      {data.payAnswers.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {data.payAnswers.map((a, i) => (
            <li key={i}>
              <strong>{a.name ?? "?"}</strong>
              {a.amount && <> · kolik: {a.amount}</>}
              {a.note && <> · „{a.note}“</>}
            </li>
          ))}
        </ul>
      )}

      <h2 className="h2">Poptávka z prázdného přehledu ({data.demands.length})</h2>
      {data.demands.length === 0 && <p className="text-slate-500">Zatím nic.</p>}
      <ul className="flex flex-col gap-1 text-sm">
        {data.demands.map(({ demand, name }) => (
          <li key={demand.id}>
            <strong>{name ?? "?"}</strong> · {demand.whenText} · {[demand.district, demand.city].filter(Boolean).join(", ") || "kdekoli"}
            {demand.note && <> · „{demand.note}“</>}
            <span className="text-slate-500"> · {demand.createdAt.toLocaleDateString("cs-CZ")}</span>
          </li>
        ))}
      </ul>

      <h2 className="h2">Zpětná vazba (posledních 20)</h2>
      {data.recentFeedback.length === 0 && <p className="text-slate-500">Zatím nic.</p>}
      <ul className="flex flex-col gap-2">
        {data.recentFeedback.map((f) => (
          <li key={f.id} className="card text-sm">
            <p className="text-slate-500">
              {FEEDBACK_KINDS[f.kind]} · {f.who || f.userEmail || "anonym"}
              {f.source && <> · od: {f.source}</>} · {f.createdAt.toLocaleDateString("cs-CZ")}
              {f.githubIssueUrl && (
                <>
                  {" "}
                  · <a href={f.githubIssueUrl} className="underline">issue</a>
                </>
              )}
            </p>
            <p className="whitespace-pre-line">{f.message}</p>
          </li>
        ))}
      </ul>

      <h2 className="h2">Nahlášení ({data.reports.length})</h2>
      {data.reports.length === 0 && <p className="text-slate-500">Žádná otevřená nahlášení.</p>}
      <ul className="flex flex-col gap-2">
        {data.reports.map(({ report, about, reporter }) => (
          <li key={report.id} className="card text-sm">
            <p>
              <strong>{report.reason}</strong> · nahlásil/a {reporter} · {report.createdAt.toLocaleDateString("cs-CZ")}
            </p>
            {about && (
              <p>
                Na:{" "}
                <Link href={`/lide/${about.userId}`} className="underline">
                  {about.name}
                </Link>{" "}
                ({about.company}) <SalesLabel p={about} />
              </p>
            )}
            {report.lunchId && (
              <Link href={`/obed/${report.lunchId}`} className="underline">
                Detail obědu
              </Link>
            )}
            {report.note && <p className="mt-1 text-slate-700">„{report.note}“</p>}
            <div className="mt-2 flex gap-2">
              {about && !about.banned && (
                <form action={setBanned.bind(null, about.userId, true)}>
                  <button className="btn-danger">Zablokovat</button>
                </form>
              )}
              <form action={resolveReport.bind(null, report.id)}>
                <button className="btn">Vyřešeno</button>
              </form>
            </div>
          </li>
        ))}
      </ul>

      <h2 className="h2">Profily s flagy prodeje nebo blokací</h2>
      {data.flagged.length === 0 && <p className="text-slate-500">Nikdo.</p>}
      <ul className="flex flex-col gap-2">
        {data.flagged.map((p) => (
          <li key={p.userId} className="card flex flex-wrap items-center gap-2 text-sm">
            <Link href={`/lide/${p.userId}`} className="font-semibold underline">
              {p.name}
            </Link>
            <span>
              {p.company} · flagy prodeje: {p.salesFlags}
            </span>
            <SalesLabel p={p} />
            <span className="ml-auto">
              {p.banned || p.salesFlags >= 2 ? (
                <form action={setBanned.bind(null, p.userId, false)}>
                  <button className="btn">Odblokovat a smazat štítek</button>
                </form>
              ) : (
                <form action={setBanned.bind(null, p.userId, true)}>
                  <button className="btn-danger">Zablokovat</button>
                </form>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
