implemented the requested advanced code changes across the BetVanta codebase. Key enhancements include:

Stake-gated access module (Anchor) – Added a new access program (programs/anchor/access) that lets users stake USDC into a program‑owned vault to gain gated access to VantaPicks. It supports grant_access and revoke_access instructions and records stake, timestamp, and tier on the AccessAccount PDA.

Anchor workspace updates – Updated Anchor.toml and Cargo.toml to register the new access program and its program ID (Accs111…). Added all necessary code to derive the PDA and build the grant transaction.

Access routes for the API – Created a new Cloudflare Worker route (/access) that provides:

POST /access/grant: returns a serialized transaction to stake USDC via the grant_access instruction.

GET /access/me: returns the caller’s staking status (stake amount, timestamp, tier).
These endpoints rely on a new environment variable ACCESS_PROGRAM_ID, with an optional MIN_VANTA_STAKE_USDC threshold.

Admin VantaPicks management – Added an admin‑only route (/vanta-picks/create) that allows administrators to insert curated picks into the vanta_picks table. This route checks the caller’s roles or ADMIN_PUBKEY before inserting.

Gated VantaPicks endpoint – Updated the /vanta-picks/active endpoint to enforce access staking. It now:

Requires authentication.

Checks the caller’s stake in the access program; if the amount is below MIN_VANTA_STAKE_USDC, returns a 403.

Queries the vanta_picks table (instead of the old picks table) and returns structured pick records.

Updated services and environment types – Extended the workers Env type to include ACCESS_PROGRAM_ID and MIN_VANTA_STAKE_USDC. Added utility functions in services/anchor.ts to derive the access PDA and build the grant instruction.

Mobile API & UI updates – Updated the mobile API (src/api/picks.ts) to return detailed VantaPickRecord objects. Adjusted the PicksList component to consume these new objects, computing human‑friendly labels from match_data and displaying them via PickChip. The picks list now gracefully handles the new response shape and will allow further enhancements like showing sport type, market type or odds.

Routing additions – Mounted the new routes (access, admin.vanta-picks) in apps/workers/src/index.ts.

With these changes, Bettors can now stake USDC to gain access to curated picks, administrators can manage picks via a secure API, and the mobile app consumes richer pick data. This lays the foundation for production‑ready gated features, improved backend administration, and a more robust on‑chain architecture aligned with the project blueprint.

continued the development work by implementing several new features and completing incomplete areas of the BetVanta codebase:

Bet Settlement API

Completed /bets/resolve Cloudflare Worker route to handle bet settlements.

It now validates inputs, fetches and decodes the on-chain BetSlip to find the bettor, maps human-readable outcomes to enum indices, and builds a proper settle_bet instruction using the existing ixSettleBet builder.

Returns a serialized base64 transaction ready for the client to sign.

Team (Tipster) Management Routes

Added a new admin.team.ts route file that exposes:

POST /admin/team/create – allows admins to create new team/tipster profiles (id, wallet address, name, etc.).

DELETE /admin/team/:id – allows admins to delete a tipster by ID.

These routes require admin authentication and perform inserts/deletes on the team_members table.

Available Bets Endpoint

Added /bets/available for executors to fetch pending bet requests.

Supports optional query parameters minStake and limit for filtering.

Ensures only users with the executor role can access it.

User Profile Endpoint

Implemented GET /users/profile route to return or create (if absent) a user’s profile from the users table.

Decodes the role mask bitmask into a list of roles (bettor, executor, team, admin) for frontend use.

Mobile API Enhancements

Expanded client.ts with acceptBet, resolveBet, and fetchAvailableBets functions to interact with the new routes.

Updated bets.ts in the mobile API to delegate acceptBet and resolveBet to these new transaction-building functions and supply default fees.

Route Registration

Updated index.ts to mount the new routes (admin.team, bets.available, and users.profile).

These changes deliver critical missing functionality—bet settlement, tipster management, executor queue access, and user profile retrieval—while respecting the existing architecture and coding standards. Be sure to set the required environment variables (PLATFORM_TREASURY_USDC, TIPSTER_TREASURY_USDC, EXECUTOR_TREASURY_USDC) before deploying.

continued implementing additional features to align BetVanta with the detailed blueprint and development plan:

Bet Settlement Route – Completed the previously unfinished /bets/resolve endpoint. This route now:

Validates input with zod.

Fetches and decodes the on‑chain BetSlip to determine the bettor.

Maps human‑readable outcomes to the program’s numeric enum.

Assembles a settle_bet instruction via ixSettleBet.

Returns a base64‑encoded, ready‑to‑sign transaction.

Team (Tipster) Management – Added a new admin route (/admin/team/create & /admin/team/:id) to create and delete tipster profiles in the team_members table. These endpoints enforce admin‑only access and capture metadata like name, wallet, badge and who created the profile.

Executor Queue – Added /bets/available to list pending bet requests for executors. It supports query parameters (minStake and limit) and restricts access to users with the executor role.

User Profile Endpoint – Added GET /users/profile which retrieves (or creates if missing) a user’s record in the D1 database. It also decodes the role bitmask into an array of role names, making it easier for the frontend to manage user permissions.

Updated Mobile API – Extended client.ts and bets.ts in the mobile app to support:

Accepting a bet via a transaction.

Resolving a bet with customizable fee splits and payout.

Fetching available bets.

Default “accept” and “resolve” functions now use these new transaction builders.

Route Registration – Registered the new routes (admin.team, bets.available, users.profile) in apps/workers/src/index.ts so they’re served by the Cloudflare Worker.

These additions provide robust administrative controls, empower executors to see available bet requests, and ensure bettors’ and tipsters’ data flows correctly throughout the platform.