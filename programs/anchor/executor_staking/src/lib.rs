
use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Mint, Transfer};
use anchor_spl::associated_token::AssociatedToken;

declare_id!("ExSt11111111111111111111111111111111111111");

#[program]
pub mod executor_staking {
    use super::*;

    pub fn register(ctx: Context<Register>) -> Result<()> {
        let p = &mut ctx.accounts.profile;
        p.owner = ctx.accounts.executor.key();
        p.usdc = 0;
        p.vanta = 0;
        p.sol_lamports = 0;
        p.violations = 0;
        p.blocked = false;
        p.bump = *ctx.bumps.get("profile").unwrap();
        Ok(())
    }

    pub fn deposit_usdc(ctx: Context<DepositUsdc>, amount: u64) -> Result<()> {
        require!(amount > 0, ExError::InvalidAmount);
        let p = &mut ctx.accounts.profile;
        let cpi = Transfer {
            from: ctx.accounts.user_usdc.to_account_info(),
            to: ctx.accounts.vault_usdc.to_account_info(),
            authority: ctx.accounts.executor.to_account_info(),
        };
        token::transfer(CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi), amount)?;
        p.usdc = p.usdc.checked_add(amount).ok_or(ExError::Overflow)?;
        Ok(())
    }

    pub fn withdraw_usdc(ctx: Context<WithdrawUsdc>, amount: u64) -> Result<()> {
        require!(amount > 0, ExError::InvalidAmount);
        let p = &mut ctx.accounts.profile;
        require!(!p.blocked, ExError::Blocked);
        require!(p.usdc >= amount, ExError::Insufficient);
        let seeds: &[&[u8]] = &[b"executor", p.owner.as_ref(), &[p.bump]];
        let signer = &[seeds];
        let cpi = Transfer {
            from: ctx.accounts.vault_usdc.to_account_info(),
            to: ctx.accounts.user_usdc.to_account_info(),
            authority: ctx.accounts.profile.to_account_info(),
        };
        token::transfer(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), cpi, signer), amount)?;
        p.usdc = p.usdc.checked_sub(amount).ok_or(ExError::Overflow)?;
        Ok(())
    }

    pub fn slash(ctx: Context<Slash>, amount: u64) -> Result<()> {
        require!(amount > 0, ExError::InvalidAmount);
        let p = &mut ctx.accounts.profile;
        require!(p.usdc >= amount, ExError::Insufficient);
        let seeds: &[&[u8]] = &[b"executor", p.owner.as_ref(), &[p.bump]];
        let signer = &[seeds];
        let cpi = Transfer {
            from: ctx.accounts.vault_usdc.to_account_info(),
            to: ctx.accounts.insurance_vault.to_account_info(),
            authority: ctx.accounts.profile.to_account_info(),
        };
        token::transfer(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), cpi, signer), amount)?;
        p.usdc = p.usdc.checked_sub(amount).ok_or(ExError::Overflow)?;
        p.violations = p.violations.saturating_add(1);
        Ok(())
    }

    pub fn block(ctx: Context<Block>, _until_ts: i64) -> Result<()> {
        let p = &mut ctx.accounts.profile;
        p.blocked = true;
        Ok(())
    }
}

#[account]
pub struct ExecutorProfile {
    pub owner: Pubkey,
    pub usdc: u64,
    pub vanta: u64,
    pub sol_lamports: u64,
    pub violations: u32,
    pub blocked: bool,
    pub bump: u8,
}

#[derive(Accounts)]
pub struct Register<'info> {
    #[account(mut)]
    pub executor: Signer<'info>,
    #[account(
        init,
        payer = executor,
        seeds = [b"executor", executor.key().as_ref()],
        bump,
        space = 8 + 32 + 8 + 8 + 8 + 4 + 1 + 1
    )]
    pub profile: Account<'info, ExecutorProfile>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct DepositUsdc<'info> {
    #[account(mut)]
    pub executor: Signer<'info>,
    #[account(mut, seeds = [b"executor", executor.key().as_ref()], bump)]
    pub profile: Account<'info, ExecutorProfile>,

    pub usdc_mint: Account<'info, Mint>,

    #[account(
        init_if_needed,
        payer = executor,
        associated_token::mint = usdc_mint,
        associated_token::authority = profile
    )]
    pub vault_usdc: Account<'info, TokenAccount>,

    #[account(mut)]
    pub user_usdc: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct WithdrawUsdc<'info> {
    #[account(mut)]
    pub executor: Signer<'info>,
    #[account(mut, seeds = [b"executor", executor.key().as_ref()], bump)]
    pub profile: Account<'info, ExecutorProfile>,

    pub usdc_mint: Account<'info, Mint>,

    #[account(mut,
      associated_token::mint = usdc_mint,
      associated_token::authority = profile
    )]
    pub vault_usdc: Account<'info, TokenAccount>,

    #[account(mut)]
    pub user_usdc: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct Slash<'info> {
    pub admin: Signer<'info>,

    #[account(mut)]
    pub profile: Account<'info, ExecutorProfile>,

    pub usdc_mint: Account<'info, Mint>,

    #[account(mut,
      associated_token::mint = usdc_mint,
      associated_token::authority = profile
    )]
    pub vault_usdc: Account<'info, TokenAccount>,

    #[account(mut)]
    pub insurance_vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct Block<'info> {
    pub admin: Signer<'info>,
    #[account(mut)]
    pub profile: Account<'info, ExecutorProfile>,
}

#[error_code]
pub enum ExError {
    #[msg("Invalid amount")] InvalidAmount,
    #[msg("Overflow")] Overflow,
    #[msg("Insufficient balance")] Insufficient,
    #[msg("Executor is blocked")] Blocked,
}
