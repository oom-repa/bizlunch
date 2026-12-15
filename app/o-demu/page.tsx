import Link from "next/link";
import { RegenerateDemo } from "@/components/regenerate-demo";
import { currentUser } from "@/lib/auth";
import { DEMO_PASSWORD_INPUT } from "@/lib/demo-account";
import { DEMO_PURPOSE, DEMO_ROLES, DEMO_SIMULATED, DEMO_STEPS, DEMO_WORKS } from "@/lib/demo-guide";

export const metadata = { title: "O tomto demu – Pracovní oběd" };

/** Pro člověka, který demo nestavěl: k čemu appka je, role, co funguje, co je simulované a jak demo předvést. */
export default async function AboutDemoPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const user = await currentUser();
  const { demo } = await searchParams;
  return (
    <div className="flex flex-col gap-2">
      <h1 className="h1 mb-0">O tomto demu</h1>
      {DEMO_PURPOSE.map((p) => (
        <p key={p} className="text-slate-700">
          {p}
        </p>
      ))}

      <h2 className="h2">Role a demo účty</h2>
      <p className="text-sm text-slate-600">
        Na <Link href="/auth/sign-in" className="underline">přihlašovací stránce</Link> stačí kliknout na „Vyzkoušet jako …“. Ručně: jméno
        podle tabulky, heslo <code>{DEMO_PASSWORD_INPUT}</code>.
      </p>
      <ul className="flex flex-col gap-2">
        {DEMO_ROLES.map((r) => (
          <li key={r.login} className="card text-sm">
            <strong>{r.role}</strong> · <code>{r.login}</code> – {r.what}
          </li>
        ))}
      </ul>

      <h2 className="h2">Co opravdu funguje</h2>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {DEMO_WORKS.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>

      <h2 className="h2">Co je simulované nebo zatím chybí</h2>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {DEMO_SIMULATED.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>

      <h2 className="h2">Ukázka za pět minut</h2>
      <ol className="flex list-decimal flex-col gap-1 pl-5">
        {DEMO_STEPS.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>

      <h2 className="h2">Přegenerovat demo data</h2>
      {user ? (
        <RegenerateDemo back="/o-demu" done={demo === "obnoveno"} />
      ) : (
        <p className="text-sm text-slate-600">
          Po přihlášení (kterýmkoli demo účtem) tu jedním tlačítkem vrátíte demo do výchozího stavu, například před další ukázkou.
        </p>
      )}
    </div>
  );
}
