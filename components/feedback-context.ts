// Kontext, který se sám přiloží ke zpětné vazbě: stránka, prohlížeč, okno, poslední chyba z konzole.
// Nikdy obsah, který uživatel do appky vložil.

import { SOURCE_COOKIE } from "@/lib/feedback";

let lastError = "";
let installed = false;

/** Zachytává poslední chybu z konzole; zároveň uloží `?od=jmeno` do cookie. Volá se jednou po načtení. */
export function installFeedbackContext() {
  if (installed || typeof window === "undefined") return;
  installed = true;

  const od = new URLSearchParams(window.location.search).get("od");
  if (od) document.cookie = `${SOURCE_COOKIE}=${encodeURIComponent(od.slice(0, 60))}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;

  window.addEventListener("error", (e) => (lastError = String(e.message || e.error)));
  window.addEventListener("unhandledrejection", (e) => (lastError = String(e.reason)));
  const original = console.error;
  console.error = (...args: unknown[]) => {
    lastError = args.map((a) => (a instanceof Error ? a.message : String(a))).join(" ");
    original.apply(console, args);
  };
}

export function clientContext() {
  return {
    pageUrl: window.location.href,
    userAgent: navigator.userAgent,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    lastError: lastError.slice(0, 1000),
  };
}
