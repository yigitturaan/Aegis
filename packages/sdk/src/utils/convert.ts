import BN from "bn.js";

export function bigintToBN(value: bigint): BN {
  return new BN(value.toString());
}

export function bnToBigint(value: BN): bigint {
  return BigInt(value.toString());
}

export function failureCodeToReason(code: number): string {
  switch (code) {
    case 0:
      return "none";
    case 1:
      return "hash_mismatch";
    case 2:
      return "oracle_mismatch";
    case 3:
      return "policy_denied";
    case 4:
      return "balance_check_failed";
    case 5:
      return "claim_expired";
    default:
      return `unknown(${code})`;
  }
}
