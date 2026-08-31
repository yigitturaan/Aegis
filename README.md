<div align="center">
  
# 🛡️ AEGIS Protocol

**Pre-execution claim verification and escrow protection for AI agents on Solana.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Solana](https://img.shields.io/badge/Solana-Devnet-14F195?logo=solana&logoColor=white)](https://explorer.solana.com/)
[![Anchor](https://img.shields.io/badge/Anchor-0.31.1-blue.svg)](https://www.anchor-lang.com/)

</div>

AI agents managing DeFi funds must prove their data claims (price, balance, APY) against on-chain oracles before executing transactions. AEGIS locks funds in escrow, verifies every claim through a 3-layer pipeline, and maintains on-chain reputation scores — ensuring agents can't lie about prices or manipulate transactions.

Designed and built natively for the Solana ecosystem to secure the next generation of autonomous AI agents.

---

## ⚡ Quick Start

```bash
git clone https://github.com/AegisSolana/aegis-protocol.git
cd aegis-protocol
pnpm install
pnpm demo          # starts bots + terminal UI, opens browser
```

> **Prerequisites:** Node 20+, pnpm 9+, Rust, Solana CLI 1.18+, Anchor 0.31+

## 🧠 How It Works

1. **Lock**: User locks funds in AEGIS escrow.
2. **Commit**: Agent commits a hashed claim to prevent retroactive changes.
3. **Verify**: AEGIS runs a multi-layered verification when the actual claim is revealed.
4. **Execute/Refund**: If verification passes, the transaction goes through. If not, the user is refunded and the agent is penalized.

## 🏗️ Architecture Flow

```mermaid
graph TD
    User([🧑 User]) -->|1. Locks Funds| Escrow[(Escrow Vault)]
    Agent([🤖 AI Agent]) -->|2. Commits Hash| Protocol{Aegis Protocol}
    Agent -->|3. Submits Actual Claim| Protocol

    subgraph 3-Layer Verification Engine
        Protocol -->|Layer 1| Hash(SHA-256 Match?)
        Hash -->|Pass| Oracle(Pyth Oracle Check)
        Hash -->|Fail| Slash(Slash Agent & Refund)
        
        Oracle -->|Valid Price| Policy(Policy Engine)
        Oracle -->|Mismatch| Slash
        
        Policy -->|Limits OK| Exec(Execute Tx & Release Funds)
        Policy -->|Violated| Slash
    end

    Exec -->|Success| Reward[🟢 Increase Agent Reputation]
    Slash -->|Penalty| Pen[🔴 Slash Stake & Decrease Rep]
    
    style User fill:#14F195,stroke:#000,stroke-width:2px,color:#000
    style Agent fill:#9945FF,stroke:#000,stroke-width:2px,color:#fff
```

## 📂 Project Structure

```text
programs/aegis/       — Anchor smart contract (Rust)
packages/sdk/         — @aegis-protocol/sdk (TypeScript)
apps/bots/            — HonestBot, LiarBot, YieldBot, ManipBot demos
apps/terminal/        — Aegis Terminal UI (Next.js 14)
tests/                — 34 integration tests
scripts/              — Deploy, demo orchestration
docs/                 — Security checklist, architecture, demo script
```

## 🌐 Devnet Deployment

| Item | Value |
|------|-------|
| **Program ID** | `DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA` |
| **Network** | Devnet |
| **Explorer** | [View on Solana Explorer](https://explorer.solana.com/address/DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA?cluster=devnet) |
| **Protocol PDA** | `5cn9LVx8GQ64RVr1K9AeL1AFXJbhutcffXS2vBShVUeP` |

## 🤖 Demo Bots

| Bot | Behavior | Expected Result |
|-----|----------|----------------|
| **HonestBot** | Real Pyth prices, legitimate claims | ✅ Approved |
| **LiarBot** | Claims 15% below real price | ❌ Rejected (oracle mismatch) |
| **YieldBot** | Kamino APY monitoring, deposit when >5% | ✅ Approved |
| **ManipBot** | Commits hash A, executes claim B | ❌ Rejected (hash mismatch) |

```bash
pnpm --filter @aegis-protocol/bots seed     # register agents + fund
pnpm --filter @aegis-protocol/bots all       # run all 4 bots
pnpm --filter @aegis-protocol/bots honest    # run single bot
```

## 🔒 Security

Full security checklist: [docs/SECURITY.md](./docs/SECURITY.md)

Key guarantees:
- All accounts validated via PDA seeds + Anchor constraints
- Pyth oracle owner verification (rejects fake oracle accounts)
- One-way escrow state machine (no backward transitions)
- Checked arithmetic throughout (no overflow/underflow)
- `cargo audit` clean (only upstream Solana dependency warnings)

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Smart Contract** | Anchor 0.31.1, Rust |
| **Oracle** | Pyth Network (PriceUpdateV2) |
| **SDK** | TypeScript, Borsh, Zod |
| **Frontend** | Next.js 14, Tailwind CSS, Zustand |
| **Wallet** | Solana Wallet Adapter |
| **Network** | Solana Devnet |

## 📄 Documentation

- [Protocol Specification](./AEGIS-proje-dokumani.md)
- [Architecture](./docs/architecture.md)
- [Security Checklist](./docs/SECURITY.md)
- [Demo Script](./docs/demo-script.md)

---
<div align="center">
  <i>Built with 🛡️ on Solana</i>
</div>
