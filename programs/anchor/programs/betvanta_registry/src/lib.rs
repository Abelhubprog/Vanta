use anchor_lang::prelude::*;

#[program]
pub mod betvanta_registry {
    use super::*;

    pub fn initialize_platform(
        ctx: Context<InitializePlatform>,
        params: PlatformParams,
    ) -> Result<()> {
        let platform = &mut ctx.accounts.platform;
        platform.fee_bps = params.fee_bps;
        platform.treasury = params.treasury;
        platform.settle_sla = params.settle_sla;
        platform.cashout_sla = params.cashout_sla;
        platform.allowed_mints = params.allowed_mints;
        platform.vanta_mint = params.vanta_mint;
        platform.authorities = params.authorities;
        platform.paused = false;
        Ok(())
    }

    pub fn update_platform(ctx: Context<UpdatePlatform>, params: PlatformParams) -> Result<()> {
        let platform = &mut ctx.accounts.platform;
        require!(
            ctx.accounts.admin.key() == platform.authorities.admin,
            CustomError::Unauthorized
        );
        platform.fee_bps = params.fee_bps;
        platform.settle_sla = params.settle_sla;
        platform.cashout_sla = params.cashout_sla;
        platform.paused = params.paused;
        Ok(())
    }

    pub fn register_user(ctx: Context<RegisterUser>, role: u8) -> Result<()> {
        let user = &mut ctx.accounts.user_profile;
        user.wallet = ctx.accounts.wallet.key();
        user.role = role;
        user.reputation = 0;
        user.verified = false;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializePlatform<'info> {
    #[account(init, payer = admin, space = 8 + Platform::LEN)]
    pub platform: Account<'info, Platform>,
    #[account(mut)]
    pub admin: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdatePlatform<'info> {
    #[account(mut)]
    pub platform: Account<'info, Platform>,
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
pub struct RegisterUser<'info> {
    #[account(init, payer = wallet, space = 8 + UserProfile::LEN)]
    pub user_profile: Account<'info, UserProfile>,
    #[account(mut)]
    pub wallet: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[account]
pub struct Platform {
    pub fee_bps: u16,
    pub treasury: Pubkey,
    pub settle_sla: u32,
    pub cashout_sla: u32,
    pub allowed_mints: Vec<Pubkey>,
    pub vanta_mint: Pubkey,
    pub authorities: Authorities,
    pub paused: bool,
}

impl Platform {
    pub const LEN: usize = 2 + 32 + 4 + 4 + (4 + 32 * 5) + 32 + Authorities::LEN + 1;
}

#[account]
pub struct UserProfile {
    pub wallet: Pubkey,
    pub role: u8, // 0: bettor, 1: tipster, 2: executor, 3: admin
    pub reputation: u32,
    pub verified: bool,
}

impl UserProfile {
    pub const LEN: usize = 32 + 1 + 4 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Default)]
pub struct PlatformParams {
    pub fee_bps: u16,
    pub treasury: Pubkey,
    pub settle_sla: u32,
    pub cashout_sla: u32,
    pub allowed_mints: Vec<Pubkey>,
    pub vanta_mint: Pubkey,
    pub authorities: Authorities,
    pub paused: bool,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Default)]
pub struct Authorities {
    pub admin: Pubkey,
    pub emergency: Pubkey,
    pub governance: Pubkey,
    pub insurance: Pubkey,
    pub treasury: Pubkey,
}

impl Authorities {
    pub const LEN: usize = 32 * 5;
}

#[error_code]
pub enum CustomError {
    #[msg("Unauthorized action")]
    Unauthorized,
}
