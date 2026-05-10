import { Connection } from "@solana/web3.js";
import { PYTH_PRICE_ACCOUNT, RPC_URL } from "./config";

// Read Pyth price from the on-chain mock/real account
// Returns price normalized to 6 decimals (USDC-like)
export async function getPythSolPrice(): Promise<bigint> {
  const connection = new Connection(RPC_URL, "confirmed");

  try {
    const accountInfo = await connection.getAccountInfo(PYTH_PRICE_ACCOUNT);
    if (!accountInfo || !accountInfo.data) {
      // Fallback: mock price
      return 148_000_000n; // $148.00
    }

    const data = accountInfo.data;

    // PriceUpdateV2 layout: discriminator(8) + write_authority(32) + verification_level(1)
    // PriceFeedMessage: feed_id(32) + price(i64) + conf(u64) + exponent(i32)
    const priceOffset = 8 + 32 + 1 + 32; // = 73
    const exponentOffset = priceOffset + 8 + 8; // = 89

    if (data.length < exponentOffset + 4) {
      return 148_000_000n;
    }

    const rawPrice = data.readBigInt64LE(priceOffset);
    const exponent = data.readInt32LE(exponentOffset);

    // Normalize to 6 decimals
    // rawPrice * 10^(6 + exponent)
    const targetDecimals = 6;
    const shift = targetDecimals + exponent;

    let normalized: bigint;
    if (shift >= 0) {
      normalized = rawPrice * BigInt(10 ** shift);
    } else {
      normalized = rawPrice / BigInt(10 ** (-shift));
    }

    return normalized > 0n ? normalized : -normalized;
  } catch {
    return 148_000_000n;
  }
}

// Simple RSI calculation from price history
export function calculateRSI(prices: number[], period = 14): number {
  if (prices.length < period + 1) return 50; // neutral

  let gains = 0;
  let losses = 0;

  for (let i = prices.length - period; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    if (change > 0) gains += change;
    else losses += -change;
  }

  if (losses === 0) return 100;
  const rs = gains / losses;
  return 100 - 100 / (1 + rs);
}
