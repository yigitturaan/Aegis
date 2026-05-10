use anchor_lang::prelude::*;

#[account]
pub struct ProtocolState {
    pub admin: Pubkey,             // 32
    pub treasury: Pubkey,          // 32
    pub total_verifications: u64,  // 8
    pub total_volume: u64,         // 8
    pub min_stake: u64,            // 8
    pub fee_bps: u16,              // 2
    pub paused: bool,              // 1
    pub bump: u8,                  // 1
}

impl ProtocolState {
    pub const SIZE: usize = 32 + 32 + 8 + 8 + 8 + 2 + 1 + 1; // 92
}
