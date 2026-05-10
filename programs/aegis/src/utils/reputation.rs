use anchor_lang::prelude::*;
use crate::state::ReputationAccount;
use crate::constants::*;
use crate::utils::math::k_factor;

pub fn update_reputation_pass(reputation: &mut ReputationAccount, volume: u64) {
    let k = k_factor(reputation.total_verifications);
    let delta = (SCORE_PASS_BASE * k) / K_FACTOR_NEW;

    reputation.score = reputation.score.saturating_add(delta as u16).min(MAX_REPUTATION);
    reputation.total_verifications += 1;
    reputation.passed += 1;
    reputation.total_volume = reputation.total_volume.saturating_add(volume);
    reputation.last_verified = Clock::get().unwrap().unix_timestamp;
}

pub fn update_reputation_fail(reputation: &mut ReputationAccount, failure_code: u8) {
    let k = k_factor(reputation.total_verifications);

    let base_delta = match failure_code {
        1 => SCORE_FAIL_HASH,
        2 => SCORE_FAIL_DATA,
        3 => SCORE_FAIL_POLICY,
        _ => SCORE_TIMEOUT,
    };

    let delta = (base_delta * k) / K_FACTOR_NEW;
    let abs_delta = delta.unsigned_abs() as u16;

    reputation.score = reputation.score.saturating_sub(abs_delta);
    reputation.total_verifications += 1;
    reputation.failed += 1;
    reputation.last_verified = Clock::get().unwrap().unix_timestamp;

    if reputation.score < BAN_THRESHOLD {
        reputation.is_banned = true;
    }
}

pub fn apply_timeout_score(reputation: &mut ReputationAccount) {
    let k = k_factor(reputation.total_verifications);
    let delta = (SCORE_TIMEOUT * k) / K_FACTOR_NEW;
    let abs_delta = delta.unsigned_abs() as u16;

    reputation.score = reputation.score.saturating_sub(abs_delta);
    reputation.total_verifications += 1;
    reputation.failed += 1;
    reputation.last_verified = Clock::get().unwrap().unix_timestamp;

    if reputation.score < BAN_THRESHOLD {
        reputation.is_banned = true;
    }
}
