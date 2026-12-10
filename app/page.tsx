import Link from "next/link";
import { redirect } from "next/navigation";
import { saveDemand } from "@/app/feedback-actions";
import { LunchCard } from "@/components/lunch-card";
import { currentAccount } from "@/lib/access";
import { feed, type FeedFilters } from "@/lib/queries";
import { CITIES, INDUSTRIES, LUNCH_TAGS } from "@/lib/rules";

export default async function Home({ searchParams }: { searchParams: Promise<FeedFilters & { poptavka?: string }> }) {
  const account = await currentAccount();
  if (!account) return <Landing />;
  if (!account.profile) redirect("/profil");

  const { poptavka, ...filters } = await searchParams;
  const rows = await feed(filters);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Nadcházející obědy</h1>
        <Link href="/obed/novy" className="btn-primary">
          + Vypsat oběd
        </Link>
      </div>

      <form className="card mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        <select name="city" defaultValue={filters.city ?? ""} className="input" aria-label="Město">
          <option value="">Všechna města</option>
          {Object.keys(CITIES).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select name="district" defaultValue={filters.district ?? ""} className="input" aria-label="Čtvrť">
          <option value="">Všechny čtvrti</option>
          {Object.entries(CITIES).map(([city, districts]) => (
            <optgroup key={city} label={city}>
              {districts.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <input type="date" name="date" defaultValue={filters.date ?? ""} className="input" aria-label="Datum" />
        <select name="industry" defaultValue={filters.industry ?? ""} className="input" aria-label="Obor">
          <option value="">Všechny obory</option>
          {INDUSTRIES.map((i) => (
            <option key={i}>{i}</option>
          ))}
        </select>
        <select name="tag" defaultValue={filters.tag ?? ""} className="input" aria-label="Záměr">
          <option value="">Jakýkoli záměr</option>
          {LUNCH_TAGS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <div className="col-span-2 flex gap-2 sm:col-span-5">
          <button className="btn-primary">Filtrovat</button>
          <Link href="/" className="btn">
            Zrušit filtr
          </Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <>
          <p className="text-slate-500">Nic nevyhovuje. Zkus jiný filtr – nebo oběd vypiš sám.</p>
          {poptavka ? (
            <p className="card mt-4 text-emerald-800">Díky! Poptávku jsme uložili.</p>
          ) : (
            <DemandForm city={filters.city || account.profile.city} />
          )}
        </>
      ) : (
        <div className="flex flex-col gap-3">
          {rows.map((r) => (
            <LunchCard key={r.lunch.id} lunch={r.lunch} host={r.host} participants={r.participants} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Prázdný feed: zeptáme se, kdy a kde by člověk chtěl jít – ukládá se jako poptávka. */
function DemandForm({ city }: { city: string }) {
  return (
    <form action={saveDemand} className="card mt-4 flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Kdy a kde byste chtěli jít?</h2>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="label">
          Kdy
          <input name="when" required maxLength={200} placeholder="např. čtvrtky kolem poledne" className="input" />
        </label>
        <label className="label">
          Kde
          <select name="place" defaultValue={CITIES[city] ? `${city}|` : ""} className="input">
            <option value="">Kdekoli</option>
            {Object.entries(CITIES).map(([c, districts]) => (
              <optgroup key={c} label={c}>
                <option value={`${c}|`}>{c} – kdekoli</option>
                {districts.map((d) => (
                  <option key={d} value={`${c}|${d}`}>
                    {d}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>
      <label className="label">
        S kým nebo na jaké téma (nepovinné)
        <input name="note" maxLength={1000} className="input" />
      </label>
      <p className="text-xs text-slate-500">Podle poptávek budeme skládat další obědy.</p>
      <button className="btn-primary self-start">Uložit poptávku</button>
    </form>
  );
}

function Landing() {
  return (
    <div className="py-10 text-center">
      <h1 className="text-3xl font-bold">Poznej na obědě někoho nového</h1>
      <p className="mx-auto mt-3 max-w-md text-slate-600">
        Vypiš, kdy a kde jdeš na oběd. Ostatní se přidají – nebo se přidej ty k nim. 1:1 i ve skupině, na networking,
        mentoring nebo jen pokec.
      </p>
      <p className="mx-auto mt-4 max-w-md font-semibold text-emerald-800">Oběd je na seznámení, ne na prodej.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/auth/sign-up" className="btn-primary">
          Zaregistrovat
        </Link>
        <Link href="/auth/sign-in" className="btn">
          Přihlásit
        </Link>
      </div>
    </div>
  );
}
