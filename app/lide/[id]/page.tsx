import Link from "next/link";
import { notFound } from "next/navigation";
import { SalesLabel } from "@/components/no-selling";
import { getProfile, requireProfile } from "@/lib/access";
import { sharesLunch } from "@/lib/queries";

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireProfile();
  const { id } = await params;
  const p = await getProfile(decodeURIComponent(id));
  if (!p) notFound();
  const showContacts = p.userId === me.userId || (await sharesLunch(me.userId, p.userId));

  return (
    <div className="card flex flex-col gap-2">
      <h1 className="text-2xl font-bold">
        {p.name} <SalesLabel p={p} />
      </h1>
      <p className="text-slate-700">
        {p.position}, {p.company} · {p.industry}
      </p>
      {p.bio && <p>{p.bio}</p>}
      <p className="text-sm text-slate-600">
        📍 {p.city}
        {p.districts.length > 0 && <> – {p.districts.join(", ")}</>}
      </p>
      {p.interests.length > 0 && (
        <p className="flex flex-wrap gap-1">
          {p.interests.map((i) => (
            <span key={i} className="chip">
              {i}
            </span>
          ))}
        </p>
      )}
      {showContacts ? (
        <p className="text-sm">
          📞 {p.phone || "—"} · ✉️ {p.email}
        </p>
      ) : (
        <p className="text-sm text-slate-500">Kontakty uvidíš, až spolu půjdete na oběd.</p>
      )}
      {p.userId !== me.userId && (
        <Link href={`/nahlasit?user=${p.userId}`} className="btn-danger self-start">
          Nahlásit profil
        </Link>
      )}
    </div>
  );
}
