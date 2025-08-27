-- Users & roles
CREATE TABLE IF NOT EXISTS users (
  wallet_address TEXT PRIMARY KEY,
  username TEXT UNIQUE,
  email TEXT,
  verification_level INTEGER DEFAULT 0,
  reputation_score INTEGER DEFAULT 100,
  role_mask INTEGER DEFAULT 1, -- 1=bettor,2=executor,4=team,8=admin
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Team members (tipsters)
CREATE TABLE IF NOT EXISTS team_members (
  id TEXT PRIMARY KEY,          -- uuid
  wallet_address TEXT UNIQUE,
  name TEXT NOT NULL,
  badge TEXT,
  win_rate REAL DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Picks feed
CREATE TABLE IF NOT EXISTS vanta_picks (
  id TEXT PRIMARY KEY,
  team_member_id TEXT REFERENCES team_members(id) ON DELETE CASCADE,
  match_data TEXT NOT NULL,
  sport_type TEXT NOT NULL,
  market_type TEXT NOT NULL,
  odds REAL NOT NULL,
  match_time DATETIME NOT NULL,
  result TEXT CHECK(result IN ('pending','won','lost')) DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  day_id TEXT,
  r2_key TEXT
);

-- Bet requests mirror
CREATE TABLE IF NOT EXISTS bet_requests (
  id TEXT PRIMARY KEY,
  user1_address TEXT NOT NULL,
  picks TEXT NOT NULL, -- JSON
  amount REAL NOT NULL,
  total_odds REAL NOT NULL,
  status TEXT CHECK(status IN ('pending','accepted','placed','resolved','expired','cancelled')) DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  accepted_by TEXT,
  accepted_at DATETIME,
  resolved_at DATETIME
);

-- Audit log
CREATE TABLE IF NOT EXISTS admin_audit (
  id TEXT PRIMARY KEY,
  admin_wallet TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vp_created ON vanta_picks(created_at);
CREATE INDEX IF NOT EXISTS idx_vp_day ON vanta_picks(day_id);
CREATE INDEX IF NOT EXISTS idx_br_status ON bet_requests(status);

-- Feature flags (KV-over-D1 simple table)
CREATE TABLE IF NOT EXISTS flags (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
