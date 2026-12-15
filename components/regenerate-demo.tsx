"use client";

import { useFormStatus } from "react-dom";
import { regenerateDemo } from "@/app/actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button className="btn" disabled={pending}>
      {pending ? "Přegenerovávám…" : "🔄 Přegenerovat demo data"}
    </button>
  );
}

/** Tlačítko „Přegenerovat demo data“ s potvrzením; `back` = kam se po přegenerování vrátit. */
export function RegenerateDemo({ back, done }: { back: string; done?: boolean }) {
  return (
    <form
      action={regenerateDemo}
      onSubmit={(e) => {
        if (!confirm("Smazat všechna demo data a nahrát výchozí ukázková data znovu?")) e.preventDefault();
      }}
      className="card flex flex-col gap-2"
    >
      <input type="hidden" name="back" value={back} />
      <p className="text-sm text-slate-600">
        Vrátí demo do výchozího stavu: smaže ukázková data i vše, co v nich kdo změnil (přihlášky, stoly, pozvánky, hodnocení,
        nahlášení), a nahraje výchozí sadu s daty od dneška, včetně demo účtů pro všechny role. Zpětná vazba zůstává.
      </p>
      {done && <p className="text-sm font-semibold text-emerald-800">Hotovo, demo je ve výchozím stavu.</p>}
      <div>
        <Submit />
      </div>
    </form>
  );
}
