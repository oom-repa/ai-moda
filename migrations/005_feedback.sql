-- Zpětná vazba z appky (tlačítko „Zpětná vazba“ a hodnocení výsledků). Kopie jde i jako issue
-- do soukromého repa se zpětnou vazbou (lib/feedback.ts); obsah nikdy nepatří do repa appky.
CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('chyba', 'napad', 'dojem', 'hodnoceni')),
  message text NOT NULL DEFAULT '',
  author text,             -- „Kdo jste“ (demo účet je sdílený)
  referrer text,           -- ?od=jmeno z odkazu (cookie)
  page_url text,
  app_version text,
  user_id text,
  user_email text,
  user_role text,
  user_agent text,
  viewport text,
  console_error text,
  job_id uuid,             -- u hodnocení výsledku
  photos_attached boolean NOT NULL DEFAULT false,
  github_issue_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX feedback_created ON feedback (created_at DESC);

-- Hodnocení výsledku „Vypadá to věrohodně?“. Kategorie oblečení se ukládá v okamžiku hodnocení,
-- aby statistika přežila smazání kusu i zkoušky.
CREATE TABLE result_ratings (
  job_id uuid PRIMARY KEY,
  user_id text NOT NULL,
  category text NOT NULL,
  plausible boolean NOT NULL,
  reason text CHECK (reason IN ('strih', 'barva_vzor', 'postava', 'oblicej')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX result_ratings_user ON result_ratings (user_id);
CREATE INDEX result_ratings_category ON result_ratings (category);
