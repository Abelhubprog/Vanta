use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

declare_id!("Bet1nG1111111111111111111111111111111111111");

#[program]
pub mod betting {
    use super::*;

    pub fn initialize_platform(ctx: Context<InitializePlatform>, platform_fee_bps: u16, usdc_mint: Pubkey) -> Result<()> {
        let p = &mut ctx.accounts.platform;
        p.bump = *ctx.bumps.get("platform").unwrap();
        p.authority = ctx.accounts.authority.key();
        p.platform_fee_bps = platform_fee_bps;
        p.usdc_mint = usdc_mint;
        Ok(())
    }

    pub fn create_bet_request(
        ctx: Context<CreateBetRequest>,
        stake_usdc: u64,
        _total_odds_bps: u64,
        expires_ts: i64,
        client_seed: Vec<u8>,
    ) -> Result<()> {
        require!(stake_usdc > 0, BetError::InvalidStake);
        require!(client_seed.len() >= 8 && client_seed.len() <= 32, BetError::BadSeed);
        let now = Clock::get()?.unix_timestamp;
        require!(expires_ts > now, BetError::Expired);

        // init bet
        let bet = &mut ctx.accounts.bet;
        bet.bump = *ctx.bumps.get("bet").unwrap();
        bet.bettor = ctx.accounts.bettor.key();
        bet.stake_usdc = stake_usdc;
        bet.accepted_by = None;
        bet.created_ts = now;
        bet.expires_ts = expires_ts;
        bet.client_seed = client_seed;

        // move stake to escrow ATA owned by bet PDA
        let cpi = Transfer {
            from: ctx.accounts.bettor_usdc_ata.to_account_info(),
            to: ctx.accounts.escrow_ata.to_account_info(),
            authority: ctx.accounts.bettor.to_account_info(),
        };
        token::transfer(CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi), stake_usdc)?;

        Ok(())
    }

    pub fn accept_bet_request(ctx: Context<AcceptBetRequest>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let bet = &mut ctx.accounts.bet;
        require!(bet.accepted_by.is_none(), BetError::AlreadyAccepted);
        require!(now < bet.expires_ts, BetError::Expired);
        bet.accepted_by = Some(ctx.accounts.executor.key());
        Ok(())
    }

    pub fn resolve_bet(ctx: Context<ResolveBet>, win: bool) -> Result<()> {
        let platform_fee_bps = ctx.accounts.platform.platform_fee_bps as u128;
        let stake = ctx.accounts.bet.stake_usdc as u128;

        if win {
            // bettor receives stake minus platform fee, platform receives fee
            let fee = (stake * platform_fee_bps) / 10_000u128;
            let to_bettor = stake.saturating_sub(fee) as u64;
            let fee_u = fee as u64;
            if to_bettor > 0 {
                let cpi = Transfer { from: ctx.accounts.escrow_ata.to_account_info(), to: ctx.accounts.bettor_usdc_ata.to_account_info(), authority: ctx.accounts.bet.to_account_info() };
                let seeds: &[&[u8]] = &[b"bet", ctx.accounts.bet.bettor.as_ref(), &ctx.accounts.bet.client_seed, &[ctx.accounts.bet.bump]];
                token::transfer(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), cpi, &[seeds]), to_bettor)?;
            }
            if fee_u > 0 {
                let cpi = Transfer { from: ctx.accounts.escrow_ata.to_account_info(), to: ctx.accounts.platform_fee_ata.to_account_info(), authority: ctx.accounts.bet.to_account_info() };
                let seeds: &[&[u8]] = &[b"bet", ctx.accounts.bet.bettor.as_ref(), &ctx.accounts.bet.client_seed, &[ctx.accounts.bet.bump]];
                token::transfer(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), cpi, &[seeds]), fee_u)?;
            }
        } else {
            // loss path: optionally pay to executor; for this test, do nothing
        }
        Ok(())
    }
}

#[account]
pub struct Platform {
    pub authority: Pubkey,
    pub usdc_mint: Pubkey,
    pub platform_fee_bps: u16,
    pub bump: u8,
}

#[account]
pub struct Bet {
    pub bettor: Pubkey,
    pub accepted_by: Option<Pubkey>,
    pub stake_usdc: u64,
    pub created_ts: i64,
    pub expires_ts: i64,
    pub client_seed: Vec<u8>,
    pub bump: u8,
}

#[derive(Accounts)]
pub struct InitializePlatform<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(init, payer = authority, seeds = [b"platform"], bump, space = 8 + 32 + 32 + 2 + 1)]
    pub platform: Account<'info, Platform>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(stake_usdc: u64, _total_odds_bps: u64, _expires_ts: i64, client_seed: Vec<u8>)]
pub struct CreateBetRequest<'info> {
    pub platform: Account<'info, Platform>,
    #[account(mut)]
    pub bettor: Signer<'info>,
    #[account(
        init,
        payer = bettor,
        seeds = [b"bet", bettor.key().as_ref(), &client_seed],
        bump,
        space = 8 + 32 + (1 + 32) + 8 + 8 + 8 + 4 + 32 + 1
    )]
    pub bet: Account<'info, Bet>,
    pub usdc_mint: Account<'info, Mint>,
    #[account(
        init_if_needed,
        payer = bettor,
        associated_token::mint = usdc_mint,
        associated_token::authority = bet
    )]
    pub escrow_ata: Account<'info, TokenAccount>,
    #[account(mut,
        associated_token::mint = usdc_mint,
        associated_token::authority = bettor
    )]
    pub bettor_usdc_ata: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct AcceptBetRequest<'info> {
    pub platform: Account<'info, Platform>,
    #[account(mut)]
    pub bet: Account<'info, Bet>,
    pub executor: Signer<'info>,
}

#[derive(Accounts)]
pub struct ResolveBet<'info> {
    pub platform: Account<'info, Platform>,
    #[account(mut,
        has_one = bettor @ BetError::NotAuthorized
    )]
    pub bet: Account<'info, Bet>,
    #[account(mut,
        associated_token::mint = usdc_mint,
        associated_token::authority = bet
    )]
    pub escrow_ata: Account<'info, TokenAccount>,
    #[account(mut,
        associated_token::mint = usdc_mint,
        associated_token::authority = bet.bettor
    )]
    pub bettor_usdc_ata: Account<'info, TokenAccount>,
    #[account(mut)]
    pub executor_usdc_ata: Account<'info, TokenAccount>,
    #[account(mut)]
    pub platform_fee_ata: Account<'info, TokenAccount>,
    pub usdc_mint: Account<'info, Mint>,
    pub token_program: Program<'info, Token>,
}

#[error_code]
pub enum BetError {
    #[msg("invalid stake")] InvalidStake,
    #[msg("expired")] Expired,
    #[msg("bad seed")] BadSeed,
    #[msg("already accepted")] AlreadyAccepted,
    #[msg("not authorized")] NotAuthorized,
}

