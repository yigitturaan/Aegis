pub mod price_verifier;
pub mod balance_verifier;
pub mod account_verifier;

pub use price_verifier::*;
pub use balance_verifier::*;
pub use account_verifier::*;

use anchor_lang::prelude::*;
use crate::state::{AgentClaim, ExtraVerification};

pub enum VerificationResult {
    Passed { oracle_price: u64, deviation_bps: u16 },
    Failed { code: u8, reason: &'static str },
}

pub trait Verifier<'info> {
    fn verify(
        claim: &AgentClaim,
        accounts: &[AccountInfo<'info>],
        now: i64,
    ) -> Result<VerificationResult>;
}

pub fn run_data_verifier<'info>(
    claim: &AgentClaim,
    accounts: &[AccountInfo<'info>],
    now: i64,
) -> Result<VerificationResult> {
    let r = PriceVerifier::verify(claim, &accounts[..1], now)?;
    let (oracle_price, deviation_bps) = match &r {
        VerificationResult::Passed { oracle_price, deviation_bps } => (*oracle_price, *deviation_bps),
        VerificationResult::Failed { .. } => return Ok(r),
    };

    match &claim.extra {
        ExtraVerification::None => Ok(VerificationResult::Passed { oracle_price, deviation_bps }),
        ExtraVerification::Balance { .. } => {
            let extra_r = BalanceVerifier::verify(claim, &accounts[1..], now)?;
            match extra_r {
                VerificationResult::Failed { .. } => Ok(extra_r),
                _ => Ok(VerificationResult::Passed { oracle_price, deviation_bps }),
            }
        }
        ExtraVerification::Account { .. } => {
            let extra_r = AccountVerifier::verify(claim, &accounts[1..], now)?;
            match extra_r {
                VerificationResult::Failed { .. } => Ok(extra_r),
                _ => Ok(VerificationResult::Passed { oracle_price, deviation_bps }),
            }
        }
    }
}
