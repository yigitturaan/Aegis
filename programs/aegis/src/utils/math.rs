use anchor_lang::prelude::*;
use crate::errors::AegisError;
use crate::constants::*;

pub fn checked_bps(amount: u64, bps: u16) -> Result<u64> {
    (amount as u128)
        .checked_mul(bps as u128)
        .and_then(|v| v.checked_div(10_000))
        .and_then(|v| u64::try_from(v).ok())
        .ok_or_else(|| error!(AegisError::NumericOverflow))
}

pub fn abs_diff_u64(a: u64, b: u64) -> u64 {
    if a > b { a - b } else { b - a }
}

pub fn deviation_bps(actual: u64, claimed: u64) -> u16 {
    if claimed == 0 {
        return u16::MAX;
    }
    let diff = abs_diff_u64(actual, claimed) as u128;
    let bps = diff
        .checked_mul(10_000)
        .and_then(|v| v.checked_div(claimed as u128))
        .unwrap_or(u16::MAX as u128);
    if bps > u16::MAX as u128 {
        u16::MAX
    } else {
        bps as u16
    }
}

pub fn k_factor(total_verifications: u32) -> i32 {
    if total_verifications < 50 {
        K_FACTOR_NEW
    } else if total_verifications < 200 {
        K_FACTOR_MID
    } else {
        K_FACTOR_VET
    }
}
