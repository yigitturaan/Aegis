pub mod state;
pub mod spending_limit;
pub mod program_whitelist;
pub mod slippage_guard;
pub mod drawdown;

pub use state::*;
pub use spending_limit::*;
pub use program_whitelist::*;
pub use slippage_guard::*;
pub use drawdown::*;

use anchor_lang::prelude::*;
use crate::state::{AgentClaim, EscrowAccount, ReputationAccount};

pub enum PolicyResult {
    Allowed,
    Denied { policy: &'static str, reason: String },
}

pub trait PolicyEngine<'info> {
    fn check(
        claim: &AgentClaim,
        escrow: &EscrowAccount,
        reputation: &ReputationAccount,
        config: &mut PolicyConfig,
        accounts: &[AccountInfo<'info>],
        now: i64,
    ) -> Result<PolicyResult>;
}

pub fn run_all_policies<'info>(
    claim: &AgentClaim,
    escrow: &EscrowAccount,
    reputation: &ReputationAccount,
    config: &mut PolicyConfig,
    accounts: &[AccountInfo<'info>],
    now: i64,
) -> Result<PolicyResult> {
    let r = SpendingLimitPolicy::check(claim, escrow, reputation, config, accounts, now)?;
    if matches!(r, PolicyResult::Denied { .. }) {
        return Ok(r);
    }

    let r = ProgramWhitelistPolicy::check(claim, escrow, reputation, config, accounts, now)?;
    if matches!(r, PolicyResult::Denied { .. }) {
        return Ok(r);
    }

    let r = SlippageGuardPolicy::check(claim, escrow, reputation, config, accounts, now)?;
    if matches!(r, PolicyResult::Denied { .. }) {
        return Ok(r);
    }

    let r = DrawdownPolicy::check(claim, escrow, reputation, config, accounts, now)?;
    if matches!(r, PolicyResult::Denied { .. }) {
        return Ok(r);
    }

    Ok(PolicyResult::Allowed)
}
