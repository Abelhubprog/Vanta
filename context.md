BetVanta — End‑to‑End Technical Blueprint (Mobile‑first dApp on Solana)
0) Non‑negotiables & resolved tensions
Platform: Mobile-first Expo SDK 53 (RN 0.76), TypeScript.

Chain: Solana mainnet (devnet for staging) with USDC (SPL) as the unit of account. We assume a VANTA SPL token exists (or we mint one) for staking/fees utility.

Roles: Bettors (User1), Executors (User2), Admin, Team (Tipsters).

Killer Feature: VantaPicks (curated daily picks) with whitelisted gating (stake ≥ $100 USDC), max 3 picks per bet, color-coded results, and frame (shareable receipt image).

Collateral ratio for Executors: 70% USDC / 20% VANTA / 10% SOL, with lock period and withdrawals queue.

Auth/Wallets: Dynamic.xyz for login + embedded wallets + JWT to backend; World ID support for verification tiers.

Backend: Cloudflare Workers + D1 + R2 + KV + Durable Objects (for real-time & queues).

On-chain programs: Anchor, modular PDAs (Bet requests, Executor staking, Payouts, VantaPicks access, Governance).

AI: MCP multi‑agent, Firecrawl for research; stored analyses to help team compose picks (not auto-place bets).

No geofencing/regulatory: Omitting that layer per your directive.

Time zones: All match times authored in UK time for consistency (display localized on client; stored as ISO with tz=Europe/London).

The Expo 53 + Dynamic.xyz decision (RN)
We will use Dynamic’s React Native extension with an Expo Dev Client (EAS build) on SDK 53. This requires:

expo-dev-client (custom dev build; not Expo Go).

react-native-webview, expo-linking, expo-web-browser, expo-secure-store, polyfills (react-native-get-random-values, text-encoding, buffer) for Solana.

Dynamic’s RN extension provides the embedded wallet and auth flows for Solana & EVM.

Contingency: if a Dynamic RN edge case blocks a path on SDK 53, we keep a feature-flagged fallback to @solana-mobile/wallet-adapter-mobile for Phantom/Solflare (still within Expo Dev Client). The app boots with Dynamic; the adapter path is only for hotfix fallback.

1) Product in one page
BetVanta is a mobile dApp on Solana where:

Bettors stake USDC, select up to 3 curated VantaPicks, and create on‑chain bet requests.

Executors (liquidity providers) lock collateral (70% USDC/20% VANTA/10% SOL), accept bet requests, execute externally (e.g., Bet365), then settle on-chain within 1 hour after result.

Admins/Team run a content pipeline: create team profiles, post daily picks, review analytics; yesterday’s results auto badge green/red; archives with filters; access limited to staked/whitelisted users.

Frame (image receipt) is generated on confirmation and shareable (wallet last 5 chars, picks, odds, times, amount, slogan).

Revenue: Platform fee (e.g., 2.5%), tipster commissions, and token utility. Executors get base commission + fee share.

2) Architecture overview
Client (mobile, Expo 53)

Expo Router + TypeScript + Zustand for app state + TanStack Query for server data + nativewind (Tailwind RN) + our shadcn‑style RN kit (we ship our own RN implementation with shadcn look/feel).

Dynamic.xyz RN for auth + embedded wallets (Solana + EVM). JWT fetched via getAuthToken() for Worker APIs.

Skia canvas for frame generation client‑side; server fallback using Workers + canvas for exact brand consistency.

Backend (edge)

Cloudflare Workers (APIs), D1 (SQLite), R2 (frames/images), KV (cache), Durable Objects (fanout + queues + live bet rooms).

JWT verification using Dynamic JWKS; role-based access (Admin, Team, Executor, Bettor) + admin impersonation with audit log.

On-chain (Anchor workspace)

Programs (modules):

Access & Registry (platform params, fees, authorities, pause).

VantaPicks (stake gating + access NFT or simple PDA flag + recording pick metadata hash).

Betting (bet requests, acceptance, escrow, settlement).

Staking (executor collateral, ratio enforcement, locks).

Payouts (escrow release, fee splits, commissions).

Governance (admin keys, param updates, emergency flows).

SPL tokens: USDC (EPjF… mainnet) + VANTA mint + SOL lamports for fee payer / ratio.

AI (off‑chain)

MCP multi‑agents (research/odds/strategy); Firecrawl ingestion; results stored in D1/R2; surfaced in Team dashboard as suggestions, never auto‑published.

Notifications

Durable Object pub/sub + Expo push for critical events (accepted, placed, result, payout ready).

3) Smart contracts (Solana, Anchor)
3.1 Accounts (PDAs) (high‑level)
Platform (singleton): params (fees, allowed tokens, authorities, fee destinations), pause flags.

UserProfile (per wallet): role bits (bettor/executor/team/admin), reputation, verification tier, nonce.

VantaAccess (per wallet): gated access (stake ≥ $100 USDC) using a lightweight PDA flag updated when staking on-chain, plus timestamp and tier.

TipsterProfile: team member metadata & authority pubkeys (admin-settable).

PickFeed: hash/index to off-chain picks of the day (R2 JSON); on-chain stores references + posted_at + poster (team/admin).

BetRequest: created by bettor; stores bettor, selected pick IDs (max 3), total odds (captured at creation from the pick record), amount lamports (USDC), expires_at (pre-execution TTL), status.

BetEscrow: holds bettor USDC; records fee basis points; ties to BetRequest.

Executor: stake balances, lock periods; capacity; success stats snapshot (for fast lookups).

Execution: acceptance record linking executor to bet request, acceptance timestamp, external slip hash.

Settlement: result fields, payout breakdowns, resolved_by (executor or admin), resolved_at.

3.2 Instructions (key surfaces)
initialize_platform(params)

upsert_user_profile(roleBits, verificationTier)

grant_vanta_access(stake_amount_usdc) → validates ≥ $100 USDC deposit to platform PDA; mints optional “Access” NFT or sets flag.

post_picks(day_id, pick_refs[]) (team/admin): stores pick references (hashes, odds at posting, match_time UK tz).

create_bet_request(pick_ids[<=3], amount_usdc, total_odds, expires_at) → transfers USDC from bettor to BetEscrow PDA (ATA).

accept_bet_request(bet_request, executor, proof_hash?) → locks executor capacity; stores acceptance; enforces collateral ratio via Staking module.

stake_collateral(usdc, vanta, sol) with ratio check (70/20/10), with min lock (e.g., 7 days).

resolve_bet(bet_request, outcome, payout_amount) → writes result & payout schedule; triggers escrow release logic.

claim_winnings(bet_request) (bettor): pulls from escrow to bettor’s USDC ATA.

withdraw_executor_commission() (executor).

unstake_collateral(request) with cooldown queue.

3.3 Core on-chain rules
Odds capture: At pick post time and (optionally) bet creation. UI displays current but the bet locks to the odds attached to selected picks to keep logic deterministic. Executors accept that composite odds (or decline). (We can upgrade later to oracle-based “best odds at execution time.”)

Time windows:

Bet request has TTL (e.g., 20 min) for acceptance (else expired & refunded minus tiny fee).

Settlement: executor is expected to settle ≤ 1 hour after final whistle. If missed, admin can settle; repeated misses slash reputation and can fee‑slash executor’s stake if systematic.

Collateral ratio: enforced at acceptance; if ratio drifts (price changes), we don’t liquidate; we block new acceptances until rebalanced. Ratios are calculated on USD oracles (in later phase); MVP: fetch prices server‑side and pass as hints (trust‑minimized by admin oversight until oracles land).

Fee payer: Gasless feel by allowing the platform relayer (fee payer) to sponsor tx fees for certain instructions after server‑side JWT verification. Users still sign; our relayer co‑signs and pays fees.

3.4 Security notes
Program-derived addresses per bet/executor to isolate funds. Escrow only releases by program logic.

Use checked math; require known mints (USDC/VANTA).

Access control via signer + role bits; admin keys stored in Platform PDA; “pause” gate for emergency.

Comprehensive unit/integration tests on devnet & local validator with anchor test.

4) Data & backend (Cloudflare at edge)
4.1 Database (D1) – normalized & indexed
sql
Copy
Edit
-- Users & roles
CREATE TABLE users (
  wallet_address TEXT PRIMARY KEY,
  username TEXT UNIQUE,
  email TEXT,
  verification_level INTEGER DEFAULT 0,
  reputation_score INTEGER DEFAULT 100,
  role_mask INTEGER DEFAULT 1, -- bitmask: 1=bettor,2=executor,4=team,8=admin
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Team members (tipsters)
CREATE TABLE team_members (
  id TEXT PRIMARY KEY,          -- uuid
  wallet_address TEXT UNIQUE,   -- on-chain poster
  name TEXT NOT NULL,
  badge TEXT,
  win_rate REAL DEFAULT 0,
  is_active BOOLEAN DEFAULT 1,
  created_by TEXT,              -- admin wallet
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Picks feed: denormalized for fast read + link to R2 payloads
CREATE TABLE vanta_picks (
  id TEXT PRIMARY KEY,
  team_member_id TEXT REFERENCES team_members(id) ON DELETE CASCADE,
  match_data TEXT NOT NULL,         -- JSON: teams, league, kickoff (UK tz)
  sport_type TEXT NOT NULL,
  market_type TEXT NOT NULL,
  odds REAL NOT NULL,
  match_time DATETIME NOT NULL,     -- stored as ISO (Europe/London)
  result TEXT CHECK(result IN ('pending','won','lost')) DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  day_id TEXT,                      -- "YYYY-MM-DD" logical grouping
  r2_key TEXT                       -- original authored object (analysis)
);

-- Requests & flows (mirrors on-chain)
CREATE TABLE bet_requests (
  id TEXT PRIMARY KEY,   -- uuid, also stored in on-chain BetRequest account data
  user1_address TEXT NOT NULL,
  picks JSON NOT NULL,   -- array of {pick_id, odds_at_selection}
  amount REAL NOT NULL,  -- in USDC
  total_odds REAL NOT NULL,
  status TEXT CHECK(status IN ('pending','accepted','placed','resolved','expired','cancelled')) DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  accepted_by TEXT,      -- executor wallet
  resolved_at DATETIME,
  outcome TEXT CHECK(outcome IN ('won','lost','void'))    -- mirrors on-chain
);

-- Frame metadata (shareables)
CREATE TABLE bet_frames (
  id TEXT PRIMARY KEY,
  bet_request_id TEXT REFERENCES bet_requests(id) ON DELETE CASCADE,
  r2_key TEXT NOT NULL,            -- stored image
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Audit log (admin impersonation, moderation)
CREATE TABLE admin_audit (
  id TEXT PRIMARY KEY,
  admin_wallet TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_vp_created ON vanta_picks(created_at);
CREATE INDEX idx_vp_day ON vanta_picks(day_id);
CREATE INDEX idx_br_status ON bet_requests(status);
D1 mirrors on‑chain state for UX/query; on‑chain is source of truth for funds. We always reconcile from program events (via RPC) to ensure consistency.

4.2 Storage (R2)
Frames (PNG) and Pick analysis blobs (JSON + optional images).

Content‑address R2 keys (e.g., frames/{betId}.png, picks/{day}/{teamId}/{pickId}.json).

4.3 Cache & real‑time
KV for hot lists (/vanta-picks/active, daily feed).

Durable Objects per bet room and executor queue, for real-time updates & throttled fanout.

4.4 Workers API (JWT‑guarded)
sql
Copy
Edit
POST   /api/auth/dynamic/jwt/verify          -> returns user profile & role
GET    /api/vanta-picks/active               -> gated by VantaAccess (server checks on-chain/flag)
POST   /api/vanta-picks/create               -> role: team/admin
GET    /api/vanta-picks/history?day=...      -> filters & pagination, result coloring
POST   /api/bets/create                      -> builds & returns tx payload(s) + server-side preflight
GET    /api/bets/:id                         -> status (edge + on-chain)
GET    /api/bets/available                   -> role: executor; queue with filters
POST   /api/bets/accept                      -> server pre-check (capacity), returns tx payload(s)
POST   /api/bets/resolve                     -> with proof hash; returns tx payload(s)
POST   /api/frames/generate                  -> frame (server), returns R2 url
GET    /api/users/profile                    -> me
POST   /api/admin/team/create                -> admin only
DELETE /api/admin/team/:id                   -> admin only
POST   /api/admin/impersonate/login          -> admin “act-as” (short-lived scope), audit logged
GET    /api/health                           -> liveness
JWT: verify via Dynamic JWKS per environment; never trust client role—derive on server by wallet → on‑chain profile.
