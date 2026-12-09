"use client";

import { useEffect, useState } from "react";
import { answerLunchSurvey } from "@/app/feedback-actions";
import { clientContext } from "@/components/feedback-context";
import { Dictate } from "@/components/feedback-widget";

const SHOWN_KEY = "bizlunch-survey-shown";

/** Otázka po proběhlém obědě. Ukáže se nejvýš jednou za návštěvu (sessionStorage) a jde zavřít. */
export function LunchSurvey({ lunchId }: { lunchId: string }) {
  const [visible, setVisible] = useState(false);
  const [again, setAgain] = useState<boolean | null>(null);
  const [pay, setPay] = useState<boolean | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  useEffect(() => {
    const shown = sessionStorage.getItem(SHOWN_KEY);
    if (shown && shown !== lunchId) return; // tuto návštěvu už jsme se ptali u jiného obědu
    sessionStorage.setItem(SHOWN_KEY, lunchId);
    setVisible(true); // eslint-disable-line react-hooks/set-state-in-effect -- sessionStorage je jen v prohlížeči
  }, [lunchId]);

  if (!visible) return null;
  if (state === "sent") return <p className="card text-emerald-800">Díky za odpověď!</p>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      await answerLunchSurvey(lunchId, { again, pay, amount, note, ctx: clientContext() });
      setState("sent");
    } catch {
      setState("error");
    }
  }

  const choice = (value: boolean | null, set: (v: boolean) => void, yes: string, no: string) => (
    <div className="flex gap-2">
      {[true, false].map((v) => (
        <button key={String(v)} type="button" onClick={() => set(v)} className={`btn ${value === v ? "border-emerald-600 bg-emerald-50" : ""}`}>
          {v ? yes : no}
        </button>
      ))}
    </div>
  );

  return (
    <form onSubmit={submit} className="card flex flex-col gap-3 border-emerald-200">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-semibold">Dvě rychlé otázky</h2>
        <button type="button" onClick={() => setVisible(false)} aria-label="Zavřít" className="text-slate-500 hover:text-slate-900">
          ✕
        </button>
      </div>
      <div className="flex flex-col gap-1">
        <p className="font-medium">Šli byste znovu?</p>
        {choice(again, setAgain, "👍 Ano", "👎 Ne")}
      </div>
      <div className="flex flex-col gap-1">
        <p className="font-medium">Zaplatili byste za takové obědy členství? Kolik?</p>
        {choice(pay, setPay, "Ano", "Ne")}
        {pay && (
          <input value={amount} onChange={(e) => setAmount(e.target.value)} maxLength={100} placeholder="Kolik a za jaké období" className="input" />
        )}
      </div>
      <label className="label">
        <span className="flex items-center justify-between">
          Chcete k tomu něco dodat? (nepovinné)
          <Dictate onText={(t) => setNote((n) => (n ? `${n} ${t}` : t))} />
        </span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} className="input" />
      </label>
      {state === "error" && <p className="text-sm text-red-700">Odeslání se nepovedlo, zkuste to prosím znovu.</p>}
      <button className="btn-primary self-start" disabled={state === "sending" || (again === null && pay === null)}>
        Odeslat
      </button>
    </form>
  );
}
