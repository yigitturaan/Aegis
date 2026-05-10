use anchor_lang::prelude::*;
use crate::state::AgentClaim;
use crate::constants::*;
use crate::errors::AegisError;
use crate::utils::deviation_bps;
use super::{Verifier, VerificationResult};

const PYTH_RECEIVER_PROGRAM_ID: Pubkey =
    anchor_lang::solana_program::pubkey!("rec5EKMGg6MxZYaMdyBfgwp4d5rB9T1VQH5pJv5LtFJ");

pub struct PriceVerifier;

impl<'info> Verifier<'info> for PriceVerifier {
    fn verify(
        claim: &AgentClaim,
        accounts: &[AccountInfo<'info>],
        _now: i64,
    ) -> Result<VerificationResult> {
        let price_update_info = &accounts[0];

        require!(
            price_update_info.owner == &PYTH_RECEIVER_PROGRAM_ID,
            AegisError::InvalidPriceFeed
        );

        let data = price_update_info.try_borrow_data()?;
        let pyth_price = parse_pyth_price_update_v2(&data, &claim.price_feed)?;

        let clock = Clock::get()?;
        let age = clock.unix_timestamp.saturating_sub(pyth_price.publish_time);
        if age > MAX_PRICE_AGE_SECS {
            return Err(error!(AegisError::StalePriceFeed));
        }

        let normalized_oracle = normalize_pyth_price(pyth_price.price, pyth_price.exponent, 6)?;

        let dev = deviation_bps(normalized_oracle, claim.claimed_price);
        if dev > PRICE_TOLERANCE_BPS {
            return Ok(VerificationResult::Failed {
                code: 2,
                reason: "price deviation exceeds tolerance",
            });
        }

        Ok(VerificationResult::Passed {
            oracle_price: normalized_oracle,
            deviation_bps: dev,
        })
    }
}

#[derive(Clone, Copy)]
pub struct PythPrice {
    pub price: i64,
    pub conf: u64,
    pub exponent: i32,
    pub publish_time: i64,
}

// PriceUpdateV2 layout (after 8-byte Anchor discriminator):
//   write_authority: Pubkey (32)
//   verification_level: enum (1 tag + optional 1 byte)
//   price_message: PriceFeedMessage {
//     feed_id: [u8;32], price: i64, conf: u64, exponent: i32,
//     publish_time: i64, prev_publish_time: i64, ema_price: i64, ema_conf: u64
//   }
//   posted_slot: u64
fn parse_pyth_price_update_v2(data: &[u8], expected_feed_id: &[u8; 32]) -> Result<PythPrice> {
    // min size: 8 (disc) + 32 (write_auth) + 1 (verif tag Full) + 32+8+8+4+8+8+8+8 (msg) + 8 (slot)
    require!(data.len() >= 8 + 32 + 1 + 84 + 8, AegisError::InvalidPriceFeed);

    let mut offset = 8; // skip discriminator

    offset += 32; // skip write_authority

    // verification_level: 0=Partial(u8), 1=Full
    let verif_tag = data[offset];
    offset += 1;
    if verif_tag == 0 {
        offset += 1; // skip num_signatures for Partial
    }
    // For Full, tag is already consumed

    // PriceFeedMessage starts here
    require!(offset + 84 <= data.len(), AegisError::InvalidPriceFeed);

    let feed_id: &[u8] = &data[offset..offset + 32];
    require!(feed_id == expected_feed_id, AegisError::InvalidPriceFeed);
    offset += 32;

    let price = i64::from_le_bytes(data[offset..offset + 8].try_into().unwrap());
    offset += 8;

    let conf = u64::from_le_bytes(data[offset..offset + 8].try_into().unwrap());
    offset += 8;

    let exponent = i32::from_le_bytes(data[offset..offset + 4].try_into().unwrap());
    offset += 4;

    let publish_time = i64::from_le_bytes(data[offset..offset + 8].try_into().unwrap());

    Ok(PythPrice {
        price,
        conf,
        exponent,
        publish_time,
    })
}

pub fn normalize_pyth_price(price: i64, expo: i32, target_decimals: u32) -> Result<u64> {
    require!(price > 0, AegisError::InvalidPriceFeed);

    let adjustment = target_decimals as i32 + expo;

    let result = if adjustment >= 0 {
        (price as u128)
            .checked_mul(10u128.pow(adjustment as u32))
            .ok_or_else(|| error!(AegisError::NumericOverflow))?
    } else {
        let divisor = 10u128.pow((-adjustment) as u32);
        (price as u128)
            .checked_div(divisor)
            .ok_or_else(|| error!(AegisError::NumericOverflow))?
    };

    u64::try_from(result).map_err(|_| error!(AegisError::NumericOverflow))
}
