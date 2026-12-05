-- Fiktivní demo data: 10 profilů, 6 vypsaných obědů (1:1 i skupinové), 1 proběhlý s hodnocením.
-- Seed profily nemají přihlášení (user_id 'seed-…'). Data obědů jsou relativní k dnešku.
-- Opakované spuštění nic nezdvojí (ON CONFLICT DO NOTHING). Spouštět ručně: npm run db:seed

INSERT INTO profiles (user_id, name, position, company, industry, bio, interests, city, districts, phone, email, sales_flags) VALUES
  ('seed-01', 'Alena Vzorová', 'CTO', 'Datapark s.r.o.', 'IT a software', 'Stavím datové týmy, ráda poznám lidi z jiných oborů.', '{AI,Startupy,Leadership}', 'Praha', '{Anděl,Karlín}', '+420 600 000 001', 'alena@datapark.example', 0),
  ('seed-02', 'Bořek Ukázkový', 'Head of Finance', 'Zelená banka a.s.', 'Finance a bankovnictví', 'Finance, fintech a běh.', '{Investice,Sport}', 'Praha', '{Pankrác,Anděl}', '+420 600 000 002', 'borek@zelenabanka.example', 0),
  ('seed-03', 'Cecílie Testová', 'Produktová manažerka', 'Medilab s.r.o.', 'Zdravotnictví', 'Zdravotnické technologie a produkt.', '{"Zdravotnické technologie","Produktový management"}', 'Praha', '{Karlín,Holešovice}', '+420 600 000 003', 'cecilie@medilab.example', 0),
  ('seed-04', 'David Pokusný', 'Advokát', 'Pokusný & partneři', 'Právo', 'Startupové právo, rád mentoruji.', '{Startupy,Investice}', 'Praha', '{"Staré Město","Nové Město"}', '+420 600 000 004', 'david@pokusny.example', 0),
  ('seed-05', 'Eva Fiktivní', 'Marketingová ředitelka', 'Kreativa Studio', 'Marketing a média', 'Značky, obsah, komunita.', '{Design,Udržitelnost}', 'Praha', '{Holešovice,Vinohrady}', '+420 600 000 005', 'eva@kreativa.example', 0),
  ('seed-06', 'Filip Smyšlený', 'Výrobní ředitel', 'Strojírny Horní Lhota', 'Výroba a průmysl', 'Průmysl 4.0 a automatizace.', '{AI,Leadership}', 'Brno', '{Centrum,Trnitá}', '+420 600 000 006', 'filip@strojirny.example', 0),
  ('seed-07', 'Gabriela Nápadná', 'Zakladatelka', 'Kavárna Hrnek', 'Obchod a retail', 'Malý byznys, velké sny.', '{Startupy,Cestování}', 'Brno', '{Centrum,"Královo Pole"}', '+420 600 000 007', 'gabriela@hrnek.example', 0),
  ('seed-08', 'Hynek Prodejní', 'Obchodní zástupce', 'Jistota Pojištění', 'Finance a bankovnictví', 'Rád pomůžu s vaší finanční budoucností.', '{Investice}', 'Praha', '{Anděl}', '+420 600 000 008', 'hynek@jistota.example', 1),
  ('seed-09', 'Ivana Demo', 'Ředitelka školy', 'ZŠ Zelený Důl', 'Vzdělávání a věda', 'Vzdělávání a technologie ve škole.', '{AI,Leadership}', 'Praha', '{Dejvice,Vinohrady}', '+420 600 000 009', 'ivana@zs-zelenydul.example', 0),
  ('seed-10', 'Jakub Vymyšlený', 'Developer', 'Stavby Vymyšlený', 'Nemovitosti a stavebnictví', 'Projekty bydlení, hledám spoluzakladatele.', '{Udržitelnost,Startupy}', 'Ostrava', '{Centrum,Poruba}', '+420 600 000 010', 'jakub@stavby.example', 0)
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO lunches (id, host_id, date, time, city, district, place_text, capacity, tags, note, status) VALUES
  ('40000000-0000-4000-8000-000000000001', 'seed-01', current_date + 2, '12:00', 'Praha', 'Anděl', 'Bistro U Zahrádky', 2, '{"Networking v oboru","Inspirace z jiného oboru"}', 'Ráda proberu datové týmy a AI v praxi.', 'open'),
  ('40000000-0000-4000-8000-000000000002', 'seed-02', current_date + 3, '12:30', 'Praha', 'Pankrác', 'Restaurace Ve Věži', 6, '{"Networking v oboru","Sdílení zkušeností"}', 'Nás 3 z banky + 3 z jiné firmy.', 'open'),
  ('40000000-0000-4000-8000-000000000003', 'seed-03', current_date + 4, '11:45', 'Praha', 'Karlín', '', 4, '{"Jen pokec"}', '', 'open'),
  ('40000000-0000-4000-8000-000000000004', 'seed-04', current_date + 5, '12:00', 'Praha', 'Staré Město', 'Kavárna Pod Orlojem', 2, '{"Mentoring"}', 'Mentoring pro zakladatele – právo, investice.', 'open'),
  ('40000000-0000-4000-8000-000000000005', 'seed-06', current_date + 3, '12:15', 'Brno', 'Centrum', 'Jídelna Na Rohu', 3, '{"Inspirace z jiného oboru"}', '', 'open'),
  ('40000000-0000-4000-8000-000000000006', 'seed-10', current_date + 6, '12:00', 'Ostrava', 'Centrum', '', 2, '{"Hledám spoluzakladatele"}', 'Hledám parťáka na projekt dostupného bydlení.', 'open'),
  -- proběhlý oběd s hodnocením
  ('40000000-0000-4000-8000-000000000007', 'seed-05', current_date - 3, '12:00', 'Praha', 'Holešovice', 'Bistro Tržnice', 4, '{"Networking v oboru"}', '', 'done')
ON CONFLICT (id) DO NOTHING;

INSERT INTO lunch_participants (lunch_id, user_id) VALUES
  ('40000000-0000-4000-8000-000000000001', 'seed-01'),
  ('40000000-0000-4000-8000-000000000002', 'seed-02'),
  ('40000000-0000-4000-8000-000000000002', 'seed-09'),
  ('40000000-0000-4000-8000-000000000003', 'seed-03'),
  ('40000000-0000-4000-8000-000000000004', 'seed-04'),
  ('40000000-0000-4000-8000-000000000005', 'seed-06'),
  ('40000000-0000-4000-8000-000000000006', 'seed-10'),
  ('40000000-0000-4000-8000-000000000007', 'seed-05'),
  ('40000000-0000-4000-8000-000000000007', 'seed-03'),
  ('40000000-0000-4000-8000-000000000007', 'seed-08')
ON CONFLICT DO NOTHING;

INSERT INTO lunch_requests (lunch_id, user_id, message, status) VALUES
  ('40000000-0000-4000-8000-000000000002', 'seed-09', 'Ráda přijdu s kolegyněmi ze školy.', 'approved'),
  ('40000000-0000-4000-8000-000000000003', 'seed-05', 'Ráda si popovídám o zdravotnickém marketingu.', 'pending'),
  ('40000000-0000-4000-8000-000000000007', 'seed-03', '', 'approved'),
  ('40000000-0000-4000-8000-000000000007', 'seed-08', 'Rád se seznámím.', 'approved')
ON CONFLICT DO NOTHING;

-- Hodnocení proběhlého obědu: seed-08 se snažil prodávat (1 flag, zatím ve feedu zůstává).
INSERT INTO post_reviews (lunch_id, from_user, about_user, thumbs, tried_to_sell) VALUES
  ('40000000-0000-4000-8000-000000000007', 'seed-05', 'seed-03', true, false),
  ('40000000-0000-4000-8000-000000000007', 'seed-05', 'seed-08', false, true),
  ('40000000-0000-4000-8000-000000000007', 'seed-03', 'seed-05', true, false)
ON CONFLICT DO NOTHING;

INSERT INTO reports (id, reporter_id, about_user, lunch_id, reason, note) VALUES
  ('50000000-0000-4000-8000-000000000001', 'seed-03', 'seed-08', '40000000-0000-4000-8000-000000000007', 'Snaha něco prodat', 'Celý oběd nabízel životní pojištění.')
ON CONFLICT (id) DO NOTHING;
