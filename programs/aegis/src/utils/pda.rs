use anchor_lang::prelude::Pubkey;
use crate::constants::*;

pub fn protocol_pda(program_id: &Pubkey) -> (Pubkey, u8) {
    Pubkey::find_program_address(&[SEED_PROTOCOL], program_id)
}

pub fn escrow_pda(intent_id: &[u8; 16], owner: &Pubkey, program_id: &Pubkey) -> (Pubkey, u8) {
    Pubkey::find_program_address(
        &[SEED_ESCROW, intent_id.as_ref(), owner.as_ref()],
        program_id,
    )
}

pub fn vault_pda(token_mint: &Pubkey, program_id: &Pubkey) -> (Pubkey, u8) {
    Pubkey::find_program_address(
        &[SEED_VAULT, token_mint.as_ref()],
        program_id,
    )
}

pub fn reputation_pda(agent: &Pubkey, program_id: &Pubkey) -> (Pubkey, u8) {
    Pubkey::find_program_address(
        &[SEED_REPUTATION, agent.as_ref()],
        program_id,
    )
}

pub fn verification_pda(
    intent_id: &[u8; 16],
    agent: &Pubkey,
    program_id: &Pubkey,
) -> (Pubkey, u8) {
    Pubkey::find_program_address(
        &[SEED_VERIFICATION, intent_id.as_ref(), agent.as_ref()],
        program_id,
    )
}

pub fn protocol_vault_pda(program_id: &Pubkey) -> (Pubkey, u8) {
    Pubkey::find_program_address(&[SEED_PROTOCOL_VAULT], program_id)
}

pub fn policy_pda(owner: &Pubkey, agent: &Pubkey, program_id: &Pubkey) -> (Pubkey, u8) {
    Pubkey::find_program_address(
        &[SEED_POLICY, owner.as_ref(), agent.as_ref()],
        program_id,
    )
}
