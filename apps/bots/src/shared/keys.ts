import { Keypair } from "@solana/web3.js";
import * as fs from "fs";
import * as path from "path";

const KEYS_DIR = path.join(__dirname, "../../keys");

export function loadOrCreateKeypair(name: string): Keypair {
  const filePath = path.join(KEYS_DIR, `${name}.json`);

  if (fs.existsSync(filePath)) {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    return Keypair.fromSecretKey(new Uint8Array(raw));
  }

  // Auto-generate for demo
  const kp = Keypair.generate();
  if (!fs.existsSync(KEYS_DIR)) {
    fs.mkdirSync(KEYS_DIR, { recursive: true });
  }
  fs.writeFileSync(filePath, JSON.stringify(Array.from(kp.secretKey)));
  return kp;
}

export function loadKeypairFromFile(filepath: string): Keypair {
  const raw = JSON.parse(fs.readFileSync(filepath, "utf-8"));
  return Keypair.fromSecretKey(new Uint8Array(raw));
}
