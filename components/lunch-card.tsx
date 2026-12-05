import Link from "next/link";
import { SalesLabel } from "@/components/no-selling";
import { formatDate, formatTime, lunchKind } from "@/lib/rules";
import type { Lunch } from "@/lib/schema";

type Host = { name: string; position: string; industry: string; salesFlags: number; banned: boolean };

/** Karta obědu: kdy, kde, kolik míst, záměr a kdo hostí – srozumitelné na první pohled. */
export function LunchCard({ lunch, host, participants }: { lunch: Lunch; host: Host; participants: number }) {
  const free = lunch.capacity - participants;
  return (
    <Link href={`/obed/${lunch.id}`} className="card block hover:border-emerald-400">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-lg font-semibold capitalize">
          {formatDate(lunch.date)} · {formatTime(lunch.time)}
        </p>
        <span className="shrink-0 text-sm font-medium text-emerald-700">
          {lunchKind(lunch.capacity)} · {lunch.status === "open" ? `volno ${free}` : statusText[lunch.status]}
        </span>
      </div>
      <p className="text-slate-700">
        📍 {lunch.district}, {lunch.city}
      </p>
      {lunch.tags.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-1">
          {lunch.tags.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </p>
      )}
      <p className="mt-2 text-sm text-slate-500">
        {host.name} · {host.position} · {host.industry} <SalesLabel p={host} />
      </p>
    </Link>
  );
}

export const statusText = { open: "volno", full: "plno", done: "proběhl", cancelled: "zrušen" } as const;
