-- Denní počítadlo spuštěných generování (lib/ai-limit.ts) pro celkový denní strop AI. Den podle Europe/Prague.
CREATE TABLE ai_usage (
  user_id text NOT NULL,
  day date NOT NULL,
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
