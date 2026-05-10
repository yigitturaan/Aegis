# AEGIS Protocol — Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        AEGIS PROTOCOL                           │
│                                                                 │
│  ┌──────────┐    ┌──────────────┐    ┌────────────────────┐     │
│  │  User /  │───▸│  lock_escrow │───▸│   EscrowAccount    │     │
│  │  Wallet  │    └──────────────┘    │  (PDA: intent+owner)│    │
│  └──────────┘                        └─────────┬──────────┘     │
│                                                │                │
│  ┌──────────┐    ┌──────────────┐              ▼                │
│  │ AI Agent │───▸│    commit    │───▸  commit_hash stored       │
│  └────┬─────┘    └──────────────┘       status → Committed      │
│       │                                                         │
│       │          ┌──────────────────────────────────┐           │
│       └─────────▸│      verify_and_execute          │           │
│                  │                                  │           │
│                  │  Layer 1: Hash Verification      │           │
│                  │    SHA-256(claim) == commit_hash  │           │
│                  │                                  │           │
│                  │  Layer 2: Oracle Verification     │           │
│                  │    Pyth price vs claimed price    │           │
│                  │    deviation < 1% tolerance       │           │
│                  │                                  │           │
│                  │  Layer 3: Policy Engine           │           │
│                  │    Spending limits                │           │
│                  │    Program whitelist              │           │
│                  │    Slippage guard                 │           │
│                  │    Drawdown protection            │           │
│                  └───────────┬──────────────────────┘           │
│                              │                                  │
│                    ┌─────────┴─────────┐                       │
│                    ▼                   ▼                        │
│              ┌──────────┐       ┌──────────┐                   │
│              │ APPROVED │       │ REJECTED │                   │
│              │ Execute  │       │ Refund   │                   │
│              │ +rep     │       │ -rep     │                   │
│              │ +fee     │       │ slash?   │                   │
│              └──────────┘       └──────────┘                   │
└─────────────────────────────────────────────────────────────────┘
```

## PDA Map

```
Program: DFnMWJq8pZAfTivpnJmNWNq3m95MZR5vGvQPbrSfYaSA

Seeds                              → Account Type        Size
─────────────────────────────────────────────────────────────────
["protocol"]                       → ProtocolState        ~115 B
["protocol_vault"]                 → SystemAccount (SOL)  —
["escrow", intent_id, owner]       → EscrowAccount        179 B
["vault", token_mint]              → TokenAccount          165 B
["reputation", agent]              → ReputationAccount     88 B
["verification", intent_id, agent] → VerificationRecord    ~90 B
["policy", owner, agent]           → PolicyConfig          389 B
```

## Instruction Flow

### 1. lock_escrow
```
User ──▸ lock_escrow(intent_id, amount, expiry)
         ├── Validate: expiry > now, amount > 0
         ├── Validate: agent not banned, protocol not paused
         ├── SPL Transfer: owner_token_account → vault
         ├── Init EscrowAccount (status: Locked)
         └── Emit: EscrowLocked
```

### 2. commit
```
Agent ──▸ commit(intent_id, claim_hash)
          ├── Validate: escrow.agent == signer
          ├── Validate: escrow.status == Locked
          ├── Validate: now < escrow.expiry
          ├── Store commit_hash in escrow
          ├── Status: Locked → Committed
          └── Emit: AgentCommitted
```

### 3. verify_and_execute
```
Agent ──▸ verify_and_execute(intent_id, claim_data)
          │
          ├── Layer 1: Hash
          │   SHA-256(claim_data) == escrow.commit_hash?
          │   └── FAIL → failure_code = 1
          │
          ├── Layer 2: Oracle
          │   ├── Validate Pyth account owner
          │   ├── Check price staleness (< 300s)
          │   ├── Parse PriceUpdateV2
          │   ├── Normalize to 6 decimals
          │   └── |deviation| > 1%?
          │       └── FAIL → failure_code = 2
          │
          ├── Layer 3: Policy
          │   ├── Spending limit (24h / 7d)
          │   ├── Program whitelist
          │   ├── Slippage guard
          │   └── Drawdown protection
          │       └── FAIL → failure_code = 3
          │
          ├── APPROVED:
          │   ├── Execute swap (vault → owner_dest)
          │   ├── Status: Committed → Executed
          │   ├── update_reputation_pass (+score)
          │   ├── Update policy spending counters
          │   ├── Protocol fee + volume tracking
          │   └── Emit: VerificationApproved
          │
          └── REJECTED:
              ├── Refund (vault → owner_token_account)
              ├── Status: Committed → Refunded
              ├── Slash agent stake (10%) if hash/oracle fail
              ├── update_reputation_fail (-score)
              ├── Auto-ban if score < 100
              └── Emit: VerificationRejected
```

### 4. refund (timeout)
```
Anyone ──▸ refund()
           ├── Validate: status == Locked || Committed
           ├── Validate: now > escrow.expiry
           ├── SPL Transfer: vault → owner_token_account
           ├── Status → Expired
           ├── apply_timeout_score (agent -rep)
           └── Emit: EscrowExpired
```

## Reputation System

```
ELO-inspired scoring with K-factor decay:

  K-Factor:
    < 50 verifications  → K = 40 (volatile, new agent)
    50-200               → K = 20 (stabilizing)
    200+                 → K = 10 (veteran, stable)

  Score Deltas (base × K/40):
    Pass:           +20 points
    Fail (hash):    -65 points
    Fail (oracle):  -40 points
    Fail (policy):  -30 points
    Timeout:        -10 points

  Range: [0, 2000], initial: 1000
  Ban threshold: < 100

  Score Badges:
    ◆ 1500+ violet (elite)
    ◆ 1100+ green  (trusted)
    ◇ 900+  amber  (neutral)
    □ < 900 red    (risky)
    ██       red    (banned)
```

## Project Structure

```
aegis-protocol/
├── programs/aegis/           Anchor smart contract (Rust)
│   └── src/
│       ├── instructions/     8 instructions
│       ├── state/            5 account types
│       ├── verifiers/        Price, Balance, Account verifiers
│       ├── policies/         4 policy checks
│       ├── utils/            Math, PDA, reputation helpers
│       ├── constants.rs      Protocol parameters
│       ├── errors.rs         AegisError enum
│       └── events.rs         On-chain event definitions
│
├── packages/sdk/             @aegis-protocol/sdk (TypeScript)
│   └── src/
│       ├── AegisClient.ts    Full client with typed methods
│       ├── canonical.ts      Borsh serialization (Rust-compatible)
│       ├── pda.ts            PDA derivation helpers
│       ├── validation.ts     Zod runtime schemas
│       └── types.ts          TypeScript type definitions
│
├── apps/terminal/            Aegis Terminal (Next.js 14)
│   └── src/
│       ├── app/              Pages (/, /demo)
│       ├── components/       Feed, Reputation, Escrow, Demo
│       └── lib/              Stores, hooks, queries
│
├── apps/bots/                Demo agent bots
│   └── src/
│       ├── honest-bot.ts     Real Pyth prices
│       ├── liar-bot.ts       15% price deviation
│       ├── yield-bot.ts      Kamino APY monitoring
│       └── manip-bot.ts      Hash mismatch attack
│
├── tests/                    Anchor integration tests (34 cases)
├── scripts/                  Deploy, demo orchestration
└── docs/                     Security, architecture, demo script
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contract | Anchor 0.31.1, Rust |
| Oracle | Pyth Network (PriceUpdateV2) |
| SDK | TypeScript, manual Borsh, Zod |
| Frontend | Next.js 14, Tailwind, Zustand |
| Wallet | Solana Wallet Adapter (Phantom, Solflare) |
| Network | Solana Devnet |
| Monorepo | pnpm workspaces |
