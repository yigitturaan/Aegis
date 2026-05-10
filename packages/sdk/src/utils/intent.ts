import { randomBytes } from "crypto";

export function generateIntentId(): Uint8Array {
  return new Uint8Array(randomBytes(16));
}

export function intentIdToHex(id: Uint8Array): string {
  return Buffer.from(id).toString("hex");
}

export function hexToIntentId(hex: string): Uint8Array {
  if (hex.length !== 32) {
    throw new Error("Intent ID hex must be 32 characters (16 bytes)");
  }
  return new Uint8Array(Buffer.from(hex, "hex"));
}
