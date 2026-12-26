-- Copa de Lumia: clasificación semanal y equipos.
CREATE TABLE IF NOT EXISTS samsy.teams (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  code       text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- visible: NULL = aún no eligió; true = su apodo sale en la clasificación; false = sale sin apodo.
ALTER TABLE samsy.players ADD COLUMN IF NOT EXISTS visible boolean;
ALTER TABLE samsy.players ADD COLUMN IF NOT EXISTS team_id uuid REFERENCES samsy.teams(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS players_team ON samsy.players (team_id);

CREATE TABLE IF NOT EXISTS samsy.scores (
  player_id uuid NOT NULL REFERENCES samsy.players(id) ON DELETE CASCADE,
  week      text NOT NULL,
  event     text NOT NULL,
  points    integer NOT NULL CHECK (points BETWEEN 0 AND 1000),
  team_id   uuid REFERENCES samsy.teams(id) ON DELETE SET NULL,
  at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (player_id, week, event)
);
CREATE INDEX IF NOT EXISTS scores_week ON samsy.scores (week);
CREATE INDEX IF NOT EXISTS scores_team ON samsy.scores (team_id);

-- Un intento abierto por persona y prueba.
CREATE TABLE IF NOT EXISTS samsy.attempts (
  player_id uuid NOT NULL REFERENCES samsy.players(id) ON DELETE CASCADE,
  event     text NOT NULL,
  id        uuid NOT NULL,
  week      text NOT NULL,
  seed      text NOT NULL,
  at        timestamptz NOT NULL,
  PRIMARY KEY (player_id, event)
);
