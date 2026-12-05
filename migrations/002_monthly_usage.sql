-- Čítač generování za měsíc: smazání výsledku (tryon_jobs) limit nevrací.
CREATE TABLE monthly_usage (
  user_id text NOT NULL,
  month date NOT NULL,
  used integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, month)
);

INSERT INTO monthly_usage (user_id, month, used)
SELECT user_id, date_trunc('month', started_at AT TIME ZONE 'UTC')::date, count(*)
FROM tryon_jobs
WHERE status <> 'failed'
GROUP BY 1, 2;
