import { saveProfile } from "@/app/actions";
import { CityPicker } from "@/components/city-picker";
import { currentAccount } from "@/lib/access";
import { INDUSTRIES, INTERESTS } from "@/lib/rules";
import { redirect } from "next/navigation";

export default async function ProfilePage() {
  const account = await currentAccount();
  if (!account) redirect("/auth/sign-in");
  const p = account.profile;
  const customInterests = p?.interests.filter((i) => !(INTERESTS as readonly string[]).includes(i)).join(", ");

  return (
    <form action={saveProfile} className="flex flex-col gap-4">
      <h1 className="h1">{p ? "Můj profil" : "Dokončení registrace – profil"}</h1>
      <label className="label">
        Jméno
        <input name="name" required defaultValue={p?.name ?? account.user.name ?? ""} className="input" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">
          Role / pozice
          <input name="position" required defaultValue={p?.position} placeholder="např. CTO" className="input" />
        </label>
        <label className="label">
          Firma
          <input name="company" required defaultValue={p?.company} className="input" />
        </label>
      </div>
      <label className="label">
        Obor
        <select name="industry" required defaultValue={p?.industry} className="input">
          {INDUSTRIES.map((i) => (
            <option key={i}>{i}</option>
          ))}
        </select>
      </label>
      <label className="label">
        O mně (max. 140 znaků)
        <textarea name="bio" maxLength={140} rows={2} defaultValue={p?.bio} className="input" />
      </label>
      <fieldset className="label">
        Zájmy a témata
        <span className="flex flex-wrap gap-x-4 gap-y-1 font-normal">
          {INTERESTS.map((i) => (
            <label key={i} className="flex items-center gap-1">
              <input type="checkbox" name="interests" value={i} defaultChecked={p?.interests.includes(i)} /> {i}
            </label>
          ))}
        </span>
        <input name="customInterests" defaultValue={customInterests} placeholder="Vlastní, oddělené čárkou" className="input" />
      </fieldset>
      <CityPicker multiple defaultCity={p?.city} defaultDistricts={p?.districts} />
      <p className="text-sm text-slate-500">Kontakty uvidí jen schválení účastníci tvého obědu.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">
          Telefon
          <input name="phone" type="tel" defaultValue={p?.phone} className="input" />
        </label>
        <label className="label">
          Kontaktní e-mail
          <input name="email" type="email" defaultValue={p?.email ?? account.user.email} className="input" />
        </label>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="rules" required defaultChecked={Boolean(p)} className="mt-1" />
        <span>
          Souhlasím s pravidly: <strong>Oběd je na seznámení, ne na prodej.</strong>
        </span>
      </label>
      <button className="btn-primary self-start">Uložit profil</button>
    </form>
  );
}
