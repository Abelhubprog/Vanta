
# BetVanta Project Prompt

This file contains the main project prompt, goals, and instructions for contributors and agents.

## Goals
- Build a decentralized betting platform on Solana
- Integrate AI-powered picks
- Mobile-first, edge-first architecture

Non-negotiables

Expo SDK 53, RN 0.76, Expo Router v3, EAS Dev Client (no Expo Go).

Non-negotiables

Expo SDK 53, RN 0.76, Expo Router v3, EAS Dev Client (no Expo Go).

State: Zustand; Data: TanStack Query; UI: nativewind/shadcn-style components; Skia for receipts.

On-chain: Anchor workspace with betting, staking, payouts, vantapicks programs; PDAs with seed+bump; escrow = PDA-owned ATA for USDC.

Wallet: Dynamic embedded self-custodial as default; MWA optional behind a feature flag.

Edge: Cloudflare Workers with Hono or itty; JWT (Dynamic JWKS), D1 schema, R2 assets, KV cache, DO rooms.

Env: strict .env handling; no placeholders in code. Fail fast if required env missing.

Quality gates

TypeScript "strict": true, ESLint+Prettier enforced, CI must run lint+typecheck+tests and fail on warnings.

No any, no dead code, no TODOs that block functionality.

Defensive runtime validation (zod) at API boundaries.

Tests: Anchor unit/integration; Workers route tests (Miniflare); RN unit tests; basic E2E happy path script.

Working mode

Work directly in the existing repo structure (already scaffolded).

When adding dependencies, choose versions compatible with Expo 53 and RN 0.76; if version conflict arises, resolve it and document the resolution in the PR description you produce.

After each task: run local typecheck steps, generate diffs, and list commands to manually verify.

If information is missing (e.g., env values), create .env.example entries and fail gracefully at runtime with actionable messages.

Deliverables per task

Complete code changes (no stubs), updated configs, scripts, and docs.

A short “How to run” and “How to test” section.

A self-review checklist proving acceptance criteria.


Implement the complete Expo 53 baseline in apps/mobile:

Tasks

Configure app.config.ts for Expo 53 + deep links (betvanta://) and Android intent filters.

Add dependencies (pin compatible versions): expo-router v3, Zustand, TanStack Query, nativewind, react-native-reanimated, react-native-skia, react-native-get-random-values, buffer, and Solana RN/JS client libs.

Initialize Dynamic embedded wallet (self-custodial) as default:

Implement src/auth/dynamic.client.ts to bootstrap Dynamic for RN, fetch/store JWT in SecureStore.

Build a unified wallet facade in src/wallet/index.ts using our adapters/embeddedDynamic.ts.

Add optional Mobile Wallet Adapter adapter (src/wallet/adapters/mwa.ts) but gate it behind a runtime feature flag WALLET_USE_MWA=false.

Wire Expo Router tabs (app/(tabs)/*) and initial screens. Provide real navigation + mocked content from TanStack Query (no placeholders in scaffolding—use working components that render).

Add Tailwind/nativewind config and a minimal shadcn-like Button/Card/Sheet in packages/ui, consumed by the app.

Create src/chain/solana.ts with: connection factory, versioned tx builder, signer abstraction (calls the unified wallet facade), and a fee-payer path stub that throws if missing env.

Env & Config

apps/mobile/.env.example: EXPO_PUBLIC_DYNAMIC_ENV_ID, EXPO_PUBLIC_API_BASE, EXPO_PUBLIC_WALLET_USE_MWA, EXPO_PUBLIC_CLUSTER (devnet|mainnet).

The app must fail with a clear modal if EXPO_PUBLIC_DYNAMIC_ENV_ID or EXPO_PUBLIC_API_BASE is not set.

Acceptance criteria

eas build --profile development compiles. App launches, login flow via Dynamic works, wallet pubkey visible.

Tabs render, network status indicator present, and TanStack Query client wraps the app.

WALLET_USE_MWA=true switches to MWA without code changes (feature flag respected).

TypeScript strict, no any, lint passes.

Run & test

Commands to add, link, and build dev client; commands to run on device.

Show sample .env with safe defaults for devnet.
Cloudflare Workers API v1

Build a production Worker in apps/workers using Hono:

Tasks

Add dependencies: hono, zod, @cloudflare/kv-asset-handler (if needed), @sinclair/typebox optional, Miniflare for tests.

Implement src/services/jwt.ts:

Fetch and cache Dynamic JWKS (env DYNAMIC_JWKS_URL).

Verify JWT, produce ctx.user: { wallet, email?, roles[] }.

Implement src/services/d1.ts, r2.ts, kv.ts, durable.ts, anchor.ts (RPC client + IDL loader).

Define D1 schema in db/schema.sql and create a migration command in package scripts.

Routes:

GET /auth/verify → returns verified profile (integration test included).

GET /vanta-picks/active → reads from D1 + R2 pointers; gated by role/access flag (stub from on-chain for now; see step 4).

POST /bets/create → validate payload; build a complete instruction set for create_bet_request and escrow transfer (return base64 tx to mobile).

POST /bets/accept → pre-check executor capacity; return ix for accept_bet_request.

POST /bets/resolve → return ix for resolve & payouts.

POST /frames/generate → server-side Skia/canvas or headless generation, store PNG in R2, return signed URL.

Durable Objects: do/betRoom.ts (fanout bet status) and do/executorQueue.ts (fair queue pop).

wrangler.toml: bind D1, R2, KV, DO, set DYNAMIC_JWKS_URL, SOLANA_RPC, USDC_MINT, FEE_BPS, PROGRAM_IDS_JSON.

Acceptance criteria

wrangler dev boots; GET /auth/verify works with a test JWT; all route schemas validated (zod).

Unit tests (Miniflare) cover auth happy/denied paths, a picks response, and tx-builder outputs (shape & accounts sanity).

No placeholder endpoints; each route returns usable responses.

Run & test

Provide commands to run wrangler d1 execute for schema, seed minimal rows, and start dev server.

Provide curl examples for each endpoint.
Anchor workspace v1 (escrow-first)

Implement a minimal but production-robust set of programs in programs/anchor:

Programs & accounts

betting:

Accounts: Platform, Bet, BetEscrow (PDA), UserProfile.

Ixs: initialize_platform, create_bet_request (init bet PDA + transfer USDC to PDA-owned ATA), accept_bet_request, resolve_bet (compute payouts → bettor ATA / executor / treasury).

staking:

Accounts: ExecutorStake (PDA).

Ixs: stake_collateral(usdc,vanta,sol), request_unstake, finalize_unstake. Enforce min lock and ratio checks (use server price hints now; oracle later).

payouts: split logic callable by betting (or inline in betting if you prefer one program).

vantapicks: optional post_day_hash for provenance (hash of R2 payloads).

Rules

Use PDAs with seed+bump; store bump in account.

Use checked math; explicit mint addresses from ctx.accounts.

All token moves via Token Program ATAs; escrow ATA owner = program PDA only.

Tests

TS tests under programs/anchor/tests:

betting.spec.ts: create bet → escrow funded → resolve win/loss → balances as expected.

staking.spec.ts: deposits enforce ratio; cannot accept bet if below threshold.

payouts.spec.ts: fee and commission math.

Tooling

scripts/copy-idls-to-mobile.mjs to copy generated IDLs into apps/mobile/src/chain/anchor/idl.

Emit PROGRAM_IDS_JSON for Workers and ids.ts for mobile.

Acceptance criteria

anchor test passes on local validator.

IDLs generated, copied, and mobile imports compile.

No unsafe unwraps; all constraints enforced with clear error codes.
E2E user flow (create → accept → resolve)

Wire the full path:

Mobile

In src/api/* implement clients calling Workers.

Build the Create Bet flow: basket (≤3 picks) → POST /bets/create → receive base64 tx → sign via wallet facade → send → wait for confirmation → show receipt frame (Skia) and share button.

Add status screen that subscribes to DO room for live updates.

Workers

On /bets/create, build a versioned transaction with both: PDA init + USDC transfer to escrow ATA. Return a ready-to-sign serialized tx (and a relayer fee-payer if policy allows).

On chain confirmation, emit event to DO betRoom.

Anchor

Ensure create_bet_request validates amount, odds snapshot hash, and not-started constraints; write expires_at.

Acceptance criteria

On local validator (or devnet), I can:

log in,

select picks,

place a bet (escrow funded),

accept with executor,

resolve → bettor receives USDC payout on “win”.

All screens render real data; no fake placeholders.

Errors surface toasts with actionable messages; never silent-fail.
Executor capacity & queue

Implement the executor side:

Mobile

Staking screen: deposit USDC/VANTA/SOL; show live ratio/capacity; block “Accept” when below threshold.

Queue list, request card, Accept button → /bets/accept → sign → status flip to accepted.

“Mark placed” upload to R2 (Workers /bets/placed) and verification badge.

Workers

Fair queue in DO; idempotent accept; reject if race lost.

Capacity check using cached stake snapshot and thresholds from on-chain or server config.

Anchor

accept_bet_request ties executor pubkey to bet; prevents double acceptance.

Acceptance criteria

Cannot accept with under-collateralized ratios.

Double-accept races always resolve deterministically; losers get a clear API error.
Tipster/Admin

Workers

POST /vanta-picks/create: role-gated; write D1 row + R2 blob; (optional) call post_day_hash with SHA-256 of the day file list.

Cron/queue to update D1 results based on settlements.

Mobile

Admin tab: team CRUD, impersonate (short-lived scoped token), analytics.

Picks page: publish list; yesterday colored ✅/❌; archive filters.

Acceptance criteria

Publishing works end-to-end; yesterday’s results colorize from real settlement data.
Environment rigor

Create .env.example files for mobile and workers with every variable documented.

Add runtime checks that crash early with descriptive error if any required env is missing.

Add a scripts/postinstall.mjs to validate workspace tooling and print next steps.

Add scripts/devnet-airdrop.sh to fund the relayer/test users on devnet or localnet.

Acceptance criteria

Missing envs result in a friendly modal (mobile) or 5xx with JSON problem detail (workers).

CI fails if .env.example doesn’t include all required keys.
Observability & UX

Add Sentry (mobile + workers); mask wallet addresses except last 4.

Add global error boundary, offline banner, and retry controls.

Add haptics and accessible labels to all interactive components.

Implement frame generation (Skia) exactly per brand spec and a server fallback endpoint that returns a signed URL.

Acceptance criteria

Crashes are captured with stack traces; PII minimized.

Receipt image share works on iOS and Android.
Ship docs & runbook

Write README.md with architecture overview, commands, and a 10-minute E2E demo (create → accept → resolve).

Add a RUNBOOK.md for deployments (Workers, Anchor), program ID rotation, and incident procedures (pause flag).

Document solver: how to regenerate IDLs and sync to mobile after any program change.

Acceptance criteria

A new dev can clone, set envs, run localnet/devnet, and complete the full flow within 15 minutes using the docs.
