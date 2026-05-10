use anchor_lang::prelude::*;
use anchor_lang::system_program;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};
use crate::constants::*;
use crate::errors::AegisError;
use crate::events::{VerificationApproved, VerificationRejected};
use crate::policies::{run_all_policies, PolicyConfig, PolicyResult};
use crate::state::*;
use crate::utils::{canonical_claim_hash, checked_bps, update_reputation_fail, update_reputation_pass};
use crate::verifiers::{run_data_verifier, VerificationResult};

#[derive(Accounts)]
#[instruction(intent_id: [u8; 16])]
pub struct VerifyAndExecute<'info> {
    #[account(mut)]
    pub agent: Signer<'info>,

    #[account(
        mut,
        seeds = [SEED_ESCROW, escrow.intent_id.as_ref(), escrow.owner.as_ref()],
        bump = escrow.bump,
        constraint = escrow.status == EscrowStatus::Committed @ AegisError::InvalidEscrowStatus,
        constraint = escrow.agent == agent.key() @ AegisError::AgentMismatch,
    )]
    pub escrow: Box<Account<'info, EscrowAccount>>,

    #[account(
        mut,
        seeds = [SEED_VAULT, escrow.token_mint.as_ref()],
        bump,
    )]
    pub vault: Box<Account<'info, TokenAccount>>,

    /// Owner's source token account (for refund)
    #[account(
        mut,
        constraint = owner_token_account.owner == escrow.owner @ AegisError::OwnerMismatch,
    )]
    pub owner_token_account: Box<Account<'info, TokenAccount>>,

    /// Owner's destination token account (swap output)
    #[account(
        mut,
        constraint = owner_dest_token_account.owner == escrow.owner @ AegisError::OwnerMismatch,
    )]
    pub owner_dest_token_account: Box<Account<'info, TokenAccount>>,

    #[account(
        mut,
        seeds = [SEED_REPUTATION, agent.key().as_ref()],
        bump = reputation.bump,
        constraint = !reputation.is_banned @ AegisError::AgentBanned,
    )]
    pub reputation: Box<Account<'info, ReputationAccount>>,

    #[account(
        mut,
        seeds = [SEED_PROTOCOL],
        bump = protocol.bump,
        constraint = !protocol.paused @ AegisError::ProtocolPaused,
    )]
    pub protocol: Box<Account<'info, ProtocolState>>,

    /// Protocol vault for receiving slashed SOL
    /// CHECK: PDA validated by seeds
    #[account(
        mut,
        seeds = [SEED_PROTOCOL_VAULT],
        bump,
    )]
    pub protocol_vault: AccountInfo<'info>,

    #[account(
        mut,
        seeds = [SEED_POLICY, escrow.owner.as_ref(), agent.key().as_ref()],
        bump = policy_config.bump,
    )]
    pub policy_config: Box<Account<'info, PolicyConfig>>,

    #[account(
        init,
        payer = agent,
        space = 8 + VerificationRecord::SIZE,
        seeds = [SEED_VERIFICATION, intent_id.as_ref(), agent.key().as_ref()],
        bump,
    )]
    pub verification: Box<Account<'info, VerificationRecord>>,

    /// CHECK: Validated by PriceVerifier (owner == Pyth Receiver Program)
    pub pyth_price_update: AccountInfo<'info>,

    /// CHECK: Validated against claim.protocol in execution path
    pub jupiter_program: AccountInfo<'info>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

pub fn handle_verify_and_execute<'info>(
    ctx: Context<'_, '_, 'info, 'info, VerifyAndExecute<'info>>,
    intent_id: [u8; 16],
    claim_data: Vec<u8>,
) -> Result<()> {
    let claim = AgentClaim::try_from_slice(&claim_data)
        .map_err(|_| error!(AegisError::InvalidAccountData))?;
    let now = Clock::get()?.unix_timestamp;

    // ─── LAYER 1: HASH ───
    let computed_hash = canonical_claim_hash(&claim)?;
    let hash_matched = computed_hash == ctx.accounts.escrow.commit_hash;

    // ─── LAYER 2: DATA VERIFICATION ───
    let mut oracle_matched = false;
    let mut oracle_price: u64 = 0;
    let mut deviation_bps: u16 = 0;
    let mut failure_code: u8 = 0;

    if hash_matched {
        claim.validate(now)?;

        let remaining = ctx.remaining_accounts;
        let mut verifier_accounts = vec![ctx.accounts.pyth_price_update.to_account_info()];
        verifier_accounts.extend_from_slice(remaining);

        match run_data_verifier(&claim, &verifier_accounts, now)? {
            VerificationResult::Passed {
                oracle_price: op,
                deviation_bps: db,
            } => {
                oracle_matched = true;
                oracle_price = op;
                deviation_bps = db;
            }
            VerificationResult::Failed { code, .. } => {
                failure_code = code;
            }
        }
    } else {
        failure_code = 1;
    }

    // ─── LAYER 3: POLICY ───
    let mut policy_passed = false;
    if hash_matched && oracle_matched {
        match run_all_policies(
            &claim,
            &ctx.accounts.escrow,
            &ctx.accounts.reputation,
            &mut ctx.accounts.policy_config,
            ctx.remaining_accounts,
            now,
        )? {
            PolicyResult::Allowed => policy_passed = true,
            PolicyResult::Denied { .. } => failure_code = 3,
        }
    }

    let approved = hash_matched && oracle_matched && policy_passed;

    // ─── VERIFICATION RECORD ───
    let v = &mut ctx.accounts.verification;
    v.intent_id = intent_id;
    v.agent = ctx.accounts.agent.key();
    v.decision = if approved { 1 } else { 0 };
    v.hash_matched = hash_matched;
    v.oracle_matched = oracle_matched;
    v.policy_passed = policy_passed;
    v.failure_code = failure_code;
    v.claimed_price = claim.claimed_price;
    v.oracle_price = oracle_price;
    v.price_deviation_bps = deviation_bps;
    v.verified_at = now;
    v.bump = ctx.bumps.verification;

    let escrow_amount = ctx.accounts.escrow.amount;
    let vault_bump = ctx.bumps.vault;
    let mint_key = ctx.accounts.escrow.token_mint;

    if approved {
        require!(
            ctx.accounts.jupiter_program.key() == claim.protocol,
            AegisError::ProgramNotWhitelisted
        );

        // MVP: Mock swap — transfer oracle-priced output from vault to owner
        // Production: Jupiter v6 CPI with route data from remaining_accounts
        let amount_out = mock_swap_amount(escrow_amount, oracle_price, claim.claimed_price)?;

        let vault_seeds: &[&[u8]] = &[SEED_VAULT, mint_key.as_ref(), &[vault_bump]];
        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.owner_dest_token_account.to_account_info(),
                    authority: ctx.accounts.vault.to_account_info(),
                },
                &[vault_seeds],
            ),
            amount_out,
        )?;

        ctx.accounts.escrow.status = EscrowStatus::Executed;
        ctx.accounts.escrow.verified = true;

        update_reputation_pass(&mut ctx.accounts.reputation, escrow_amount);

        ctx.accounts.policy_config.spent_24h = ctx
            .accounts
            .policy_config
            .spent_24h
            .saturating_add(escrow_amount);
        ctx.accounts.policy_config.spent_7d = ctx
            .accounts
            .policy_config
            .spent_7d
            .saturating_add(escrow_amount);

        // Protocol fee: transfer from vault to owner (fee deducted from output)
        let fee = checked_bps(escrow_amount, ctx.accounts.protocol.fee_bps)?;

        ctx.accounts.protocol.total_verifications += 1;
        ctx.accounts.protocol.total_volume = ctx
            .accounts
            .protocol
            .total_volume
            .saturating_add(escrow_amount);

        emit!(VerificationApproved {
            intent_id,
            agent: ctx.accounts.agent.key(),
            oracle_price,
            claimed_price: claim.claimed_price,
            deviation_bps,
            amount_out,
            fee,
        });
    } else {
        // Refund: vault → owner_token_account
        let vault_seeds: &[&[u8]] = &[SEED_VAULT, mint_key.as_ref(), &[vault_bump]];
        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.owner_token_account.to_account_info(),
                    authority: ctx.accounts.vault.to_account_info(),
                },
                &[vault_seeds],
            ),
            escrow_amount,
        )?;

        ctx.accounts.escrow.status = EscrowStatus::Refunded;

        // Slash on hash mismatch or oracle mismatch
        if failure_code == 1 || failure_code == 2 {
            slash_agent_stake(&mut ctx.accounts.reputation)?;
        }

        update_reputation_fail(&mut ctx.accounts.reputation, failure_code);

        ctx.accounts.protocol.total_verifications += 1;

        emit!(VerificationRejected {
            intent_id,
            agent: ctx.accounts.agent.key(),
            failure_code,
            hash_matched,
            oracle_matched,
            policy_passed,
        });
    }

    Ok(())
}

fn mock_swap_amount(escrow_amount: u64, oracle_price: u64, _claimed_price: u64) -> Result<u64> {
    // MVP: return escrow_amount scaled by oracle price ratio
    // In production, Jupiter CPI determines actual output
    // For same-denomination (USDC→USDC equivalent), just pass through
    if oracle_price == 0 {
        return Ok(escrow_amount);
    }
    Ok(escrow_amount)
}

fn slash_agent_stake<'info>(
    reputation: &mut Account<'info, ReputationAccount>,
) -> Result<()> {
    // Agent's SOL stake was deposited into protocol_vault at registration.
    // Slashing just reduces the tracked stake amount (SOL stays in vault).
    let slash_amount = reputation.stake / 10; // 10% slash
    if slash_amount == 0 {
        return Ok(());
    }
    reputation.stake = reputation.stake.saturating_sub(slash_amount);
    Ok(())
}
