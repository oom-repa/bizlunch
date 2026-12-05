-- Business lunch networking: profily, obědy, žádosti o přidání, účastníci, hodnocení, nahlášení.
-- Uživatelé žijí v neon_auth (Neon Auth); tady jen jejich id jako text.
-- Oprávnění („RLS“ ze zadání) se vynucují na serveru (lib/queries.ts, app/actions.ts).

CREATE TABLE profiles (
  user_id text PRIMARY KEY,
  name text NOT NULL,
  position text NOT NULL,
  company text NOT NULL,
  industry text NOT NULL,
  bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 140),
  interests text[] NOT NULL DEFAULT '{}',
  city text NOT NULL,
  districts text[] NOT NULL DEFAULT '{}',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL,
  rules_accepted_at timestamptz NOT NULL DEFAULT now(),
  sales_flags int NOT NULL DEFAULT 0,
  banned boolean NOT NULL DEFAULT false,
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE lunches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id text NOT NULL,
  date date NOT NULL,
  time time NOT NULL,
  city text NOT NULL,
  district text NOT NULL,
  place_text text NOT NULL DEFAULT '',
  capacity int NOT NULL CHECK (capacity BETWEEN 2 AND 8),
  tags text[] NOT NULL DEFAULT '{}',
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'full', 'done', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lunches_feed ON lunches (status, date);

CREATE TABLE lunch_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lunch_id uuid NOT NULL REFERENCES lunches (id),
  user_id text NOT NULL,
  message text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lunch_id, user_id)
);

-- Hostitel je účastníkem od vypsání; host se do kapacity počítá.
CREATE TABLE lunch_participants (
  lunch_id uuid NOT NULL REFERENCES lunches (id),
  user_id text NOT NULL,
  PRIMARY KEY (lunch_id, user_id)
);

CREATE TABLE post_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lunch_id uuid NOT NULL REFERENCES lunches (id),
  from_user text NOT NULL,
  about_user text NOT NULL,
  thumbs boolean, -- true = palec nahoru, false = dolů, null = bez hodnocení
  tried_to_sell boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lunch_id, from_user, about_user)
);

CREATE TABLE reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id text NOT NULL,
  about_user text,
  lunch_id uuid REFERENCES lunches (id),
  reason text NOT NULL,
  note text NOT NULL DEFAULT '',
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
