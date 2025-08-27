use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Mint, Transfer};

#[program]
pub mod access {
    use super::*;

    pub fn grant_access(ctx: Context<GrantAccess>, amount: u64, tier: u8) -> Result<()> {
        let access_account = &mut ctx.accounts.access_account;
        access_account.stake = amount;
        access_account.timestamp = Clock::get()?.unix_timestamp;
        access_account.tier = tier;
        // Transfer USDC from user to vault
        token::transfer(ctx.accounts.into_transfer_context(), amount)?;
        Ok(())
    }

    pub fn revoke_access(ctx: Context<RevokeAccess>) -> Result<()> {
        let access_account = &mut ctx.accounts.access_account;
        access_account.stake = 0;
        access_account.tier = 0;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct GrantAccess<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(init_if_needed, payer = user, space = 8 + 32 + 8 + 8 + 1, seeds = [b"access", user.key().as_ref()], bump)]
    pub access_account: Account<'info, AccessAccount>,
    #[account(mut)]
    pub user_usdc: Account<'info, TokenAccount>,
    #[account(mut)]
    pub vault_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

impl<'info> GrantAccess<'info> {
    fn into_transfer_context(&self) -> CpiContext<'_, '_, '_, 'info, Transfer<'info>> {
        let cpi_accounts = Transfer {
            from: self.user_usdc.to_account_info(),
            to: self.vault_usdc.to_account_info(),
            authority: self.user.to_account_info(),
        };
        CpiContext::new(self.token_program.to_account_info(), cpi_accounts)
    }
}

#[derive(Accounts)]
pub struct RevokeAccess<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut, seeds = [b"access", user.key().as_ref()], bump)]
    pub access_account: Account<'info, AccessAccount>,
}

#[account]
pub struct AccessAccount {
    pub stake: u64,
    pub timestamp: i64,
    pub tier: u8,
}
