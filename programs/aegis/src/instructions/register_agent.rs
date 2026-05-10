use anchor_lang::prelude::*;
use anchor_lang::system_program;
use crate::state::{ProtocolState, ReputationAccount};
use crate::constants::*;
use crate::errors::AegisError;
use crate::events::AgentRegistered;

#[derive(Accounts)]
pub struct RegisterAgent<'info> {
    #[account(mut)]
    pub agent: Signer<'info>,

    #[account(
        init,
        payer = agent,
        space = 8 + ReputationAccount::SIZE,
        seeds = [SEED_REPUTATION, agent.key().as_ref()],
        bump,
    )]
    pub reputation: Account<'info, ReputationAccount>,

    #[account(
        seeds = [SEED_PROTOCOL],
        bump = protocol.bump,
    )]
    pub protocol: Account<'info, ProtocolState>,

    /// CHECK: PDA that receives stake SOL.
    #[account(
        mut,
        seeds = [SEED_PROTOCOL_VAULT],
        bump,
    )]
    pub protocol_vault: SystemAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handle_register_agent(ctx: Context<RegisterAgent>, stake_amount: u64) -> Result<()> {
    require!(!ctx.accounts.protocol.paused, AegisError::ProtocolPaused);
    require!(stake_amount >= ctx.accounts.protocol.min_stake, AegisError::InvalidStake);

    system_program::transfer(
        CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.agent.to_account_info(),
                to: ctx.accounts.protocol_vault.to_account_info(),
            },
        ),
        stake_amount,
    )?;

    let clock = Clock::get()?;
    let reputation = &mut ctx.accounts.reputation;
    reputation.agent = ctx.accounts.agent.key();
    reputation.score = INITIAL_REPUTATION;
    reputation.total_verifications = 0;
    reputation.passed = 0;
    reputation.failed = 0;
    reputation.total_volume = 0;
    reputation.stake = stake_amount;
    reputation.registered_at = clock.unix_timestamp;
    reputation.last_verified = 0;
    reputation.is_banned = false;
    reputation.bump = ctx.bumps.reputation;

    emit!(AgentRegistered {
        agent: ctx.accounts.agent.key(),
        stake: stake_amount,
        timestamp: clock.unix_timestamp,
    });

    Ok(())
}
