// PDA seeds
pub const SEED_PROTOCOL: &[u8] = b"protocol";
pub const SEED_ESCROW: &[u8] = b"escrow";
pub const SEED_VAULT: &[u8] = b"vault";
pub const SEED_REPUTATION: &[u8] = b"reputation";
pub const SEED_VERIFICATION: &[u8] = b"verification";
pub const SEED_PROTOCOL_VAULT: &[u8] = b"protocol_vault";
pub const SEED_POLICY: &[u8] = b"policy";

// Staking
pub const MIN_STAKE_LAMPORTS: u64 = 2_000_000_000; // 2 SOL

// Fees
pub const DEFAULT_FEE_BPS: u16 = 5; // 0.05%

// Reputation
pub const INITIAL_REPUTATION: u16 = 1000;
pub const MIN_REPUTATION: u16 = 0;
pub const MAX_REPUTATION: u16 = 2000;
pub const BAN_THRESHOLD: u16 = 100;

// Oracle
pub const PRICE_TOLERANCE_BPS: u16 = 100; // 1%
pub const MAX_PRICE_AGE_SECS: i64 = 300; // 5 min (generous for test environments)

// Claim
pub const MAX_CLAIM_REASONING_LEN: usize = 256;

// Escrow
pub const MAX_ESCROW_LIFETIME_SECS: i64 = 24 * 3600; // 24 hours

// ELO K-factors
pub const K_FACTOR_NEW: i32 = 40;  // < 50 verifications
pub const K_FACTOR_MID: i32 = 20;  // 50-200 verifications
pub const K_FACTOR_VET: i32 = 10;  // 200+ verifications

// Score deltas (base values, scaled by K-factor)
pub const SCORE_PASS_BASE: i32 = 20;
pub const SCORE_FAIL_HASH: i32 = -65;
pub const SCORE_FAIL_DATA: i32 = -40;
pub const SCORE_FAIL_POLICY: i32 = -30;
pub const SCORE_TIMEOUT: i32 = -10;
