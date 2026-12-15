-- Kurátorovaný klub (issue #1): vstup přes přihlášku schvalovanou kurátorem, kurátor skládá stoly
-- (oběd 6–8 vybraných členů na téma) a posílá pozvánky, členové potvrzují účast. Hodnocení a nahlášení zůstávají.

-- Kurátor klubu: schvaluje přihlášky a skládá stoly (provozovatel/správce smí totéž).
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_curator boolean NOT NULL DEFAULT false;

-- Přihláška do klubu (jedna na uživatele). Člen klubu = schválená přihláška.
CREATE TABLE IF NOT EXISTS club_applications (
  user_id text PRIMARY KEY,
  about text NOT NULL DEFAULT '',        -- kdo jsem
  work text NOT NULL DEFAULT '',         -- co dělám
  want_to_meet text NOT NULL DEFAULT '', -- koho chci potkat
  topic text NOT NULL DEFAULT '',        -- téma obědů, které člověka zajímá
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Stůl = oběd druhu 'club'. Hostitelem (host_id) je kurátor, který ho sestavil; účastníci jsou ti, kdo pozvánku potvrdili.
ALTER TABLE lunches ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'open' CHECK (kind IN ('open', 'club'));
ALTER TABLE lunches ADD COLUMN IF NOT EXISTS topic text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS lunch_invitations (
  lunch_id uuid NOT NULL REFERENCES lunches (id),
  user_id text NOT NULL,
  status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'accepted', 'declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  PRIMARY KEY (lunch_id, user_id)
);

-- Tlačítko „Mám zájem o členství“ na stránce Členství.
CREATE TABLE IF NOT EXISTS membership_interest (
  user_id text PRIMARY KEY,
  note text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
