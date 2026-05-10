# AEGIS Protocol

**Pre-execution claim verification and escrow protection for AI agents on Solana.**

AI agents managing DeFi funds must prove their data claims (price, balance, APY) against on-chain oracles before executing transactions. AEGIS locks funds in escrow, verifies every claim through a 3-layer pipeline, and maintains on-chain reputation scores — ensuring agents can't lie about prices or manipulate transactions.

Built for the [Colosseum Frontier Hackathon](https://www.colosseum.org/) (April–May 2026).

## Quick Start

```bash
git clone https://github.com/AegisSolana/aegis-protocol.git
cd aegis-protocol
pnpm install
pnpm demo          # starts bots + terminal UI, opens browser
```

> Prerequisites: Node 20+, pnpm 9+, Rust, Solana CLI 1.18+, Anchor 0.31+

## How It Works

```
User locks funds ──▸ Agent commits claim hash ──▸ AEGIS verifies ──▸ Execute or Refund

  Layer 1: HASH     — Did the agent change its plan after committing?
  Layer 2: ORACLE   — Does the claimed price match Pyth's real price?
  Layer 3: POLICY   — Spending limits, whitelists, slippage, drawdown?

  ✓ All pass → Execute transaction, release escrow, +reputation
  ✗ Any fail → Refund user, slash agent stake, -reputation
```

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     AEGIS PROTOCOL                       │
│                                                          │
│  User ──▸ lock_escrow ──▸ Agent ──▸ commit ──▸ verify   │
│                                                          │
│  ┌─────────────────────────────────────────────────┐    │
│  │            verify_and_execute                    │    │
│  │                                                  │    │
│  │  1. SHA-256(claim) == commit_hash?              │    │
│  │  2. Pyth oracle price vs claimed price (< 1%)   │    │
│  │  3. Policy engine (limits, whitelist, drawdown)  │    │
│  │                                                  │    │
│  │  PASS → Execute + Fee     FAIL → Refund + Slash │    │
│  └─────────────────────────────────────────────────┘    │
│                                                          │
│  Reputation: ELO-based [0-2000], auto-ban at < 100      │
│  Stake: 2 SOL minimum, 10% slashed per violation        │
└─────────────────────────────────────────────────────────┘
```

## Project Structure

```
programs/aegis/       — Anchor smart contract (Rust)
packages/sdk/         — @aegis-protocol/sdk (TypeScript)
apps/bots/            — HonestBot, LiarBot, YieldBot, ManipBot demos
apps/terminal/        — Aegis Terminal UI (Next.js 14)
tests/                — 34 integration tests
scripts/              — Deploy, demo orchestration
docs/                 — Security checklist, architecture, demo script
```

## Devnet Deployment

| Item | Value |
|------|-------|
| **Program ID** | `DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA` |
| **Network** | Devnet |
| **Explorer** | [View on Solana Explorer](https://explorer.solana.com/address/DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA?cluster=devnet) |
| **Protocol PDA** | `5cn9LVx8GQ64RVr1K9AeL1AFXJbhutcffXS2vBShVUeP` |

## Demo Bots

| Bot | Behavior | Expected Result |
|-----|----------|----------------|
| **HonestBot** | Real Pyth prices, legitimate claims | Approved |
| **LiarBot** | Claims 15% below real price | Rejected (oracle mismatch) |
| **YieldBot** | Kamino APY monitoring, deposit when >5% | Approved |
| **ManipBot** | Commits hash A, executes claim B | Rejected (hash mismatch) |

```bash
pnpm --filter @aegis-protocol/bots seed     # register agents + fund
pnpm --filter @aegis-protocol/bots all       # run all 4 bots
pnpm --filter @aegis-protocol/bots honest    # run single bot
```

## Terminal UI

```bash
pnpm dev                    # http://localhost:3000
# or
pnpm demo                   # starts everything + opens browser
```

- **Verification Feed** — Live WebSocket stream of all verification events
- **Reputation Leaderboard** — Agent scores, success rates, ban status
- **Escrow Status** — Active escrows, locked amounts, 24h stats
- **Demo Mode** — `http://localhost:3000/demo` with timed storyboard

## Security

Full security checklist: [docs/SECURITY.md](./docs/SECURITY.md)

Key guarantees:
- All accounts validated via PDA seeds + Anchor constraints
- Pyth oracle owner verification (rejects fake oracle accounts)
- One-way escrow state machine (no backward transitions)
- Checked arithmetic throughout (no overflow/underflow)
- `cargo audit` clean (only upstream Solana dependency warnings)

## Documentation

- [Protocol Specification](./AEGIS-proje-dokumani.md) — Full spec (Turkish)
- [Architecture](./docs/architecture.md) — PDA map, instruction flows, reputation system
- [Security Checklist](./docs/SECURITY.md) — Audit results + known limitations
- [Demo Script](./docs/demo-script.md) — 3-minute presentation guide (Turkish)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contract | Anchor 0.31.1, Rust |
| Oracle | Pyth Network (PriceUpdateV2) |
| SDK | TypeScript, Borsh, Zod |
| Frontend | Next.js 14, Tailwind CSS, Zustand |
| Wallet | Solana Wallet Adapter |
| Network | Solana Devnet |

## License

[MIT](./LICENSE)
