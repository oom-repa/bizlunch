import { createLunch } from "@/app/actions";
import { CityPicker } from "@/components/city-picker";
import { NoSelling } from "@/components/no-selling";
import { requireProfile } from "@/lib/access";
import { LUNCH_TAGS, todayPrague } from "@/lib/rules";

export default async function NewLunchPage() {
  const me = await requireProfile();
  return (
    <form action={createLunch} className="flex flex-col gap-4">
      <h1 className="h1">Vypsat oběd</h1>
      <div className="grid grid-cols-2 gap-4">
        <label className="label">
          Datum
          <input type="date" name="date" required min={todayPrague()} className="input" />
        </label>
        <label className="label">
          Čas
          <input type="time" name="time" required defaultValue="12:00" className="input" />
        </label>
      </div>
      <CityPicker defaultCity={me.city} defaultDistricts={me.districts} />
      <label className="label">
        Restaurace (nepovinné, uvidí jen schválení účastníci)
        <input name="placeText" placeholder="např. Bistro U Zahrádky" className="input" />
      </label>
      <label className="label">
        Kolik nás bude (včetně tebe)
        <select name="capacity" defaultValue="2" className="input">
          <option value="2">2 – oběd 1:1</option>
          {[3, 4, 5, 6, 7, 8].map((n) => (
            <option key={n} value={n}>
              {n} – skupina{n === 6 ? " (např. 3+3)" : ""}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="label">
        Téma / záměr
        <span className="flex flex-wrap gap-x-4 gap-y-1 font-normal">
          {LUNCH_TAGS.map((t) => (
            <label key={t} className="flex items-center gap-1">
              <input type="checkbox" name="tags" value={t} /> {t}
            </label>
          ))}
        </span>
        <input name="customTags" placeholder="Vlastní, oddělené čárkou" className="input" />
      </fieldset>
      <label className="label">
        Poznámka
        <textarea name="note" rows={2} className="input" />
      </label>
      <NoSelling />
      <button className="btn-primary self-start">Vypsat oběd</button>
    </form>
  );
}
