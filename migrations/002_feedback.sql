-- Zpětná vazba v appce (issue #2): obecná hlášení, odpovědi účastníků po obědě a poptávka z prázdného feedu.

-- Hlášení z tlačítka „Zpětná vazba“ a odpovědi na otázky v appce. Zároveň jde (pokud je token) do issue
-- v soukromém repu zpětné vazby; github_issue_url je odkaz na něj.
CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('bug', 'idea', 'impression', 'answer')),
  message text NOT NULL DEFAULT '',
  who text NOT NULL DEFAULT '',          -- nepovinné „Kdo jste“ (demo účet je sdílený)
  source text NOT NULL DEFAULT '',       -- ?od=jmeno z odkazu (cookie)
  page_url text NOT NULL DEFAULT '',
  app_version text NOT NULL DEFAULT '',
  user_id text,
  user_email text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT '',
  user_agent text NOT NULL DEFAULT '',
  viewport text NOT NULL DEFAULT '',
  last_error text NOT NULL DEFAULT '',
  github_issue_url text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Otázka po obědě: šel/šla by znovu? zaplatil/a by členství, kolik?
CREATE TABLE lunch_feedback (
  lunch_id uuid NOT NULL REFERENCES lunches (id),
  user_id text NOT NULL,
  would_go_again boolean,
  would_pay boolean,
  pay_amount text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (lunch_id, user_id)
);

-- Poptávka z prázdného feedu: kdy a kde by člověk chtěl jít.
CREATE TABLE lunch_demands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  city text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT '',
  when_text text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
