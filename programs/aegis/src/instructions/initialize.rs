use anchor_lang::prelude::*;
use crate::state::ProtocolState;
use crate::constants::*;
use crate::events::ProtocolInitialized;

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        init,
        payer = admin,
        space = 8 + ProtocolState::SIZE,
        seeds = [SEED_PROTOCOL],
        bump,
    )]
    pub protocol: Account<'info, ProtocolState>,

    /// CHECK: PDA that holds SOL (slashed stakes, fees). No data, just lamports.
    #[account(
        mut,
        seeds = [SEED_PROTOCOL_VAULT],
        bump,
    )]
    pub protocol_vault: SystemAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handle_initialize(ctx: Context<Initialize>, treasury: Pubkey, min_stake: u64, fee_bps: u16) -> Result<()> {
    require!(min_stake >= MIN_STAKE_LAMPORTS, crate::errors::AegisError::InvalidStake);
    require!(fee_bps <= 100, crate::errors::AegisError::NumericOverflow);

    let protocol = &mut ctx.accounts.protocol;
    protocol.admin = ctx.accounts.admin.key();
    protocol.treasury = treasury;
    protocol.total_verifications = 0;
    protocol.total_volume = 0;
    protocol.min_stake = min_stake;
    protocol.fee_bps = fee_bps;
    protocol.paused = false;
    protocol.bump = ctx.bumps.protocol;

    emit!(ProtocolInitialized {
        admin: protocol.admin,
        treasury,
        min_stake,
        fee_bps,
    });

    Ok(())
}
