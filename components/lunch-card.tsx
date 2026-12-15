import Link from "next/link";
import { formatDate, formatTime } from "@/lib/rules";
import type { Lunch } from "@/lib/schema";

/** Karta stolu: téma, kdy, kde a kolik lidí už potvrdilo – srozumitelné na první pohled. */
export function TableCard({ lunch, participants }: { lunch: Lunch; participants: number }) {
  return (
    <Link href={`/obed/${lunch.id}`} className="card block hover:border-emerald-400">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-lg font-semibold capitalize">
          {formatDate(lunch.date)} · {formatTime(lunch.time)}
        </p>
        <span className="shrink-0 text-sm font-medium text-emerald-700">
          {participants}/{lunch.capacity} potvrzeno · {statusText[lunch.status]}
        </span>
      </div>
      {lunch.topic && <p className="chip mt-1">{lunch.topic}</p>}
      <p className="mt-1 text-slate-700">
        📍 {lunch.district}, {lunch.city}
        {lunch.placeText && <> – {lunch.placeText}</>}
      </p>
      {lunch.note && <p className="mt-1 text-sm text-slate-600">{lunch.note}</p>}
    </Link>
  );
}

export const statusText = { open: "skládá se", full: "plno", done: "proběhl", cancelled: "zrušen" } as const;
