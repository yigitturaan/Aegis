use anchor_lang::prelude::*;
use crate::state::{AgentClaim, EscrowAccount, ReputationAccount};
use super::state::PolicyConfig;
use super::{PolicyEngine, PolicyResult};

pub struct SpendingLimitPolicy;

const SECS_24H: i64 = 86_400;
const SECS_7D: i64 = 7 * 86_400;

impl<'info> PolicyEngine<'info> for SpendingLimitPolicy {
    fn check(
        _claim: &AgentClaim,
        escrow: &EscrowAccount,
        _reputation: &ReputationAccount,
        config: &mut PolicyConfig,
        _accounts: &[AccountInfo<'info>],
        now: i64,
    ) -> Result<PolicyResult> {
        if now.saturating_sub(config.last_window_reset) > SECS_7D {
            config.spent_24h = 0;
            config.spent_7d = 0;
            config.last_window_reset = now;
        } else if now.saturating_sub(config.last_window_reset) > SECS_24H {
            config.spent_24h = 0;
        }

        if config.daily_spending_limit > 0 {
            let projected = config.spent_24h.saturating_add(escrow.amount);
            if projected > config.daily_spending_limit {
                return Ok(PolicyResult::Denied {
                    policy: "spending_limit",
                    reason: format!(
                        "daily limit exceeded: {} + {} > {}",
                        config.spent_24h, escrow.amount, config.daily_spending_limit
                    ),
                });
            }
        }

        if config.weekly_spending_limit > 0 {
            let projected = config.spent_7d.saturating_add(escrow.amount);
            if projected > config.weekly_spending_limit {
                return Ok(PolicyResult::Denied {
                    policy: "spending_limit",
                    reason: format!(
                        "weekly limit exceeded: {} + {} > {}",
                        config.spent_7d, escrow.amount, config.weekly_spending_limit
                    ),
                });
            }
        }

        Ok(PolicyResult::Allowed)
    }
}
