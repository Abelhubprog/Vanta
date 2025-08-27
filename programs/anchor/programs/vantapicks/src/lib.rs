use anchor_lang::prelude::*;

declare_id!("VanT11111111111111111111111111111111111111");

#[program]
pub mod vantapicks {
    use super::*;

    pub fn post_day_hash(ctx: Context<PostDayHash>, day_id: String, sha256: [u8;32]) -> Result<()> {
        require!(day_id.len() >= 8 && day_id.len() <= 32, VpError::BadDay);
        let d = &mut ctx.accounts.day;
        d.day_id = day_id;
        d.sha256 = sha256;
        d.bump = *ctx.bumps.get("day").unwrap();
        Ok(())
    }
}

#[account]
pub struct DayHash { pub day_id: String, pub sha256: [u8;32], pub bump: u8 }

#[derive(Accounts)]
#[instruction(day_id: String)]
pub struct PostDayHash<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        init,
        payer = authority,
        seeds = [b"day", day_id.as_bytes()],
        bump,
        space = 8 + 4 + 32 + 32 + 1
    )]
    pub day: Account<'info, DayHash>,
    pub system_program: Program<'info, System>,
}

#[error_code]
pub enum VpError { #[msg("bad day id")] BadDay }

