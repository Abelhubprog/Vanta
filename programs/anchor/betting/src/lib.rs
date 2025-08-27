
use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer, Mint, CloseAccount};
use anchor_spl::associated_token::AssociatedToken;

declare_id!("Bet111111111111111111111111111111111111111");

#[program]
pub mod betting {
    use super::*;

    pub fn create_bet(
        ctx: Context<CreateBet>,
        bet_id: u64,
        legs: Vec<Leg>,
        stake_usdc: u64,
        total_odds_bps: u64,
        expires_ts: i64,
    ) -> Result<()> {
        require!(legs.len() > 0 && legs.len() <= 3, BetError::InvalidLegs);
        require!(stake_usdc > 0, BetError::InvalidStake);
        require!(total_odds_bps >= 10000, BetError::InvalidOdds);
        let now = Clock::get()?.unix_timestamp;
        require!(expires_ts > now, BetError::ExpiredRequest);
        for leg in legs.iter() { require!(leg.kickoff_ts > now, BetError::KickoffPassed); }

        let bet = &mut ctx.accounts.bet;
        bet.bump = *ctx.bumps.get("bet").unwrap();
        bet.bettor = ctx.accounts.bettor.key();
        bet.accepted_by = None;
        bet.stake_usdc = stake_usdc;
        bet.total_odds_bps = total_odds_bps;
        bet.created_ts = now;
        bet.expires_ts = expires_ts;
        bet.state = BetState::Pending as u8;
        bet.legs = legs.clone();
        bet.placed_ts = None;
        bet.external_ref_hash = None;
        bet.proof_hash = None;

        let cpi_accounts = Transfer { from: ctx.accounts.bettor_usdc.to_account_info(), to: ctx.accounts.escrow_usdc.to_account_info(), authority: ctx.accounts.bettor.to_account_info() };
        token::transfer(CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts), stake_usdc)?;

        emit!(BetCreated { bet: bet.key(), bettor: bet.bettor, stake_usdc, ts: now });
        Ok(())
    }

    pub fn cancel_unaccepted(ctx: Context<CancelUnaccepted>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let bet = &mut ctx.accounts.bet;
        require!(bet.state == BetState::Pending as u8, BetError::WrongState);
        require!(now >= bet.expires_ts, BetError::NotExpired);

        let seeds: &[&[u8]] = &[b"bet", bet.bettor.as_ref(), &bet.id().to_le_bytes(), &[bet.bump]];
        let signer = &[seeds];
        let cpi_accounts = Transfer { from: ctx.accounts.escrow_usdc.to_account_info(), to: ctx.accounts.bettor_usdc.to_account_info(), authority: ctx.accounts.bet.to_account_info() };
        token::transfer(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), cpi_accounts, signer), bet.stake_usdc)?;

        let close = CloseAccount { account: ctx.accounts.escrow_usdc.to_account_info(), destination: ctx.accounts.bettor.to_account_info(), authority: ctx.accounts.bet.to_account_info() };
        token::close_account(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), close, signer))?;

        bet.state = BetState::Refunded as u8;
        emit!(BetRefunded { bet: bet.key(), ts: now });
        Ok(())
    }

    pub fn accept_bet(ctx: Context<AcceptBet>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let bet = &mut ctx.accounts.bet;
        require!(bet.state == BetState::Pending as u8, BetError::WrongState);
        require!(now < bet.expires_ts, BetError::ExpiredRequest);
        require!(bet.accepted_by.is_none(), BetError::AlreadyAccepted);
        bet.accepted_by = Some(ctx.accounts.executor.key());
        bet.state = BetState::Accepted as u8;
        emit!(BetAccepted { bet: bet.key(), executor: ctx.accounts.executor.key(), ts: now });
        Ok(())
    }

    pub fn confirm_external_placement(ctx: Context<ConfirmPlacement>, external_ref_hash: [u8;32], proof_hash: Option<[u8;32]>) -> Result<()> {
        let bet = &mut ctx.accounts.bet;
        require!(bet.state == BetState::Accepted as u8, BetError::WrongState);
        require!(bet.accepted_by == Some(ctx.accounts.executor.key()), BetError::NotAuthorized);
        bet.state = BetState::Placed as u8;
        bet.placed_ts = Some(Clock::get()?.unix_timestamp);
        bet.external_ref_hash = Some(external_ref_hash);
        bet.proof_hash = proof_hash;
        emit!(BetPlaced { bet: bet.key() });
        Ok(())
    }

    pub fn request_cashout(ctx: Context<CreateCashout>, nonce: u64, amount: u64, expires_ts: i64) -> Result<()> {
        require!(amount > 0, BetError::InvalidStake);
        let now = Clock::get()?.unix_timestamp;
        require!(expires_ts > now, BetError::NotExpired);
        let bet = &ctx.accounts.bet;
        require!(bet.state == BetState::Placed as u8, BetError::WrongState);
        // maker must be bettor
        require!(ctx.accounts.maker.key() == bet.bettor, BetError::NotAuthorized);

        let offer = &mut ctx.accounts.offer;
        offer.bump = *ctx.bumps.get("offer").unwrap();
        offer.bet = bet.key();
        offer.maker = ctx.accounts.maker.key();
        offer.amount = amount;
        offer.expires_ts = expires_ts;
        offer.status = CashoutStatus::Open as u8;
        emit!(CashoutOpened { offer: offer.key(), bet: bet.key(), amount, expires_ts });
        Ok(())
    }

    pub fn offer_cashout(ctx: Context<CreateCashout>, nonce: u64, amount: u64, expires_ts: i64) -> Result<()> {
        require!(amount > 0, BetError::InvalidStake);
        let now = Clock::get()?.unix_timestamp;
        require!(expires_ts > now, BetError::NotExpired);
        let bet = &ctx.accounts.bet;
        require!(bet.state == BetState::Placed as u8, BetError::WrongState);
        // maker must be executor
        require!(bet.accepted_by == Some(ctx.accounts.maker.key()), BetError::NotAuthorized);

        let offer = &mut ctx.accounts.offer;
        offer.bump = *ctx.bumps.get("offer").unwrap();
        offer.bet = bet.key();
        offer.maker = ctx.accounts.maker.key();
        offer.amount = amount;
        offer.expires_ts = expires_ts;
        offer.status = CashoutStatus::Open as u8;
        emit!(CashoutOpened { offer: offer.key(), bet: bet.key(), amount, expires_ts });
        Ok(())
    }

    pub fn accept_cashout(ctx: Context<AcceptCashout>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let offer = &mut ctx.accounts.offer;
        require!(offer.status == CashoutStatus::Open as u8, BetError::WrongState);
        require!(now <= offer.expires_ts, BetError::ExpiredRequest);

        let bet = &mut ctx.accounts.bet;
        require!(bet.state == BetState::Placed as u8, BetError::WrongState);

        // counterparty must be the *other* party
        let counterparty = ctx.accounts.counterparty.key();
        let is_bettor_maker = offer.maker == bet.bettor;
        if is_bettor_maker {
            // executor must accept
            require!(bet.accepted_by == Some(counterparty), BetError::NotAuthorized);
        } else {
            // bettor must accept
            require!(counterparty == bet.bettor, BetError::NotAuthorized);
        }

        // Transfer amount from escrow to Bettor
        let seeds: &[&[u8]] = &[b"bet", bet.bettor.as_ref(), &bet.id().to_le_bytes(), &[bet.bump]];
        let signer = &[seeds];
        let cpi_accounts = Transfer { from: ctx.accounts.escrow_usdc.to_account_info(), to: ctx.accounts.bettor_usdc.to_account_info(), authority: ctx.accounts.bet.to_account_info() };
        token::transfer(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), cpi_accounts, signer), offer.amount)?;

        offer.status = CashoutStatus::Accepted as u8;
        bet.state = BetState::Resolved as u8; // policy: accept closes bet fully
        emit!(CashoutAccepted { offer: offer.key(), bet: bet.key(), amount: offer.amount });
        Ok(())
    }

    pub fn expire_cashout(ctx: Context<ExpireCashout>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(now > ctx.accounts.offer.expires_ts, BetError::NotExpired);
        require!(ctx.accounts.offer.status == CashoutStatus::Open as u8, BetError::WrongState);
        ctx.accounts.offer.status = CashoutStatus::Expired as u8;
        emit!(CashoutExpired { offer: ctx.accounts.offer.key() });
        Ok(())
    }

    pub fn settle_bet(
        ctx: Context<SettleBet>,
        outcome: Outcome,
        payout_to_bettor: u64,
        platform_fee_bps: u16,
        tipster_fee_bps: u16,
        executor_fee_bps: u16,
    ) -> Result<()> {
        let bet = &mut ctx.accounts.bet;
        require!(bet.state == BetState::Placed as u8 || bet.state == BetState::Accepted as u8, BetError::WrongState);
        require!(platform_fee_bps as u32 + tipster_fee_bps as u32 + executor_fee_bps as u32 <= 5000, BetError::FeeTooHigh);

        let seeds: &[&[u8]] = &[b"bet", bet.bettor.as_ref(), &bet.id().to_le_bytes(), &[bet.bump]];
        let signer = &[seeds];

        let mut escrow_left = ctx.accounts.escrow_usdc.amount;

        match outcome {
            Outcome::Won => {
                if payout_to_bettor > 0 {
                    transfer_with_signer(&ctx.accounts.token_program, &ctx.accounts.escrow_usdc, &ctx.accounts.bettor_usdc, &ctx.accounts.bet, signer, payout_to_bettor)?;
                    escrow_left = escrow_left.checked_sub(payout_to_bettor).ok_or(BetError::MathOverflow)?;
                }
            }
            Outcome::Lost => {}
            Outcome::Void => {
                transfer_with_signer(&ctx.accounts.token_program, &ctx.accounts.escrow_usdc, &ctx.accounts.bettor_usdc, &ctx.accounts.bet, signer, bet.stake_usdc)?;
                escrow_left = escrow_left.checked_sub(bet.stake_usdc).ok_or(BetError::MathOverflow)?;
            }
        }

        let mut fee_pool = escrow_left;
        if fee_pool > 0 {
            let pf = (fee_pool as u128 * platform_fee_bps as u128) / 10_000u128;
            let tf = (fee_pool as u128 * tipster_fee_bps as u128) / 10_000u128;
            let ef = (fee_pool as u128 * executor_fee_bps as u128) / 10_000u128;
            let pf_u = pf as u64;
            let tf_u = tf as u64;
            let ef_u = ef as u64;
            let distributed = pf_u.checked_add(tf_u).ok_or(BetError::MathOverflow)?
                .checked_add(ef_u).ok_or(BetError::MathOverflow)?;

            if pf_u > 0 { transfer_with_signer(&ctx.accounts.token_program, &ctx.accounts.escrow_usdc, &ctx.accounts.platform_treasury_usdc, &ctx.accounts.bet, signer, pf_u)?; }
            if tf_u > 0 { transfer_with_signer(&ctx.accounts.token_program, &ctx.accounts.escrow_usdc, &ctx.accounts.tipster_treasury_usdc, &ctx.accounts.bet, signer, tf_u)?; }
            if ef_u > 0 { transfer_with_signer(&ctx.accounts.token_program, &ctx.accounts.escrow_usdc, &ctx.accounts.executor_treasury_usdc, &ctx.accounts.bet, signer, ef_u)?; }

            fee_pool = fee_pool.checked_sub(distributed).unwrap_or(0);
        }

        if fee_pool > 0 {
            transfer_with_signer(&ctx.accounts.token_program, &ctx.accounts.escrow_usdc, &ctx.accounts.platform_treasury_usdc, &ctx.accounts.bet, signer, fee_pool)?;
        }

        let close = CloseAccount { account: ctx.accounts.escrow_usdc.to_account_info(), destination: ctx.accounts.bettor.to_account_info(), authority: ctx.accounts.bet.to_account_info() };
        token::close_account(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), close, signer))?;

        bet.state = BetState::Resolved as u8;
        emit!(BetSettled { bet: bet.key(), outcome });
        Ok(())
    }
}

fn transfer_with_signer(token_program: &Program<Token>, from: &Account<TokenAccount>, to: &Account<TokenAccount>, bet_account: &Account<BetSlip>, signer: &[&[&[u8]]], amount: u64) -> Result<()> {
    let cpi_accounts = Transfer { from: from.to_account_info(), to: to.to_account_info(), authority: bet_account.to_account_info() };
    token::transfer(CpiContext::new_with_signer(token_program.to_account_info(), cpi_accounts, signer), amount)?;
    Ok(())
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct Leg { pub pick: Pubkey, pub odds_bps: u64, pub kickoff_ts: i64 }

#[account]
pub struct BetSlip {
    pub bettor: Pubkey,
    pub accepted_by: Option<Pubkey>,
    pub legs: Vec<Leg>,
    pub stake_usdc: u64,
    pub total_odds_bps: u64,
    pub created_ts: i64,
    pub expires_ts: i64,
    pub state: u8,
    pub placed_ts: Option<i64>,
    pub external_ref_hash: Option<[u8;32]>,
    pub proof_hash: Option<[u8;32]>,
    pub bump: u8,
}
impl BetSlip { pub fn id(&self) -> u64 { (self.created_ts as u64) ^ self.stake_usdc } }

#[account]
pub struct CashoutOffer {
    pub bet: Pubkey,
    pub maker: Pubkey,
    pub amount: u64,
    pub expires_ts: i64,
    pub status: u8,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy)]
pub enum Outcome { Won, Lost, Void }

#[repr(u8)]
pub enum BetState { Pending=0, Accepted=1, Placed=2, Resolved=3, Refunded=4 }

#[repr(u8)]
pub enum CashoutStatus { Open=0, Accepted=1, Rejected=2, Expired=3 }

#[derive(Accounts)]
#[instruction(bet_id: u64)]
pub struct CreateBet<'info> {
    #[account(mut)]
    pub bettor: Signer<'info>,
    #[account(
      init,
      payer = bettor,
      seeds = [b"bet", bettor.key().as_ref(), &bet_id.to_le_bytes()],
      bump,
      space = 8 + 32 + 1 + (4 + 3 * (32 + 8 + 8)) + 8 + 8 + 8 + 8 + 1 + 9 + 1 + 1
    )]
    pub bet: Account<'info, BetSlip>,
    pub usdc_mint: Account<'info, Mint>,
    #[account(
      init_if_needed,
      payer = bettor,
      associated_token::mint = usdc_mint,
      associated_token::authority = bet
    )]
    pub escrow_usdc: Account<'info, TokenAccount>,
    #[account(
      mut,
      associated_token::mint = usdc_mint,
      associated_token::authority = bettor
    )]
    pub bettor_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CancelUnaccepted<'info> {
    #[account(mut)]
    pub bettor: Signer<'info>,
    #[account(mut, has_one = bettor @ BetError::NotAuthorized)]
    pub bet: Account<'info, BetSlip>,
    #[account(mut)]
    pub escrow_usdc: Account<'info, TokenAccount>,
    #[account(mut)]
    pub bettor_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct AcceptBet<'info> {
    pub executor: Signer<'info>,
    #[account(mut)]
    pub bet: Account<'info, BetSlip>,
}

#[derive(Accounts)]
pub struct ConfirmPlacement<'info> {
    pub executor: Signer<'info>,
    #[account(mut)]
    pub bet: Account<'info, BetSlip>,
}

#[derive(Accounts)]
#[instruction(nonce: u64)]
pub struct CreateCashout<'info> {
    #[account(mut)]
    pub maker: Signer<'info>,

    #[account(mut)]
    pub bet: Account<'info, BetSlip>,

    #[account(
      init,
      payer = maker,
      seeds = [b"cashout", bet.key().as_ref(), &nonce.to_le_bytes()],
      bump,
      space = 8 + 32 + 32 + 8 + 8 + 1 + 1
    )]
    pub offer: Account<'info, CashoutOffer>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct AcceptCashout<'info> {
    pub counterparty: Signer<'info>,

    #[account(mut)]
    pub bet: Account<'info, BetSlip>,

    #[account(mut, has_one = bet @ BetError::NotAuthorized)]
    pub offer: Account<'info, CashoutOffer>,

    #[account(mut)]
    pub escrow_usdc: Account<'info, TokenAccount>,

    #[account(mut)]
    pub bettor_usdc: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ExpireCashout<'info> {
    #[account(mut)]
    pub offer: Account<'info, CashoutOffer>,
}

#[derive(Accounts)]
pub struct SettleBet<'info> {
    pub authority: Signer<'info>,
    #[account(mut)]
    pub bet: Account<'info, BetSlip>,
    #[account(mut)]
    pub escrow_usdc: Account<'info, TokenAccount>,
    #[account(mut)]
    pub bettor_usdc: Account<'info, TokenAccount>,
    #[account(mut)]
    pub platform_treasury_usdc: Account<'info, TokenAccount>,
    #[account(mut)]
    pub tipster_treasury_usdc: Account<'info, TokenAccount>,
    #[account(mut)]
    pub executor_treasury_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[event] pub struct BetCreated { pub bet: Pubkey, pub bettor: Pubkey, pub stake_usdc: u64, pub ts: i64 }
#[event] pub struct BetAccepted { pub bet: Pubkey, pub executor: Pubkey, pub ts: i64 }
#[event] pub struct BetPlaced { pub bet: Pubkey }
#[event] pub struct BetSettled { pub bet: Pubkey, pub outcome: Outcome }
#[event] pub struct BetRefunded { pub bet: Pubkey, pub ts: i64 }
#[event] pub struct CashoutOpened { pub offer: Pubkey, pub bet: Pubkey, pub amount: u64, pub expires_ts: i64 }
#[event] pub struct CashoutAccepted { pub offer: Pubkey, pub bet: Pubkey, pub amount: u64 }
#[event] pub struct CashoutExpired { pub offer: Pubkey }

#[error_code]
pub enum BetError {
    #[msg("Invalid number of legs")] InvalidLegs,
    #[msg("Invalid stake amount")] InvalidStake,
    #[msg("Invalid total odds")] InvalidOdds,
    #[msg("Bet request expired")] ExpiredRequest,
    #[msg("Kickoff has passed")] KickoffPassed,
    #[msg("Wrong state for operation")] WrongState,
    #[msg("Bet already accepted")] AlreadyAccepted,
    #[msg("Not authorized")] NotAuthorized,
    #[msg("Not yet expired")] NotExpired,
    #[msg("Fee bps too high")] FeeTooHigh,
    #[msg("Math overflow")] MathOverflow,
}
