use anchor_lang::prelude::*;

#[account]
pub struct VerificationRecord {
    pub intent_id: [u8; 16],       // 16
    pub agent: Pubkey,             // 32
    pub decision: u8,              // 1  — 0=Rejected, 1=Approved
    pub hash_matched: bool,        // 1
    pub oracle_matched: bool,      // 1
    pub policy_passed: bool,       // 1
    pub failure_code: u8,          // 1  — 0=none, 1=hash, 2=price, 3=policy, 4=balance, 5=expiry
    pub claimed_price: u64,        // 8
    pub oracle_price: u64,         // 8
    pub price_deviation_bps: u16,  // 2
    pub verified_at: i64,          // 8
    pub bump: u8,                  // 1
}

impl VerificationRecord {
    pub const SIZE: usize = 16 + 32 + 1 + 1 + 1 + 1 + 1 + 8 + 8 + 2 + 8 + 1; // 80
}
