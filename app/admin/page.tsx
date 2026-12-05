import Link from "next/link";
import { resolveReport, setBanned } from "@/app/actions";
import { SalesLabel } from "@/components/no-selling";
import { requireAdmin } from "@/lib/access";
import { adminOverview } from "@/lib/queries";
import { fillRate, isPast } from "@/lib/rules";

export default async function AdminPage() {
  await requireAdmin();
  const data = await adminOverview();
  const active = data.lunches.filter((l) => l.status !== "cancelled");
  const happened = active.filter((l) => isPast(l) && l.participants >= 2);
  const metrics = [
    ["Uživatelé", data.users],
    ["Obědy vypsané", active.length],
    ["Obědy uskutečněné", happened.length],
    ["Fill rate", `${fillRate(active)} %`],
  ];

  return (
    <div>
      <h1 className="h1">Administrace</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map(([label, value]) => (
          <div key={label} className="card">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <p className="mt-1 text-xs text-slate-500">Fill rate = obsazená místa / nabídnutá místa (bez zrušených obědů).</p>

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
