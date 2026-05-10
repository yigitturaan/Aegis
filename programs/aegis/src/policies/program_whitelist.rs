use anchor_lang::prelude::*;
use crate::state::{AgentClaim, EscrowAccount, ReputationAccount};
use super::state::PolicyConfig;
use super::{PolicyEngine, PolicyResult};

pub struct ProgramWhitelistPolicy;

impl<'info> PolicyEngine<'info> for ProgramWhitelistPolicy {
    fn check(
        claim: &AgentClaim,
        _escrow: &EscrowAccount,
        _reputation: &ReputationAccount,
        config: &mut PolicyConfig,
        _accounts: &[AccountInfo<'info>],
        _now: i64,
    ) -> Result<PolicyResult> {
        if config.allowed_count == 0 {
            return Ok(PolicyResult::Denied {
                policy: "program_whitelist",
                reason: "no programs whitelisted".to_string(),
            });
        }

        let allowed = &config.allowed_programs[..config.allowed_count as usize];
        if !allowed.contains(&claim.protocol) {
            return Ok(PolicyResult::Denied {
                policy: "program_whitelist",
                reason: format!("protocol {} not in whitelist", claim.protocol),
            });
        }

        Ok(PolicyResult::Allowed)
    }
}
