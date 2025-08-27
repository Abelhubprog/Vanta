INSERT OR IGNORE INTO team_members (id, wallet_address, name, badge, win_rate, is_active, created_by)
VALUES ('11111111-1111-1111-1111-111111111111', 'TeamWallet1111111111111111111111111111111111', 'Alpha Team', 'alpha', 0.62, 1, 'AdminWallet111111111111111111111111111111111');

INSERT OR IGNORE INTO vanta_picks (id, team_member_id, match_data, sport_type, market_type, odds, match_time, result, day_id, r2_key)
VALUES (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  json('{"team":"Arsenal vs Chelsea","league":"EPL","kickoff":"2025-08-11T19:00:00+01:00"}'),
  'football',
  '1x2',
  1.95,
  '2025-08-11T19:00:00+01:00',
  'pending',
  '2025-08-11',
  'picks/2025-08-11/alpha/22222222.json'
);
