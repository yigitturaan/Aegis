use anchor_lang::prelude::*;
use anchor_lang::solana_program::hash::hashv;
use crate::state::{AgentClaim, ExtraVerification};
use crate::errors::AegisError;
use super::{Verifier, VerificationResult};

pub struct AccountVerifier;

impl<'info> Verifier<'info> for AccountVerifier {
    fn verify(
        claim: &AgentClaim,
        accounts: &[AccountInfo<'info>],
        _now: i64,
    ) -> Result<VerificationResult> {
        let (expected_account, offset, len, expected_data) = match &claim.extra {
            ExtraVerification::Account {
                account,
                offset,
                len,
                expected_data,
            } => (*account, *offset as usize, *len as usize, *expected_data),
            _ => return Ok(VerificationResult::Passed { oracle_price: 0, deviation_bps: 0 }),
        };

        let account_info = &accounts[0];

        require!(
            account_info.key() == expected_account,
            AegisError::InvalidAccountData
        );

        let data = account_info.try_borrow_data()?;

        require!(
            offset.checked_add(len).map_or(false, |end| end <= data.len()),
            AegisError::InvalidAccountData
        );

        let slice = &data[offset..offset + len];
        let hash = hashv(&[slice]).to_bytes();

        if hash != expected_data {
            return Ok(VerificationResult::Failed {
                code: 5,
                reason: "account data hash mismatch",
            });
        }

        Ok(VerificationResult::Passed { oracle_price: 0, deviation_bps: 0 })
    }
}
