use anchor_lang::prelude::*;

#[event]
pub struct ProtocolInitialized {
    pub admin: Pubkey,
    pub treasury: Pubkey,
    pub min_stake: u64,
    pub fee_bps: u16,
}

#[event]
pub struct AgentRegistered {
    pub agent: Pubkey,
    pub stake: u64,
    pub timestamp: i64,
}

#[event]
pub struct EscrowLocked {
    pub intent_id: [u8; 16],
    pub owner: Pubkey,
    pub agent: Pubkey,
    pub token_mint: Pubkey,
    pub amount: u64,
    pub expiry: i64,
}

#[event]
pub struct AgentCommitted {
    pub intent_id: [u8; 16],
    pub agent: Pubkey,
    pub claim_hash: [u8; 32],
    pub timestamp: i64,
}

#[event]
pub struct VerificationApproved {
    pub intent_id: [u8; 16],
    pub agent: Pubkey,
    pub oracle_price: u64,
    pub claimed_price: u64,
    pub deviation_bps: u16,
    pub amount_out: u64,
    pub fee: u64,
}

#[event]
pub struct VerificationRejected {
    pub intent_id: [u8; 16],
    pub agent: Pubkey,
    pub failure_code: u8,
    pub hash_matched: bool,
    pub oracle_matched: bool,
    pub policy_passed: bool,
}

#[event]
pub struct EscrowExpired {
    pub intent_id: [u8; 16],
    pub owner: Pubkey,
    pub agent: Pubkey,
    pub refunded_amount: u64,
}

#[event]
pub struct AgentSlashed {
    pub agent: Pubkey,
    pub intent_id: [u8; 16],
    pub slash_amount: u64,
    pub new_stake: u64,
    pub new_score: u16,
}
