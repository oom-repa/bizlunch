import { registerInterest } from "@/app/actions";
import { requireProfile } from "@/lib/access";
import { hasMembershipInterest } from "@/lib/queries";

// Cena členství není v kódu (veřejné repo): text ceny je v env MEMBERSHIP_PRICE_TEXT, jinak „upřesníme“.

export default async function MembershipPage() {
  const me = await requireProfile();
  const interested = await hasMembershipInterest(me.userId);
  const price = process.env.MEMBERSHIP_PRICE_TEXT?.trim();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="h1 mb-0">Členství v klubu</h1>
      <p className="text-slate-600">Neplatíte za oběd s cizím člověkem, ale za to, že vám někdo pravidelně skládá stůl s lidmi, které chcete potkat.</p>
      <ul className="card flex list-disc flex-col gap-1 pl-8">
        <li>Jednou měsíčně stůl šesti až osmi vybraných lidí z vašeho oboru, ručně sestavený kurátorem.</li>
        <li>Tematické stoly – první téma: IT ve zdravotnictví (nemocnice, laboratoře, pojišťovny, dodavatelé).</li>
        <li>Členové jsou přijímaní přes přihlášku; kdo u stolu prodává, není dál zván.</li>
        <li>Po obědě kontakty na všechny u stolu.</li>
      </ul>
      <div className="card">
        <p className="text-sm text-slate-500">Cena členství</p>
        <p className="text-xl font-bold">{price || "Upřesníme po zkušebním provozu"}</p>
        <p className="mt-1 text-sm text-slate-500">Oběd si každý platí sám v restauraci.</p>
      </div>
      {interested ? (
        <p className="card text-emerald-800">Díky, váš zájem o členství máme zapsaný. Ozveme se, až členství spustíme.</p>
      ) : (
        <form action={registerInterest} className="card flex flex-col gap-3">
          <label className="label">
            Chcete něco dodat? (nepovinné)
            <input name="note" maxLength={1000} className="input" placeholder="např. kolik by vám to stálo za to, jak často chcete chodit" />
          </label>
          <button className="btn-primary self-start">Mám zájem o členství</button>
        </form>
      )}
    </div>
  );
}
