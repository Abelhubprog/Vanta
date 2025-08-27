use anchor_lang::prelude::*; use anchor_spl::token::{self,Token,TokenAccount,Mint,Transfer};
declare_id!("VSta11111111111111111111111111111111111111");
#[program] pub mod vanta_staking{ use super::*;
  pub fn initialize_pool(ctx:Context<InitializePool>, emission_per_epoch:u64, epoch_seconds:i64)->Result<(){ let p=&mut ctx.accounts.pool; p.bump=*ctx.bumps.get("pool").unwrap(); p.vanta_mint=ctx.accounts.vanta_mint.key(); p.reward_mint=ctx.accounts.reward_mint.key(); p.emission_per_epoch=emission_per_epoch; p.epoch_seconds=epoch_seconds; p.last_epoch_ts=Clock::get()?.unix_timestamp; p.acc_reward_per_share_fp=0; p.total_staked=0; Ok(()) }
}
#[account] pub struct StakingPool{ pub bump:u8, pub vanta_mint:Pubkey, pub reward_mint:Pubkey, pub emission_per_epoch:u64, pub epoch_seconds:i64, pub last_epoch_ts:i64, pub acc_reward_per_share_fp:u128, pub total_staked:u64 }
#[derive(Accounts)] pub struct InitializePool<'info>{ #[account(init,payer=payer,seeds=[b"pool", vanta_mint.key().as_ref()], bump, space=8+1+32+32+8+8+8+16+8)] pub pool:Account<'info,StakingPool>, pub vanta_mint:Account<'info,Mint>, pub reward_mint:Account<'info,Mint>, #[account(mut)] pub payer:Signer<'info>, pub system_program:Program<'info,System>, pub token_program:Program<'info,Token>, pub rent:Sysvar<'info,Rent> }
