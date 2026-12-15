import Link from "next/link";
import { redirect } from "next/navigation";
import { respondInvitation, submitApplication } from "@/app/actions";
import { TableCard } from "@/components/lunch-card";
import { currentAccount } from "@/lib/access";
import { clubHome } from "@/lib/queries";
import { CLUB_TOPICS } from "@/lib/rules";
import type { ClubApplication } from "@/lib/schema";

export default async function Home() {
  const account = await currentAccount();
  if (!account) return <Landing />;
  if (!account.profile) redirect("/profil");
  const { role, application } = account;

  if (role === "visitor" || role === "applicant") return <ApplicationStep application={application} />;

  const { invitations, upcoming } = await clubHome(account.profile.userId);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Můj klub</h1>
        {role !== "member" && (
          <Link href="/kurator" className="btn-primary">
            Kurátor: přihlášky a stoly
          </Link>
        )}
      </div>

      <section>
        <h2 className="h2 mt-0">Pozvánky ke stolu ({invitations.length})</h2>
        {invitations.length === 0 && <p className="text-slate-500">Žádná nová pozvánka. Kurátor vás pozve, až pro vás bude mít stůl.</p>}
        <div className="flex flex-col gap-3">
          {invitations.map(({ lunch, participants }) => (
            <div key={lunch.id} className="flex flex-col gap-2">
              <TableCard lunch={lunch} participants={participants} />
              <div className="flex gap-2">
                <form action={respondInvitation.bind(null, lunch.id, true)}>
                  <button className="btn-primary">Potvrdit účast</button>
                </form>
                <form action={respondInvitation.bind(null, lunch.id, false)}>
                  <button className="btn">Tentokrát ne</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="h2 mt-0">Potvrzené stoly</h2>
        {upcoming.length === 0 && <p className="text-slate-500">Zatím žádný potvrzený stůl.</p>}
        <div className="flex flex-col gap-3">
          {upcoming.map(({ lunch, participants }) => (
            <TableCard key={lunch.id} lunch={lunch} participants={participants} />
          ))}
        </div>
        <p className="mt-3 text-sm">
          <Link href="/moje" className="underline">
            Historie a hodnocení po obědě →
          </Link>
        </p>
      </section>

      <p className="card text-sm">
        Klub je zatím ve zkušebním provozu.{" "}
        <Link href="/clenstvi" className="font-semibold text-emerald-700 underline">
          Jak bude fungovat členství →
        </Link>
      </p>
    </div>
  );
}

/** Ještě ne člen: přihláška do klubu, nebo stav podané přihlášky. */
function ApplicationStep({ application }: { application: ClubApplication | null }) {
  if (application?.status === "pending") {
    return (
      <div className="card flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Přihláška čeká na kurátora</h1>
        <p>
          Děkujeme! Kurátor klubu si přihlášku přečte a ozve se. Po přijetí vás bude zvát ke stolům na téma{" "}
          <strong>{application.topic || CLUB_TOPICS[0]}</strong>.
        </p>
        <p className="text-sm text-slate-500">Mezitím se můžete podívat, <Link href="/clenstvi" className="underline">jak bude fungovat členství</Link>.</p>
      </div>
    );
  }
  return (
    <form action={submitApplication} className="flex flex-col gap-4">
      <h1 className="h1">Přihláška do klubu</h1>
      {application?.status === "rejected" && (
        <p className="card border-amber-200 bg-amber-50 text-sm">
          Minulou přihlášku kurátor nepřijal. Můžete ji doplnit a poslat znovu.
        </p>
      )}
      <p className="text-slate-600">
        Pracovní oběd je uzavřený klub: kurátor jednou za čas sestaví stůl šesti až osmi lidí, kteří si mají co říct, a pošle
        jim pozvánku. Napište, kdo jste a koho chcete potkat.
      </p>
      <label className="label">
        Kdo jsem
        <textarea name="about" required maxLength={500} rows={2} defaultValue={application?.about} className="input" placeholder="např. vedoucí IT krajské nemocnice" />
      </label>
      <label className="label">
        Co dělám
        <textarea name="work" required maxLength={500} rows={2} defaultValue={application?.work} className="input" placeholder="na čem teď pracuji, co řeším" />
      </label>
      <label className="label">
        Koho chci potkat
        <textarea name="wantToMeet" required maxLength={500} rows={2} defaultValue={application?.wantToMeet} className="input" placeholder="např. lidi z laboratoří a pojišťoven" />
      </label>
      <label className="label">
        Téma obědů
        <select name="topic" defaultValue={application?.topic || CLUB_TOPICS[0]} className="input">
          {CLUB_TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        🤝 <strong>Oběd je na seznámení, ne na prodej.</strong> Kdo u stolu prodává, dostane po obědě nahlášení a kurátor ho
        přestane zvát.
      </p>
      <button className="btn-primary self-start">Odeslat přihlášku</button>
    </form>
  );
}

function Landing() {
  return (
    <div className="py-10 text-center">
      <h1 className="text-3xl font-bold">Klub pracovních obědů</h1>
      <p className="mx-auto mt-3 max-w-md text-slate-600">
        Pravidelné obědy šesti až osmi vybraných lidí z jednoho oboru. Stoly ručně skládá kurátor, vy jen potvrdíte účast.
        První téma: <strong>IT ve zdravotnictví</strong>.
      </p>
      <p className="mx-auto mt-4 max-w-md font-semibold text-emerald-800">Oběd je na seznámení, ne na prodej.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/auth/sign-up" className="btn-primary">
          Podat přihlášku
        </Link>
        <Link href="/auth/sign-in" className="btn">
          Přihlásit
        </Link>
      </div>
      <p className="mt-6 text-sm">
        <Link href="/o-demu" className="underline">
          O tomto demu – co funguje a jak ho předvést
        </Link>
      </p>
    </div>
  );
}
