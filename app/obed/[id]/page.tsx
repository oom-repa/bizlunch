import Link from "next/link";
import { notFound } from "next/navigation";
import { respondInvitation, setLunchStatus, submitReviews } from "@/app/actions";
import { statusText } from "@/components/lunch-card";
import { LunchSurvey } from "@/components/lunch-survey";
import { NoSelling, SalesLabel } from "@/components/no-selling";
import { requireProfile } from "@/lib/access";
import { lunchDetail } from "@/lib/queries";
import { canCurate, canSetStatus, formatDate, formatTime, isPast } from "@/lib/rules";

export default async function LunchPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireProfile();
  const { id } = await params;
  const curator = canCurate(me);
  const d = await lunchDetail(id, me.userId, curator);
  // Stůl vidí jen pozvaní, účastníci a kurátor.
  if (!d || (!curator && !d.isParticipant && !d.myInvitation)) notFound();
  const { lunch, host, people } = d;
  const past = isPast(lunch);
  const toReview = d.isParticipant ? (people ?? []).filter((p) => p.userId !== me.userId && !d.reviewedIds.has(p.userId)) : [];
  const invited = d.myInvitation?.status === "invited";

  return (
    <div className="flex flex-col gap-4">
      <div className="card">
        <p className="text-sm font-medium text-emerald-700">
          {lunch.topic || "Stůl"} · {d.participantCount}/{lunch.capacity} potvrzeno · {statusText[lunch.status]}
        </p>
        <h1 className="text-2xl font-bold capitalize">
          {formatDate(lunch.date)} · {formatTime(lunch.time)}
        </h1>
        <p className="text-lg">
          📍 {lunch.district}, {lunch.city}
          {lunch.placeText && <> – {lunch.placeText}</>}
        </p>
        {!people && <p className="text-sm text-slate-500">Přesné místo a kontakty uvidíte po potvrzení účasti.</p>}
        {lunch.note && <p className="mt-2 text-slate-700">{lunch.note}</p>}
        <p className="mt-3 text-sm">
          {lunch.kind === "club" ? "Stůl sestavil/a" : "Hostitel"}:{" "}
          <Link href={`/lide/${host.userId}`} className="font-medium underline">
            {host.name}
          </Link>{" "}
          · {host.position}
        </p>
      </div>

      <NoSelling />

      {invited && (
        <section className="card flex flex-col gap-2 border-emerald-300">
          <p className="font-semibold">Kurátor vás zve k tomuto stolu.</p>
          <div className="flex gap-2">
            <form action={respondInvitation.bind(null, lunch.id, true)}>
              <button className="btn-primary" disabled={lunch.status !== "open"}>
                Potvrdit účast
              </button>
            </form>
            <form action={respondInvitation.bind(null, lunch.id, false)}>
              <button className="btn">Tentokrát ne</button>
            </form>
          </div>
        </section>
      )}
      {d.myInvitation?.status === "declined" && <p className="text-sm text-slate-500">Pozvánku jste odmítl/a.</p>}

      {people && (
        <section>
          <h2 className="h2 mt-2">U stolu ({people.length})</h2>
          {people.length === 0 && <p className="text-slate-500">Zatím nikdo nepotvrdil.</p>}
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

      {past && toReview.length > 0 && (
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
      {d.isParticipant && past && toReview.length === 0 && (people?.length ?? 0) > 1 && (
        <p className="text-sm text-slate-500">Hodnocení odesláno. Díky!</p>
      )}

      {d.isParticipant && past && (people?.length ?? 0) > 1 && !d.surveyAnswered && <LunchSurvey lunchId={lunch.id} />}

      <div className="flex flex-wrap gap-2">
        {curator && canSetStatus(lunch, "done") && (
          <form action={setLunchStatus.bind(null, lunch.id, "done")}>
            <button className="btn">Oběd proběhl</button>
          </form>
        )}
        {curator && canSetStatus(lunch, "cancelled") && (
          <form action={setLunchStatus.bind(null, lunch.id, "cancelled")}>
            <button className="btn">Zrušit stůl</button>
          </form>
        )}
        {!curator && (
          <Link href={`/nahlasit?lunch=${lunch.id}`} className="btn-danger">
            Nahlásit
          </Link>
        )}
      </div>
    </div>
  );
}
