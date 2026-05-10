use anchor_lang::prelude::*;

#[account]
pub struct EscrowAccount {
    pub intent_id: [u8; 16],    // 16
    pub bump: u8,               // 1
    pub owner: Pubkey,          // 32
    pub agent: Pubkey,          // 32
    pub token_mint: Pubkey,     // 32
    pub amount: u64,            // 8
    pub created_at: i64,        // 8
    pub expiry: i64,            // 8
    pub status: EscrowStatus,   // 1
    pub commit_hash: [u8; 32],  // 32
    pub verified: bool,         // 1
}

impl EscrowAccount {
    pub const SIZE: usize = 16 + 1 + 32 + 32 + 32 + 8 + 8 + 8 + 1 + 32 + 1; // 171
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq)]
pub enum EscrowStatus {
    Locked,
    Committed,
    Verified,
    Executed,
    Refunded,
    Expired,
}
