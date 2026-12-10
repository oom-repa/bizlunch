# Pracovní oběd (bizlunch)

Business lunch networking (MVP): vypíšu, kdy a kde jdu na oběd, ostatní se přidají (hostitel schvaluje), po schválení všichni vidí kontakty a místo. 1:1 i skupinově (např. 3+3). Anti-sales mechaniky: pravidlo „Oběd je na seznámení, ne na prodej“, hodnocení po obědě s flagem „snažil se mi něco prodat“ (2 flagy = štítek a shadowban z feedu), nahlášení profilu/obědu, admin.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind (mobile-first, PWA manifest), Neon Postgres + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo). Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Lidé chodí na oběd pořád se stejnými kolegy. Občas by rádi poznali někoho nového kvůli obchodu, inspiraci nebo kontaktům. Na oběd jdou tak jako tak.

### Pro koho
Manažeři, podnikatelé a profesionálové ve stejném městě.

### Co má appka dělat
- Profil: jméno, role, firma, obor, krátce o mně, témata, kde obědvám. Při registraci povinný souhlas s pravidlem „Oběd je na seznámení, ne na prodej“.
- Vypsání oběda je jádro: datum, čas, čtvrť, volitelně restaurace, kapacita (dva lidé nebo skupina, třeba tři a tři ze dvou firem), záměr, poznámka.
- Přehled nadcházejících obědů s filtry město, čtvrť, datum, obor, téma. Zájemce pošle krátkou zprávu, hostitel schválí nebo odmítne. Plný oběd z přehledu zmizí.
- Kontakty a místo se účastníkům ukážou až po schválení.
- Moje obědy: nadcházející a historie.
- Ochrana proti prodejcům je povinná součást: po obědě hodnocení palcem a zaškrtnutí „snažil se mi něco prodat“; po dvou nahlášeních štítek na profilu a vyřazení z přehledu; tlačítko Nahlásit u profilu i oběda; pravidlo viditelné u každého oběda.
- Správce: nahlášení, zablokování a odblokování, základní čísla (vypsané, uskutečněné, naplněnost).

### Co záměrně není v rozsahu
- Platby, rezervace restaurací, automatické párování (stačí přehled a filtry), chat, kalendáře, oznámení a e-maily, firemní účty.

### Hotovo, když
1. Vypíšu oběd tři a tři na čtvrtek, dva lidé se přidají, schválím je a všichni vidíme kontakty.
2. Přehled jde filtrovat podle čtvrti a oboru; plný oběd zmizí.
3. Po obědě ohodnotím účastníky; profil se dvěma nahlášeními prodeje vypadne z přehledu.
4. Správce vidí nahlášení a čísla.

### Kde je potenciál a co má prototyp ověřit
- Otevřená appka pro každého je slabá: chybí hustota lidí ve stejném místě a čase, hodnota náhodného obchodního oběda je loterie a nejzajímavější lidé na náhodné obědy nechodí. Podobné pokusy ve světě skončily; přežila jen služba, která slibuje společnost, ne byznys.
- Jediný životaschopný tvar podle analýz: kurátorovaný klub. Pravidelné obědy šesti až osmi vybraných lidí, ručně skládané, s placeným členstvím. Lidé platí za strukturovaný systém, ne za oběd s cizím člověkem.
- Praktické využití: tematické obědy v jednom oboru jako zdroj kontaktů a obchodní kanál.
- Ověřit: vznikají obědy, na které lidé přijdou a chtěli by jít znovu? Zaplatili by členství?

### Rizika a hranice
- Zneužití prodejci je přesně to, co podobné sítě zabíjí.
- Bez stovek aktivních lidí v jednom městě je každé spárování špatné.
- Výdělek z předplatného nebo reklamy je minimální; klubová podoba je provoz závislý na lidech.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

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
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); `seed.sql` – fiktivní data, nahrávaná automaticky při buildu (10 profilů, 6 vypsaných obědů, 1 proběhlý s hodnocením)
- Hostitel je od vypsání účastníkem a počítá se do kapacity. Naplněný oběd má stav `full` a z feedu zmizí.

Vyzkoušení: na přihlašovací stránce tlačítka „Vyzkoušet jako …“ nebo ručně jméno a heslo. Každá role má jeden personalizovaný demo účet (`lib/demo-account.ts`, jméno = role + křestní jméno), heslo je pro všechny `demo`:

| Jméno | Heslo | V appce | Role |
| --- | --- | --- | --- |
| `clen.petr` | `demo` | Petr Zkušební, konzultant | člen (profil, vypsaný a proběhlý oběd, žádosti) |
| `provozovatel` | `demo` | Provozovatel BizLunch | provozovatel (po přihlášení rovnou `/admin`: nahlášení, blokování, čísla) |

Původní `demo` / `demo` funguje dál jako skrytý alias provozovatele, dřívější `demo1` (člen) a `demo2` (provozovatel) také; na stránce nejsou. Server (`app/api/auth/[...path]`) jméno přeloží na skrytý technický e-mail demo účtu (`<jméno>@bizlunch-demo.cz`) a skutečné heslo z env `DEMO_PASSWORD`; uživatel e-mail nevidí ani nezadává.

Demo účty vznikají samy, bez registrace a ručního seedu (`lib/demo-auth-store.ts`):
- **Při buildu** (`npm run vercel-build` → `scripts/demo-setup.mjs`, po migracích, jen produkční build): nahraje `seed.sql` (idempotentně) a demo účty zapíše přímo do schématu `neon_auth` téže databáze – uživatel v `neon_auth."user"` s ověřeným e-mailem, heslo v `neon_auth.account` (`providerId = 'credential'`) jako hash ve formátu Better Auth (scrypt, `sůl:klíč` v hex) – plus profil s rolí (provozovatel `is_admin`). Přímý zápis nepotřebuje Origin z trusted domains ani běžící appku a neprochází veřejnou registrací. Opakovaný běh nic nezdvojí; změněné `DEMO_PASSWORD` hash přepíše.
- **Pojistka při přihlášení**: chybí-li účet (nebo nesedí heslo), `app/api/auth` ho před přihlášením demo účtu založí stejnou funkcí.

Role, jména a profily demo účtů jsou v kódu, ne v env. Dřívější demo účty (`demo@…`, `demo-admin@…`) v databázi zůstávají a dál se počítají jako demo účty; nové se založí při buildu nebo při prvním přihlášení. Kdo ještě nemá žádný oběd, dostane po přihlášení vlastní vypsaný oběd s účastnicí a žádostí a jednu svou žádost (`lib/demo-data.ts`), demo účty navíc proběhlý oběd k ohodnocení. Demo účty nejde zablokovat. Demo provozovatel je veřejný, proto smí blokovat a vyřizovat nahlášení jen u ukázkových dat (profily `seed-…` ze seedu a demo účty); ostatní jen čte (kontrola v `app/actions.ts`). E-maily demo účtů veřejnou registrací neprojdou.

## Zpětná vazba

- Tlačítko „💬 Zpětná vazba“ vpravo dole na každé stránce, i bez přihlášení (`components/feedback-widget.tsx`): typ Chyba / Nápad / Dojem, text s diktováním (Web Speech API, kde ho prohlížeč má) a nepovinné „Kdo jste“. Samo se přiloží: adresa stránky, verze (commit z `VERCEL_GIT_COMMIT_SHA`), přihlášený účet a role, prohlížeč, velikost okna a poslední chyba z konzole. Obsah, který uživatel do appky vložil, ne.
- Po proběhlém obědě se účastníka zeptáme „Šli byste znovu?“ a „Zaplatili byste za takové obědy členství? Kolik?“ (`components/lunch-survey.tsx`, tabulka `lunch_feedback`). Nejvýš jednou za návštěvu, jde zavřít.
- Prázdný přehled se ptá „Kdy a kde byste chtěli jít?“ a ukládá poptávku (`lunch_demands`).
- `?od=jmeno` v odkazu se uloží do cookie a přidá se ke všemu, co ten člověk pošle.
- Vše jde do tabulky `feedback` a zároveň (pokud je nastaven `FEEDBACK_GITHUB_TOKEN`) jako issue do soukromého repa `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `bizlunch`. Token má jen právo zakládat issues v tom repu a nikdy nejde do prohlížeče. Přehled odpovědí, poptávek a zpětné vazby je v `/admin`.

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate && npm run db:seed   # seed + demo účty (na Vercelu proběhne samo při buildu)
npm run dev
npm test && npm run lint && npm run build
```

Správce: uživatel se zaregistruje, vyplní profil a pak `npm run db:make-admin -- email@example.cz`.

Docker: `docker build -t bizlunch . && docker run -p 3000:3000 --env-file .env.local bizlunch` (při startu proběhnou migrace, seed a demo účty).

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.
