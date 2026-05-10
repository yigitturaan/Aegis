use anchor_lang::prelude::*;
use crate::constants::MAX_CLAIM_REASONING_LEN;
use crate::errors::AegisError;

// CANONICAL ORDER v3 — FINAL. SDK must mirror this byte-for-byte.
#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct AgentClaim {
    pub intent_id: [u8; 16],        // 16
    pub action: ClaimAction,         // 1
    pub protocol: Pubkey,            // 32 — target program ID
    pub price_feed: [u8; 32],       // 32 — Pyth feed ID
    pub claimed_price: u64,          // 8
    pub expected_output_min: u64,    // 8
    pub expiry: i64,                 // 8
    pub timestamp: i64,              // 8
    pub nonce: u64,                  // 8
    pub reasoning: String,           // 4 + len (max 256)
    pub extra: ExtraVerification,    // 1+ (enum tag + variant data)
}

impl AgentClaim {
    pub fn validate(&self, now: i64) -> Result<()> {
        require!(
            self.reasoning.len() <= MAX_CLAIM_REASONING_LEN,
            AegisError::ClaimReasoningTooLong
        );
        require!(self.expiry > now, AegisError::ClaimExpired);
        require!(self.expected_output_min > 0, AegisError::InvalidBalance);
        require!(self.intent_id != [0u8; 16], AegisError::InvalidIntentId);
        Ok(())
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq)]
pub enum ClaimAction {
    BuySol,
    SellSol,
    Stake,
    Unstake,
    LendDeposit,
    LendWithdraw,
    Rebalance,
    LpDeposit,
    LpWithdraw,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub enum ExtraVerification {
    None,
    Balance {
        token_account: Pubkey,
        expected_amount: u64,
    },
    Account {
        account: Pubkey,
        offset: u16,
        len: u16,
        expected_data: [u8; 32],
    },
}
