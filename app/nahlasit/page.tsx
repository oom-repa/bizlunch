import { report } from "@/app/actions";
import { getProfile, requireProfile } from "@/lib/access";
import { REPORT_REASONS } from "@/lib/rules";

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ user?: string; lunch?: string }> }) {
  await requireProfile();
  const { user, lunch } = await searchParams;
  const about = user ? await getProfile(user) : null;

  return (
    <form action={report} className="flex flex-col gap-4">
      <h1 className="h1">Nahlásit {lunch ? "oběd" : "profil"}</h1>
      {about && <p>Týká se: <strong>{about.name}</strong></p>}
      <input type="hidden" name="aboutUser" value={user ?? ""} />
      <input type="hidden" name="lunchId" value={lunch ?? ""} />
      <input type="hidden" name="back" value={lunch ? `/obed/${lunch}` : `/lide/${user}`} />
      <label className="label">
        Důvod
        <select name="reason" className="input">
          {REPORT_REASONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <label className="label">
        Co se stalo
        <textarea name="note" rows={3} className="input" />
      </label>
      <button className="btn-primary self-start">Odeslat nahlášení</button>
    </form>
  );
}
