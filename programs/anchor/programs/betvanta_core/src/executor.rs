use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, TransferChecked};

#[program]
pub mod executor_module {
    use super::*;

    pub fn stake_collateral(ctx: Context<StakeCollateral>, usdc_amount: u64, vanta_amount: u64, sol_amount: u64) -> Result<()> {
        let executor = &mut ctx.accounts.executor;
        require!(usdc_amount > 0, ExecutorError::InvalidAmount);
        require!(vanta_amount > 0, ExecutorError::InvalidAmount);
        require!(sol_amount > 0, ExecutorError::InvalidAmount);
        executor.bump = *ctx.bumps.get("executor").unwrap();
        executor.authority = ctx.accounts.authority.key();
        executor.usdc_staked = usdc_amount;
        executor.vanta_staked = vanta_amount;
        executor.sol_staked = sol_amount;
        executor.status = ExecutorStatus::Active as u8;
        Ok(())
    }

    pub fn withdraw_collateral(ctx: Context<WithdrawCollateral>) -> Result<()> {
        let executor = &mut ctx.accounts.executor;
        require!(executor.status == ExecutorStatus::Active as u8, ExecutorError::InvalidStatus);
        executor.status = ExecutorStatus::Inactive as u8;
        // Transfer logic for USDC, VANTA, SOL back to executor
        Ok(())
    }
}

#[derive(Accounts)]
pub struct StakeCollateral<'info> {
    #[account(
        init,
        payer = authority,
        seeds = [b"executor", authority.key().as_ref()],
        bump,
        space = 8 + Executor::LEN
    )]
    pub executor: Account<'info, Executor>;
    #[account(mut)]
    pub authority: Signer<'info>;
    pub system_program: Program<'info, System>;
}

#[derive(Accounts)]
pub struct WithdrawCollateral<'info> {
    #[account(mut, seeds = [b"executor", authority.key().as_ref()], bump = executor.bump)]
    pub executor: Account<'info, Executor>;
    #[account(mut)]
    pub authority: Signer<'info>;
}

#[account]
pub struct Executor {
    pub bump: u8,
    pub authority: Pubkey,
    pub usdc_staked: u64,
    pub vanta_staked: u64,
    pub sol_staked: u64,
    pub status: u8,
}
impl Executor { pub const LEN: usize = 1 + 32 + 8 + 8 + 8 + 1; }

#[repr(u8)]
pub enum ExecutorStatus { Inactive = 0, Active = 1 }

#[error_code]
pub enum ExecutorError {
    #[msg("Invalid collateral amount")] InvalidAmount,
    #[msg("Invalid status for operation")] InvalidStatus,
}
