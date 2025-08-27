use anchor_lang::prelude::*;

#[program]
pub mod betvanta_tipsters {
    use super::*;

    pub fn register_tipster(ctx: Context<RegisterTipster>, stake_vanta: u64) -> Result<()> {
        let tipster = &mut ctx.accounts.tipster_profile;
        require!(stake_vanta > 0, CustomError::InsufficientStake);
        tipster.wallet = ctx.accounts.wallet.key();
        tipster.staked_vanta = stake_vanta;
        tipster.max_slip_limit = stake_vanta / 20; // 20% rule
        tipster.active = true;
        tipster.performance = Default::default();
        Ok(())
    }

    pub fn stake_vanta(ctx: Context<StakeVanta>, amount: u64) -> Result<()> {
        let tipster = &mut ctx.accounts.tipster_profile;
        tipster.staked_vanta += amount;
        tipster.max_slip_limit = tipster.staked_vanta / 20;
        Ok(())
    }

    pub fn unstake_vanta(ctx: Context<UnstakeVanta>, amount: u64) -> Result<()> {
        let tipster = &mut ctx.accounts.tipster_profile;
        require!(
            tipster.staked_vanta >= amount,
            CustomError::InsufficientStake
        );
        tipster.staked_vanta -= amount;
        tipster.max_slip_limit = tipster.staked_vanta / 20;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct RegisterTipster<'info> {
    #[account(init, payer = wallet, space = 8 + TipsterProfile::LEN)]
    pub tipster_profile: Account<'info, TipsterProfile>,
    #[account(mut)]
    pub wallet: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct StakeVanta<'info> {
    #[account(mut)]
    pub tipster_profile: Account<'info, TipsterProfile>,
    #[account(mut)]
    pub wallet: Signer<'info>,
}

#[derive(Accounts)]
pub struct UnstakeVanta<'info> {
    #[account(mut)]
    pub tipster_profile: Account<'info, TipsterProfile>,
    #[account(mut)]
    pub wallet: Signer<'info>,
}

#[account]
pub struct TipsterProfile {
    pub wallet: Pubkey,
    pub staked_vanta: u64,
    pub max_slip_limit: u64,
    pub active: bool,
    pub performance: Performance,
}

impl TipsterProfile {
    pub const LEN: usize = 32 + 8 + 8 + 1 + Performance::LEN;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Default)]
pub struct Performance {
    pub total_picks: u32,
    pub won: u32,
    pub lost: u32,
    pub roi_bps: i32,
}

impl Performance {
    pub const LEN: usize = 4 + 4 + 4 + 4;
}

#[error_code]
pub enum CustomError {
    #[msg("Insufficient VANTA stake")]
    InsufficientStake,
}
