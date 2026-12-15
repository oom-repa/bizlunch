# Pracovní oběd (bizlunch)

Kurátorovaný klub pracovních obědů (MVP): vstup jen přes přihlášku (kdo jsem, co dělám, koho chci potkat), kterou schvaluje kurátor. Kurátor z členů skládá stoly (termín, místo, téma, 6–8 lidí) a posílá pozvánky, členové potvrzují účast; po potvrzení vidí místo a kontakty. První téma: IT ve zdravotnictví. Anti-sales mechaniky: pravidlo „Oběd je na seznámení, ne na prodej“, hodnocení po obědě s flagem „snažil se mi něco prodat“ (2 flagy = štítek a kurátor ho nemůže pozvat), nahlášení profilu/stolu, admin. Stránka členství s tlačítkem zájmu.

Původní otevřený tvar (kdokoli vypíše oběd, ostatní se přidávají) byl nahrazen klubem (issue #1); tabulky `lunch_requests` a `lunch_demands` zůstaly kvůli historickým datům.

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

- `/` – bez přihlášení úvodní stránka; uchazeč: přihláška do klubu / stav přihlášky; člen: „Můj klub“ (pozvánky ke stolu s Potvrdit / Tentokrát ne, potvrzené stoly)
- `/profil` – profil (po registraci povinný, se souhlasem s pravidly)
- `/obed/[id]` – detail stolu (jen pro pozvané, účastníky a kurátora): potvrzení pozvánky, kdo je u stolu s kontakty, hodnocení po obědě, nahlášení; kurátor označí „proběhl“ / zruší
- `/moje` – potvrzené stoly s kontakty a historie
- `/kurator` – kurátor (a provozovatel): přihlášky ke schválení, sestavení stolu z přijatých členů (bez štítku prodeje) s pozvánkami, přehled stolů a stavu pozvánek
- `/clenstvi` – co členství obsahuje, cena (text z env `MEMBERSHIP_PRICE_TEXT`, v kódu není) a tlačítko „Mám zájem o členství“
- `/lide/[id]` – profil (kontakty jen pro toho, kdo s ním sdílí stůl), nahlášení
- `/admin` – nahlášení, profily s flagy, ban/unban, čísla (členové, přihlášky, zájem o členství, stoly, fill rate, potvrzené pozvánky)

## Struktura

- `app/actions.ts` – všechny zápisy (server actions) včetně kontroly oprávnění; `lib/queries.ts` – čtení. Kontakty a místo obědu vrací jen schváleným účastníkům téhož obědu („RLS“ ze zadání vynucená na serveru).
- `lib/rules.ts` – číselníky (obory, záměry, města a čtvrti) a čistá logika (shadowban, kapacita, fill rate); testy v `tests/`
- `lib/access.ts` – profil přihlášeného uživatele, `requireProfile()`, `requireAdmin()`; `lib/auth.ts` – Neon Auth
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); `seed.sql` – vymyšlená data, nahrávaná automaticky při buildu (kurátorka, 13 členů, 3 čekající přihlášky, 3 nadcházející stoly s pozvánkami, 1 proběhlý s hodnocením)
- Stůl je oběd druhu `club` (`lunches.kind`) s tématem; hostitelem je kurátor, který ho sestavil (do kapacity se nepočítá). Pozvánky jsou v `lunch_invitations`, potvrzením se člen stane účastníkem (`lunch_participants`). Po naplnění má stůl stav `full`. Přihlášky jsou v `club_applications` (člen = schválená přihláška), zájem o členství v `membership_interest`, kurátor má v profilu `is_curator`.

Vyzkoušení: na přihlašovací stránce tlačítka „Vyzkoušet jako …“ nebo ručně jméno a heslo. Každá role má jeden personalizovaný demo účet (`lib/demo-account.ts`, jméno = role + křestní jméno), heslo je pro všechny `demo`:

| Jméno | Heslo | V appce | Role |
| --- | --- | --- | --- |
| `zajemce.jana` | `demo` | Jana Svobodová, ředitelka digitalizace nemocnice | uchazečka (vyplní přihlášku do klubu a čeká na schválení) |
| `clen.petr` | `demo` | Petr Novotný, konzultant | člen (čekající pozvánka, potvrzený stůl, proběhlý stůl k ohodnocení) |
| `kurator.marek` | `demo` | Marek Dvořák, kurátor klubu | kurátor (po přihlášení rovnou `/kurator`: přihlášky, sestavení stolu, pozvánky) |
| `provozovatel` | `demo` | Provozovatel BizLunch | provozovatel (po přihlášení rovnou `/admin`: nahlášení, blokování, čísla; smí i vše jako kurátor) |

Původní `demo` / `demo` funguje dál jako skrytý alias provozovatele, dřívější `demo1` (člen) a `demo2` (provozovatel) také; na stránce nejsou. Server (`app/api/auth/[...path]`) jméno přeloží na skrytý technický e-mail demo účtu (`<jméno>@bizlunch-demo.cz`) a skutečné heslo z env `DEMO_PASSWORD`; uživatel e-mail nevidí ani nezadává.

Demo účty vznikají samy, bez registrace a ručního seedu (`lib/demo-auth-store.ts`):
- **Při buildu** (`npm run vercel-build` → `scripts/demo-setup.mjs`, po migracích, jen produkční build): nahraje `seed.sql` (idempotentně) a demo účty zapíše přímo do schématu `neon_auth` téže databáze – uživatel v `neon_auth."user"` s ověřeným e-mailem, heslo v `neon_auth.account` (`providerId = 'credential'`) jako hash ve formátu Better Auth (scrypt, `sůl:klíč` v hex) – plus profil s rolí (provozovatel `is_admin`). Přímý zápis nepotřebuje Origin z trusted domains ani běžící appku a neprochází veřejnou registrací. Opakovaný běh nic nezdvojí; změněné `DEMO_PASSWORD` hash přepíše.
- **Pojistka při přihlášení**: chybí-li účet (nebo nesedí heslo), `app/api/auth` ho před přihlášením demo účtu založí stejnou funkcí.

Role, jména a profily demo účtů jsou v kódu, ne v env. Dřívější demo účty (`demo@…`, `demo-admin@…`) v databázi zůstávají a dál se počítají jako demo účty; nové se založí při buildu nebo při prvním přihlášení. Kdo nemá profil, dostane po přihlášení ukázkový profil; do klubu se musí přihlásit přihláškou. Demo člen dostane schválenou přihlášku, potvrzený stůl, čekající pozvánku a proběhlý stůl k ohodnocení (`lib/demo-data.ts`). Demo účty nejde zablokovat. Demo provozovatel a demo kurátor jsou veřejní, proto smí blokovat, vyřizovat nahlášení, schvalovat přihlášky a zvát ke stolu jen ukázková data (profily `seed-…` ze seedu a demo účty); ostatní jen čtou (kontrola v `app/actions.ts`). E-maily demo účtů veřejnou registrací neprojdou.

## Demo

Stejný text je v appce na stránce „O tomto demu“ (`/o-demu`, odkaz v hlavičce, na úvodní a přihlašovací stránce; text v `lib/demo-guide.ts`).

Pracovní oběd je uzavřený klub pracovních obědů. Do klubu se vstupuje přihláškou, kterou schvaluje kurátor. Kurátor z členů ručně skládá stoly šesti až osmi lidí na jedno téma (první téma: IT ve zdravotnictví) a posílá pozvánky; členové potvrdí účast a po obědě se navzájem ohodnotí. Pravidlo klubu: oběd je na seznámení, ne na prodej.

**Role:** zájemkyně (`zajemce.jana`) vyplní přihlášku · člen (`clen.petr`) potvrzuje pozvánky, vidí kontakty a hodnotí · kurátor (`kurator.marek`) schvaluje přihlášky, skládá stoly a zve · provozovatel (`provozovatel`) nahlášení, blokování, čísla, přegenerování dema. Heslo pro všechny `demo`, na přihlašovací stránce tlačítka „Vyzkoušet jako …“.

**Co opravdu funguje:** přihláška a její schválení; přegenerování demo dat; sestavení stolu (téma, termín, místo, 4–8 míst) z přijatých členů a pozvánky v aplikaci; potvrzení / odmítnutí pozvánky, po potvrzení restaurace a kontakty; hodnocení po obědě s „snažil/a se mi něco prodat“ (dvě nahlášení = štítek a nejde pozvat); nahlášení, blokování, čísla klubu; tlačítko „Mám zájem o členství“; zpětná vazba.

**Co je simulované nebo chybí:** ukázkoví členové se nepřihlašují (jejich přihlášky, potvrzení a hodnocení jsou předpřipravená, pozvánky jim zůstanou „pozván/a“); žádné e-maily ani SMS, vše jen v aplikaci; členství nejde zaplatit, jen projevit zájem; rezervace restaurace se nedělá; demo kurátor a provozovatel smí měnit jen ukázková data; registrace jen pro pozvané e-maily. Data v demu jsou vymyšlená.

**Přegenerovat demo data:** tlačítko v Adminu a na stránce „O tomto demu“ (pro přihlášené) smaže všechna demo data – ukázkové profily `seed-…`, demo účty a vše, co k nim patří (přihlášky, stoly, pozvánky, hodnocení, nahlášení, zájem o členství) – a nahraje výchozí sadu ze `seed.sql` s daty relativními k dnešku, včetně demo účtů pro všechny role (`lib/demo-reset.ts`). Data skutečných účtů mimo ukázkové stoly a tabulka `feedback` zůstávají. Ručně: `npm run db:reset-demo`. Automatické testy (`npm test`) databázi nepoužívají, takže v datech nic nenechávají.

**Ukázka za pět minut:**
1. Zájemkyně Jana odešle přihlášku do klubu.
2. Kurátor Marek ji přijme, sestaví stůl na téma IT ve zdravotnictví a pozve Janu a Petra.
3. Člen Petr v Mém klubu potvrdí pozvánku; v detailu stolu uvidí restauraci a kontakty.
4. Petr v Mých obědech ohodnotí proběhlý stůl; „snažil se mi něco prodat“ u Hynka = štítek, kurátor ho už nepozve.
5. Provozovatel v Adminu uvidí nahlášení, čísla klubu a zájem o členství a na konci klikne na „Přegenerovat demo data“.

## Zpětná vazba

- Tlačítko „💬 Zpětná vazba“ vpravo dole na každé stránce, i bez přihlášení (`components/feedback-widget.tsx`): typ Chyba / Nápad / Dojem, text s diktováním (Web Speech API, kde ho prohlížeč má) a nepovinné „Kdo jste“. Samo se přiloží: adresa stránky, verze (commit z `VERCEL_GIT_COMMIT_SHA`), přihlášený účet a role, prohlížeč, velikost okna a poslední chyba z konzole. Obsah, který uživatel do appky vložil, ne.
- Po proběhlém obědě se účastníka zeptáme „Šli byste znovu?“ a „Zaplatili byste za takové obědy členství? Kolik?“ (`components/lunch-survey.tsx`, tabulka `lunch_feedback`). Nejvýš jednou za návštěvu, jde zavřít.
- Dřívější otevřený přehled ukládal poptávku „Kdy a kde byste chtěli jít?“ (`lunch_demands`); v klubu je místo ní tlačítko „Mám zájem o členství“ (`membership_interest`). Obojí je v `/admin`.
- `?od=jmeno` v odkazu se uloží do cookie a přidá se ke všemu, co ten člověk pošle.
- Vše jde do tabulky `feedback` a zároveň (pokud je nastaven `FEEDBACK_GITHUB_TOKEN`) jako issue do soukromého repa `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `bizlunch`. Token má jen právo zakládat issues v tom repu a nikdy nejde do prohlížeče. Přehled odpovědí, poptávek a zpětné vazby je v `/admin`.

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole
npm install
npm run db:migrate && npm run db:seed   # seed + demo účty (na Vercelu proběhne samo při buildu)
npm run db:reset-demo                   # vrátí demo data do výchozího stavu (jako tlačítko v appce)
npm run dev
npm test && npm run lint && npm run build
```

Správce: uživatel se zaregistruje, vyplní profil a pak `npm run db:make-admin -- email@example.cz`.

Docker: `docker build -t bizlunch . && docker run -p 3000:3000 --env-file .env.local bizlunch` (při startu proběhnou migrace, seed a demo účty).

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.
