import Link from "next/link";
import { createTable, decideApplication } from "@/app/actions";
import { statusText } from "@/components/lunch-card";
import { CityPicker } from "@/components/city-picker";
import { SalesLabel } from "@/components/no-selling";
import { requireCurator } from "@/lib/access";
import { curatorOverview } from "@/lib/queries";
import { CLUB_TOPICS, TABLE_DEFAULT, TABLE_MAX, TABLE_MIN, formatDate, formatTime, todayPrague } from "@/lib/rules";

const invitationText = { invited: "pozván/a", accepted: "potvrdil/a", declined: "odmítl/a" } as const;

/** Kurátor: přihlášky do klubu, sestavení stolu z přijatých členů a přehled stolů s pozvánkami. */
export default async function CuratorPage() {
  const me = await requireCurator();
  const data = await curatorOverview();
  const upcoming = data.tables.filter((t) => t.lunch.date >= todayPrague() && t.lunch.status !== "done");
  const past = data.tables.filter((t) => !upcoming.includes(t));

  return (
    <div>
      <h1 className="h1">Kurátor klubu</h1>
      <p className="text-slate-600">
        Přijměte přihlášky, ze členů sestavte stůl (6–8 lidí, jedno téma) a pošlete pozvánky. Členové pak účast potvrdí v Mém
        klubu a po obědě se navzájem ohodnotí.
      </p>

      <h2 className="h2">Přihlášky ke schválení ({data.pending.length})</h2>
      {data.pending.length === 0 && <p className="text-slate-500">Žádná nová přihláška.</p>}
      <ul className="flex flex-col gap-2">
        {data.pending.map(({ application, profile }) => (
          <li key={application.userId} className="card text-sm">
            <p>
              <Link href={`/lide/${profile.userId}`} className="text-base font-semibold underline">
                {profile.name}
              </Link>{" "}
              · {profile.position}, {profile.company} · {profile.industry} <SalesLabel p={profile} />
            </p>
            <p className="mt-1 text-slate-500">Téma: {application.topic || "neuvedeno"} · podáno {application.createdAt.toLocaleDateString("cs-CZ")}</p>
            <dl className="mt-2 grid gap-1 sm:grid-cols-[auto_1fr] sm:gap-x-3">
              <dt className="font-medium">Kdo je</dt>
              <dd>{application.about}</dd>
              <dt className="font-medium">Co dělá</dt>
              <dd>{application.work}</dd>
              <dt className="font-medium">Koho chce potkat</dt>
              <dd>{application.wantToMeet}</dd>
            </dl>
            <div className="mt-2 flex gap-2">
              <form action={decideApplication.bind(null, application.userId, true)}>
                <button className="btn-primary">Přijmout do klubu</button>
              </form>
              <form action={decideApplication.bind(null, application.userId, false)}>
                <button className="btn">Odmítnout</button>
              </form>
            </div>
          </li>
        ))}
      </ul>

      <h2 className="h2">Sestavit stůl</h2>
      <form action={createTable} className="card flex flex-col gap-4">
        <label className="label">
          Téma
          <select name="topic" className="input" defaultValue={CLUB_TOPICS[0]}>
            {CLUB_TOPICS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-3 gap-4">
          <label className="label">
            Datum
            <input type="date" name="date" required min={todayPrague()} className="input" />
          </label>
          <label className="label">
            Čas
            <input type="time" name="time" required defaultValue="12:00" className="input" />
          </label>
          <label className="label">
            Míst u stolu
            <select name="capacity" defaultValue={String(TABLE_DEFAULT)} className="input">
              {Array.from({ length: TABLE_MAX - TABLE_MIN + 1 }, (_, i) => TABLE_MIN + i).map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
        <CityPicker defaultCity={me.city} defaultDistricts={me.districts} />
        <label className="label">
          Restaurace (uvidí jen ti, kdo potvrdí)
          <input name="placeText" required placeholder="např. Bistro Na Nábřeží" className="input" />
        </label>
        <label className="label">
          O čem stůl bude
          <textarea name="note" rows={2} className="input" placeholder="např. sdílení dat mezi nemocnicí, laboratoří a pojišťovnou" />
        </label>
        <fieldset className="label">
          Koho pozvat ({data.members.length} členů)
          <span className="flex flex-col gap-1 font-normal">
            {data.members.map(({ application, profile }) => (
              <label key={profile.userId} className="flex items-start gap-2">
                <input type="checkbox" name="invite" value={profile.userId} className="mt-1" />
                <span>
                  <strong>{profile.name}</strong> · {profile.position}, {profile.company}
                  <span className="block text-xs text-slate-500">
                    {application.topic || "bez tématu"} · chce potkat: {application.wantToMeet}
                  </span>
                </span>
              </label>
            ))}
          </span>
        </fieldset>
        {data.blocked.length > 0 && (
          <p className="text-xs text-slate-500">
            Nejde pozvat (nahlášený prodej nebo blokace): {data.blocked.map((b) => b.profile.name).join(", ")}
          </p>
        )}
        <button className="btn-primary self-start">Sestavit stůl a poslat pozvánky</button>
      </form>

      <h2 className="h2">Nadcházející stoly ({upcoming.length})</h2>
      <TableList tables={upcoming} />
      <h2 className="h2">Proběhlé stoly</h2>
      <TableList tables={past} />

      {data.rejected.length > 0 && (
        <>
          <h2 className="h2">Odmítnuté přihlášky</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {data.rejected.map(({ application, profile }) => (
              <li key={application.userId}>
                {profile.name} · {profile.company}
                <form action={decideApplication.bind(null, application.userId, true)} className="ml-2 inline">
                  <button className="underline">přesto přijmout</button>
                </form>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

type Tables = Awaited<ReturnType<typeof curatorOverview>>["tables"];

function TableList({ tables }: { tables: Tables }) {
  if (tables.length === 0) return <p className="text-slate-500">Žádné.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {tables.map(({ lunch, participants, invitations }) => (
        <li key={lunch.id} className="card text-sm">
          <Link href={`/obed/${lunch.id}`} className="text-base font-semibold capitalize underline">
            {formatDate(lunch.date)} · {formatTime(lunch.time)}
          </Link>{" "}
          · {lunch.topic} · {lunch.district}, {lunch.city} · {participants}/{lunch.capacity} potvrzeno · {statusText[lunch.status]}
          <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
            {invitations.map(({ invitation, profile }) => (
              <li key={profile.userId} className={invitation.status === "accepted" ? "text-emerald-700" : invitation.status === "declined" ? "text-slate-400 line-through" : ""}>
                {profile.name} ({invitationText[invitation.status]})
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
