# AEGIS Protocol

Pre-execution claim verification and escrow protection for AI agents on Solana. AEGIS ensures AI agents prove their data claims (price, balance, APY) against oracles before executing on-chain transactions, with funds held in escrow until verification passes.

Built for the [Colosseum Frontier Hackathon](https://www.colosseum.org/) (April–May 2026).

## Architecture

- **Commit-Verify-Execute**: Agents commit claim hashes → oracle verification → conditional execution
- **Escrow PDA**: Funds locked in program-owned accounts, refunded on verification failure
- **Policy Engines**: Spending limits, program whitelists, slippage guards, drawdown protection
- **Reputation System**: ELO-based scoring tracking agent claim accuracy

## Project Structure

```
programs/aegis/       — Anchor smart contract (Rust)
packages/sdk/         — @aegis-protocol/sdk (TypeScript)
apps/bots/            — HonestBot, LiarBot, YieldBot demos
apps/terminal/        — Aegis Terminal UI (Next.js)
tests/                — Anchor integration tests
scripts/              — Deploy and setup helpers
```

## Quick Start

```bash
# Prerequisites: Node 20+, pnpm 9+, Rust, Solana CLI 1.18+, Anchor 0.30+
./scripts/setup.sh

# Or manually:
pnpm install
anchor build
anchor test
```

## Devnet Deployment

| Item | Value |
|------|-------|
| **Program ID** | `DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA` |
| **Network** | Devnet |
| **Explorer** | [View on Solana Explorer](https://explorer.solana.com/address/DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA?cluster=devnet) |
| **Initialize TX** | [46Hriag...x6qZ](https://explorer.solana.com/tx/46Hriag6TnKa7i7jKMEBR6wvA6rXM38y7gJa2FKockqRDeHtxpzWJULZ5AuAY4s6RsKUJAoV69aeBFQgfugwx6qZ?cluster=devnet) |
| **Protocol PDA** | `5cn9LVx8GQ64RVr1K9AeL1AFXJbhutcffXS2vBShVUeP` |
| **IDL (on-chain)** | `9vrRKYGAou5rXYBL9orDxM8M3eN9QrAodK4kCMNxYyDD` |

## Spec

Full protocol specification: [AEGIS-proje-dokumani.md](./AEGIS-proje-dokumani.md)
