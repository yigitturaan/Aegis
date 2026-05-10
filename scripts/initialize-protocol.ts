// @ts-nocheck
import * as anchor from "@coral-xyz/anchor";
import { PublicKey, SystemProgram } from "@solana/web3.js";

const PROGRAM_ID = new PublicKey("DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA");

async function main() {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.Aegis;
  const admin = (provider.wallet as anchor.Wallet).payer;

  const [protocolPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("protocol")],
    PROGRAM_ID
  );
  const [protocolVaultPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("protocol_vault")],
    PROGRAM_ID
  );

  console.log("=== AEGIS Protocol Initialize (Devnet) ===");
  console.log("Program ID:", PROGRAM_ID.toBase58());
  console.log("Admin:", admin.publicKey.toBase58());
  console.log("Protocol PDA:", protocolPda.toBase58());
  console.log("Protocol Vault PDA:", protocolVaultPda.toBase58());

  try {
    const tx = await program.methods
      .initialize(
        admin.publicKey, // treasury = admin for MVP
        new anchor.BN(2_000_000_000), // min_stake = 2 SOL
        5 // fee_bps = 0.05%
      )
      .accounts({
        admin: admin.publicKey,
        protocol: protocolPda,
        protocolVault: protocolVaultPda,
        systemProgram: SystemProgram.programId,
      })
      .signers([admin])
      .rpc();

    console.log("\nInitialize TX:", tx);
    console.log("Explorer: https://explorer.solana.com/tx/" + tx + "?cluster=devnet");
  } catch (e: any) {
    if (e.message?.includes("already in use")) {
      console.log("\nProtocol already initialized (PDA exists).");
      console.log("Protocol PDA:", protocolPda.toBase58());
    } else {
      throw e;
    }
  }

  // Verify: fetch protocol state
  try {
    const state = await program.account.protocolState.fetch(protocolPda);
    console.log("\n=== Protocol State ===");
    console.log("Admin:", state.admin.toBase58());
    console.log("Treasury:", state.treasury.toBase58());
    console.log("Min Stake:", state.minStake.toString(), "lamports");
    console.log("Fee BPS:", state.feeBps);
    console.log("Paused:", state.paused);
    console.log("Total Verifications:", state.totalVerifications.toString());
  } catch (e: any) {
    console.log("Could not fetch protocol state:", e.message);
  }

  console.log("\n=== Done ===");
}

main().catch(console.error);
