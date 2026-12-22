"use client";

import { useEffect, useRef, useState } from "react";
import { sendFeedback } from "@/app/feedback-actions";
import { clientContext, installFeedbackContext } from "@/components/feedback-context";

const KINDS = [
  ["bug", "Chyba"],
  ["idea", "Nápad"],
  ["impression", "Dojem"],
] as const;

/** Tlačítko „Zpětná vazba“ na každé stránce (i bez přihlášení) a malý panel s formulářem. */
export function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<string>("bug");
  const [message, setMessage] = useState("");
  const [who, setWho] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(installFeedbackContext, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const result = await sendFeedback({ kind, message, who, ctx: clientContext() });
      if (!result.ok) throw new Error(result.error);
      setState("sent");
      setMessage("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odeslání se nepovedlo, zkuste to prosím znovu.");
      setState("error");
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => {
          setOpen(true);
          setState("idle");
        }}
        className="fixed right-4 bottom-4 z-40 rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:bg-emerald-800"
      >
        💬 Zpětná vazba
      </button>
    );
  }

  return (
    <div className="fixed right-4 bottom-4 left-4 z-40 sm:left-auto sm:w-96">
      <form onSubmit={submit} className="card flex flex-col gap-3 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Zpětná vazba</h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="Zavřít" className="text-slate-500 hover:text-slate-900">
            ✕
          </button>
        </div>
        {state === "sent" ? (
          <>
            <p className="text-emerald-800">Díky! Zpětnou vazbu jsme dostali.</p>
            <button type="button" className="btn self-start" onClick={() => setState("idle")}>
              Napsat další
            </button>
          </>
        ) : (
          <>
            <div className="flex gap-2">
              {KINDS.map(([value, label]) => (
                <label key={value} className={`btn cursor-pointer ${kind === value ? "border-emerald-600 bg-emerald-50" : ""}`}>
                  <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
            <label className="label">
              <span className="flex items-center justify-between">
                Co nefunguje, co chybí, jak to na vás působí?
                <Dictate onText={(t) => setMessage((m) => (m ? `${m} ${t}` : t))} />
              </span>
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} required maxLength={4000} className="input" />
            </label>
            <label className="label">
              Kdo jste (nepovinné)
              <input value={who} onChange={(e) => setWho(e.target.value)} maxLength={120} placeholder="Jméno nebo e-mail" className="input" />
            </label>
            {state === "error" && <p className="text-sm text-red-700">{error}</p>}
            <p className="text-xs text-slate-500">Přiložíme adresu stránky, verzi appky, účet, prohlížeč a velikost okna.</p>
            <button className="btn-primary self-start" disabled={state === "sending" || !message.trim()}>
              {state === "sending" ? "Odesílám…" : "Odeslat"}
            </button>
          </>
        )}
      </form>
    </div>
  );
}

type Recognition = { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null };

/** Diktování přes Web Speech API; kde ho prohlížeč nemá, tlačítko se neukáže. */
export function Dictate({ onText }: { onText: (text: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const callback = useRef(onText);
  useEffect(() => {
    callback.current = onText;
  }, [onText]);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "cs-CZ";
    r.interimResults = false;
    r.onresult = (e) => callback.current(Array.from(e.results, (res) => res[0].transcript).join(" "));
    r.onend = () => setListening(false);
    rec.current = r;
    setSupported(true); // eslint-disable-line react-hooks/set-state-in-effect -- podpora se pozná až v prohlížeči
  }, []);

  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={() => {
        if (listening) rec.current?.stop();
        else rec.current?.start();
        setListening(!listening);
      }}
      className={`text-xs font-medium ${listening ? "text-red-700" : "text-emerald-700"}`}
    >
      {listening ? "⏹ Zastavit" : "🎤 Diktovat"}
    </button>
  );
}
