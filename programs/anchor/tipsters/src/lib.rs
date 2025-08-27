
use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Mint, Transfer};
use anchor_spl::associated_token::AssociatedToken;

declare_id!("Tip111111111111111111111111111111111111111");

#[program]
pub mod tipsters {
    use super::*;

    pub fn init_tipster(ctx: Context<InitTipster>, exposure_bps: u16) -> Result<()> {
        let t = &mut ctx.accounts.tipster;
        t.owner = ctx.accounts.authority.key();
        t.exposure_bps = exposure_bps;
        t.used_exposure_usd = 0;
        t.bond_vanta = 0;
        t.bump = *ctx.bumps.get("tipster").unwrap();
        Ok(())
    }

    pub fn bond_deposit(ctx: Context<BondDeposit>, amount: u64) -> Result<()> {
        require!(amount > 0, TipError::InvalidAmount);
        let t = &mut ctx.accounts.tipster;
        require!(t.owner == ctx.accounts.authority.key(), TipError::NotAuthorized);
        let cpi = Transfer {
            from: ctx.accounts.user_vanta.to_account_info(),
            to: ctx.accounts.bond_vault.to_account_info(),
            authority: ctx.accounts.authority.to_account_info(),
        };
        token::transfer(CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi), amount)?;
        t.bond_vanta = t.bond_vanta.checked_add(amount).ok_or(TipError::Overflow)?;
        Ok(())
    }

    pub fn bond_withdraw(ctx: Context<BondWithdraw>, amount: u64) -> Result<()> {
        require!(amount > 0, TipError::InvalidAmount);
        let t = &mut ctx.accounts.tipster;
        require!(t.owner == ctx.accounts.authority.key(), TipError::NotAuthorized);
        require!(t.used_exposure_usd == 0, TipError::ExposureActive);
        require!(t.bond_vanta >= amount, TipError::InsufficientBond);

        let seeds: &[&[u8]] = &[b"tipster", t.owner.as_ref(), &[t.bump]];
        let signer = &[seeds];
        let cpi = Transfer {
            from: ctx.accounts.bond_vault.to_account_info(),
            to: ctx.accounts.user_vanta.to_account_info(),
            authority: ctx.accounts.tipster.to_account_info(),
        };
        token::transfer(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), cpi, signer), amount)?;
        t.bond_vanta = t.bond_vanta.checked_sub(amount).ok_or(TipError::Overflow)?;
        Ok(())
    }

    pub fn post_pick(ctx: Context<PostPick>, odds_bps: u64, kickoff_ts: i64, market_hash: [u8;32], nonce: u64) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(kickoff_ts > now, TipError::KickoffPassed);
        let p = &mut ctx.accounts.pick;
        p.tipster = ctx.accounts.tipster.key();
        p.odds_bps = odds_bps;
        p.kickoff_ts = kickoff_ts;
        p.market_hash = market_hash;
        p.bump = *ctx.bumps.get("pick").unwrap();
        Ok(())
    }
}

#[account]
pub struct TipsterProfile {
    pub owner: Pubkey,
    pub exposure_bps: u16,
    pub used_exposure_usd: u64,
    pub bond_vanta: u64,
    pub bump: u8,
}

#[account]
pub struct Pick {
    pub tipster: Pubkey,
    pub odds_bps: u64,
    pub kickoff_ts: i64,
    pub market_hash: [u8;32],
    pub bump: u8,
}

#[derive(Accounts)]
pub struct InitTipster<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        init,
        payer = authority,
        seeds = [b"tipster", authority.key().as_ref()],
        bump,
        space = 8 + 32 + 2 + 8 + 8 + 1
    )]
    pub tipster: Account<'info, TipsterProfile>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct BondDeposit<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(mut, seeds = [b"tipster", authority.key().as_ref()], bump)]
    pub tipster: Account<'info, TipsterProfile>,

    pub vanta_mint: Account<'info, Mint>,

    #[account(
        init_if_needed,
        payer = authority,
        associated_token::mint = vanta_mint,
        associated_token::authority = tipster
    )]
    pub bond_vault: Account<'info, TokenAccount>,

    #[account(mut)]
    pub user_vanta: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct BondWithdraw<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(mut, seeds = [b"tipster", authority.key().as_ref()], bump)]
    pub tipster: Account<'info, TipsterProfile>,

    pub vanta_mint: Account<'info, Mint>,

    #[account(mut,
      associated_token::mint = vanta_mint,
      associated_token::authority = tipster
    )]
    pub bond_vault: Account<'info, TokenAccount>,

    #[account(mut)]
    pub user_vanta: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
#[instruction(odds_bps: u64, kickoff_ts: i64, market_hash: [u8;32], nonce: u64)]
pub struct PostPick<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(mut, seeds = [b"tipster", authority.key().as_ref()], bump)]
    pub tipster: Account<'info, TipsterProfile>,

    #[account(
        init,
        payer = authority,
        seeds = [b"pick", tipster.key().as_ref(), &nonce.to_le_bytes()],
        bump,
        space = 8 + 32 + 8 + 8 + 32 + 1
    )]
    pub pick: Account<'info, Pick>,

    pub system_program: Program<'info, System>,
}

#[error_code]
pub enum TipError {
    #[msg("Kickoff already passed")] KickoffPassed,
    #[msg("Invalid amount")] InvalidAmount,
    #[msg("Not authorized")] NotAuthorized,
    #[msg("Exposure is active, cannot withdraw bond")] ExposureActive,
    #[msg("Insufficient bond balance")] InsufficientBond,
    #[msg("Overflow")] Overflow,
}
