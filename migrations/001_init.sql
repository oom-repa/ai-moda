-- Uživatelé žijí v neon_auth (Neon Auth); tady jen jejich id jako text.
-- Oprávnění („RLS“) hlídá server: každý dotaz filtruje podle user_id.

CREATE TABLE person_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  storage_path text NOT NULL,
  active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX person_photos_user ON person_photos (user_id);

CREATE TABLE garments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  category text NOT NULL CHECK (category IN ('top', 'saty', 'kalhoty_sukne', 'bunda')),
  name text NOT NULL,
  note text,
  storage_path text NOT NULL,
  shop_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX garments_user ON garments (user_id);

-- type: zatím jen 'garment'; fáze 2 (účesy, make-up) přidá další typy.
CREATE TABLE tryon_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  person_photo_id uuid REFERENCES person_photos (id) ON DELETE SET NULL,
  garment_id uuid REFERENCES garments (id) ON DELETE SET NULL,
  type text NOT NULL DEFAULT 'garment',
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'done', 'failed')),
  provider text NOT NULL,
  external_id text,
  result_path text,
  error text,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tryon_jobs_user ON tryon_jobs (user_id, created_at DESC);

CREATE TABLE favorites (
  user_id text NOT NULL,
  job_id uuid NOT NULL REFERENCES tryon_jobs (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, job_id)
);
