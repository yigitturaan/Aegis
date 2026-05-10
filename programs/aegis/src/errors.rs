use anchor_lang::prelude::*;

#[error_code]
pub enum AegisError {
    #[msg("Stake amount is below the required minimum")]
    InvalidStake,

    #[msg("Escrow is not in the expected status for this operation")]
    InvalidEscrowStatus,

    #[msg("Escrow has expired")]
    EscrowExpired,

    #[msg("Escrow has not expired yet")]
    EscrowNotExpired,

    #[msg("Agent does not match the escrow's authorized agent")]
    AgentMismatch,

    #[msg("Owner does not match the escrow's owner")]
    OwnerMismatch,

    #[msg("Claim hash does not match the committed hash")]
    HashMismatch,

    #[msg("Claim has expired")]
    ClaimExpired,

    #[msg("Price feed account is invalid")]
    InvalidPriceFeed,

    #[msg("Price feed data is stale")]
    StalePriceFeed,

    #[msg("Price deviation exceeds the allowed tolerance")]
    PriceDeviationTooHigh,

    #[msg("Balance verification failed")]
    InvalidBalance,

    #[msg("Account data is invalid or could not be deserialized")]
    InvalidAccountData,

    #[msg("Transaction exceeds the agent's spending limit")]
    SpendingLimitExceeded,

    #[msg("Target program is not on the whitelist")]
    ProgramNotWhitelisted,

    #[msg("Slippage exceeds the allowed maximum")]
    SlippageTooHigh,

    #[msg("Drawdown limit has been reached")]
    DrawdownLimitReached,

    #[msg("Agent is banned due to low reputation")]
    AgentBanned,

    #[msg("Agent reputation is below the required threshold")]
    ReputationTooLow,

    #[msg("Protocol is paused")]
    ProtocolPaused,

    #[msg("Arithmetic overflow")]
    NumericOverflow,

    #[msg("Intent ID is invalid")]
    InvalidIntentId,

    #[msg("Claim reasoning exceeds the maximum length")]
    ClaimReasoningTooLong,

    #[msg("Claim action is not supported")]
    UnsupportedAction,

    #[msg("Escrow has already been verified")]
    AlreadyVerified,

    #[msg("Agent has no stake to slash")]
    NothingToSlash,
}
