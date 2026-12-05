/** Pravidlo, které je v detailu obědu vždy vidět. */
export function NoSelling() {
  return (
    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      🤝 <strong>Oběd je na seznámení, ne na prodej.</strong> Žádné nabízení produktů ani služeb. Kdo prodává, dostane
      po obědě nahlášení a zmizí z nabídky.
    </p>
  );
}

/** Viditelný štítek u profilu s nahlášeným prodejem nebo blokací. */
export function SalesLabel({ p }: { p: { salesFlags: number; banned: boolean } }) {
  if (p.banned) return <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-800">Zablokován</span>;
  if (p.salesFlags >= 2)
    return (
      <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-800">
        ⚠ Nahlášen prodej ({p.salesFlags}×)
      </span>
    );
  return null;
}
