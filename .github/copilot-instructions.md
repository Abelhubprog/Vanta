# Copilot Instructions for BetVanta

## Project Overview
BetVanta is a decentralized betting platform built on Solana, featuring AI-powered picks, peer-to-peer bet execution, and a mobile-first frontend. The codebase is a monorepo with multiple packages and service boundaries.

## Architecture & Major Components
- **Mobile App**: `apps/mobile/` (Expo React Native, shadcn/ui, Zustand, Dynamic.xyz for auth/wallet)
- **Smart Contracts**: `programs/anchor/` (Solana, Anchor, Rust)
- **Backend Workers**: `workers/` (Cloudflare Workers, D1, R2, Durable Objects)
- **SDK/Types/UI**: `packages/` (shared logic, types, UI components)
- **Database**: `db/` (schema.sql, seeds)
- **Assets**: `assets/` (blueprints, context, design docs)

## Developer Workflows
- **Build Mobile App**: Use Expo CLI (`expo start` in `apps/mobile/`)
- **Build Smart Contracts**: Use Anchor CLI (`anchor build` in `programs/anchor/`)
- **Deploy Workers**: Use Wrangler (`npx wrangler deploy` in `workers/`)
- **Run Tests**: Use `pnpm test` for JS/TS, `anchor test` for Solana programs
- **Lint/Format**: ESLint, Prettier, Husky hooks (configured in each package)

## Project-Specific Patterns
- **State Management**: Zustand stores in `apps/mobile/src/state/`
- **Authentication**: Dynamic.xyz integration in `apps/mobile/src/auth/`
- **AI Picks**: VantaPicks logic in `apps/mobile/src/components/VantaPicks/` and backend agents
- **Frame Generation**: Visual receipts in `apps/mobile/src/components/Frame/`
- **Modular Contracts**: Each contract module in `programs/anchor/programs/`
- **Edge-first Backend**: Cloudflare D1/R2/Workers, real-time via Durable Objects

## Integration Points
- **Solana**: SPL tokens, USDC, Anchor programs
- **Dynamic.xyz**: Web3 auth, wallet creation, WorldID
- **Cloudflare**: D1 (DB), R2 (storage), Workers (API), Durable Objects (WebSockets)
- **AI/ML**: Model Context Protocol, Firecrawl agents

## Conventions
- Use TypeScript for all frontend/backend JS/TS code
- Use Rust/Anchor for smart contracts
- Use Tailwind for styling, shadcn/ui for components
- Use `pnpm` for package management (see `pnpm-workspace.yaml`)
- Shared types/interfaces in `packages/types/`
- SDK logic in `packages/sdk/`
- UI components in `packages/ui/`

## Examples
- Zustand store: `apps/mobile/src/state/useBettingStore.ts`
- Anchor contract: `programs/anchor/programs/betting/`
- Frame generation: `apps/mobile/src/components/Frame/`
- AI picks: `apps/mobile/src/components/VantaPicks/`

---
For unclear workflows or missing conventions, consult `assets/blueprint-md.md` and `todo.md` for project direction.
