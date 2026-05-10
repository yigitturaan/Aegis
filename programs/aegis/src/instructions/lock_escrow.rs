use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};
use crate::state::{EscrowAccount, EscrowStatus, ProtocolState, ReputationAccount};
use crate::constants::*;
use crate::errors::AegisError;
use crate::events::EscrowLocked;

#[derive(Accounts)]
#[instruction(intent_id: [u8; 16])]
pub struct LockEscrow<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    #[account(
        init,
        payer = owner,
        space = 8 + EscrowAccount::SIZE,
        seeds = [SEED_ESCROW, intent_id.as_ref(), owner.key().as_ref()],
        bump,
    )]
    pub escrow: Account<'info, EscrowAccount>,

    pub token_mint: Account<'info, Mint>,

    #[account(
        init_if_needed,
        payer = owner,
        token::mint = token_mint,
        token::authority = vault,
        seeds = [SEED_VAULT, token_mint.key().as_ref()],
        bump,
    )]
    pub vault: Account<'info, TokenAccount>,

    #[account(
        mut,
        constraint = owner_token_account.owner == owner.key() @ AegisError::OwnerMismatch,
        constraint = owner_token_account.mint == token_mint.key() @ AegisError::InvalidAccountData,
    )]
    pub owner_token_account: Account<'info, TokenAccount>,

    #[account(
        seeds = [SEED_REPUTATION, agent.key().as_ref()],
        bump = agent_reputation.bump,
        constraint = !agent_reputation.is_banned @ AegisError::AgentBanned,
        constraint = agent_reputation.score >= BAN_THRESHOLD @ AegisError::ReputationTooLow,
    )]
    pub agent_reputation: Account<'info, ReputationAccount>,

    #[account(
        seeds = [SEED_PROTOCOL],
        bump = protocol.bump,
        constraint = !protocol.paused @ AegisError::ProtocolPaused,
    )]
    pub protocol: Account<'info, ProtocolState>,

    /// CHECK: Agent pubkey reference — not a signer, just stored in escrow.
    pub agent: UncheckedAccount<'info>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

pub fn handle_lock_escrow(
    ctx: Context<LockEscrow>,
    intent_id: [u8; 16],
    amount: u64,
    expiry: i64,
) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    require!(expiry > now, AegisError::EscrowExpired);
    require!(
        expiry - now <= MAX_ESCROW_LIFETIME_SECS,
        AegisError::InvalidEscrowStatus
    );
    require!(amount > 0, AegisError::InvalidBalance);

    token::transfer(
        CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.owner_token_account.to_account_info(),
                to: ctx.accounts.vault.to_account_info(),
                authority: ctx.accounts.owner.to_account_info(),
            },
        ),
        amount,
    )?;

    let escrow = &mut ctx.accounts.escrow;
    escrow.intent_id = intent_id;
    escrow.bump = ctx.bumps.escrow;
    escrow.owner = ctx.accounts.owner.key();
    escrow.agent = ctx.accounts.agent.key();
    escrow.token_mint = ctx.accounts.token_mint.key();
    escrow.amount = amount;
    escrow.created_at = now;
    escrow.expiry = expiry;
    escrow.status = EscrowStatus::Locked;
    escrow.commit_hash = [0u8; 32];
    escrow.verified = false;

    emit!(EscrowLocked {
        intent_id,
        owner: escrow.owner,
        agent: escrow.agent,
        token_mint: escrow.token_mint,
        amount,
        expiry,
    });

    Ok(())
}
