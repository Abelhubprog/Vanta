
# BetVanta

BetVanta is a decentralized betting platform built on Solana, featuring AI-powered picks, peer-to-peer bet execution, and a mobile-first frontend. The project is designed for production scalability, security, and maintainability.

---

## Table of Contents
- [Features](#features)
- [Architecture](#architecture)
- [Setup & Installation](#setup--installation)
- [Usage](#usage)
- [Development](#development)
- [Testing](#testing)
- [Contributing](#contributing)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Features
- **Solana Smart Contracts**: Anchor-based, modular contracts for bets, payouts, governance, staking, and AI picks.
- **Mobile App**: Expo React Native, shadcn/ui, Zustand, Dynamic.xyz for wallet/auth.
- **Backend**: Cloudflare Workers, D1 (DB), R2 (storage), Durable Objects (WebSockets).
- **Pick Listing**: Picks are listed by admins and tipsters. Bettors select picks from known matches and can request executors to place bets externally.
- **AI/ML Integration**: Firecrawl is used for match intelligence only (not for pick generation). Model Context Protocol agents support analytics.
- **Edge-first**: Real-time, scalable, and secure architecture.

## Architecture
```
apps/
	mobile/        # Expo React Native app
workers/         # Cloudflare Workers backend
packages/        # Shared SDK, types, UI
programs/anchor/ # Solana smart contracts
db/              # Database schema and seeds
assets/          # Blueprints, context, design docs
```

See [assets/blueprint-md.md](assets/blueprint-md.md) for a full technical blueprint.

## Setup & Installation
1. **Clone the repo:**
	 ```sh
	 git clone https://github.com/your-org/betvanta.git
	 cd betvanta
	 ```
2. **Install dependencies:**
	 ```sh
	 pnpm install
	 ```
3. **Start mobile app:**
	 ```sh
	 cd apps/mobile
	 expo start
	 ```
4. **Build smart contracts:**
	 ```sh
	 cd programs/anchor
	 anchor build
	 ```
5. **Deploy backend:**
	 ```sh
	 cd workers
	 npx wrangler deploy
	 ```

## Usage
- **Mobile App:**
	- Scan QR or run on device/emulator via Expo Dev Client.
	- Authenticate with Dynamic.xyz wallet.
	- View picks listed by admins and tipsters.
	- Select picks from known matches and request executors to place bets externally.
	- Manage profile and bet history.
- **Backend:**
	- API endpoints for bets, picks, frames, admin/team.
	- Real-time updates via Durable Objects.
- **Smart Contracts:**
	- On-chain bet creation, acceptance, resolution, escrow.

## Development
- **Lint/Format:**
	- Run `pnpm lint` and `pnpm format` for code quality.
- **State Management:**
	- Zustand stores in `apps/mobile/src/state/`
- **Authentication:**
	- Dynamic.xyz integration in `apps/mobile/src/auth/`
- **AI Picks:**
	- VantaPicks logic in `apps/mobile/src/components/VantaPicks/` and backend agents
- **Frame Generation:**
	- Visual receipts in `apps/mobile/src/components/Frame/`

## Testing
- **Mobile:**
	- Jest/React Testing Library for unit/integration tests.
- **Backend:**
	- Run `pnpm test` in `workers/` for API tests.
- **Smart Contracts:**
	- Run `anchor test` in `programs/anchor/`

## Contributing
1. Fork the repo and create a feature branch.
2. Follow code style and commit conventions.
3. Submit a pull request with a clear description.
4. See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Troubleshooting
- **Expo issues:**
	- Ensure you use Expo Dev Client (not Expo Go).
	- Clear cache: `expo start -c`
- **Solana/Anchor:**
	- Install Rust and Anchor CLI.
	- See [programs/anchor/README.md](programs/anchor/README.md) for contract details.
- **Cloudflare Workers:**
	- Install Wrangler CLI.
	- Check `wrangler.toml` for config.

## License
MIT License. See [LICENSE](LICENSE).
