
use anchor_lang::prelude::*;

declare_id!("Reg111111111111111111111111111111111111111");

#[program]
pub mod registry {
    use super::*;

    pub fn initialize_platform(
        ctx: Context<InitializePlatform>,
        settle_sla_secs: i64,
        cashout_sla_secs: i64,
        platform_fee_bps: u16,
        tipster_fee_bps: u16,
        executor_fee_bps: u16,
    ) -> Result<()> {
        require!(platform_fee_bps as u32 + tipster_fee_bps as u32 + executor_fee_bps as u32 <= 5000, RegError::FeeTooHigh);

        let p = &mut ctx.accounts.platform;
        p.admin = ctx.accounts.admin.key();
        p.usdc_mint = ctx.accounts.usdc_mint.key();
        p.vanta_mint = ctx.accounts.vanta_mint.key();
        p.platform_treasury_usdc = ctx.accounts.platform_treasury_usdc.key();
        p.tipster_treasury_usdc = ctx.accounts.tipster_treasury_usdc.key();
        p.executor_treasury_usdc = ctx.accounts.executor_treasury_usdc.key();
        p.settle_sla_secs = settle_sla_secs;
        p.cashout_sla_secs = cashout_sla_secs;
        p.platform_fee_bps = platform_fee_bps;
        p.tipster_fee_bps = tipster_fee_bps;
        p.executor_fee_bps = executor_fee_bps;
        p.pause_flags = 0;
        p.alpha_vanta_bps = 0;
        p.beta_sol_bps = 0;
        p.min_tipster_bond_bps = 2000;
        p.bump = *ctx.bumps.get("platform").unwrap();
        emit!(PlatformUpdated { what: 0 });
        Ok(())
    }

    pub fn update_params(ctx: Context<UpdateParams>, settle_sla_secs: i64, cashout_sla_secs: i64) -> Result<()> {
        require!(ctx.accounts.admin.key() == ctx.accounts.platform.admin, RegError::NotAuthorized);
        let p = &mut ctx.accounts.platform;
        p.settle_sla_secs = settle_sla_secs;
        p.cashout_sla_secs = cashout_sla_secs;
        emit!(PlatformUpdated { what: 1 });
        Ok(())
    }

    pub fn set_fee_splits(ctx: Context<AdminOnly>, platform_fee_bps: u16, tipster_fee_bps: u16, executor_fee_bps: u16) -> Result<()> {
        let p = &mut ctx.accounts.platform;
        require!(ctx.accounts.admin.key() == p.admin, RegError::NotAuthorized);
        require!(platform_fee_bps as u32 + tipster_fee_bps as u32 + executor_fee_bps as u32 <= 5000, RegError::FeeTooHigh);
        p.platform_fee_bps = platform_fee_bps;
        p.tipster_fee_bps = tipster_fee_bps;
        p.executor_fee_bps = executor_fee_bps;
        emit!(PlatformUpdated { what: 2 });
        Ok(())
    }

    pub fn set_pause(ctx: Context<AdminOnly>, flags: u8) -> Result<()> {
        let p = &mut ctx.accounts.platform;
        require!(ctx.accounts.admin.key() == p.admin, RegError::NotAuthorized);
        p.pause_flags = flags;
        emit!(PlatformUpdated { what: 3 });
        Ok(())
    }

    pub fn set_weights(ctx: Context<AdminOnly>, alpha_vanta_bps: u16, beta_sol_bps: u16) -> Result<()> {
        let p = &mut ctx.accounts.platform;
        require!(ctx.accounts.admin.key() == p.admin, RegError::NotAuthorized);
        p.alpha_vanta_bps = alpha_vanta_bps;
        p.beta_sol_bps = beta_sol_bps;
        emit!(PlatformUpdated { what: 4 });
        Ok(())
    }

    pub fn set_min_tipster_bond(ctx: Context<AdminOnly>, min_bps: u16) -> Result<()> {
        let p = &mut ctx.accounts.platform;
        require!(ctx.accounts.admin.key() == p.admin, RegError::NotAuthorized);
        p.min_tipster_bond_bps = min_bps;
        emit!(PlatformUpdated { what: 5 });
        Ok(())
    }
}

#[account]
pub struct Platform {
    pub admin: Pubkey,
    pub usdc_mint: Pubkey,
    pub vanta_mint: Pubkey,
    pub platform_treasury_usdc: Pubkey,
    pub tipster_treasury_usdc: Pubkey,
    pub executor_treasury_usdc: Pubkey,
    pub settle_sla_secs: i64,
    pub cashout_sla_secs: i64,
    pub platform_fee_bps: u16,
    pub tipster_fee_bps: u16,
    pub executor_fee_bps: u16,
    pub pause_flags: u8,
    pub alpha_vanta_bps: u16,
    pub beta_sol_bps: u16,
    pub min_tipster_bond_bps: u16,
    pub bump: u8,
}

#[derive(Accounts)]
pub struct InitializePlatform<'info> {
    pub admin: Signer<'info>,
    #[account(
        init,
        payer = admin,
        seeds = [b"platform"],
        bump,
        space = 8 + 32 + 32 + 32 + 32 + 32 + 32 + 8 + 8 + 2 + 2 + 2 + 1 + 2 + 2 + 2 + 1
    )]
    pub platform: Account<'info, Platform>,
    /// CHECK: configured once
    pub usdc_mint: UncheckedAccount<'info>,
    /// CHECK:
    pub vanta_mint: UncheckedAccount<'info>,
    /// CHECK:
    pub platform_treasury_usdc: UncheckedAccount<'info>,
    /// CHECK:
    pub tipster_treasury_usdc: UncheckedAccount<'info>,
    /// CHECK:
    pub executor_treasury_usdc: UncheckedAccount<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdateParams<'info> {
    pub admin: Signer<'info>,
    #[account(mut, seeds = [b"platform"], bump = platform.bump)]
    pub platform: Account<'info, Platform>,
}

#[derive(Accounts)]
pub struct AdminOnly<'info> {
    pub admin: Signer<'info>,
    #[account(mut, seeds = [b"platform"], bump = platform.bump)]
    pub platform: Account<'info, Platform>,
}

#[event]
pub struct PlatformUpdated { pub what: u8 }

#[error_code]
pub enum RegError { #[msg("Not authorized")] NotAuthorized, #[msg("Fee bps too high")] FeeTooHigh }
