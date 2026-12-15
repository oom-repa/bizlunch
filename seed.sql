-- Výchozí ukázková data klubu (vymyšlená): kurátorka, 13 členů se schválenou přihláškou, 3 čekající přihlášky,
-- 3 nadcházející stoly s pozvánkami a 1 proběhlý stůl s hodnocením a nahlášením prodeje.
-- Seed profily nemají přihlášení (user_id 'seed-…'). Data obědů jsou relativní k dnešku.
-- Opakované spuštění nic nezdvojí (ON CONFLICT). Do výchozího stavu vrací tlačítko „Přegenerovat demo data“
-- (lib/demo-reset.ts); ručně: npm run db:seed

INSERT INTO profiles (user_id, name, position, company, industry, bio, interests, city, districts, phone, email, sales_flags, is_curator) VALUES
  ('seed-kurator', 'Klára Benešová', 'Kurátorka klubu', 'Pracovní oběd', 'Jiné', 'Skládám stoly z lidí, kteří si mají co říct.', '{Leadership}', 'Praha', '{Karlín,Anděl}', '+420 600 000 100', 'klara@pracovniobed.example', 0, true),
  ('seed-01', 'Alena Vrbová', 'CTO', 'Datapark s.r.o.', 'IT a software', 'Stavím datové týmy, teď hlavně pro nemocnice.', '{AI,"Zdravotnické technologie",Leadership}', 'Praha', '{Anděl,Karlín}', '+420 600 000 001', 'alena@datapark.example', 0, false),
  ('seed-02', 'Bořek Hájek', 'Finanční ředitel', 'Zelená banka a.s.', 'Finance a bankovnictví', 'Finance, fintech a běh.', '{Investice,Sport}', 'Praha', '{Pankrác,Anděl}', '+420 600 000 002', 'borek@zelenabanka.example', 0, false),
  ('seed-03', 'Cecílie Horáková', 'Produktová manažerka', 'Medilab s.r.o.', 'Zdravotnictví', 'Software pro laboratoře a produktové řízení.', '{"Zdravotnické technologie","Produktový management"}', 'Praha', '{Karlín,Holešovice}', '+420 600 000 003', 'cecilie@medilab.example', 0, false),
  ('seed-04', 'David Pokorný', 'Advokát', 'Pokorný & partneři', 'Právo', 'Startupové právo a regulace zdravotnických prostředků.', '{Startupy,Investice}', 'Praha', '{"Staré Město","Nové Město"}', '+420 600 000 004', 'david@pokorny.example', 0, false),
  ('seed-05', 'Eva Marková', 'Marketingová ředitelka', 'Kreativa Studio', 'Marketing a média', 'Značky, obsah, komunita.', '{Design,Udržitelnost}', 'Praha', '{Holešovice,Vinohrady}', '+420 600 000 005', 'eva@kreativa.example', 0, false),
  ('seed-06', 'Filip Kratochvíl', 'Výrobní ředitel', 'Strojírny Horní Lhota', 'Výroba a průmysl', 'Průmysl 4.0 a automatizace.', '{AI,Leadership}', 'Brno', '{Centrum,Trnitá}', '+420 600 000 006', 'filip@strojirny.example', 0, false),
  ('seed-07', 'Gabriela Nováková', 'Zakladatelka', 'Kavárna Hrnek', 'Obchod a retail', 'Malý byznys, velké plány.', '{Startupy,Cestování}', 'Brno', '{Centrum,"Královo Pole"}', '+420 600 000 007', 'gabriela@hrnek.example', 0, false),
  ('seed-08', 'Hynek Šťastný', 'Obchodní zástupce', 'Jistota Pojištění', 'Finance a bankovnictví', 'Rád pomůžu s vaší finanční budoucností.', '{Investice}', 'Praha', '{Anděl}', '+420 600 000 008', 'hynek@jistota.example', 1, false),
  ('seed-09', 'Ivana Malá', 'Ředitelka školy', 'ZŠ Zelený Důl', 'Vzdělávání a věda', 'Vzdělávání a technologie ve škole.', '{AI,Leadership}', 'Praha', '{Dejvice,Vinohrady}', '+420 600 000 009', 'ivana@zs-zelenydul.example', 0, false),
  ('seed-10', 'Jakub Veselý', 'Developer', 'Stavby Veselý', 'Nemovitosti a stavebnictví', 'Projekty bydlení, hledám spoluzakladatele.', '{Udržitelnost,Startupy}', 'Ostrava', '{Centrum,Poruba}', '+420 600 000 010', 'jakub@stavby.example', 0, false),
  ('seed-11', 'Karel Procházka', 'Primář interny', 'Nemocnice Na Výšině', 'Zdravotnictví', 'Interna, telemedicína a sdílení dat mezi nemocnicemi.', '{"Zdravotnické technologie"}', 'Praha', '{Vinohrady,Pankrác}', '+420 600 000 011', 'karel@nawysine.example', 0, false),
  ('seed-12', 'Lucie Kučerová', 'Vedoucí IT', 'Krajská nemocnice Lipová', 'Zdravotnictví', 'Nemocniční IT, kyberbezpečnost a NIS2.', '{"Zdravotnické technologie",AI}', 'Praha', '{Karlín,Dejvice}', '+420 600 000 012', 'lucie@kn-lipova.example', 0, false),
  ('seed-13', 'Martin Černý', 'Ředitel inovací', 'Pojišťovna Zdraví Plus', 'Zdravotnictví', 'Úhrady za digitální zdravotní služby.', '{"Zdravotnické technologie",Investice}', 'Praha', '{Pankrác,Anděl}', '+420 600 000 013', 'martin@zdraviplus.example', 0, false),
  ('seed-14', 'Natálie Říhová', 'Zakladatelka', 'VitaLink s.r.o.', 'IT a software', 'Telemedicína pro chronické pacienty.', '{Startupy,"Zdravotnické technologie"}', 'Praha', '{Holešovice}', '+420 600 000 014', 'natalie@vitalink.example', 0, false),
  ('seed-15', 'Ondřej Kolář', 'Vedoucí laboratoře', 'Laboratoř Sever s.r.o.', 'Zdravotnictví', 'Klinická biochemie a akreditace laboratoří.', '{"Zdravotnické technologie"}', 'Praha', '{Dejvice}', '+420 600 000 015', 'ondrej@labsever.example', 0, false),
  ('seed-16', 'Pavla Šimková', 'Obchodní ředitelka', 'MedSoft Prodej s.r.o.', 'Obchod a retail', 'Prodávám software nemocnicím.', '{"Zdravotnické technologie"}', 'Praha', '{Chodov}', '+420 600 000 016', 'pavla@medsoft.example', 0, false)
ON CONFLICT (user_id) DO UPDATE SET
  name = EXCLUDED.name, position = EXCLUDED.position, company = EXCLUDED.company, industry = EXCLUDED.industry,
  bio = EXCLUDED.bio, interests = EXCLUDED.interests, city = EXCLUDED.city, districts = EXCLUDED.districts,
  phone = EXCLUDED.phone, email = EXCLUDED.email, is_curator = EXCLUDED.is_curator;

-- Přihlášky: 13 schválených členů, 3 čekají na kurátora.
INSERT INTO club_applications (user_id, about, work, want_to_meet, topic, status, decided_by, decided_at, created_at) VALUES
  ('seed-01', 'CTO datové firmy.', 'Datové platformy pro nemocnice.', 'Lidi z nemocničního IT a pojišťoven.', 'IT ve zdravotnictví', 'approved', 'seed-kurator', now() - interval '40 days', now() - interval '42 days'),
  ('seed-02', 'Finanční ředitel banky.', 'Financování a fintech.', 'Zakladatele a investory.', 'Finance a investice', 'approved', 'seed-kurator', now() - interval '40 days', now() - interval '41 days'),
  ('seed-03', 'Produktová manažerka.', 'Software pro laboratoře.', 'Vedoucí laboratoří a lékaře.', 'IT ve zdravotnictví', 'approved', 'seed-kurator', now() - interval '38 days', now() - interval '39 days'),
  ('seed-04', 'Advokát.', 'Startupové právo, regulace MDR.', 'Zakladatele ve zdravotnictví.', 'Startupy a zakladatelé', 'approved', 'seed-kurator', now() - interval '35 days', now() - interval '36 days'),
  ('seed-05', 'Marketingová ředitelka.', 'Značky a komunita.', 'Lidi z jiných oborů.', 'Marketing a obchod', 'approved', 'seed-kurator', now() - interval '35 days', now() - interval '36 days'),
  ('seed-06', 'Výrobní ředitel.', 'Automatizace výroby.', 'Lidi z průmyslu.', 'Průmysl a výroba', 'approved', 'seed-kurator', now() - interval '30 days', now() - interval '31 days'),
  ('seed-07', 'Zakladatelka kavárny.', 'Malý byznys.', 'Jiné zakladatele.', 'Startupy a zakladatelé', 'approved', 'seed-kurator', now() - interval '30 days', now() - interval '31 days'),
  ('seed-08', 'Obchodní zástupce.', 'Pojištění.', 'Kohokoli.', 'Finance a investice', 'approved', 'seed-kurator', now() - interval '28 days', now() - interval '29 days'),
  ('seed-09', 'Ředitelka školy.', 'Vzdělávání.', 'Lidi z technologií.', 'Startupy a zakladatelé', 'approved', 'seed-kurator', now() - interval '25 days', now() - interval '26 days'),
  ('seed-10', 'Developer.', 'Projekty bydlení.', 'Spoluzakladatele.', 'Startupy a zakladatelé', 'approved', 'seed-kurator', now() - interval '25 days', now() - interval '26 days'),
  ('seed-11', 'Primář interny.', 'Interna a telemedicína.', 'Lidi, kteří dělají software pro nemocnice.', 'IT ve zdravotnictví', 'approved', 'seed-kurator', now() - interval '20 days', now() - interval '21 days'),
  ('seed-12', 'Vedoucí nemocničního IT.', 'Provoz IT a kyberbezpečnost.', 'Kolegy z jiných nemocnic a dodavatele bez prodejních řečí.', 'IT ve zdravotnictví', 'approved', 'seed-kurator', now() - interval '20 days', now() - interval '21 days'),
  ('seed-13', 'Ředitel inovací pojišťovny.', 'Úhrady digitálních služeb.', 'Lékaře a firmy s ověřenými výsledky.', 'IT ve zdravotnictví', 'approved', 'seed-kurator', now() - interval '15 days', now() - interval '16 days'),
  ('seed-14', 'Zakladatelka telemedicínského startupu.', 'Vzdálené sledování chronických pacientů.', 'Primáře a lidi z pojišťoven.', 'IT ve zdravotnictví', 'pending', NULL, NULL, now() - interval '3 days'),
  ('seed-15', 'Vedoucí laboratoře.', 'Klinická biochemie, akreditace.', 'Lidi, kteří digitalizují laboratoře.', 'IT ve zdravotnictví', 'pending', NULL, NULL, now() - interval '2 days'),
  ('seed-16', 'Obchodní ředitelka.', 'Prodej software nemocnicím.', 'Nákupčí a ředitele nemocnic.', 'IT ve zdravotnictví', 'pending', NULL, NULL, now() - interval '1 day')
ON CONFLICT (user_id) DO NOTHING;

-- Stoly (obědy druhu 'club'); hostitelem je kurátorka, účastníci jsou ti, kdo pozvánku potvrdili.
INSERT INTO lunches (id, host_id, date, time, city, district, place_text, capacity, tags, note, status, kind, topic) VALUES
  ('41000000-0000-4000-8000-000000000001', 'seed-kurator', current_date + 5, '12:00', 'Praha', 'Karlín', 'Bistro Na Nábřeží', 8, '{}', 'Nemocnice, laboratoře a pojišťovna u jednoho stolu: jak dostat data tam, kde jsou potřeba.', 'open', 'club', 'IT ve zdravotnictví'),
  ('41000000-0000-4000-8000-000000000002', 'seed-kurator', current_date + 12, '12:30', 'Praha', 'Anděl', 'Restaurace U Zlatého Klasu', 6, '{}', 'Kyberbezpečnost v nemocnicích a NIS2 v praxi.', 'open', 'club', 'IT ve zdravotnictví'),
  ('41000000-0000-4000-8000-000000000003', 'seed-kurator', current_date + 8, '12:00', 'Praha', 'Pankrác', 'Restaurace Ve Věži', 6, '{}', 'Jak financovat růst malé firmy.', 'open', 'club', 'Finance a investice'),
  -- proběhlý stůl s hodnocením
  ('41000000-0000-4000-8000-000000000007', 'seed-kurator', current_date - 3, '12:00', 'Praha', 'Holešovice', 'Bistro Tržnice', 6, '{}', 'První stůl klubu: digitalizace laboratoří.', 'done', 'club', 'IT ve zdravotnictví')
ON CONFLICT (id) DO NOTHING;

INSERT INTO lunch_invitations (lunch_id, user_id, status, responded_at) VALUES
  ('41000000-0000-4000-8000-000000000001', 'seed-01', 'accepted', now() - interval '2 days'),
  ('41000000-0000-4000-8000-000000000001', 'seed-03', 'accepted', now() - interval '2 days'),
  ('41000000-0000-4000-8000-000000000001', 'seed-11', 'accepted', now() - interval '1 day'),
  ('41000000-0000-4000-8000-000000000001', 'seed-12', 'accepted', now() - interval '1 day'),
  ('41000000-0000-4000-8000-000000000001', 'seed-13', 'invited', NULL),
  ('41000000-0000-4000-8000-000000000002', 'seed-11', 'invited', NULL),
  ('41000000-0000-4000-8000-000000000002', 'seed-13', 'accepted', now() - interval '1 day'),
  ('41000000-0000-4000-8000-000000000002', 'seed-05', 'declined', now() - interval '1 day'),
  ('41000000-0000-4000-8000-000000000003', 'seed-02', 'accepted', now() - interval '3 days'),
  ('41000000-0000-4000-8000-000000000003', 'seed-04', 'accepted', now() - interval '3 days'),
  ('41000000-0000-4000-8000-000000000003', 'seed-09', 'accepted', now() - interval '2 days'),
  ('41000000-0000-4000-8000-000000000003', 'seed-08', 'invited', NULL),
  ('41000000-0000-4000-8000-000000000007', 'seed-03', 'accepted', now() - interval '10 days'),
  ('41000000-0000-4000-8000-000000000007', 'seed-05', 'accepted', now() - interval '10 days'),
  ('41000000-0000-4000-8000-000000000007', 'seed-08', 'accepted', now() - interval '9 days'),
  ('41000000-0000-4000-8000-000000000007', 'seed-12', 'accepted', now() - interval '9 days')
ON CONFLICT DO NOTHING;

INSERT INTO lunch_participants (lunch_id, user_id) VALUES
  ('41000000-0000-4000-8000-000000000001', 'seed-01'),
  ('41000000-0000-4000-8000-000000000001', 'seed-03'),
  ('41000000-0000-4000-8000-000000000001', 'seed-11'),
  ('41000000-0000-4000-8000-000000000001', 'seed-12'),
  ('41000000-0000-4000-8000-000000000002', 'seed-13'),
  ('41000000-0000-4000-8000-000000000003', 'seed-02'),
  ('41000000-0000-4000-8000-000000000003', 'seed-04'),
  ('41000000-0000-4000-8000-000000000003', 'seed-09'),
  ('41000000-0000-4000-8000-000000000007', 'seed-03'),
  ('41000000-0000-4000-8000-000000000007', 'seed-05'),
  ('41000000-0000-4000-8000-000000000007', 'seed-08'),
  ('41000000-0000-4000-8000-000000000007', 'seed-12')
ON CONFLICT DO NOTHING;

-- Hodnocení proběhlého stolu: seed-08 se snažil prodávat (1 flag; druhý flag = štítek a nejde pozvat).
INSERT INTO post_reviews (lunch_id, from_user, about_user, thumbs, tried_to_sell) VALUES
  ('41000000-0000-4000-8000-000000000007', 'seed-05', 'seed-03', true, false),
  ('41000000-0000-4000-8000-000000000007', 'seed-05', 'seed-08', false, true),
  ('41000000-0000-4000-8000-000000000007', 'seed-03', 'seed-05', true, false),
  ('41000000-0000-4000-8000-000000000007', 'seed-12', 'seed-03', true, false)
ON CONFLICT DO NOTHING;

INSERT INTO reports (id, reporter_id, about_user, lunch_id, reason, note) VALUES
  ('51000000-0000-4000-8000-000000000001', 'seed-03', 'seed-08', '41000000-0000-4000-8000-000000000007', 'Snaha něco prodat', 'Celý oběd nabízel životní pojištění.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO membership_interest (user_id, note, created_at) VALUES
  ('seed-11', 'Měsíčně by mi to dávalo smysl.', now() - interval '5 days'),
  ('seed-12', '', now() - interval '4 days')
ON CONFLICT (user_id) DO NOTHING;
