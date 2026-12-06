# Pracovní oběd (bizlunch)

Business lunch networking (MVP): vypíšu, kdy a kde jdu na oběd, ostatní se přidají (hostitel schvaluje), po schválení všichni vidí kontakty a místo. 1:1 i skupinově (např. 3+3). Anti-sales mechaniky: pravidlo „Oběd je na seznámení, ne na prodej“, hodnocení po obědě s flagem „snažil se mi něco prodat“ (2 flagy = štítek a shadowban z feedu), nahlášení profilu/obědu, admin. Zadání: https://trello.com/c/4X97GRch

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind (mobile-first, PWA manifest), Neon Postgres + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo). Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

## Stránky

- `/` – feed nadcházejících obědů s filtrem (město, čtvrť, datum, obor hostitele, záměr); bez přihlášení úvodní stránka
- `/profil` – profil (po registraci povinný, se souhlasem s pravidly)
- `/obed/novy`, `/obed/[id]` – vypsání obědu; detail: žádost o přidání, schvalování (hostitel), účastníci s kontakty, hodnocení po obědě, nahlášení
- `/moje` – nadcházející obědy s kontakty, moje žádosti, historie
- `/lide/[id]` – profil (kontakty jen pro toho, kdo s ním sdílí oběd), nahlášení
- `/admin` – nahlášení, profily s flagy, ban/unban, metriky (vypsané, uskutečněné, fill rate)

## Struktura

- `app/actions.ts` – všechny zápisy (server actions) včetně kontroly oprávnění; `lib/queries.ts` – čtení. Kontakty a místo obědu vrací jen schváleným účastníkům téhož obědu („RLS“ ze zadání vynucená na serveru).
- `lib/rules.ts` – číselníky (obory, záměry, města a čtvrti) a čistá logika (shadowban, kapacita, fill rate); testy v `tests/`
- `lib/access.ts` – profil přihlášeného uživatele, `requireProfile()`, `requireAdmin()`; `lib/auth.ts` – Neon Auth
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); `seed.sql` – fiktivní data (10 profilů, 6 vypsaných obědů, 1 proběhlý s hodnocením)
- Hostitel je od vypsání účastníkem a počítá se do kapacity. Naplněný oběd má stav `full` a z feedu zmizí.

Vyzkoušení: na přihlašovací stránce jméno `demo` a heslo `demo` – server je přeloží na demo účet `demo@bizlunch-demo.cz` s fiktivními daty (`lib/demo-account.ts`), jeho heslo je v env `DEMO_PASSWORD`. Kdo ještě nemá profil nebo žádný oběd, dostane po přihlášení ukázkový profil, vlastní vypsaný oběd s účastnicí a žádostí a jednu svou žádost (`lib/demo-data.ts`).

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate && npm run db:seed
npm run dev
npm test && npm run lint && npm run build
```

Správce: uživatel se zaregistruje, vyplní profil a pak `npm run db:make-admin -- email@example.cz`.

Docker: `docker build -t bizlunch . && docker run -p 3000:3000 --env-file .env.local bizlunch` (při startu proběhnou migrace).

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.
