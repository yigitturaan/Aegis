export function failureCodeToDisplay(
  code: number,
  claimedPrice?: number,
  oraclePrice?: number,
  deviationBps?: number
): string {
  switch (code) {
    case 1:
      return "Hash mismatch — agent changed plan after commit";
    case 2: {
      if (claimedPrice && oraclePrice) {
        const dev = deviationBps ? (deviationBps / 100).toFixed(2) : "?";
        return `Oracle mismatch — claimed $${claimedPrice.toFixed(2)}, actual $${oraclePrice.toFixed(2)} (${dev}% off)`;
      }
      return "Oracle mismatch — price deviation too high";
    }
    case 3:
      return "Policy violation — spending limit, whitelist, or drawdown";
    case 4:
      return "Balance claim incorrect";
    case 5:
      return "Account data mismatch";
    default:
      return `Unknown failure (code ${code})`;
  }
}

export function actionToDisplay(action: number | string): string {
  const actions: Record<number, string> = {
    0: "BUY SOL",
    1: "SELL SOL",
    2: "STAKE",
    3: "UNSTAKE",
    4: "LEND DEPOSIT",
    5: "LEND WITHDRAW",
    6: "REBALANCE",
    7: "LP DEPOSIT",
    8: "LP WITHDRAW",
  };
  if (typeof action === "number") return actions[action] || `ACTION(${action})`;
  return action;
}
