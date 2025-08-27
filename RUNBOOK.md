BetVanta Deployment Runbook (Workers + D1 + R2 + DO)

Prereqs
- Cloudflare account and Wrangler CLI (v3+)
- Solana CLI and Anchor (for on-chain)
- pnpm v9

Provision Cloudflare resources
1) Authenticate Wrangler
   wrangler login

2) Create D1 database
   wrangler d1 create betvanta
   # Update apps/workers/wrangler.toml [[d1_databases]] database_id with the output

3) Create R2 bucket
   wrangler r2 bucket create betvanta-frames
   # Ensure [[r2_buckets]] bucket_name matches in wrangler.toml

4) Create KV namespace (if not already)
   wrangler kv namespace create KV
   # Update [[kv_namespaces]] id in wrangler.toml

5) Publish Durable Objects (BetRoom, ExecutorQueue)
   # DOs are declared in wrangler.toml; publishing the worker registers them

Environment variables
- Copy workers/.env.example values into wrangler [vars] (or use wrangler secret for sensitive values)
  wrangler secret put DYNAMIC_API_TOKEN    # if needed later

Migrate database
  pnpm --filter @apps/workers run db:apply
  pnpm --filter @apps/workers run db:seed

Dev and publish
  pnpm --filter @apps/workers run dev
  wrangler deploy

Endpoints
- /auth/verify (Dynamic JWKS verification)
- /vanta-picks/active (gated; uses D1)
- /bets/create | /bets/accept | /bets/resolve (builds base64 versioned txs)
- /bets/:betPda/live (reads on-chain account; adds escrow balances)
- /frames/generate (writes SVG to R2)
- /executor/* (staking register/deposit/withdraw and stake read)
- /platform/config | /platform/init (Platform PDA)
- /config (program IDs/usdc/flags)

Mobile
- apps/mobile/.env: set EXPO_PUBLIC_DYNAMIC_ENV_ID, EXPO_PUBLIC_API_BASE, EXPO_PUBLIC_WALLET_USE_MWA, EXPO_PUBLIC_CLUSTER
- Use EAS dev client (Expo 53) to run app, sign transactions.

On-chain
- anchor build && anchor test
- node scripts/copy-idls-to-mobile.mjs

