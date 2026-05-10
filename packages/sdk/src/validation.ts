import { z } from "zod";
import { ClaimAction } from "./types";

const uint8Array = (len: number) =>
  z.instanceof(Uint8Array).refine((a) => a.length === len, {
    message: `Must be exactly ${len} bytes`,
  });

const pubkeyLike = z.object({
  toBuffer: z.function(),
  toBase58: z.function(),
});

const extraVerificationSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("none") }),
  z.object({
    kind: z.literal("balance"),
    tokenAccount: pubkeyLike,
    expectedAmount: z.bigint().nonnegative(),
  }),
  z.object({
    kind: z.literal("account"),
    account: pubkeyLike,
    offset: z.number().int().nonnegative(),
    len: z.number().int().min(1).max(32),
    expectedData: uint8Array(32),
  }),
]);

export const claimSchema = z.object({
  intentId: uint8Array(16),
  action: z.nativeEnum(ClaimAction),
  protocol: pubkeyLike,
  priceFeed: uint8Array(32),
  claimedPrice: z.bigint().positive(),
  expectedOutputMin: z.bigint().positive(),
  expiry: z.bigint(),
  timestamp: z.bigint(),
  nonce: z.bigint().nonnegative(),
  reasoning: z.string().max(256),
  extra: extraVerificationSchema,
});

export function validateClaim(data: unknown) {
  return claimSchema.parse(data);
}

export function validateClaimSafe(data: unknown) {
  return claimSchema.safeParse(data);
}
