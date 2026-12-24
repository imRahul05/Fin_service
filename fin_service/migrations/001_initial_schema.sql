CREATE TABLE IF NOT EXISTS finance_profiles (
  user_id text PRIMARY KEY,
  finances jsonb,
  transactions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT finance_profiles_transactions_array CHECK (jsonb_typeof(transactions) = 'array')
);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id text PRIMARY KEY,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_preferences_object CHECK (jsonb_typeof(preferences) = 'object')
);

CREATE TABLE IF NOT EXISTS ai_burst_limits (
  user_id text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  request_count integer NOT NULL CHECK (request_count > 0)
);

CREATE TABLE IF NOT EXISTS ai_usage (
  user_id text NOT NULL,
  usage_date date NOT NULL,
  units integer NOT NULL CHECK (units >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);
