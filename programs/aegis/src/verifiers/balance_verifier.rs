use anchor_lang::prelude::*;
use anchor_lang::solana_program::program_pack::Pack;
use anchor_spl::token::spl_token;
use crate::state::{AgentClaim, ExtraVerification};
use crate::errors::AegisError;
use crate::utils::deviation_bps;
use crate::constants::PRICE_TOLERANCE_BPS;
use super::{Verifier, VerificationResult};

pub struct BalanceVerifier;

impl<'info> Verifier<'info> for BalanceVerifier {
    fn verify(
        claim: &AgentClaim,
        accounts: &[AccountInfo<'info>],
        _now: i64,
    ) -> Result<VerificationResult> {
        let (expected_token_account, expected_amount) = match &claim.extra {
            ExtraVerification::Balance {
                token_account,
                expected_amount,
            } => (*token_account, *expected_amount),
            _ => return Ok(VerificationResult::Passed { oracle_price: 0, deviation_bps: 0 }),
        };

        let account_info = &accounts[0];

        require!(
            account_info.key() == expected_token_account,
            AegisError::InvalidAccountData
        );

        require!(
            account_info.owner == &spl_token::ID,
            AegisError::InvalidAccountData
        );

        let data = account_info.try_borrow_data()?;
        let token_account = spl_token::state::Account::unpack(&data)
            .map_err(|_| error!(AegisError::InvalidAccountData))?;

        let dev = deviation_bps(token_account.amount, expected_amount);
        if dev > PRICE_TOLERANCE_BPS {
            return Ok(VerificationResult::Failed {
                code: 4,
                reason: "balance deviation exceeds tolerance",
            });
        }

        Ok(VerificationResult::Passed { oracle_price: 0, deviation_bps: 0 })
    }
}
