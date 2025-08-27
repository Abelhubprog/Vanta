-- Add columns to team_members
ALTER TABLE team_members ADD COLUMN is_active INTEGER DEFAULT 1;
ALTER TABLE team_members ADD COLUMN created_by_admin TEXT;
ALTER TABLE team_members ADD COLUMN last_login_at DATETIME;

-- Add columns to vanta_picks
ALTER TABLE vanta_picks ADD COLUMN team_member_id TEXT;
ALTER TABLE vanta_picks ADD COLUMN archived_at DATETIME;
ALTER TABLE vanta_picks ADD COLUMN result TEXT CHECK(result IN ('pending','won','lost')) DEFAULT 'pending';

-- Create admin_impersonation_sessions
CREATE TABLE IF NOT EXISTS admin_impersonation_sessions (
  id TEXT PRIMARY KEY,
  admin_wallet TEXT NOT NULL,
  team_member_id TEXT NOT NULL,
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  ended_at DATETIME
);

-- Create audit_log
CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY,
  actor_wallet TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  acting_as_team_id TEXT,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  resource_id TEXT,
  diff JSON,
  ip TEXT,
  ua TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
