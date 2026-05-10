# AEGIS Protocol — Security Checklist

## Anchor Program Security

### Access Control
- [x] **Signer checks**: All instructions require appropriate `Signer<'info>` (agent, owner, admin)
- [x] **has_one constraints**: `escrow.agent == agent.key()`, `escrow.owner == owner`, `admin == protocol.admin`
- [x] **Agent banned check**: `!reputation.is_banned` enforced on commit, lock_escrow, verify_and_execute
- [x] **Protocol pause**: `!protocol.paused` checked on lock_escrow and verify_and_execute

### PDA Security
- [x] **Seeds are deterministic**: intent_id (16 byte random) + owner/agent pubkeys
- [x] **Bump stored and reused**: All accounts store bump at init, re-derive with stored bump
- [x] **Vault authority**: Token vault uses PDA as authority (`token::authority = vault`), only program can sign transfers
- [x] **No PDA collision**: Each PDA type uses unique seed prefix (escrow, vault, reputation, verification, policy, protocol)

### Re-initialization Protection
- [x] **init constraint**: `initialize`, `register_agent`, `lock_escrow` use Anchor `init` — fails if account exists
- [x] **Verification record**: Uses `init` with `[SEED_VERIFICATION, intent_id, agent]` — one record per intent per agent
- [x] **init_if_needed**: `configure_policy` and `vault` use `init_if_needed` — safe because owner is validated via signer

### Integer Safety
- [x] **checked_bps**: Uses `checked_mul` / `checked_div` for fee calculation
- [x] **deviation_bps**: Uses `checked_mul` / `checked_div`, returns `u16::MAX` on overflow
- [x] **saturating_add**: Used for `total_volume`, `spent_24h`, `spent_7d`, reputation updates
- [x] **saturating_sub**: Used for stake slashing and score penalties
- [x] **Reputation clamped**: Score bounded to `[0, 2000]` via `saturating_sub` (floor) and `.min(MAX_REPUTATION)` (ceiling)

### Oracle Security
- [x] **Pyth owner validation**: `price_update_info.owner == PYTH_RECEIVER_PROGRAM_ID` — rejects fake oracle accounts
- [x] **Feed ID check**: Parsed feed_id must match `claim.price_feed` — prevents feed substitution
- [x] **Staleness check**: `age > MAX_PRICE_AGE_SECS (300s)` → `StalePriceFeed` error
- [x] **Price normalization**: Safe exponent handling with overflow checks

### Escrow State Machine
- [x] **One-way transitions**: Locked → Committed → Executed/Refunded, Locked/Committed → Expired
- [x] **No backward transitions**: Status enum constraints prevent Refunded→Executed, Executed→Locked etc.
- [x] **Double-spend protection**: `verify_and_execute` requires `Committed` status, immediately sets to `Executed` or `Refunded`
- [x] **Refund requires expiry**: `now > escrow.expiry` checked before any refund
- [x] **Commit requires unexpired**: `now < escrow.expiry` checked

### Slashing
- [x] **Slash requires verification**: Slash instruction checks verification_record exists and shows rejection (decision == 0)
- [x] **Admin-only slash**: Slash requires `admin.key() == protocol.admin`
- [x] **Proportional penalty**: 10% of remaining stake per slash, score penalty proportional to slash amount
- [x] **Auto-ban**: Score below BAN_THRESHOLD (100) triggers `is_banned = true`

### Compute Budget
- [x] **verify_and_execute**: Most expensive instruction (~200K CU estimated) — hash + oracle parse + policy checks. Under 400K limit.
- [x] **All other instructions**: Well under 100K CU

### Test Coverage
- [x] **34 integration tests**: Covering initialization, registration, full escrow lifecycle, honest/liar/manip scenarios, policy enforcement, reputation scoring, slashing, refund
- [x] **16 SDK unit tests**: Canonical hash, serialization, Zod validation

### Dependency Audit
- [x] **cargo audit**: No actionable vulnerabilities. Only upstream warnings:
  - `bincode 1.3.3` — unmaintained (transitive via solana-program, not directly used)
  - `libsecp256k1 0.6.0` — unmaintained (transitive via solana-program)
  - `rand 0.7.3` — unsound with custom logger (transitive, not used in AEGIS code)

## Known Limitations

1. **Mock swap**: `verify_and_execute` uses a mock swap function (returns escrow amount directly) instead of real Jupiter CPI. Production would integrate Jupiter v6 route execution.

2. **Single oracle**: Only Pyth PriceUpdateV2 supported. Production should support multiple oracle providers with aggregation.

3. **No timelock on slash**: Admin can slash immediately after verification. Production should add a dispute window.

4. **Fixed policy array**: `allowed_programs` limited to 8 entries. Production should use a dynamic list.

5. **No governance**: Protocol parameters (fee, min_stake, pause) controlled by single admin key. Production needs multisig or DAO governance.

6. **Devnet only**: Not audited for mainnet deployment. Needs professional security audit before mainnet.

7. **No CPI guard**: Program doesn't verify it's not being called via CPI from a malicious wrapper. Production should add `require!(!ctx.accounts.instructions.is_cpi())`.

8. **Pyth Partial verification**: Accepts both `Full` and `Partial` Pyth verification levels. Production should require `Full` only.
