import { describe, it, expect } from "vitest";
import { Keypair, PublicKey } from "@solana/web3.js";
import {
  AegisClient,
  generateIntentId,
  intentIdToHex,
  hexToIntentId,
  bigintToBN,
  bnToBigint,
  failureCodeToReason,
  findProtocolPda,
  findEscrowPda,
  findVaultPda,
  findReputationPda,
  findVerificationPda,
  findPolicyConfigPda,
  findProtocolVaultPda,
  AEGIS_PROGRAM_ID,
} from "../src";

describe("Intent ID utils", () => {
  it("generates 16-byte IDs", () => {
    const id = generateIntentId();
    expect(id.length).toBe(16);
  });

  it("generates unique IDs", () => {
    const a = generateIntentId();
    const b = generateIntentId();
    expect(Buffer.from(a)).not.toEqual(Buffer.from(b));
  });

  it("round-trips hex conversion", () => {
    const id = generateIntentId();
    const hex = intentIdToHex(id);
    expect(hex.length).toBe(32);
    const back = hexToIntentId(hex);
    expect(Buffer.from(back)).toEqual(Buffer.from(id));
  });

  it("rejects invalid hex length", () => {
    expect(() => hexToIntentId("abc")).toThrow("32 characters");
  });
});

describe("BN conversion utils", () => {
  it("converts bigint to BN and back", () => {
    const values = [0n, 1n, 2_000_000_000n, 9007199254740991n];
    for (const v of values) {
      expect(bnToBigint(bigintToBN(v))).toBe(v);
    }
  });
});

describe("failureCodeToReason", () => {
  it("maps known codes", () => {
    expect(failureCodeToReason(0)).toBe("none");
    expect(failureCodeToReason(1)).toBe("hash_mismatch");
    expect(failureCodeToReason(2)).toBe("oracle_mismatch");
    expect(failureCodeToReason(3)).toBe("policy_denied");
    expect(failureCodeToReason(4)).toBe("balance_check_failed");
    expect(failureCodeToReason(5)).toBe("claim_expired");
  });

  it("handles unknown codes", () => {
    expect(failureCodeToReason(99)).toBe("unknown(99)");
  });
});

describe("PDA derivation", () => {
  const programId = AEGIS_PROGRAM_ID;

  it("findProtocolPda is deterministic", () => {
    const [a] = findProtocolPda(programId);
    const [b] = findProtocolPda(programId);
    expect(a.equals(b)).toBe(true);
  });

  it("findEscrowPda varies by intentId", () => {
    const owner = Keypair.generate().publicKey;
    const id1 = new Uint8Array(16).fill(1);
    const id2 = new Uint8Array(16).fill(2);
    const [a] = findEscrowPda(id1, owner, programId);
    const [b] = findEscrowPda(id2, owner, programId);
    expect(a.equals(b)).toBe(false);
  });

  it("findEscrowPda varies by owner", () => {
    const id = new Uint8Array(16).fill(1);
    const [a] = findEscrowPda(id, Keypair.generate().publicKey, programId);
    const [b] = findEscrowPda(id, Keypair.generate().publicKey, programId);
    expect(a.equals(b)).toBe(false);
  });

  it("findVaultPda is deterministic for same mint", () => {
    const mint = Keypair.generate().publicKey;
    const [a] = findVaultPda(mint, programId);
    const [b] = findVaultPda(mint, programId);
    expect(a.equals(b)).toBe(true);
  });

  it("findReputationPda is deterministic for same agent", () => {
    const agent = Keypair.generate().publicKey;
    const [a] = findReputationPda(agent, programId);
    const [b] = findReputationPda(agent, programId);
    expect(a.equals(b)).toBe(true);
  });

  it("findPolicyConfigPda varies by owner+agent", () => {
    const owner = Keypair.generate().publicKey;
    const agent1 = Keypair.generate().publicKey;
    const agent2 = Keypair.generate().publicKey;
    const [a] = findPolicyConfigPda(owner, agent1, programId);
    const [b] = findPolicyConfigPda(owner, agent2, programId);
    expect(a.equals(b)).toBe(false);
  });
});

describe("AegisClient construction", () => {
  it("creates with Keypair wallet", () => {
    const kp = Keypair.generate();
    const client = new AegisClient({
      rpcUrl: "https://api.devnet.solana.com",
      wallet: kp,
    });
    expect(client.programId.equals(AEGIS_PROGRAM_ID)).toBe(true);
    expect(client.program).toBeDefined();
    expect(client.provider).toBeDefined();
  });

  it("accepts custom programId", () => {
    const customId = Keypair.generate().publicKey;
    const client = new AegisClient({
      rpcUrl: "https://api.devnet.solana.com",
      wallet: Keypair.generate(),
      programId: customId,
    });
    expect(client.programId.equals(customId)).toBe(true);
  });
});

describe("AegisClient read methods (devnet)", () => {
  it("fetches protocol state from devnet", async () => {
    const client = new AegisClient({
      rpcUrl: "https://api.devnet.solana.com",
      wallet: Keypair.generate(),
    });

    const protocol = await client.getProtocol();
    expect(protocol).toBeDefined();
    expect(protocol.admin).toBeDefined();
    expect(protocol.feeBps).toBe(5);
    expect(protocol.paused).toBe(false);
  }, 15000);

  it("returns null for non-existent reputation", async () => {
    const client = new AegisClient({
      rpcUrl: "https://api.devnet.solana.com",
      wallet: Keypair.generate(),
    });

    const rep = await client.getReputation(Keypair.generate().publicKey);
    expect(rep).toBeNull();
  }, 15000);
});
