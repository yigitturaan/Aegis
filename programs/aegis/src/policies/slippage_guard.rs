use anchor_lang::prelude::*;
use crate::state::{AgentClaim, EscrowAccount, ReputationAccount};
use super::state::PolicyConfig;
use super::{PolicyEngine, PolicyResult};

pub struct SlippageGuardPolicy;

impl<'info> PolicyEngine<'info> for SlippageGuardPolicy {
    fn check(
        claim: &AgentClaim,
        escrow: &EscrowAccount,
        _reputation: &ReputationAccount,
        config: &mut PolicyConfig,
        _accounts: &[AccountInfo<'info>],
        _now: i64,
    ) -> Result<PolicyResult> {
        if config.max_slippage_bps == 0 || claim.claimed_price == 0 {
            return Ok(PolicyResult::Allowed);
        }

        let expected_full = (escrow.amount as u128)
            .checked_mul(claim.claimed_price as u128)
            .unwrap_or(u128::MAX)
            / 1_000_000; // normalize to 6 decimals

        if expected_full == 0 {
            return Ok(PolicyResult::Allowed);
        }

        let min_output = claim.expected_output_min as u128;
        let diff = expected_full.saturating_sub(min_output);
        let bps = diff.checked_mul(10_000).unwrap_or(u128::MAX) / expected_full;

        if bps > config.max_slippage_bps as u128 {
            return Ok(PolicyResult::Denied {
                policy: "slippage_guard",
                reason: format!(
                    "slippage {}bps exceeds max {}bps",
                    bps, config.max_slippage_bps
                ),
            });
        }

        Ok(PolicyResult::Allowed)
    }
}
