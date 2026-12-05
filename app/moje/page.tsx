import Link from "next/link";
import { statusText } from "@/components/lunch-card";
import { SalesLabel } from "@/components/no-selling";
import { requireProfile } from "@/lib/access";
import { myLunches } from "@/lib/queries";
import { formatDate, formatTime, isPast, lunchKind } from "@/lib/rules";

export default async function MyLunchesPage() {
  const me = await requireProfile();
  const { lunches, pending } = await myLunches(me.userId);
  const upcoming = lunches.filter((l) => !isPast(l.lunch) && l.lunch.status !== "cancelled").reverse();
  const history = lunches.filter((l) => isPast(l.lunch) || l.lunch.status === "cancelled");

  return (
    <div>
      <h1 className="h1">Moje obědy</h1>

      <h2 className="h2 mt-0">Nadcházející</h2>
      {upcoming.length === 0 && <p className="text-slate-500">Zatím nic. Přidej se k obědu nebo nějaký vypiš.</p>}
      <div className="flex flex-col gap-3">
        {upcoming.map(({ lunch, participants, people }) => (
          <div key={lunch.id} className="card">
            <Link href={`/obed/${lunch.id}`} className="text-lg font-semibold capitalize underline">
              {formatDate(lunch.date)} · {formatTime(lunch.time)}
            </Link>
            <p>
              📍 {lunch.district}, {lunch.city}
              {lunch.placeText && <> – {lunch.placeText}</>}
            </p>
            <p className="text-sm text-emerald-700">
              {lunch.hostId === me.userId ? "Hostuješ" : "Účastníš se"} · {lunchKind(lunch.capacity)} · {participants}/
              {lunch.capacity} · {statusText[lunch.status]}
            </p>
            <ul className="mt-2 text-sm">
              {people.map((p) => (
                <li key={p.userId}>
                  <strong>{p.name}</strong> ({p.position}, {p.company}) · 📞 {p.phone || "—"} · ✉️ {p.email}{" "}
                  <SalesLabel p={p} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {pending.length > 0 && (
        <>
          <h2 className="h2">Moje žádosti</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {pending.map(({ request, lunch }) => (
              <li key={request.id}>
                <Link href={`/obed/${lunch.id}`} className="underline">
                  {formatDate(lunch.date)} {formatTime(lunch.time)}, {lunch.district}
                </Link>{" "}
                – {request.status === "pending" ? "čeká na hostitele" : "odmítnuto"}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="h2">Historie</h2>
      {history.length === 0 && <p className="text-slate-500">Zatím žádné proběhlé obědy.</p>}
      <ul className="flex flex-col gap-1 text-sm">
        {history.map(({ lunch, people }) => (
          <li key={lunch.id}>
            <Link href={`/obed/${lunch.id}`} className="underline">
              {formatDate(lunch.date)}, {lunch.district}
            </Link>{" "}
            – {statusText[lunch.status === "cancelled" ? "cancelled" : "done"]} · {people.map((p) => p.name).join(", ") || "bez hostů"}
          </li>
        ))}
      </ul>
    </div>
  );
}
