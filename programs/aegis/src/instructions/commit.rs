use anchor_lang::prelude::*;
use crate::state::{EscrowAccount, EscrowStatus, ReputationAccount};
use crate::constants::*;
use crate::errors::AegisError;
use crate::events::AgentCommitted;

#[derive(Accounts)]
#[instruction(intent_id: [u8; 16])]
pub struct Commit<'info> {
    #[account(mut)]
    pub agent: Signer<'info>,

    #[account(
        mut,
        seeds = [SEED_ESCROW, escrow.intent_id.as_ref(), escrow.owner.as_ref()],
        bump = escrow.bump,
        constraint = escrow.agent == agent.key() @ AegisError::AgentMismatch,
        constraint = escrow.status == EscrowStatus::Locked @ AegisError::InvalidEscrowStatus,
    )]
    pub escrow: Account<'info, EscrowAccount>,

    #[account(
        seeds = [SEED_REPUTATION, agent.key().as_ref()],
        bump = agent_reputation.bump,
        constraint = !agent_reputation.is_banned @ AegisError::AgentBanned,
    )]
    pub agent_reputation: Account<'info, ReputationAccount>,
}

pub fn handle_commit(
    ctx: Context<Commit>,
    _intent_id: [u8; 16],
    claim_hash: [u8; 32],
) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    require!(now < ctx.accounts.escrow.expiry, AegisError::EscrowExpired);
    require!(claim_hash != [0u8; 32], AegisError::InvalidIntentId);

    let escrow = &mut ctx.accounts.escrow;
    escrow.commit_hash = claim_hash;
    escrow.status = EscrowStatus::Committed;

    emit!(AgentCommitted {
        intent_id: escrow.intent_id,
        agent: ctx.accounts.agent.key(),
        claim_hash,
        timestamp: now,
    });

    Ok(())
}
