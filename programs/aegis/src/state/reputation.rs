use anchor_lang::prelude::*;

#[account]
pub struct ReputationAccount {
    pub agent: Pubkey,             // 32
    pub score: u16,                // 2
    pub total_verifications: u32,  // 4
    pub passed: u32,               // 4
    pub failed: u32,               // 4
    pub total_volume: u64,         // 8
    pub stake: u64,                // 8
    pub registered_at: i64,        // 8
    pub last_verified: i64,        // 8
    pub is_banned: bool,           // 1
    pub bump: u8,                  // 1
}

impl ReputationAccount {
    pub const SIZE: usize = 32 + 2 + 4 + 4 + 4 + 8 + 8 + 8 + 8 + 1 + 1; // 80
}
