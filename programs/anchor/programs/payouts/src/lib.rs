use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

declare_id!("PayO11111111111111111111111111111111111111");

#[program]
pub mod payouts {
    use super::*;

    pub fn split_and_transfer(ctx: Context<SplitAndTransfer>, pf_bps: u16, tf_bps: u16, ef_bps: u16) -> Result<()> {
        require!(pf_bps as u32 + tf_bps as u32 + ef_bps as u32 <= 10_000, PayError::InvalidBps);
        let total = ctx.accounts.source.amount as u128;
        let pf = (total * pf_bps as u128) / 10_000u128;
        let tf = (total * tf_bps as u128) / 10_000u128;
        let ef = (total * ef_bps as u128) / 10_000u128;
        let seeds: &[&[u8]] = &[b"escrow", ctx.accounts.escrow_owner.as_ref(), &[ctx.accounts.bump]];
        let signer = &[seeds];
        if pf > 0 { transfer(&ctx, ctx.accounts.platform_ata.to_account_info(), pf as u64, signer)?; }
        if tf > 0 { transfer(&ctx, ctx.accounts.tipster_ata.to_account_info(), tf as u64, signer)?; }
        if ef > 0 { transfer(&ctx, ctx.accounts.executor_ata.to_account_info(), ef as u64, signer)?; }
        Ok(())
    }
}

fn transfer(ctx: &Context<SplitAndTransfer>, to: AccountInfo<'_>, amount: u64, signer: &[&[&[u8]]]) -> Result<()> {
    let cpi = Transfer { from: ctx.accounts.source.to_account_info(), to, authority: ctx.accounts.escrow_signer.clone() };
    token::transfer(CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), cpi, signer), amount)?;
    Ok(())
}

#[derive(Accounts)]
pub struct SplitAndTransfer<'info> {
    /// CHECK: pda signer, validated by seeds and bump from CPI caller
    pub escrow_signer: AccountInfo<'info>,
    /// CHECK: used for signer seeds only
    pub escrow_owner: AccountInfo<'info>,
    pub bump: u8,
    #[account(mut)]
    pub source: Account<'info, TokenAccount>,
    #[account(mut)]
    pub platform_ata: Account<'info, TokenAccount>,
    #[account(mut)]
    pub tipster_ata: Account<'info, TokenAccount>,
    #[account(mut)]
    pub executor_ata: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[error_code]
pub enum PayError { #[msg("bps invalid")] InvalidBps }

