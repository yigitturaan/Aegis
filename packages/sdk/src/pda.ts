import { PublicKey } from "@solana/web3.js";
import {
  AEGIS_PROGRAM_ID,
  SEED_PROTOCOL,
  SEED_ESCROW,
  SEED_VAULT,
  SEED_REPUTATION,
  SEED_VERIFICATION,
  SEED_PROTOCOL_VAULT,
  SEED_POLICY,
} from "./constants";

export function findProtocolPda(
  programId = AEGIS_PROGRAM_ID
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([SEED_PROTOCOL], programId);
}

export function findEscrowPda(
  intentId: Uint8Array,
  owner: PublicKey,
  programId = AEGIS_PROGRAM_ID
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_ESCROW, Buffer.from(intentId), owner.toBuffer()],
    programId
  );
}

export function findVaultPda(
  tokenMint: PublicKey,
  programId = AEGIS_PROGRAM_ID
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_VAULT, tokenMint.toBuffer()],
    programId
  );
}

export function findReputationPda(
  agent: PublicKey,
  programId = AEGIS_PROGRAM_ID
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_REPUTATION, agent.toBuffer()],
    programId
  );
}

export function findVerificationPda(
  intentId: Uint8Array,
  agent: PublicKey,
  programId = AEGIS_PROGRAM_ID
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_VERIFICATION, Buffer.from(intentId), agent.toBuffer()],
    programId
  );
}

export function findProtocolVaultPda(
  programId = AEGIS_PROGRAM_ID
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([SEED_PROTOCOL_VAULT], programId);
}

export function findPolicyConfigPda(
  owner: PublicKey,
  agent: PublicKey,
  programId = AEGIS_PROGRAM_ID
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEED_POLICY, owner.toBuffer(), agent.toBuffer()],
    programId
  );
}
