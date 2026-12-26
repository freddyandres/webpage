-- Perfiles de SAMSY WORLD. Todo vive en el esquema «samsy», aparte de los demás proyectos.
CREATE SCHEMA IF NOT EXISTS samsy;

CREATE TABLE IF NOT EXISTS samsy.players (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nick          text NOT NULL,
  nick_key      text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  recovery_hash text NOT NULL,
  save          jsonb,
  rev           integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  saved_at      timestamptz
);

CREATE TABLE IF NOT EXISTS samsy.sessions (
  token_hash text PRIMARY KEY,
  player_id  uuid NOT NULL REFERENCES samsy.players(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_player ON samsy.sessions (player_id);

-- Intentos recientes, para frenar a quien prueba claves. Se borran a las 24 horas.
CREATE TABLE IF NOT EXISTS samsy.rate_events (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bucket text NOT NULL,
  at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_events_bucket_at ON samsy.rate_events (bucket, at);
