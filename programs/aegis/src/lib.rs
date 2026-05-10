use anchor_lang::prelude::*;

pub mod state;
pub mod errors;
pub mod constants;
pub mod utils;
pub mod instructions;
pub mod events;
pub mod verifiers;
pub mod policies;

pub use instructions::*;

declare_id!("DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA");

#[program]
pub mod aegis {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>, treasury: Pubkey, min_stake: u64, fee_bps: u16) -> Result<()> {
        handle_initialize(ctx, treasury, min_stake, fee_bps)
    }

    pub fn register_agent(ctx: Context<RegisterAgent>, stake_amount: u64) -> Result<()> {
        handle_register_agent(ctx, stake_amount)
    }

    pub fn lock_escrow(ctx: Context<LockEscrow>, intent_id: [u8; 16], amount: u64, expiry: i64) -> Result<()> {
        handle_lock_escrow(ctx, intent_id, amount, expiry)
    }

    pub fn commit(ctx: Context<Commit>, intent_id: [u8; 16], claim_hash: [u8; 32]) -> Result<()> {
        handle_commit(ctx, intent_id, claim_hash)
    }

    pub fn configure_policy(
        ctx: Context<ConfigurePolicy>,
        agent: Pubkey,
        daily_spending_limit: u64,
        weekly_spending_limit: u64,
        allowed_programs: Vec<Pubkey>,
        max_slippage_bps: u16,
        max_drawdown_pct: u8,
        initial_portfolio_value: u64,
    ) -> Result<()> {
        handle_configure_policy(
            ctx,
            agent,
            daily_spending_limit,
            weekly_spending_limit,
            allowed_programs,
            max_slippage_bps,
            max_drawdown_pct,
            initial_portfolio_value,
        )
    }

    pub fn verify_and_execute<'info>(
        ctx: Context<'_, '_, 'info, 'info, VerifyAndExecute<'info>>,
        intent_id: [u8; 16],
        claim_data: Vec<u8>,
    ) -> Result<()> {
        handle_verify_and_execute(ctx, intent_id, claim_data)
    }

    pub fn refund(ctx: Context<Refund>) -> Result<()> {
        handle_refund(ctx)
    }

    pub fn slash(ctx: Context<Slash>, intent_id: [u8; 16], slash_amount: u64) -> Result<()> {
        handle_slash(ctx, intent_id, slash_amount)
    }
}
