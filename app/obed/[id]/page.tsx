import Link from "next/link";
import { notFound } from "next/navigation";
import { decideRequest, requestJoin, setLunchStatus, submitReviews } from "@/app/actions";
import { statusText } from "@/components/lunch-card";
import { LunchSurvey } from "@/components/lunch-survey";
import { NoSelling, SalesLabel } from "@/components/no-selling";
import { requireProfile } from "@/lib/access";
import { lunchDetail } from "@/lib/queries";
import { canSetStatus, formatDate, formatTime, isPast, lunchKind } from "@/lib/rules";

export default async function LunchPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireProfile();
  const { id } = await params;
  const d = await lunchDetail(id, me.userId);
  if (!d) notFound();
  const { lunch, host, people, isHost } = d;
  const past = isPast(lunch);
  const toReview = people?.filter((p) => p.userId !== me.userId && !d.reviewedIds.has(p.userId)) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="card">
        <p className="text-sm font-medium text-emerald-700">
          {lunchKind(lunch.capacity)} · {d.participantCount}/{lunch.capacity} · {statusText[lunch.status]}
        </p>
        <h1 className="text-2xl font-bold capitalize">
          {formatDate(lunch.date)} · {formatTime(lunch.time)}
        </h1>
        <p className="text-lg">
          📍 {lunch.district}, {lunch.city}
          {lunch.placeText && <> – {lunch.placeText}</>}
        </p>
        {!people && <p className="text-sm text-slate-500">Přesné místo a kontakty uvidíš po schválení hostitelem.</p>}
        {lunch.tags.length > 0 && (
          <p className="mt-2 flex flex-wrap gap-1">
            {lunch.tags.map((t) => (
              <span key={t} className="chip">
                {t}
              </span>
            ))}
          </p>
        )}
        {lunch.note && <p className="mt-2 text-slate-700">{lunch.note}</p>}
        <p className="mt-3 text-sm">
          Hostitel:{" "}
          <Link href={`/lide/${host.userId}`} className="font-medium underline">
            {host.name}
          </Link>{" "}
          · {host.position} · {host.industry} <SalesLabel p={host} />
        </p>
      </div>

      <NoSelling />

      {people && (
        <section>
          <h2 className="h2 mt-2">Účastníci a kontakty</h2>
          <ul className="flex flex-col gap-2">
            {people.map((p) => (
              <li key={p.userId} className="card">
                <Link href={`/lide/${p.userId}`} className="font-semibold underline">
                  {p.name}
                </Link>{" "}
                <SalesLabel p={p} />
                <p className="text-sm text-slate-600">
                  {p.position}, {p.company} · {p.industry}
                </p>
                <p className="text-sm">
                  📞 {p.phone || "—"} · ✉️ <a href={`mailto:${p.email}`}>{p.email}</a>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isHost && d.requests.length > 0 && (
        <section>
          <h2 className="h2 mt-2">Žádosti o přidání</h2>
          <ul className="flex flex-col gap-2">
            {d.requests.map(({ request, profile }) => (
              <li key={request.id} className="card">
                <Link href={`/lide/${profile.userId}`} className="font-semibold underline">
                  {profile.name}
                </Link>{" "}
                · {profile.position}, {profile.company} · {profile.industry} <SalesLabel p={profile} />
                {request.message && <p className="mt-1 text-slate-700">„{request.message}“</p>}
                <div className="mt-2 flex gap-2">
                  <form action={decideRequest.bind(null, request.id, true)}>
                    <button className="btn-primary" disabled={lunch.status !== "open"}>
                      Schválit
                    </button>
                  </form>
                  <form action={decideRequest.bind(null, request.id, false)}>
                    <button className="btn">Odmítnout</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!people && (
        <section className="card">
          {d.myRequest ? (
            <p>
              Tvoje žádost:{" "}
              <strong>{{ pending: "čeká na hostitele", approved: "schválena", rejected: "odmítnuta" }[d.myRequest.status]}</strong>
            </p>
          ) : lunch.status === "open" ? (
            <form action={requestJoin.bind(null, lunch.id)} className="flex flex-col gap-2">
              <label className="label">
                Krátká zpráva hostiteli
                <textarea name="message" rows={2} maxLength={300} placeholder="Kdo jsem a proč se chci přidat" className="input" />
              </label>
              <button className="btn-primary self-start">Chci se přidat</button>
            </form>
          ) : (
            <p>Oběd je {statusText[lunch.status]}.</p>
          )}
        </section>
      )}

      {people && past && toReview.length > 0 && (
        <form action={submitReviews.bind(null, lunch.id)} className="card flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Jak oběd proběhl?</h2>
          {toReview.map((p) => (
            <fieldset key={p.userId} className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-2">
              <input type="hidden" name={`rated-${p.userId}`} value="on" />
              <span className="font-medium">{p.name}</span>
              <label className="flex items-center gap-1">
                <input type="radio" name={`thumbs-${p.userId}`} value="up" /> 👍
              </label>
              <label className="flex items-center gap-1">
                <input type="radio" name={`thumbs-${p.userId}`} value="down" /> 👎
              </label>
              <label className="flex items-center gap-1 text-sm text-red-700">
                <input type="checkbox" name={`sell-${p.userId}`} /> snažil/a se mi něco prodat
              </label>
            </fieldset>
          ))}
          <button className="btn-primary self-start">Odeslat hodnocení</button>
        </form>
      )}
      {people && past && toReview.length === 0 && people.length > 1 && (
        <p className="text-sm text-slate-500">Hodnocení odesláno. Díky!</p>
      )}

      {people && past && people.length > 1 && !d.surveyAnswered && <LunchSurvey lunchId={lunch.id} />}

      <div className="flex flex-wrap gap-2">
        {isHost && canSetStatus(lunch, "done") && (
          <form action={setLunchStatus.bind(null, lunch.id, "done")}>
            <button className="btn">Oběd proběhl</button>
          </form>
        )}
        {isHost && canSetStatus(lunch, "cancelled") && (
          <form action={setLunchStatus.bind(null, lunch.id, "cancelled")}>
            <button className="btn">Zrušit oběd</button>
          </form>
        )}
        {!isHost && (
          <Link href={`/nahlasit?lunch=${lunch.id}&user=${host.userId}`} className="btn-danger">
            Nahlásit
          </Link>
        )}
      </div>
    </div>
  );
}
