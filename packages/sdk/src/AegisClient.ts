import {
  Connection,
  PublicKey,
  Keypair,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  Commitment,
  AccountMeta,
} from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import * as anchor from "@coral-xyz/anchor";
import { Program, AnchorProvider, BN, Wallet } from "@coral-xyz/anchor";

import { AEGIS_PROGRAM_ID } from "./constants";
import {
  findProtocolPda,
  findProtocolVaultPda,
  findEscrowPda,
  findVaultPda,
  findReputationPda,
  findVerificationPda,
  findPolicyConfigPda,
} from "./pda";
import { serializeClaim, canonicalClaimHash } from "./canonical";
import { AgentClaim } from "./types";
import { generateIntentId } from "./utils/intent";
import { bigintToBN, bnToBigint, failureCodeToReason } from "./utils/convert";
import AegisIDL from "./idl/aegis.json";

export interface TxResult {
  signature: string;
}

export interface VerifyResult {
  verified: boolean;
  outputAmount?: bigint;
  failureReason?: string;
  newReputationScore: number;
}

export interface LockResult {
  intentId: Uint8Array;
  signature: string;
  escrowPda: PublicKey;
}

export interface AegisClientConfig {
  rpcUrl: string;
  programId?: PublicKey;
  wallet: Wallet | Keypair;
  commitment?: Commitment;
}

export class AegisClient {
  readonly program: Program;
  readonly provider: AnchorProvider;
  readonly programId: PublicKey;
  private readonly connection: Connection;

  constructor(config: AegisClientConfig) {
    this.programId = config.programId ?? AEGIS_PROGRAM_ID;
    this.connection = new Connection(
      config.rpcUrl,
      config.commitment ?? "confirmed"
    );

    const wallet =
      config.wallet instanceof Keypair
        ? new anchor.Wallet(config.wallet)
        : config.wallet;

    this.provider = new AnchorProvider(this.connection, wallet, {
      commitment: config.commitment ?? "confirmed",
    });

    this.program = new Program(AegisIDL as any, this.provider);
  }

  // ─── ADMIN ───

  async initialize(args: {
    treasury: PublicKey;
    minStake: bigint;
    feeBps: number;
  }): Promise<TxResult> {
    const [protocolPda] = findProtocolPda(this.programId);
    const [protocolVaultPda] = findProtocolVaultPda(this.programId);

    const signature = await this.program.methods
      .initialize(args.treasury, bigintToBN(args.minStake), args.feeBps)
      .accounts({
        admin: this.provider.wallet.publicKey,
        protocol: protocolPda,
        protocolVault: protocolVaultPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return { signature };
  }

  // ─── AGENT SIDE ───

  async registerAgent(args: { stakeAmount: bigint }): Promise<TxResult> {
    const agent = this.provider.wallet.publicKey;
    const [reputationPda] = findReputationPda(agent, this.programId);
    const [protocolPda] = findProtocolPda(this.programId);
    const [protocolVaultPda] = findProtocolVaultPda(this.programId);

    const signature = await this.program.methods
      .registerAgent(bigintToBN(args.stakeAmount))
      .accounts({
        agent,
        reputation: reputationPda,
        protocol: protocolPda,
        protocolVault: protocolVaultPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return { signature };
  }

  async commit(args: {
    intentId: Uint8Array;
    claimHash: Uint8Array;
    escrowOwner: PublicKey;
  }): Promise<TxResult> {
    const agent = this.provider.wallet.publicKey;
    const [escrowPda] = findEscrowPda(
      args.intentId,
      args.escrowOwner,
      this.programId
    );
    const [reputationPda] = findReputationPda(agent, this.programId);

    const signature = await this.program.methods
      .commit(
        Array.from(args.intentId),
        Array.from(args.claimHash)
      )
      .accounts({
        agent,
        escrow: escrowPda,
        agentReputation: reputationPda,
      })
      .rpc();

    return { signature };
  }

  async verifyAndExecute(args: {
    intentId: Uint8Array;
    claim: AgentClaim;
    escrowOwner: PublicKey;
    ownerTokenAccount: PublicKey;
    ownerDestTokenAccount: PublicKey;
    tokenMint: PublicKey;
    pythPriceUpdate: PublicKey;
    jupiterProgram: PublicKey;
    remainingAccounts?: AccountMeta[];
  }): Promise<TxResult> {
    const agent = this.provider.wallet.publicKey;
    const [escrowPda] = findEscrowPda(
      args.intentId,
      args.escrowOwner,
      this.programId
    );
    const [vaultPda] = findVaultPda(args.tokenMint, this.programId);
    const [reputationPda] = findReputationPda(agent, this.programId);
    const [protocolPda] = findProtocolPda(this.programId);
    const [protocolVaultPda] = findProtocolVaultPda(this.programId);
    const [policyPda] = findPolicyConfigPda(
      args.escrowOwner,
      agent,
      this.programId
    );
    const [verificationPda] = findVerificationPda(
      args.intentId,
      agent,
      this.programId
    );

    const claimData = serializeClaim(args.claim);

    const builder = this.program.methods
      .verifyAndExecute(Array.from(args.intentId), claimData)
      .accounts({
        agent,
        escrow: escrowPda,
        vault: vaultPda,
        ownerTokenAccount: args.ownerTokenAccount,
        ownerDestTokenAccount: args.ownerDestTokenAccount,
        reputation: reputationPda,
        protocol: protocolPda,
        protocolVault: protocolVaultPda,
        policyConfig: policyPda,
        verification: verificationPda,
        pythPriceUpdate: args.pythPriceUpdate,
        jupiterProgram: args.jupiterProgram,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      });

    if (args.remainingAccounts?.length) {
      builder.remainingAccounts(args.remainingAccounts);
    }

    const signature = await builder.rpc();
    return { signature };
  }

  async submitAndExecute(args: {
    intentId: Uint8Array;
    claim: AgentClaim;
    escrowOwner: PublicKey;
    ownerTokenAccount: PublicKey;
    ownerDestTokenAccount: PublicKey;
    tokenMint: PublicKey;
    pythPriceUpdate: PublicKey;
    jupiterProgram: PublicKey;
    remainingAccounts?: AccountMeta[];
  }): Promise<VerifyResult> {
    const agent = this.provider.wallet.publicKey;
    const claimHash = canonicalClaimHash(args.claim);

    // Step 1: Commit
    await this.commit({
      intentId: args.intentId,
      claimHash,
      escrowOwner: args.escrowOwner,
    });

    // Step 2: Verify & Execute
    await this.verifyAndExecute(args);

    // Step 3: Read results
    const [verificationPda] = findVerificationPda(
      args.intentId,
      agent,
      this.programId
    );
    const record = await this.getVerificationRecord(args.intentId, agent);
    const reputation = await this.getReputation(agent);

    if (!record || !reputation) {
      throw new Error("Failed to read verification result");
    }

    return {
      verified: record.decision === 1,
      failureReason:
        record.decision === 0
          ? failureCodeToReason(record.failureCode)
          : undefined,
      newReputationScore: reputation.score,
    };
  }

  // ─── USER SIDE ───

  async lockEscrow(args: {
    agent: PublicKey;
    tokenMint: PublicKey;
    amount: bigint;
    expiry: number;
    ownerTokenAccount: PublicKey;
    intentId?: Uint8Array;
  }): Promise<LockResult> {
    const owner = this.provider.wallet.publicKey;
    const intentId = args.intentId ?? generateIntentId();

    const [escrowPda] = findEscrowPda(intentId, owner, this.programId);
    const [vaultPda] = findVaultPda(args.tokenMint, this.programId);
    const [reputationPda] = findReputationPda(args.agent, this.programId);
    const [protocolPda] = findProtocolPda(this.programId);

    const signature = await this.program.methods
      .lockEscrow(
        Array.from(intentId),
        bigintToBN(args.amount),
        bigintToBN(BigInt(args.expiry))
      )
      .accounts({
        owner,
        escrow: escrowPda,
        tokenMint: args.tokenMint,
        vault: vaultPda,
        ownerTokenAccount: args.ownerTokenAccount,
        agentReputation: reputationPda,
        protocol: protocolPda,
        agent: args.agent,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    return { intentId, signature, escrowPda };
  }

  async refund(args: {
    escrowPda: PublicKey;
    ownerTokenAccount: PublicKey;
  }): Promise<TxResult> {
    const escrow = await (this.program.account as any).escrowAccount.fetch(
      args.escrowPda
    );
    const [vaultPda] = findVaultPda(escrow.tokenMint, this.programId);
    const [reputationPda] = findReputationPda(
      escrow.agent,
      this.programId
    );

    const signature = await this.program.methods
      .refund()
      .accounts({
        payer: this.provider.wallet.publicKey,
        escrow: args.escrowPda,
        vault: vaultPda,
        ownerTokenAccount: args.ownerTokenAccount,
        reputation: reputationPda,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();

    return { signature };
  }

  async configurePolicy(args: {
    agent: PublicKey;
    dailySpendingLimit: bigint;
    weeklySpendingLimit: bigint;
    allowedPrograms: PublicKey[];
    maxSlippageBps: number;
    maxDrawdownPct: number;
    initialPortfolioValue: bigint;
  }): Promise<TxResult> {
    const owner = this.provider.wallet.publicKey;
    const [policyPda] = findPolicyConfigPda(owner, args.agent, this.programId);

    const signature = await this.program.methods
      .configurePolicy(
        args.agent,
        bigintToBN(args.dailySpendingLimit),
        bigintToBN(args.weeklySpendingLimit),
        args.allowedPrograms,
        args.maxSlippageBps,
        args.maxDrawdownPct,
        bigintToBN(args.initialPortfolioValue)
      )
      .accounts({
        owner,
        policyConfig: policyPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return { signature };
  }

  // ─── READ ───

  async getEscrow(
    intentId: Uint8Array,
    owner: PublicKey
  ): Promise<any | null> {
    const [pda] = findEscrowPda(intentId, owner, this.programId);
    try {
      return await (this.program.account as any).escrowAccount.fetch(pda);
    } catch {
      return null;
    }
  }

  async getReputation(agent: PublicKey): Promise<any | null> {
    const [pda] = findReputationPda(agent, this.programId);
    try {
      return await (this.program.account as any).reputationAccount.fetch(pda);
    } catch {
      return null;
    }
  }

  async getVerificationRecord(
    intentId: Uint8Array,
    agent: PublicKey
  ): Promise<any | null> {
    const [pda] = findVerificationPda(intentId, agent, this.programId);
    try {
      return await (this.program.account as any).verificationRecord.fetch(pda);
    } catch {
      return null;
    }
  }

  async getProtocol(): Promise<any> {
    const [pda] = findProtocolPda(this.programId);
    return await (this.program.account as any).protocolState.fetch(pda);
  }

  async getPolicyConfig(
    owner: PublicKey,
    agent: PublicKey
  ): Promise<any | null> {
    const [pda] = findPolicyConfigPda(owner, agent, this.programId);
    try {
      return await (this.program.account as any).policyConfig.fetch(pda);
    } catch {
      return null;
    }
  }

  // ─── SUBSCRIPTIONS ───

  onVerificationApproved(
    callback: (event: any, slot: number) => void
  ): number {
    return this.program.addEventListener(
      "VerificationApproved" as any,
      callback as any
    );
  }

  onVerificationRejected(
    callback: (event: any, slot: number) => void
  ): number {
    return this.program.addEventListener(
      "VerificationRejected" as any,
      callback as any
    );
  }

  onEscrowLocked(
    callback: (event: any, slot: number) => void
  ): number {
    return this.program.addEventListener(
      "EscrowLocked" as any,
      callback as any
    );
  }

  onAgentRegistered(
    callback: (event: any, slot: number) => void
  ): number {
    return this.program.addEventListener(
      "AgentRegistered" as any,
      callback as any
    );
  }

  async removeEventListener(listenerId: number): Promise<void> {
    await this.program.removeEventListener(listenerId);
  }

  onEscrowUpdate(
    intentId: Uint8Array,
    owner: PublicKey,
    callback: (account: any) => void
  ): () => void {
    const [pda] = findEscrowPda(intentId, owner, this.programId);
    const subId = this.connection.onAccountChange(pda, (accountInfo) => {
      try {
        const decoded = this.program.coder.accounts.decode(
          "EscrowAccount" as any,
          accountInfo.data
        );
        callback(decoded);
      } catch {
        // ignore decode errors
      }
    });
    return () => {
      this.connection.removeAccountChangeListener(subId);
    };
  }

  onAnyAgentReputation(
    callback: (rep: any) => void
  ): () => void {
    const subId = this.connection.onProgramAccountChange(
      this.programId,
      (keyedAccountInfo) => {
        try {
          const decoded = this.program.coder.accounts.decode(
            "ReputationAccount" as any,
            keyedAccountInfo.accountInfo.data
          );
          callback(decoded);
        } catch {
          // not a ReputationAccount — skip
        }
      }
    );
    return () => {
      this.connection.removeProgramAccountChangeListener(subId);
    };
  }
}
