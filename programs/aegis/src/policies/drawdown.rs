use anchor_lang::prelude::*;
use crate::state::{AgentClaim, EscrowAccount, ReputationAccount};
use super::state::PolicyConfig;
use super::{PolicyEngine, PolicyResult};

pub struct DrawdownPolicy;

impl<'info> PolicyEngine<'info> for DrawdownPolicy {
    fn check(
        _claim: &AgentClaim,
        _escrow: &EscrowAccount,
        _reputation: &ReputationAccount,
        config: &mut PolicyConfig,
        _accounts: &[AccountInfo<'info>],
        _now: i64,
    ) -> Result<PolicyResult> {
        if config.max_drawdown_pct == 0 || config.initial_portfolio_value == 0 {
            return Ok(PolicyResult::Allowed);
        }

        let initial = config.initial_portfolio_value;
        let current = config.current_portfolio_value;

        if current >= initial {
            return Ok(PolicyResult::Allowed);
        }

        let drawdown_pct = initial
            .saturating_sub(current)
            .checked_mul(100)
            .unwrap_or(u64::MAX)
            / initial;

        if drawdown_pct > config.max_drawdown_pct as u64 {
            return Ok(PolicyResult::Denied {
                policy: "drawdown",
                reason: format!(
                    "portfolio drawdown {}% exceeds max {}%",
                    drawdown_pct, config.max_drawdown_pct
                ),
            });
        }

        Ok(PolicyResult::Allowed)
    }
}
