-- CloudWise database schema for PostgreSQL (Neon)

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS advice_history (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_name VARCHAR(150) NOT NULL,
  expected_users INTEGER NOT NULL CHECK (expected_users >= 1),
  storage_gb NUMERIC(10, 2) NOT NULL CHECK (storage_gb >= 0),
  monthly_budget NUMERIC(12, 2) NOT NULL CHECK (monthly_budget >= 0),
  server_control VARCHAR(10) NOT NULL CHECK (server_control IN ('none', 'some', 'full')),
  cloud_skill VARCHAR(10) NOT NULL CHECK (cloud_skill IN ('low', 'medium', 'high')),
  custom_code VARCHAR(3) NOT NULL CHECK (custom_code IN ('yes', 'no')),
  recommended_model VARCHAR(10) NOT NULL CHECK (recommended_model IN ('IaaS', 'PaaS', 'SaaS')),
  reasons JSONB NOT NULL,
  costs JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_advice_user_id ON advice_history(user_id);
