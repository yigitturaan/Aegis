use anchor_lang::prelude::*;
use anchor_lang::solana_program::hash::hashv;
use crate::state::AgentClaim;

pub fn canonical_claim_hash(claim: &AgentClaim) -> Result<[u8; 32]> {
    let bytes = claim.try_to_vec()?;
    Ok(hashv(&[&bytes]).to_bytes())
}
