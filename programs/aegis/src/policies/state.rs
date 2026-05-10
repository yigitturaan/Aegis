use anchor_lang::prelude::*;

#[account]
pub struct PolicyConfig {
    pub owner: Pubkey,                  // 32
    pub agent: Pubkey,                  // 32
    pub daily_spending_limit: u64,      // 8
    pub weekly_spending_limit: u64,     // 8
    pub allowed_programs: [Pubkey; 8],  // 256
    pub allowed_count: u8,             // 1
    pub max_slippage_bps: u16,         // 2
    pub max_drawdown_pct: u8,          // 1
    pub initial_portfolio_value: u64,  // 8
    pub current_portfolio_value: u64,  // 8
    pub spent_24h: u64,                // 8
    pub spent_7d: u64,                 // 8
    pub last_window_reset: i64,        // 8
    pub bump: u8,                      // 1
}

impl PolicyConfig {
    pub const SIZE: usize = 32 + 32 + 8 + 8 + 256 + 1 + 2 + 1 + 8 + 8 + 8 + 8 + 8 + 1; // 381
}
