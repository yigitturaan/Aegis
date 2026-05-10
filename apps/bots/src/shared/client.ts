import { Keypair } from "@solana/web3.js";
import { AegisClient } from "@aegis-protocol/sdk";
import { RPC_URL } from "./config";

export function createClient(wallet: Keypair): AegisClient {
  return new AegisClient({
    rpcUrl: RPC_URL,
    wallet,
    commitment: "confirmed",
  });
}
