use anchor_lang::prelude::*;
use anchor_lang::system_program;
use crate::constants::*;
use crate::errors::AegisError;
use crate::events::AgentSlashed;
use crate::state::*;

#[derive(Accounts)]
#[instruction(intent_id: [u8; 16])]
pub struct Slash<'info> {
    #[account(
        constraint = admin.key() == protocol.admin @ AegisError::AgentMismatch,
    )]
    pub admin: Signer<'info>,

    #[account(
        seeds = [SEED_PROTOCOL],
        bump = protocol.bump,
    )]
    pub protocol: Account<'info, ProtocolState>,

    #[account(
        mut,
        seeds = [SEED_REPUTATION, reputation.agent.as_ref()],
        bump = reputation.bump,
    )]
    pub reputation: Account<'info, ReputationAccount>,

    /// CHECK: verification record must exist and show rejection
    #[account(
        seeds = [SEED_VERIFICATION, intent_id.as_ref(), reputation.agent.as_ref()],
        bump,
        constraint = {
            let data = verification_record.try_borrow_data()?;
            // Skip 8-byte discriminator, 16 intent_id, 32 agent → decision at offset 56
            data.len() > 56 && data[56] == 0
        } @ AegisError::InvalidAccountData,
    )]
    pub verification_record: AccountInfo<'info>,

    /// Protocol vault (SOL already custodied here from registration)
    /// CHECK: PDA validated by seeds
    #[account(
        seeds = [SEED_PROTOCOL_VAULT],
        bump,
    )]
    pub protocol_vault: AccountInfo<'info>,

    /// CHECK: validated against reputation.agent
    #[account(
        constraint = agent.key() == reputation.agent @ AegisError::AgentMismatch,
    )]
    pub agent: AccountInfo<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handle_slash(ctx: Context<Slash>, _intent_id: [u8; 16], slash_amount: u64) -> Result<()> {
    let reputation = &mut ctx.accounts.reputation;

    require!(reputation.stake > 0, AegisError::NothingToSlash);
    let actual_slash = slash_amount.min(reputation.stake);

    // Agent's SOL stake is already in protocol_vault (deposited at registration).
    // Slashing reduces the tracked stake (SOL stays custodied).
    reputation.stake = reputation.stake.saturating_sub(actual_slash);

    // Score penalty proportional to slash
    let score_penalty: u16 = ((actual_slash as u128 * 50) / (MIN_STAKE_LAMPORTS as u128))
        .min(200) as u16;
    reputation.score = reputation.score.saturating_sub(score_penalty);

    if reputation.score < BAN_THRESHOLD {
        reputation.is_banned = true;
    }

    emit!(AgentSlashed {
        agent: reputation.agent,
        intent_id: _intent_id,
        slash_amount: actual_slash,
        new_stake: reputation.stake,
        new_score: reputation.score,
    });

    Ok(())
}
