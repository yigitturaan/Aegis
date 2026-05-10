use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};
use crate::constants::*;
use crate::errors::AegisError;
use crate::events::EscrowExpired;
use crate::state::*;
use crate::utils::apply_timeout_score;

#[derive(Accounts)]
pub struct Refund<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(
        mut,
        seeds = [SEED_ESCROW, escrow.intent_id.as_ref(), escrow.owner.as_ref()],
        bump = escrow.bump,
    )]
    pub escrow: Account<'info, EscrowAccount>,

    #[account(
        mut,
        seeds = [SEED_VAULT, escrow.token_mint.as_ref()],
        bump,
    )]
    pub vault: Account<'info, TokenAccount>,

    /// Owner's token account to receive refund
    #[account(
        mut,
        constraint = owner_token_account.owner == escrow.owner @ AegisError::OwnerMismatch,
    )]
    pub owner_token_account: Account<'info, TokenAccount>,

    #[account(
        mut,
        seeds = [SEED_REPUTATION, escrow.agent.as_ref()],
        bump = reputation.bump,
    )]
    pub reputation: Account<'info, ReputationAccount>,

    pub token_program: Program<'info, Token>,
}

pub fn handle_refund(ctx: Context<Refund>) -> Result<()> {
    let escrow = &ctx.accounts.escrow;
    let now = Clock::get()?.unix_timestamp;

    require!(
        escrow.status == EscrowStatus::Locked || escrow.status == EscrowStatus::Committed,
        AegisError::InvalidEscrowStatus
    );
    require!(now > escrow.expiry, AegisError::EscrowNotExpired);

    let mint_key = escrow.token_mint;
    let amount = escrow.amount;
    let vault_bump = ctx.bumps.vault;

    let vault_seeds: &[&[u8]] = &[SEED_VAULT, mint_key.as_ref(), &[vault_bump]];
    token::transfer(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.vault.to_account_info(),
                to: ctx.accounts.owner_token_account.to_account_info(),
                authority: ctx.accounts.vault.to_account_info(),
            },
            &[vault_seeds],
        ),
        amount,
    )?;

    let escrow = &mut ctx.accounts.escrow;
    escrow.status = EscrowStatus::Expired;

    apply_timeout_score(&mut ctx.accounts.reputation);

    emit!(EscrowExpired {
        intent_id: escrow.intent_id,
        owner: escrow.owner,
        agent: escrow.agent,
        refunded_amount: amount,
    });

    Ok(())
}
