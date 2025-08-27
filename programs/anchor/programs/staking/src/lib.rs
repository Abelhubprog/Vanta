use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

declare_id!("StaK11111111111111111111111111111111111111");

#[program]
pub mod staking {
    use super::*;

    pub fn stake_collateral(ctx: Context<StakeCollateral>, amount: u64) -> Result<()> {
        require!(amount > 0, StkError::InvalidAmount);
        let cpi = Transfer { from: ctx.accounts.user_usdc.to_account_info(), to: ctx.accounts.vault_usdc.to_account_info(), authority: ctx.accounts.owner.to_account_info() };
        token::transfer(CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi), amount)?;
        let s = &mut ctx.accounts.stake;
        s.usdc = s.usdc.checked_add(amount).ok_or(StkError::Overflow)?;
        Ok(())
    }

    pub fn request_unstake(ctx: Context<RequestUnstake>, amount: u64) -> Result<()> {
        require!(amount > 0, StkError::InvalidAmount);
        let s = &mut ctx.accounts.stake;
        require!(s.usdc >= amount, StkError::Insufficient);
        s.pending_unstake = s.pending_unstake.checked_add(amount).ok_or(StkError::Overflow)?;
        s.unstake_after_ts = Clock::get()?.unix_timestamp + 60; // 60s min lock (configurable later)
        Ok(())
    }

    pub fn finalize_unstake(ctx: Context<FinalizeUnstake>) -> Result<()> {
        let s = &mut ctx.accounts.stake;
        require!(s.pending_unstake > 0, StkError::NothingToUnstake);
        require!(Clock::get()?.unix_timestamp >= s.unstake_after_ts, StkError::StillLocked);
        let amt = s.pending_unstake;
        s.pending_unstake = 0;
        s.usdc = s.usdc.checked_sub(amt).ok_or(StkError::Overflow)?;
        let seeds: &[&[u8]] = &[b"stake", s.owner.as_ref(), &[s.bump]];
        let signer = &[seeds];
        let cpi = Transfer { from: ctx.accounts.vault_usdc.to_account_info(), to: ctx.accounts.user_usdc.to_account_info(), authority: ctx.accounts.stake.to_account_info() };
        token::transfer(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), cpi, signer), amt)?;
        Ok(())
    }
}

#[account]
pub struct ExecutorStake {
    pub owner: Pubkey,
    pub usdc: u64,
    pub pending_unstake: u64,
    pub unstake_after_ts: i64,
    pub bump: u8,
}

#[derive(Accounts)]
pub struct StakeCollateral<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(init_if_needed, payer = owner, seeds = [b"stake", owner.key().as_ref()], bump, space = 8 + 32 + 8 + 8 + 8 + 1)]
    pub stake: Account<'info, ExecutorStake>,
    pub usdc_mint: Account<'info, Mint>,
    #[account(init_if_needed, payer = owner, associated_token::mint = usdc_mint, associated_token::authority = stake)]
    pub vault_usdc: Account<'info, TokenAccount>,
    #[account(mut, associated_token::mint = usdc_mint, associated_token::authority = owner)]
    pub user_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RequestUnstake<'info> {
    pub owner: Signer<'info>,
    #[account(mut, seeds = [b"stake", owner.key().as_ref()], bump)]
    pub stake: Account<'info, ExecutorStake>,
}

#[derive(Accounts)]
pub struct FinalizeUnstake<'info> {
    pub owner: Signer<'info>,
    #[account(mut, seeds = [b"stake", owner.key().as_ref()], bump)]
    pub stake: Account<'info, ExecutorStake>,
    pub usdc_mint: Account<'info, Mint>,
    #[account(mut, associated_token::mint = usdc_mint, associated_token::authority = stake)]
    pub vault_usdc: Account<'info, TokenAccount>,
    #[account(mut, associated_token::mint = usdc_mint, associated_token::authority = owner)]
    pub user_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[error_code]
pub enum StkError {
    #[msg("invalid amount")] InvalidAmount,
    #[msg("overflow")] Overflow,
    #[msg("insufficient stake")] Insufficient,
    #[msg("still locked")] StillLocked,
    #[msg("nothing to unstake")] NothingToUnstake,
}

