## 2025-08-12

- Scaffolded `betvanta_tipsters` Anchor program:
	- TipsterProfile account for wallet, staked VANTA, max slip limit, active flag, performance.
	- Instructions: register_tipster, stake_vanta, unstake_vanta.
	- 20% staking rule enforced for exposure.
	- Custom error codes for stake validation.
# BetVanta Implementation Tracker

This file tracks all completed modules, features, and architectural decisions for the all-onchain BetVanta system.

---

## 2025-08-12

- Scaffolded `betvanta_registry` Anchor program:
	- Platform account for config, fees, authorities, SLAs, allowed mints, $VANTA mint.
	- UserProfile account for wallet, role, reputation, verification.
	- Instructions: initialize_platform, update_platform, register_user.
	- Custom error codes for authorization.
