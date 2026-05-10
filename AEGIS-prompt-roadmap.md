# AEGIS — Vibe Coding Prompt Roadmap

> **Hedef:** AEGIS Protocol'ün (Colosseum Frontier Hackathon 2026) sıfırdan, faz-faz, AI-destekli vibe coding ile inşa edilmesi.
> **Kaynak:** `AEGIS-proje-dokumani.md` (v2 — 2 Mayıs 2026)
> **Yöntem:** Her faz, kendi başına çalıştırılabilir bir prompt'tur. Önceki faz tamamlandığında bir sonraki prompt çalıştırılır.
> **Süre:** 9–10 gün (solo, AI-asistan destekli).

---

## Bu Roadmap'i Nasıl Kullan

1. **Sıralı çalıştır.** Her faz bir öncekinin çıktısına bağımlıdır. Faz 5'i Faz 1-4 olmadan çalıştırma.
2. **Prompt'u olduğu gibi yapıştır.** Her fazın `Prompt` bölümü Claude Code, Cursor, Codex veya benzeri bir AI asistanına direkt verilebilir biçimde tasarlandı.
3. **Spec'i her zaman bağla.** Her prompt'un üstüne şu meta-bağlamı ekle (veya AI'ya daha önce yapıştırdıysan tekrar etme):

   ```
   Bağlam: Çalıştığımız proje Solana üzerinde AI ajanları için işlem öncesi
   iddia doğrulama ve escrow koruma protokolü olan AEGIS Protocol'dür.
   Kapsamlı spec dosyası: AEGIS-proje-dokumani.md (kök dizinde).
   Bu spec'i tek doğru kaynak olarak kabul et. Spec'le çelişen hiçbir şey
   yapma. Spec'te olmayan bir şeyi eklemen gerekirse önce sor.
   ```

4. **Kabul kriterlerini sağla.** Her fazın sonundaki "Kabul Kriterleri" geçmeden bir sonraki faza geçme — eksik bırakırsan ilerideki fazlar kırılır.
5. **Vibe iyileştirme yetkisi:** Spec'in *yapısını ve fikrini* bozmadan, daha temiz/doğru/idiyomatik kod için küçük iyileştirmeler yap (örn. Anchor 0.30 macro'larını kullan, Pyth Pull Oracle pattern'ini öner). Mimariyi, akışı, isimlendirmeyi DEĞİŞTİRME.

---

## Yığın Özeti (Hızlı Referans)

| Katman | Teknoloji | Anchor |
|---|---|---|
| Smart Contract | Anchor 0.30+, Rust, Pyth SDK | `programs/aegis/` |
| SDK | TypeScript, @coral-xyz/anchor, @solana/web3.js, @coral-xyz/borsh, Zod | `packages/sdk/` |
| Demo Botlar | TypeScript, @pythnetwork/client, @jup-ag/api | `apps/bots/` |
| Terminal UI | Next.js 14+, TypeScript, Tailwind, Solana Wallet Adapter | `apps/terminal/` |
| Altyapı | Solana Devnet, Helius RPC, Vercel | — |

**Monorepo yapısı:**

```
aegis/
├── programs/aegis/              ← Anchor program
├── packages/sdk/                ← @aegis-protocol/sdk
├── apps/
│   ├── bots/                    ← HonestBot, LiarBot, YieldBot
│   └── terminal/                ← Aegis Terminal (Next.js)
├── tests/                       ← Anchor test suite
├── scripts/                     ← deploy, devnet helpers
├── Anchor.toml
├── Cargo.toml
├── package.json (workspaces)
├── pnpm-workspace.yaml
└── AEGIS-proje-dokumani.md
```

---

## Faz Listesi (20 Faz)

| Faz | Konu | Tahmini Süre |
|----:|------|:---:|
| 0 | Bootstrap: Monorepo, tooling, env | 0.5 gün |
| 1 | Anchor Program iskelet + state struct'lar | 0.5 gün |
| 2 | Errors, constants, PDA helpers | 0.25 gün |
| 3 | `initialize` + `register_agent` | 0.5 gün |
| 4 | `lock_escrow` + Token Vault PDA | 0.5 gün |
| 5 | `commit` + AgentClaim kanonik serileştirme | 0.5 gün |
| 6 | Verifier trait + `PriceVerifier` (Pyth) | 0.75 gün |
| 7 | `BalanceVerifier` + `AccountVerifier` | 0.5 gün |
| 8 | PolicyEngine trait + 4 politika motoru | 0.75 gün |
| 9 | `verify_and_execute` (atomik kalp) | 1 gün |
| 10 | `refund` + `slash` + Reputation update | 0.5 gün |
| 11 | Anchor test suite (4 senaryo + edge case) | 1 gün |
| 12 | Devnet deploy + IDL publish | 0.25 gün |
| 13 | SDK foundation (Borsh, Zod, hash) | 0.75 gün |
| 14 | SDK agent + user side metodları | 1 gün |
| 15 | HonestBot + LiarBot + YieldBot | 1 gün |
| 16 | Terminal UI iskelet + wallet | 0.5 gün |
| 17 | Verification Feed + canlı stream | 1 gün |
| 18 | Reputation tablosu + Escrow paneli | 0.75 gün |
| 19 | E2E entegrasyon + demo orkestrasyon | 0.5 gün |
| 20 | Cila + güvenlik checklist + submit | 0.5 gün |

---

## Faz 0 — Bootstrap: Monorepo & Tooling

### Hedef
Tek komutla kurulabilir, tek workspace, paketler arası bağımlılıkları temiz çözen bir monorepo. AI'nın sonraki fazlarda boğulmadan navigasyon yapabileceği iskelet.

### Ön Koşullar
- Node 20+, pnpm 9+, Rust stable, Solana CLI 1.18+, Anchor CLI 0.30+, Git.
- Solana CLI devnet'e ayarlı: `solana config set --url devnet`.
- Cüzdan: `solana-keygen new -o ~/.config/solana/aegis-dev.json`.

### Prompt

```
AEGIS Protocol için bir pnpm + Cargo workspace monorepo'su kur.

Kök dizin yapısı (oluştur):
  programs/aegis/                ← Anchor program (boş, faz 1'de doldurulacak)
  packages/sdk/                  ← @aegis-protocol/sdk paketi
  apps/bots/                     ← demo botlar
  apps/terminal/                 ← Next.js 14 app (App Router)
  tests/                         ← Anchor TypeScript testleri
  scripts/                       ← deploy ve helper scriptleri
  .gitignore, README.md, .editorconfig

Yapılacaklar:
1. `Anchor.toml` oluştur (cluster=devnet, programs.devnet={ aegis = "AEGISxxxxx..." } —
   placeholder program ID, faz 12'de değiştirilecek). [features]
   resolution=true, skip-lint=false. [scripts] test komutu.
2. Kök `Cargo.toml` workspace tanımı: members = ["programs/*"].
3. `package.json` (kök): private:true, workspaces=["packages/*","apps/*","tests"],
   scripts: dev, build, test, lint, format. devDeps: typescript, @types/node,
   prettier, eslint, vitest, ts-node, dotenv-cli.
4. `pnpm-workspace.yaml`: packages: ['packages/*','apps/*','tests'].
5. `tsconfig.base.json` (kök): strict:true, esnext, moduleResolution: bundler,
   paths: { "@aegis-protocol/sdk": ["packages/sdk/src/index.ts"] }.
6. `.env.example`: HELIUS_API_KEY, ANCHOR_WALLET, PYTH_SOL_USD_FEED_ID,
   AEGIS_PROGRAM_ID, RPC_URL.
7. `README.md`: 30 satır, projeyi 3 cümlede özetle, kurulum komutlarını yaz,
   spec dosyasına link ver.
8. `.gitignore`: target/, node_modules/, .anchor/, dist/, .env, *.tsbuildinfo,
   .next/, coverage/.
9. `scripts/setup.sh` (ve `setup.ps1`): solana-keygen new, anchor build, pnpm install
   adımlarını otomatize et.

Çalıştırılabilir olmalı: `pnpm install && anchor build` hatasız.
Kod yazma — sadece konfigürasyon ve iskelet.

Spec referansı: bölüm 15 (Teknik Yığın).
```

### Kabul Kriterleri
- [ ] `pnpm install` hatasız tamamlanır.
- [ ] `anchor --version` 0.30+ çıktı verir.
- [ ] `tree -L 2 -I node_modules` yukarıdaki yapıyla eşleşir.
- [ ] `.env.example` tüm gerekli env değişkenleri içerir.

### Doğrulama
```bash
pnpm install
anchor build  # boş program olduğu için "no targets" diyebilir, hata vermesin
ls programs/aegis packages/sdk apps/bots apps/terminal tests
```

---

## Faz 1 — Anchor Program İskelet & State Struct'lar

### Hedef
Tüm on-chain hesap struct'larını ve `lib.rs` modül ağacını tanımla. Henüz instruction implementasyonu yok — sadece tip sistemi ve ağaç.

### Önkoşullar
Faz 0 bitti.

### Prompt

```
`programs/aegis/` altında Anchor program iskeletini oluştur.

Yapılacaklar:
1. `programs/aegis/Cargo.toml`: anchor-lang, anchor-spl, pyth-sdk-solana.
   Lib type: ["cdylib","lib"]. Edition 2021.
2. `programs/aegis/src/lib.rs` — declare_id! placeholder, modülleri pub mod et,
   #[program] mod aegis bloğu (instruction stub'lar — handler'lar todo!()).
3. `programs/aegis/src/state/` altına şu dosyaları oluştur. Her struct
   #[account] makrosu ile, exact byte boyutu Spec'le birebir:

   - `protocol.rs` → ProtocolState { admin: Pubkey, treasury: Pubkey,
     total_verifications: u64, total_volume: u64, min_stake: u64,
     fee_bps: u16, paused: bool, bump: u8 }. Bu state global tek bir PDA.

   - `escrow.rs` → EscrowAccount (spec bölüm 8). Alanlar TAMAMI:
     intent_id [u8;16], bump u8, owner Pubkey, agent Pubkey,
     token_mint Pubkey, amount u64, created_at i64, expiry i64,
     status EscrowStatus, commit_hash [u8;32], verified bool.
     EscrowStatus enum: Locked, Committed, Verified, Executed, Refunded, Expired.
     Anchor #[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq)] uygula.

   - `reputation.rs` → ReputationAccount (spec bölüm 9). Alanlar:
     agent Pubkey, score u16, total_verifications u32, passed u32, failed u32,
     total_volume u64, stake u64, registered_at i64, last_verified i64,
     is_banned bool, bump u8.

   - `verification.rs` → VerificationRecord (spec bölüm 8). Alanlar:
     intent_id [u8;16], agent Pubkey, decision u8 (0=Rejected,1=Approved),
     hash_matched bool, oracle_matched bool, policy_passed bool,
     failure_code u8 (0=none,1=hash,2=price,3=policy,4=balance,5=expiry),
     claimed_price u64, oracle_price u64, price_deviation_bps u16,
     verified_at i64, bump u8.

   - `claim.rs` → AgentClaim (spec bölüm 6). NOT account — sadece serialize edilebilir
     veri yapısı (#[derive(AnchorSerialize, AnchorDeserialize, Clone)]).
     Alanlar: price_feed Pubkey, claimed_price u64, reasoning String (max 256),
     action ClaimAction enum (BuySol, SellSol, Stake, Unstake, LendDeposit,
     LendWithdraw, Rebalance, LpDeposit, LpWithdraw), protocol [u8;16] (whitelist
     anahtarı için sabit boy), expected_output_min u64, timestamp i64, expiry i64,
     intent_id [u8;16], nonce u64. canonicalize için stabil alan sırası.

   Her struct'ta `pub const SIZE: usize = ...;` toplam byte boyutu hesapla
   (8 byte discriminator dahil DEĞİL — Anchor zaten ekler).

4. `programs/aegis/src/state/mod.rs` — tüm modülleri pub kullanıma aç.

5. Henüz instruction implementasyonu YAPMA. `lib.rs`'te sadece program ID
   declare_id! ve şu boş instruction stub'ları:
     pub fn initialize, register_agent, lock_escrow, commit,
     verify_and_execute, refund, slash, expire_escrow.
   Her biri Result<()> dönsün, gövde sadece todo!("Faz X").

`anchor build` hata vermeden geçmeli. Clippy uyarısı kabul edilebilir
(implementasyonlar todo).

Spec referansları: bölüm 8 (Escrow), 9 (Reputation), 10 (Program yapısı).
```

### Kabul Kriterleri
- [ ] `anchor build` clean.
- [ ] Tüm state struct'ları spec'teki byte boyutlarıyla eşleşir (yorum satırında doğrula).
- [ ] `EscrowStatus` ve `ClaimAction` enum'ları spec'teki tüm varyantları içerir.
- [ ] `lib.rs` 8 instruction stub'unu içeriyor.

---

## Faz 2 — Errors, Constants & PDA Helpers

### Hedef
Programın geri kalanı tarafından tüketilecek hata kodlarını, sabit seedleri, PDA türetme fonksiyonlarını ve compute-budget güvenli yardımcıları tanımla.

### Prompt

```
AEGIS programı için error ve constant katmanını yaz.

1. `programs/aegis/src/errors.rs` — #[error_code] AegisError enum:
   InvalidStake, InvalidEscrowStatus, EscrowExpired, EscrowNotExpired,
   AgentMismatch, OwnerMismatch, HashMismatch, ClaimExpired,
   InvalidPriceFeed, StalePriceFeed, PriceDeviationTooHigh,
   InvalidBalance, InvalidAccountData, SpendingLimitExceeded,
   ProgramNotWhitelisted, SlippageTooHigh, DrawdownLimitReached,
   AgentBanned, ReputationTooLow, ProtocolPaused, NumericOverflow,
   InvalidIntentId, ClaimReasoningTooLong, UnsupportedAction,
   AlreadyVerified, NothingToSlash. Her variant'a #[msg("...")] ekle —
   mesajlar Türkçe DEĞİL, İngilizce, kısa, debugging dostu.

2. `programs/aegis/src/constants.rs` — pub const:
   - SEED_PROTOCOL: &[u8] = b"protocol"
   - SEED_ESCROW: b"escrow"
   - SEED_VAULT: b"vault"
   - SEED_REPUTATION: b"reputation"
   - SEED_VERIFICATION: b"verification"
   - SEED_PROTOCOL_VAULT: b"protocol_vault"
   - MIN_STAKE_LAMPORTS: u64 = 2_000_000_000  (2 SOL)
   - DEFAULT_FEE_BPS: u16 = 5  (%0.05)
   - INITIAL_REPUTATION: u16 = 1000
   - MIN_REPUTATION: u16 = 0
   - MAX_REPUTATION: u16 = 2000
   - BAN_THRESHOLD: u16 = 100
   - PRICE_TOLERANCE_BPS: u16 = 100  (%1)
   - MAX_PRICE_AGE_SECS: i64 = 30
   - MAX_CLAIM_REASONING_LEN: usize = 256
   - MAX_ESCROW_LIFETIME_SECS: i64 = 24 * 3600
   - K_FACTOR_NEW: i32 = 40   (< 50 işlem)
   - K_FACTOR_MID: i32 = 20   (50-200)
   - K_FACTOR_VET: i32 = 10   (200+)
   - SCORE_PASS_BASE: i32 = 20
   - SCORE_FAIL_HASH: i32 = -65
   - SCORE_FAIL_DATA: i32 = -40
   - SCORE_FAIL_POLICY: i32 = -30
   - SCORE_TIMEOUT: i32 = -10

3. `programs/aegis/src/utils/mod.rs` ve `utils/pda.rs`:
   - pub fn protocol_pda(program_id) -> (Pubkey, u8)
   - pub fn escrow_pda(intent_id, owner, program_id) -> (Pubkey, u8)
   - pub fn vault_pda(token_mint, program_id) -> (Pubkey, u8)
   - pub fn reputation_pda(agent, program_id) -> (Pubkey, u8)
   - pub fn verification_pda(intent_id, agent, program_id) -> (Pubkey, u8)
   - pub fn protocol_vault_pda(program_id) -> (Pubkey, u8)
   Hepsi Pubkey::find_program_address sarmalayıcısı.

4. `utils/math.rs`:
   - pub fn checked_bps(amount: u64, bps: u16) -> Result<u64> — overflow-safe
     bps hesabı (amount * bps / 10000).
   - pub fn abs_diff_u64(a, b) -> u64.
   - pub fn deviation_bps(actual: u64, claimed: u64) -> u16 — clamp to u16::MAX.
   - pub fn k_factor(total_verifications: u32) -> i32.

5. `utils/canonical.rs`:
   - pub fn canonical_claim_hash(claim: &AgentClaim) -> [u8;32] — claim'i Borsh
     ile serialize et, anchor_lang::solana_program::hash::hashv ile SHA-256 al.
     SDK ile aynı byte sırası garanti edilmeli.

Tüm fonksiyonları unit test'le test edilebilir tut. Henüz test yazma —
sadece doğru tip imzaları.

Spec referansları: bölüm 9 (puan değişimleri, K-faktör), 10 (PDA haritası).
```

### Kabul Kriterleri
- [ ] `cargo build -p aegis` hatasız.
- [ ] Tüm error variant'ları benzersiz.
- [ ] PDA seed'leri spec'teki yapıyla birebir.
- [ ] `canonical_claim_hash` deterministik (aynı input → aynı output).

---

## Faz 3 — `initialize` + `register_agent` Instruction'ları

### Hedef
Programın bootstrap edilmesi ve ajanların on-chain kaydı + 2 SOL stake.

### Prompt

```
İlk iki instruction'ı uygulama:

1. `programs/aegis/src/instructions/initialize.rs`:
   - #[derive(Accounts)] Initialize: admin (Signer, mut), protocol (init,
     payer=admin, space=8+ProtocolState::SIZE, seeds=[SEED_PROTOCOL], bump),
     protocol_vault (init, payer=admin, space=0, seeds=[SEED_PROTOCOL_VAULT],
     bump — sadece SOL tutucak system-owned PDA), system_program.
   - pub fn handle(ctx, treasury: Pubkey, min_stake: u64, fee_bps: u16):
     Validasyon — min_stake >= MIN_STAKE_LAMPORTS, fee_bps <= 100.
     ProtocolState alanlarını set et, paused=false, total_*=0.
     Event emit: ProtocolInitialized { admin, treasury, min_stake, fee_bps }.

2. `programs/aegis/src/instructions/register_agent.rs`:
   - #[derive(Accounts)] RegisterAgent: agent (Signer, mut),
     reputation (init, payer=agent, space=8+ReputationAccount::SIZE,
     seeds=[SEED_REPUTATION, agent.key().as_ref()], bump),
     protocol (mut, seeds=[SEED_PROTOCOL], bump),
     protocol_vault (mut, seeds=[SEED_PROTOCOL_VAULT], bump),
     system_program.
   - pub fn handle(ctx, stake_amount: u64):
     - require!(!ctx.accounts.protocol.paused, AegisError::ProtocolPaused);
     - require!(stake_amount >= ctx.accounts.protocol.min_stake, InvalidStake);
     - SOL transfer: agent → protocol_vault (system_instruction::transfer + invoke).
     - Reputation init: score=INITIAL_REPUTATION, stake=stake_amount,
       registered_at=Clock::get().unix_timestamp, total_verifications=0,
       passed=0, failed=0, total_volume=0, last_verified=0, is_banned=false.
     - Event: AgentRegistered { agent, stake, timestamp }.

3. `programs/aegis/src/events.rs` oluştur — bu fazda tanımlanan
   ProtocolInitialized ve AgentRegistered event'lerini #[event] ile yaz.

4. `lib.rs`'i güncelle: initialize ve register_agent stub'larını gerçek
   handler çağrılarıyla değiştir. Diğer 6 stub hâlâ todo!() kalsın.

5. `instructions/mod.rs` — yeni modülleri pub kullanıma aç.

Önemli kontroller:
- ReputationAccount aynı agent için iki kez init edilmeye çalışılırsa
  Anchor otomatik fail eder (init constraint).
- Stake transferinden ÖNCE validasyon yap (başarısız tx'te SOL hareket etmesin).
- Event'ler frontend tarafından dinlenecek — alanları açıkça isimlendir.

Spec referansları: bölüm 8 (escrow yapısı), 9 (itibar), 10 (talimat 1).
```

### Kabul Kriterleri
- [ ] `anchor build` clean.
- [ ] Aynı agent ikinci kez `register_agent` çağırınca hata.
- [ ] `min_stake`'in altında stake → InvalidStake.
- [ ] Event'ler emit ediliyor.

---

## Faz 4 — `lock_escrow` + Token Vault PDA

### Hedef
Kullanıcının fonlarını programa kilitleyen escrow akışı. SPL Token (USDC, vb.) destekli.

### Prompt

```
`lock_escrow` instruction'ını uygula.

1. `instructions/lock_escrow.rs`:
   - #[derive(Accounts)]:
     - owner: Signer, mut
     - escrow: init, payer=owner,
         space=8+EscrowAccount::SIZE,
         seeds=[SEED_ESCROW, intent_id.as_ref(), owner.key().as_ref()], bump
     - token_mint: Account<Mint>
     - vault: init_if_needed, payer=owner,
         token::mint=token_mint, token::authority=vault_authority,
         seeds=[SEED_VAULT, token_mint.key().as_ref()], bump
       NOT: vault_authority bir PDA olmalı — kendi vault PDA'sının kendisi
       authority olabilir (token::authority=vault). Bu basitleştirme.
     - owner_token_account: Account<TokenAccount>, mut, constraint:
         owner_token_account.owner == owner.key() &&
         owner_token_account.mint == token_mint.key()
     - agent_reputation: Account<ReputationAccount>,
         seeds=[SEED_REPUTATION, agent.key().as_ref()], bump,
         constraint: !agent_reputation.is_banned @ AegisError::AgentBanned,
         constraint: agent_reputation.score >= BAN_THRESHOLD
     - protocol: Account<ProtocolState>,
         seeds=[SEED_PROTOCOL], bump,
         constraint: !protocol.paused
     - agent: AccountInfo  (sadece referans, signer DEĞİL — kullanıcı yetkilendirir)
     - token_program, system_program, rent

   - pub fn handle(ctx, intent_id: [u8;16], amount: u64, expiry: i64):
     - now = Clock::get()?.unix_timestamp
     - require!(expiry > now && expiry - now <= MAX_ESCROW_LIFETIME_SECS,
         InvalidEscrowStatus)
     - require!(amount > 0)
     - SPL transfer: owner_token_account → vault (token::transfer CPI)
     - EscrowAccount alanlarını doldur:
         intent_id, bump, owner, agent, token_mint, amount, created_at=now,
         expiry, status=EscrowStatus::Locked, commit_hash=[0;32], verified=false
     - Event: EscrowLocked { intent_id, owner, agent, token_mint, amount, expiry }

2. `events.rs`'e EscrowLocked ekle.

3. `lib.rs`'te lock_escrow handler'ını bağla.

4. `instructions/mod.rs` güncelle.

Dikkat:
- Aynı intent_id + owner ikilisi ile iki kez lock denerse Anchor init fail eder.
- Vault PDA'nın kendi authority'si olması, çıkışlar için CPI sırasında signer
  seeds'i `[SEED_VAULT, token_mint.as_ref(), &[bump]]` olarak kullanmamızı
  gerektirecek (faz 9'da).
- Bu fazda burn/iade YAPMA. Sadece kilitleme + state geçişi.

Spec referansı: bölüm 6 (adım 1), bölüm 8 (escrow yapısı), bölüm 10
(talimat 2).
```

### Kabul Kriterleri
- [ ] Banlı agent ile escrow kurulamaz.
- [ ] Geçmişte expiry → reddedilir.
- [ ] Token transferi başarılı, vault bakiyesi artar.
- [ ] EscrowAccount status=Locked.

---

## Faz 5 — `commit` + AgentClaim Kanonik Serileştirme

### Hedef
Ajanın iddia paketinin SHA-256 hash'ini on-chain'e bağlaması. Sonra değiştirilemez taahhüt.

### Prompt

```
`commit` instruction'ını uygula. Bu, "Commit-Verify-Execute"in birinci
adımıdır (spec bölüm 6).

1. `instructions/commit.rs`:
   - #[derive(Accounts)] Commit:
     - agent: Signer, mut
     - escrow: Account<EscrowAccount>, mut,
         seeds=[SEED_ESCROW, escrow.intent_id.as_ref(), escrow.owner.as_ref()],
         bump=escrow.bump,
         constraints:
           escrow.agent == agent.key() @ AegisError::AgentMismatch,
           escrow.status == EscrowStatus::Locked @ AegisError::InvalidEscrowStatus,
           Clock::get()?.unix_timestamp < escrow.expiry @ AegisError::EscrowExpired
     - agent_reputation: Account<ReputationAccount>,
         seeds=[SEED_REPUTATION, agent.key().as_ref()], bump,
         constraint: !agent_reputation.is_banned

   - pub fn handle(ctx, intent_id: [u8;16], claim_hash: [u8;32]):
     - require!(claim_hash != [0;32], InvalidIntentId)
     - escrow.commit_hash = claim_hash
     - escrow.status = EscrowStatus::Committed
     - Event: AgentCommitted { intent_id, agent, claim_hash, timestamp }

2. `utils/canonical.rs`'i tamamla:
   ```rust
   pub fn canonical_claim_hash(claim: &AgentClaim) -> Result<[u8;32]> {
       let bytes = claim.try_to_vec()?; // Borsh deterministic
       let h = anchor_lang::solana_program::hash::hashv(&[&bytes]);
       Ok(h.to_bytes())
   }
   ```
   Borsh'un alan sırası AgentClaim struct deklarasyonu sırasıyla aynı —
   bu sırayı SDK tarafıyla DA SENKRON tutmak için struct alanlarının
   sırasını dondur (yorum satırı: "// CANONICAL ORDER — DO NOT REORDER").

3. AgentClaim struct'ına validasyon helper'ı:
   ```rust
   impl AgentClaim {
       pub fn validate(&self, now: i64) -> Result<()> {
           require!(self.reasoning.len() <= MAX_CLAIM_REASONING_LEN,
               AegisError::ClaimReasoningTooLong);
           require!(self.expiry > now, AegisError::ClaimExpired);
           require!(self.expected_output_min > 0, ...);
           Ok(())
       }
   }
   ```

4. `events.rs`'e AgentCommitted ekle.

5. `lib.rs`'te commit handler'ını bağla.

Dikkat:
- Bu instruction commit_hash'i KAYDEDİYOR ama hâlâ AÇMIYOR. Ajan henüz
  iddialarını ifşa etmedi — sandwich saldırısına kapalı (spec bölüm 17.5).
- Hash zaten commit edilmiş bir escrow'da TEKRAR commit yapılamaz
  (status==Locked constraint'i bunu sağlar).

Spec referansı: bölüm 6 (adım 2), bölüm 11 (Hash Tutarlılığı).
```

### Kabul Kriterleri
- [ ] Yanlış agent ile commit → AgentMismatch.
- [ ] Süresi dolmuş escrow'a commit → EscrowExpired.
- [ ] İki kez commit → InvalidEscrowStatus.
- [ ] commit_hash on-chain okunabilir.

---

## Faz 6 — Verifier Trait + `PriceVerifier` (Pyth)

### Hedef
Modüler doğrulayıcı altyapısı + ilk doğrulayıcı: Pyth fiyat doğrulama.

### Prompt

```
Modüler verifier mimarisini kur ve PriceVerifier'ı uygula.

1. `programs/aegis/src/verifiers/mod.rs`:
   ```rust
   pub mod price_verifier;
   pub mod balance_verifier;
   pub mod account_verifier;

   pub enum VerificationResult {
       Passed,
       Failed { code: u8, reason: String },
   }

   pub trait Verifier<'info> {
       fn verify(
           claim: &AgentClaim,
           accounts: &[AccountInfo<'info>],
           now: i64,
       ) -> Result<VerificationResult>;
   }
   ```
   NOT: Anchor compute budget'ı sınırlı. Reason string'i runtime'da
   alloc edilecek — kısa tut (max 64 ASCII char).

2. `verifiers/price_verifier.rs` — PriceVerifier:
   - Pyth Pull Oracle modeli kullan (pyth-sdk-solana 0.10+, modern model).
     pyth-sdk-solana sağladığı `load_price_account` veya yeni
     `pyth_solana_receiver_sdk::price_update::PriceUpdateV2` (yeni model).
     Spec eski "load_price_feed" örneği veriyor; modern Pyth Pull oracle
     kullanmak DAHA İYİ ve hackathon jürisinin de beklediği şey. Şu pattern'i
     uygula:

   ```rust
   use pyth_solana_receiver_sdk::price_update::{PriceUpdateV2, get_feed_id_from_hex};

   pub struct PriceVerifier;

   impl<'info> Verifier<'info> for PriceVerifier {
       fn verify(
           claim: &AgentClaim,
           accounts: &[AccountInfo<'info>],
           now: i64,
       ) -> Result<VerificationResult> {
           // accounts[0] = Pyth PriceUpdateV2 hesabı
           let price_update_info = &accounts[0];

           // Sahte hesap kontrolü: owner Pyth Receiver program ID olmalı
           // (devnet/mainnet program ID'leri sabit)

           // Borsh deserialize PriceUpdateV2
           let mut data: &[u8] = &price_update_info.try_borrow_data()?;
           let price_update = PriceUpdateV2::try_deserialize(&mut data)?;

           // claim.price_feed bir Pubkey değil aslında feed_id [u8;32].
           // Spec bölüm 11'deki AgentClaim alanını yeniden değerlendir:
           // price_feed: [u8;32] (feed_id) olarak güncelle. AgentClaim'i
           // güncelle: claim.rs'te price_feed: [u8;32] yap.

           let price = price_update.get_price_no_older_than(
               &Clock::get()?,
               MAX_PRICE_AGE_SECS as u64,
               &claim.price_feed,
           ).map_err(|_| AegisError::StalePriceFeed)?;

           // price.price: i64, exponent: i32 — claim.claimed_price ile
           // aynı ondalığa normalize et. claim.claimed_price 6 ondalık (USDC).
           // Pyth'in expo'su genelde -8. Normalize:
           let normalized_oracle: u64 = normalize_pyth_price(
               price.price, price.exponent, 6
           )?;

           let dev = deviation_bps(normalized_oracle, claim.claimed_price);
           if dev > PRICE_TOLERANCE_BPS {
               return Ok(VerificationResult::Failed {
                   code: 2,
                   reason: format!("price dev {}bps > {}bps", dev,
                       PRICE_TOLERANCE_BPS),
               });
           }

           Ok(VerificationResult::Passed)
       }
   }

   fn normalize_pyth_price(price: i64, expo: i32, target_decimals: u32)
       -> Result<u64> {
       // expo negatif olur (örn -8). Hedef 6 ise 10^(target - |expo|) çarp/böl.
       // Overflow-safe ve negatif fiyat reddi.
       require!(price > 0, AegisError::InvalidPriceFeed);
       // ...implement
   }
   ```

3. AgentClaim'i güncelle: price_feed: Pubkey → price_feed: [u8;32]
   (Pyth feed ID — örn. SOL/USD: 0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d).

4. `Cargo.toml`'a pyth-solana-receiver-sdk dependency ekle. Versiyon
   uyumlu olanı seç (Anchor 0.30 + Solana 1.18 ile uyumlu).

5. PriceVerifier için unit test (off-chain, mock account) yazılması Faz 11'de.

Spec referansları: bölüm 7 (PriceVerifier), bölüm 4.4 (Pyth referansı).
NOT: Spec eski Pyth API'si (load_price_feed) gösteriyor ama protokol fikri
aynı — modern Pull Oracle pattern'i daha güvenli ve hackathon'da idiyomatik.
Bu, "fikri bozmadan ufak iyileştirme" kapsamında.
```

### Kabul Kriterleri
- [ ] `PriceVerifier::verify` Pyth verisi okuyup karşılaştırır.
- [ ] Bayat fiyat → StalePriceFeed.
- [ ] %1+ sapma → Failed { code: 2 }.
- [ ] Sahte (yanlış owner) hesap → InvalidPriceFeed.

---

## Faz 7 — `BalanceVerifier` + `AccountVerifier`

### Hedef
İki ek modüler doğrulayıcı: SPL Token bakiye kontrolü ve genel hesap veri okuma.

### Prompt

```
BalanceVerifier ve AccountVerifier'ı uygula.

1. `verifiers/balance_verifier.rs`:
   - Görev: Ajanın "X kullanıcının Y token hesabında Z kadar bakiyesi var"
     iddiasını gerçek SPL Token hesabıyla karşılaştır.
   - AgentClaim'e opsiyonel alan ekleyemeyiz (kanonik sıra dondu). Çözüm:
     bu fiyat dışı doğrulamalar için ayrı extension claim mekanizması
     kullanılacak. AgentClaim'e enum olarak:
     ```rust
     pub enum ExtraVerification {
         None,
         Balance { token_account: Pubkey, expected_amount: u64 },
         Account { account: Pubkey, offset: u16, len: u16,
                   expected_data: [u8; 32] },
     }
     ```
     ve AgentClaim sonuna pub extra: ExtraVerification ekle. Bu, kanonik
     hash'in parçası olur — geriye dönük uyumluluk yok ama henüz deploy
     edilmediği için sorun değil.

   - impl Verifier for BalanceVerifier:
     - accounts[0] = referenced TokenAccount
     - Anchor `Account::<TokenAccount>::try_from` kullan
     - require!(token_account.owner == claim.owner_or_referenced_owner) —
       claim.action'a göre kontrol stratejisi seç
     - Bakiye karşılaştır: |actual - claimed| < %1 tolerance
     - Failed code = 4

2. `verifiers/account_verifier.rs`:
   - Görev: Belirli bir Solana hesabının belirli offset'indeki byte'ları oku
     ve iddiayla karşılaştır. Genel amaçlı.
   - accounts[0] = hedef hesap (read-only)
   - claim.extra'dan Account variant'ı bekle
   - account.try_borrow_data()?[offset..offset+len] alan dilimini al
   - SHA-256(slice) == expected_data karşılaştırma yap (32 byte sabit)
   - Failed code = 5

3. `verifiers/mod.rs`'e dispatcher fonksiyon:
   ```rust
   pub fn run_data_verifier<'info>(
       claim: &AgentClaim,
       accounts: &[AccountInfo<'info>],
       now: i64,
   ) -> Result<VerificationResult> {
       // İlk her zaman PriceVerifier (zorunlu)
       let r = PriceVerifier::verify(claim, &accounts[..1], now)?;
       if !matches!(r, VerificationResult::Passed) { return Ok(r); }

       // Sonra extra varsa onu çalıştır
       match claim.extra {
           ExtraVerification::None => Ok(VerificationResult::Passed),
           ExtraVerification::Balance { .. } =>
               BalanceVerifier::verify(claim, &accounts[1..], now),
           ExtraVerification::Account { .. } =>
               AccountVerifier::verify(claim, &accounts[1..], now),
       }
   }
   ```

4. AgentClaim'i güncelle (Faz 1'deki kanonik sırayı YENİDEN dondur — Pyth
   feed_id ve extra alanı eklendi):
   ```
   intent_id, action, price_feed (32B), claimed_price, expected_output_min,
   protocol, expiry, timestamp, nonce, reasoning, extra
   ```
   Yorum: "// CANONICAL ORDER v2 — finalized at Phase 7. Do not reorder."

Spec referansları: bölüm 7 (BalanceVerifier, AccountVerifier).
```

### Kabul Kriterleri
- [ ] AgentClaim canonical sırası kilitlenmiş (yorumla işaretli).
- [ ] BalanceVerifier yanlış sahip → Failed.
- [ ] AccountVerifier offset taşması → InvalidAccountData.
- [ ] Dispatcher yalnızca extra varsa ek doğrulayıcı çağırır.

---

## Faz 8 — PolicyEngine Trait + 4 Politika Motoru

### Hedef
Spec'teki 4 politika motorunu uygula: SpendingLimit, ProgramWhitelist, SlippageGuard, Drawdown.

### Prompt

```
Politika motorlarını uygula. Bu, doğrulamanın 3. katmanı (spec bölüm 6).

1. `programs/aegis/src/policies/mod.rs`:
   ```rust
   pub mod spending_limit;
   pub mod program_whitelist;
   pub mod slippage_guard;
   pub mod drawdown;

   pub enum PolicyResult {
       Allowed,
       Denied { policy: &'static str, reason: String },
   }

   pub trait PolicyEngine<'info> {
       fn check(
           claim: &AgentClaim,
           escrow: &EscrowAccount,
           reputation: &ReputationAccount,
           config: &PolicyConfig,
           accounts: &[AccountInfo<'info>],
           now: i64,
       ) -> Result<PolicyResult>;
   }
   ```

2. `policies/state.rs` (yeni dosya) — PolicyConfig:
   ```rust
   #[account]
   pub struct PolicyConfig {
       pub owner: Pubkey,           // Yapılandırmayı yapan (kullanıcı)
       pub agent: Pubkey,            // Bu policy hangi ajan için
       pub daily_spending_limit: u64,
       pub weekly_spending_limit: u64,
       pub allowed_programs: [Pubkey; 8], // Sabit boyut, simple
       pub allowed_count: u8,        // Kaç tane geçerli
       pub max_slippage_bps: u16,
       pub max_drawdown_pct: u8,
       pub initial_portfolio_value: u64,
       pub current_portfolio_value: u64,
       pub spent_24h: u64,
       pub spent_7d: u64,
       pub last_window_reset: i64,
       pub bump: u8,
   }
   ```
   PDA: [b"policy", owner, agent].

3. `instructions/configure_policy.rs` — kullanıcı kendi policy'sini ayarlar
   (`init_if_needed` veya update). Yeni instruction olarak `configure_policy`
   ekle (lib.rs'e). Bu spec'te ayrı bir instruction olarak listelenmemiş ama
   on-chain politika için zorunlu — spec bölüm 7 "kullanıcı/operatör
   tarafından" yapılandırma diyor, bu onu uygular. (Faz 0 vibe iyileştirme
   yetkisi kapsamında.)

4. `policies/spending_limit.rs`:
   - escrow.amount + spent_24h > daily_spending_limit → Denied
   - escrow.amount + spent_7d > weekly_spending_limit → Denied
   - Pencere reset: now - last_window_reset > 86400 → spent_24h=0, vs.

5. `policies/program_whitelist.rs`:
   - claim.protocol [u8;16] sabit ID (örn. b"jupiter\0\0\0\0\0\0\0\0\0").
     Daha temiz: claim.protocol Pubkey olsun, target program ID'si direkt.
     → AgentClaim'i güncelle: protocol: Pubkey (canonical sıra reflow:
     ama Faz 7'de "kilitledik" dedik. KARAR: protocol'u Pubkey yap, ÇÜNKÜ
     [u8;16] hash'in dış dünya ile mapping'i karmaşık. Kanonik sıra YENİDEN
     dondurulur — son sefer.)
   - allowed_programs[..allowed_count] içinde claim.protocol var mı kontrol.

6. `policies/slippage_guard.rs`:
   - PriceVerifier zaten oracle fiyatını doğruladı.
   - claim.expected_output_min'i oracle fiyatına göre kontrol et:
     expected_full_output = (claim.amount * oracle_price) / 10^decimals
     diff = expected_full_output - expected_output_min
     bps = (diff * 10000) / expected_full_output
     bps > max_slippage_bps → Denied

7. `policies/drawdown.rs`:
   - current_portfolio_value, escrow akışı sonrası güncellenmeli (verify_and_execute
     içinde execute sonrası). Bu fazda sadece kontrol:
     drawdown = ((initial - current) * 100) / initial
     drawdown > max_drawdown_pct → Denied

8. `policies/mod.rs`'e dispatcher:
   ```rust
   pub fn run_all_policies(...) -> Result<PolicyResult> {
       SpendingLimitPolicy::check(...)?;
       ProgramWhitelistPolicy::check(...)?;
       SlippageGuardPolicy::check(...)?;
       DrawdownPolicy::check(...)?;
       Ok(PolicyResult::Allowed)
   }
   ```
   İlk fail → erken çık.

9. AgentClaim güncelle (final canonical sıra):
   ```
   intent_id [16], action u8, protocol Pubkey [32], price_feed [32],
   claimed_price u64, expected_output_min u64, expiry i64, timestamp i64,
   nonce u64, reasoning String, extra ExtraVerification
   ```
   Yorum: "// CANONICAL ORDER v3 — FINAL. SDK must mirror this byte-for-byte."

Spec referansları: bölüm 7 (politika motorları detay).
```

### Kabul Kriterleri
- [ ] 4 politika motoru ayrı ayrı testlenebilir.
- [ ] PolicyConfig PDA owner+agent başına benzersiz.
- [ ] Whitelist 0 program → tüm protocol'ler reddedilir.
- [ ] AgentClaim final byte sırası kilitli.

---

## Faz 9 — `verify_and_execute` (Atomik Kalp)

### Hedef
Tüm protokolün kalbi. 3 katman doğrulama + Jupiter swap CPI veya refund — tek atomik instruction.

### Prompt

```
verify_and_execute — AEGIS'in kalbi. Bu instruction üç katmanı sırayla
çalıştırır ve sonuca göre swap'i icra eder VEYA refund tetikler.

1. `instructions/verify_and_execute.rs`:
   - #[derive(Accounts)] VerifyAndExecute:
     - agent: Signer, mut
     - escrow: Account<EscrowAccount>, mut,
         seeds=[SEED_ESCROW, escrow.intent_id.as_ref(), escrow.owner.as_ref()],
         bump=escrow.bump,
         constraint: escrow.status == EscrowStatus::Committed,
         constraint: escrow.agent == agent.key()
     - vault: Account<TokenAccount>, mut,
         seeds=[SEED_VAULT, escrow.token_mint.as_ref()], bump
     - owner_token_account: Account<TokenAccount>, mut (refund için hazır)
     - owner_dest_token_account: Account<TokenAccount>, mut (swap çıktısı için)
     - reputation: Account<ReputationAccount>, mut,
         seeds=[SEED_REPUTATION, agent.key().as_ref()], bump
     - protocol: Account<ProtocolState>, mut,
         seeds=[SEED_PROTOCOL], bump
     - protocol_vault: AccountInfo, mut,
         seeds=[SEED_PROTOCOL_VAULT], bump (slash için SOL taşınır)
     - policy_config: Account<PolicyConfig>, mut,
         seeds=[b"policy", escrow.owner.as_ref(), agent.key().as_ref()], bump
     - verification: init, payer=agent,
         space=8+VerificationRecord::SIZE,
         seeds=[SEED_VERIFICATION, escrow.intent_id.as_ref(),
               agent.key().as_ref()], bump
     - pyth_price_update: AccountInfo
     - jupiter_program: AccountInfo (target program — whitelist'le doğrulanacak)
     - remaining_accounts: ekstra verifier hesapları + Jupiter route hesapları
     - token_program, system_program, rent

   - pub fn handle(ctx, intent_id: [u8;16], claim_data: Vec<u8>):
     ```
     let claim = AgentClaim::try_from_slice(&claim_data)?;
     let now = Clock::get()?.unix_timestamp;

     // ─── KATMAN 1: HASH ───
     let computed_hash = canonical_claim_hash(&claim)?;
     let hash_matched = computed_hash == ctx.accounts.escrow.commit_hash;

     // ─── KATMAN 2: VERİ ───
     let mut oracle_matched = false;
     let mut oracle_price: u64 = 0;
     let mut deviation_bps: u16 = 0;
     let mut failure_code: u8 = 0;
     if hash_matched {
         claim.validate(now)?;
         let pyth_accounts = [ctx.accounts.pyth_price_update.clone(),
             /* extra verifier accounts */];
         match run_data_verifier(&claim, &pyth_accounts, now)? {
             VerificationResult::Passed => {
                 oracle_matched = true;
                 // (oracle_price ve deviation_bps'i Verifier içinden geri al —
                 //  PriceVerifier'ı out-param ile genişlet veya VerificationResult'a
                 //  Passed { oracle_price, deviation_bps } variant'ı ekle.
                 //  TERCİH: VerificationResult::Passed { oracle_price, deviation_bps }
                 //  olarak refactor et.)
             }
             VerificationResult::Failed { code, .. } => failure_code = code,
         }
     } else {
         failure_code = 1; // hash mismatch
     }

     // ─── KATMAN 3: POLİTİKA ───
     let mut policy_passed = false;
     if hash_matched && oracle_matched {
         match run_all_policies(&claim, &ctx.accounts.escrow,
             &ctx.accounts.reputation, &ctx.accounts.policy_config,
             &ctx.remaining_accounts, now)? {
             PolicyResult::Allowed => policy_passed = true,
             PolicyResult::Denied { policy, .. } => failure_code = 3,
         }
     }

     let approved = hash_matched && oracle_matched && policy_passed;

     // ─── VerificationRecord ───
     let v = &mut ctx.accounts.verification;
     v.intent_id = intent_id;
     v.agent = ctx.accounts.agent.key();
     v.decision = if approved { 1 } else { 0 };
     v.hash_matched = hash_matched;
     v.oracle_matched = oracle_matched;
     v.policy_passed = policy_passed;
     v.failure_code = failure_code;
     v.claimed_price = claim.claimed_price;
     v.oracle_price = oracle_price;
     v.price_deviation_bps = deviation_bps;
     v.verified_at = now;
     v.bump = ctx.bumps.verification;

     // ─── EXECUTE veya FAIL ───
     if approved {
         // Whitelist'i bir kez daha doğrula: jupiter_program.key() == claim.protocol
         require!(ctx.accounts.jupiter_program.key() == claim.protocol,
             AegisError::ProgramNotWhitelisted);

         // Vault'tan target program'a token transferi (Jupiter swap CPI)
         // MVP: tam Jupiter route construction kompleks. İlk geçişte
         // SPL transfer ile owner_dest_token_account'a SİMÜLE et — ajanın
         // off-chain Jupiter route'unu kendi cüzdanından çalıştırma
         // pattern'i kullan VEYA basit token transferiyle "swap" göster.
         //
         // GERÇEKÇİ MVP: vault'tan owner_dest_token_account'a, Pyth fiyatına
         // göre hesaplanmış miktar transferi (mock Jupiter). Hackathon
         // demosu için yeterli, juriye "Jupiter CPI üretim için 1 günlük iş"
         // de denilebilir.
         //
         // VAULT IMZA: signer_seeds = [SEED_VAULT, mint, &[bump]]
         // token::transfer(CpiContext::new_with_signer(...), amount)?;

         let amount_out = mock_swap_amount(&claim, oracle_price)?;
         token_transfer_signed(
             &ctx.accounts.token_program,
             &ctx.accounts.vault,
             &ctx.accounts.owner_dest_token_account,
             /* vault PDA signer */,
             amount_out,
         )?;

         ctx.accounts.escrow.status = EscrowStatus::Executed;
         ctx.accounts.escrow.verified = true;

         // Reputation +X
         update_reputation_pass(&mut ctx.accounts.reputation, escrow.amount)?;

         // Spending counter güncelle
         ctx.accounts.policy_config.spent_24h += escrow.amount;
         ctx.accounts.policy_config.spent_7d += escrow.amount;
         ctx.accounts.policy_config.current_portfolio_value =
             new_portfolio_value(...);

         // Protocol fee
         let fee = checked_bps(escrow.amount, ctx.accounts.protocol.fee_bps)?;
         transfer_fee_to_treasury(...)?;

         emit!(VerificationApproved { intent_id, agent, oracle_price, ... });
     } else {
         // İade: vault → owner_token_account (full refund)
         token_transfer_signed(
             ..., escrow.amount
         )?;
         ctx.accounts.escrow.status = EscrowStatus::Refunded;

         // Slash kararı: hash veya price mismatch → slash
         //                policy denial → no slash, sadece score düşür
         //                expiry → no slash, score -10
         if failure_code == 1 || failure_code == 2 {
             slash_agent_inline(&mut ctx.accounts.reputation,
                 &ctx.accounts.protocol_vault, ...)?;
         }
         update_reputation_fail(&mut ctx.accounts.reputation,
             failure_code)?;

         emit!(VerificationRejected { intent_id, agent, failure_code, ... });
     }

     ctx.accounts.protocol.total_verifications += 1;
     ctx.accounts.protocol.total_volume += escrow.amount;
     Ok(())
     ```

2. `events.rs`'e VerificationApproved + VerificationRejected ekle.

3. update_reputation_pass / update_reputation_fail helper'ları (utils/reputation.rs):
   - K-faktör hesabı, score clamp [0, 2000]
   - is_banned = score < BAN_THRESHOLD
   - last_verified, total_verifications, passed/failed count update

4. Pratik kısaltma: gerçek Jupiter CPI yerine MVP'de mock swap kullan.
   Spec'te "Jupiter swap" yapılacak diyor ama gerçek CPI hackathon'da
   gereksiz karmaşıklık. Demo için: oracle fiyatına göre çıktı miktarını
   hesapla, vault'tan kullanıcıya direkt transfer et. Bunu yorum satırında
   açık bir şekilde belirt: "// MVP: Mock swap. Production: Jupiter v6 CPI."

Compute budget: bu instruction büyük. Test sırasında
ComputeBudget::set_compute_unit_limit(400_000) çağırmak gerekebilir.

Spec referansları: bölüm 6 (Commit-Verify-Execute), bölüm 10 (talimat 4).
```

### Kabul Kriterleri
- [ ] HonestBot senaryosu: 3 katman geçer, Executed status, kullanıcı token alır.
- [ ] LiarBot senaryosu: oracle mismatch, Refunded, stake kesilir, score düşer.
- [ ] ManipBot senaryosu: hash mismatch, Refunded, slash, score düşer.
- [ ] VerificationRecord her iki yolda da yazılır.
- [ ] CU < 400_000.

---

## Faz 10 — `refund` + `slash` + `expire_escrow`

### Hedef
verify_and_execute dışında çalışan iade ve cezalandırma yolları (zaman aşımı vb.).

### Prompt

```
verify_and_execute içine gömülü iade/slash mantığını ekstrakt et VE
manuel/zaman aşımı yollarını ekle.

1. `instructions/refund.rs`:
   - Permissionless çağrılabilir (anyone can poke). Tek koşul:
     escrow.status == EscrowStatus::Committed && Clock > escrow.expiry
     VEYA escrow.status == EscrowStatus::Locked && Clock > escrow.expiry
   - Aksiyon: vault → owner_token_account (escrow.amount)
   - escrow.status = Expired
   - Reputation -10 (timeout penalty), slash YOK
   - Event: EscrowExpired { intent_id, owner, agent, refunded_amount }

2. `instructions/slash.rs`:
   - Sadece protocol.admin tarafından çağrılabilir
     (constraint: signer == protocol.admin)
   - Argüman: intent_id, slash_amount (lamports)
   - VerificationRecord var olmalı (referans olarak), decision==0 olmalı
   - SOL: protocol_vault → treasury (kalıcı kesinti)
   - Reputation: stake -= slash_amount, score'u manuel düşür
   - Event: AgentSlashed { agent, intent_id, slash_amount, new_stake, new_score }

3. `instructions/expire_escrow.rs` (refund'un alias'ı değil — farklı):
   - Bu zaten refund içinde — duplicate yapma. İptal et bu maddeyi.

4. `lib.rs`'i güncelle: refund ve slash gerçek handler'lara bağlanır.
   verify_and_execute içindeki gömülü slash/refund kodu hâlâ kalır
   (atomik tx için).

5. Reputation update fonksiyonlarını `utils/reputation.rs`'e taşı:
   - apply_pass_score(rep, escrow_amount)
   - apply_fail_score(rep, failure_code)
   - apply_timeout_score(rep)
   - inline_slash(rep, protocol_vault, amount)

Spec referansları: bölüm 8 (zaman aşımı koruması), bölüm 9 (puan değişimleri),
bölüm 10 (talimat 5, 6).
```

### Kabul Kriterleri
- [ ] Süresi dolmuş escrow herhangi biri tarafından refund edilebilir.
- [ ] Slash sadece admin tarafından.
- [ ] Reputation update'leri K-faktör'e uyar.
- [ ] Score < 100 → is_banned = true.

---

## Faz 11 — Anchor Test Suite (Tam Kapsam)

### Hedef
Spec'teki 4 senaryoyu (HonestBot, LiarBot, ManipBot, YieldBot) + edge case'leri kapsayan TypeScript test suite.

### Prompt

```
`tests/aegis.spec.ts` (Anchor + Mocha + chai) için kapsamlı test suite yaz.

Önkoşullar:
- `anchor test` lokal validator + bankrun başlatır.
- Pyth devnet account ID'leri sabit (SOL/USD price update v2).
- Test fixture'da Pyth'i mock'lamak için pyth-solana-receiver-sdk'nın
  test util'lerini kullan VEYA kendi mock PriceUpdateV2 hesabı yarat
  (test'te raw account write).

Test Yapısı:

```typescript
describe("Aegis Protocol", () => {
  let provider, program, admin, agent, user, mint, userAta, agentAta;
  let pythPriceAccount; // mock veya devnet

  before(async () => {
    // setup: airdrop, mint USDC mock, ATA'lar, Pyth mock
  });

  describe("initialize", () => {
    it("admin protokolü başlatır", async () => { ... });
    it("min_stake < 2 SOL → InvalidStake", async () => { ... });
  });

  describe("register_agent", () => {
    it("ajan 2 SOL stake ile kaydolur", async () => { ... });
    it("aynı ajan iki kez kaydolamaz", async () => { ... });
    it("yetersiz stake → InvalidStake", async () => { ... });
  });

  describe("lock_escrow", () => {
    it("kullanıcı 1000 USDC kilitler", async () => { ... });
    it("banlı ajan ile escrow → AgentBanned", async () => { ... });
    it("geçmiş expiry → InvalidEscrowStatus", async () => { ... });
  });

  describe("commit", () => {
    it("ajan claim hash commit eder", async () => { ... });
    it("yanlış ajan → AgentMismatch", async () => { ... });
    it("Locked olmayan escrow'a commit → InvalidEscrowStatus", async () => { ... });
  });

  describe("Senaryo A — HonestBot (spec bölüm 12)", () => {
    it("doğru claim ile verify_and_execute geçer, kullanıcı token alır,
        ajan +20 reputation alır", async () => {
      // 1. lock_escrow(1000 USDC)
      // 2. canonical hash hesapla (SDK fonksiyonu — Faz 13'te yazılacak,
      //    şimdilik test içinde inline borsh + sha256)
      // 3. commit(hash)
      // 4. verify_and_execute(claim) — Pyth fiyatı claim ile uyumlu
      // 5. assert: status=Executed, owner_dest > 0, reputation +20
    });
  });

  describe("Senaryo B — LiarBot (spec bölüm 12)", () => {
    it("yanlış fiyat iddiası → reddedilir, fonlar iade, stake kesilir,
        score -50", async () => {
      // claim.claimed_price = $130, gerçek Pyth = $148
      // verify_and_execute → status=Refunded, reputation -50,
      //  stake -slash_amount
    });
  });

  describe("Senaryo C — ManipBot (hash mismatch)", () => {
    it("commit edilen claim'den farklı claim verify edilirse
        → reddedilir, slash + score düşer", async () => {
      // commit(hash_A)
      // verify_and_execute(claim_B) — hash_B != hash_A
      // → failure_code=1, slash uygulanır
    });
  });

  describe("Senaryo D — YieldBot (Kamino vault APY)", () => {
    it.skip("MVP'de iskelet — gelecek vizyon", async () => {});
    // Bu test atlanır ama placeholder olarak dursun.
  });

  describe("Politika ihlalleri", () => {
    it("SpendingLimit aşıldığında → reddedilir", async () => { ... });
    it("ProgramWhitelist dışı protocol → reddedilir", async () => { ... });
    it("SlippageGuard ihlal → reddedilir", async () => { ... });
    it("Drawdown limit aşıldı → reddedilir", async () => { ... });
  });

  describe("Zaman aşımı", () => {
    it("expiry geçtikten sonra herhangi biri refund tetikleyebilir,
        score -10, slash YOK", async () => { ... });
  });

  describe("Edge cases", () => {
    it("bayat Pyth fiyatı (>30sn) → StalePriceFeed", async () => { ... });
    it("sahte Pyth account (yanlış owner) → InvalidPriceFeed", async () => { ... });
    it("aynı intent_id ile iki kez lock → fail", async () => { ... });
    it("iki kez verify_and_execute → InvalidEscrowStatus", async () => { ... });
  });

  describe("İtibar K-faktörü", () => {
    it("yeni ajan (10 verif) K=40 ile yükselir", async () => { ... });
    it("orta ajan (100 verif) K=20", async () => { ... });
    it("deneyimli ajan (300 verif) K=10", async () => { ... });
  });
});
```

Test yardımcıları (`tests/utils.ts`):
- mockPythPriceUpdate(price: number, expo: number, age: number) — devnet'te
  raw account write ile mock PriceUpdateV2 oluştur.
- canonicalClaimHash(claim) — Borsh serialize + sha256 (SDK ile aynı şema).
- airdropAndAta(connection, owner, mint, amount).
- waitForBlock(connection, slots).

`Anchor.toml` → `[scripts] test = "pnpm vitest run tests/"` veya
yarn ts-mocha. Anchor'ın varsayılan ts-mocha runner'ını koruyabilirsin.

Tüm testler GEÇMELİ. CI'da çalışacak şekilde determinismik tut.

Spec referansları: bölüm 12 (kullanıcı akışları), bölüm 19 (sınırlamalar).
```

### Kabul Kriterleri
- [ ] `anchor test` tüm testler geçer (skip'lı YieldBot hariç).
- [ ] Test sayısı 25+.
- [ ] Mock Pyth fixture'ı yeniden kullanılabilir.
- [ ] Coverage ≥ %85 (cargo-llvm-cov ile ölçülebilir).

---

## Faz 12 — Devnet Deploy + IDL Publish

### Hedef
Programı devnet'e deploy et, IDL'i SDK'da kullanılabilir hâle getir, program ID'yi tüm yerlere yansıt.

### Prompt

```
1. `scripts/deploy.ts`:
   - Yeni program keypair generate (`anchor keys list` ile mevcutu kontrol).
   - declare_id! makrosunu yeni ID ile güncelle.
   - Anchor.toml'da [programs.devnet].aegis = NEW_ID.
   - `anchor build` + `anchor deploy --provider.cluster devnet`.
   - Deploy sonrası `anchor idl init` ile IDL'i on-chain yükle.
   - IDL JSON'u packages/sdk/src/idl/aegis.json'a kopyala.
   - Deploy log'u scripts/deploy.log'a yaz (program_id, slot, signature).

2. `scripts/initialize-protocol.ts`:
   - Deploy edilmiş programa ilk `initialize` instruction'ını gönder.
   - admin = Anchor wallet, treasury = aynı wallet (MVP), min_stake=2 SOL,
     fee_bps=5.
   - Output: ProtocolState PDA adresi, treasury, init signature.

3. `.env` değerlerini güncelle:
   - AEGIS_PROGRAM_ID=<deployed>
   - PROTOCOL_PDA=<derived>

4. `packages/sdk/src/constants.ts` placeholder oluştur:
   - export const AEGIS_PROGRAM_ID = new PublicKey(...)
   - export const PYTH_SOL_USD_FEED_ID = "0xef0d8b6fda..."
   - export const DEVNET_RPC = "https://api.devnet.solana.com"
   - export const HELIUS_DEVNET = process.env.HELIUS_RPC

5. `README.md`'ye "Devnet Deploy Status" bölümü:
   - Program ID, deploy slot, explorer linki.

6. Sanity check: `solana program show <PROGRAM_ID> --url devnet` çıktısı
   alınmalı, deploy başarılı.

Spec referansı: bölüm 18 (gün 4 — devnet deploy).
```

### Kabul Kriterleri
- [ ] Program devnet'te canlı, explorer'da görünür.
- [ ] IDL on-chain ve SDK'da senkron.
- [ ] `pnpm --filter @aegis-protocol/sdk build` IDL'i import eder.
- [ ] initialize TX explorer linki README'de.

---

## Faz 13 — SDK Foundation: Borsh, Zod, Hash

### Hedef
TypeScript SDK paketi: `@aegis-protocol/sdk`. Borsh ile on-chain ile birebir aynı serileştirme. Zod ile runtime claim validasyonu.

### Prompt

```
packages/sdk altına TypeScript SDK paketinin temelini at.

1. `packages/sdk/package.json`:
   - name: @aegis-protocol/sdk, version 0.1.0, type: module
   - main: dist/index.js, types: dist/index.d.ts
   - scripts: build (tsup), test (vitest), lint
   - deps: @solana/web3.js, @coral-xyz/anchor (peer + dep), @coral-xyz/borsh,
     bn.js, zod, @noble/hashes (sha256 için, native Solana hash ile uyumlu)
   - devDeps: typescript, tsup, vitest, @types/bn.js

2. `packages/sdk/tsconfig.json` — kök base'i extend, declaration:true,
   outDir:dist.

3. `packages/sdk/src/idl/aegis.json` — Faz 12'de kopyalandı, dokunma.

4. `packages/sdk/src/types.ts`:
   - export enum ClaimAction { BuySol, SellSol, Stake, Unstake,
     LendDeposit, LendWithdraw, Rebalance, LpDeposit, LpWithdraw }
     // Numerik değerler on-chain enum sırasıyla EŞLEŞMELİ
   - export type ExtraVerification = { kind: "none" } |
     { kind: "balance", tokenAccount: PublicKey, expectedAmount: bigint } |
     { kind: "account", account: PublicKey, offset: number, len: number,
       expectedData: Uint8Array /* 32 byte */ }
   - export interface AgentClaim {
       intentId: Uint8Array;       // 16 byte
       action: ClaimAction;
       protocol: PublicKey;
       priceFeed: Uint8Array;      // 32 byte feed_id
       claimedPrice: bigint;
       expectedOutputMin: bigint;
       expiry: bigint;
       timestamp: bigint;
       nonce: bigint;
       reasoning: string;
       extra: ExtraVerification;
     }
   - export type EscrowStatus = "Locked" | "Committed" | "Verified" |
     "Executed" | "Refunded" | "Expired";

5. `packages/sdk/src/canonical.ts`:
   - import * as borsh from "@coral-xyz/borsh"
   - export const claimSchema = borsh.struct([
       borsh.array(borsh.u8(), 16, "intentId"),
       borsh.u8("action"),
       borsh.publicKey("protocol"),
       borsh.array(borsh.u8(), 32, "priceFeed"),
       borsh.u64("claimedPrice"),
       borsh.u64("expectedOutputMin"),
       borsh.i64("expiry"),
       borsh.i64("timestamp"),
       borsh.u64("nonce"),
       borsh.str("reasoning"),
       extraVerificationSchema /* enum-as-rustenum encoding */
     ]);
     // Sıra Faz 8'deki "CANONICAL ORDER v3"e BİREBİR uymalı.
   - export function serializeClaim(claim: AgentClaim): Buffer
   - export function canonicalClaimHash(claim: AgentClaim): Uint8Array {
       const bytes = serializeClaim(claim);
       return sha256(bytes); // @noble/hashes
     }

6. `packages/sdk/src/validation.ts` (Zod):
   - claimSchemaZ — runtime validasyon (kullanıcının yanlış tip vermesini
     önler). Reasoning ≤ 256, expiry > now, intentId 16 byte, vs.

7. `packages/sdk/src/pda.ts`:
   - findProtocolPda, findEscrowPda, findVaultPda, findReputationPda,
     findVerificationPda, findProtocolVaultPda, findPolicyConfigPda
   - Aynı seed'leri kullan (sabitler `constants.ts`'te).

8. `packages/sdk/src/index.ts` — barrel export.

9. `packages/sdk/test/canonical.test.ts`:
   - vitest: serializeClaim → bilinen byte dizisi
   - canonicalClaimHash → bilinen 32 byte hash
   - On-chain helper'la cross-check için: sample claim'i Anchor program'a
     gönder ve verify_and_execute'un hash katmanını geçtiğini doğrula
     (entegrasyon testi — Faz 14'te).

KRİTİK: Borsh serileştirmenin Anchor (Rust) tarafıyla %100 uyumlu olması.
Tek bir alan sırası farkı veya u64/i64 karışıklığı tüm sistemi kıracak.
Fazla testle paranoyak ol.

Spec referansları: bölüm 11 (Hash Tutarlılığı — Kanonik Serileştirme).
```

### Kabul Kriterleri
- [ ] `pnpm --filter @aegis-protocol/sdk build` clean.
- [ ] canonical.test.ts geçer.
- [ ] Aynı claim Rust ve TS'te aynı 32 byte hash üretir (cross-check test).
- [ ] Zod runtime validasyonu yanlış tipleri yakalar.

---

## Faz 14 — SDK Agent + User Side Metodları

### Hedef
SDK'nın "kullanıcı API'si" — spec bölüm 11'deki tüm örnek kodun çalışır hâli.

### Prompt

```
SDK'nın yüksek seviyeli API'sini yaz.

1. `packages/sdk/src/AegisClient.ts`:
   ```typescript
   export interface AegisClientConfig {
     rpcUrl: string;
     programId?: PublicKey;        // Default: AEGIS_PROGRAM_ID
     wallet: Wallet | Keypair;     // Anchor Wallet
     commitment?: Commitment;
   }

   export class AegisClient {
     constructor(config: AegisClientConfig);

     // ─── ADMIN ───
     async initialize(args: { treasury, minStake, feeBps }): Promise<TxResult>;

     // ─── AJAN TARAFI ───
     async registerAgent(args: { stakeAmount: bigint }): Promise<TxResult>;
     async commit(args: { intentId, claimHash }): Promise<TxResult>;
     async verifyAndExecute(args: {
       intentId,
       claim: AgentClaim,
       pythPriceUpdate: PublicKey,
       jupiterProgram: PublicKey,
       remainingAccounts?: AccountMeta[],
     }): Promise<TxResult>;

     // High-level convenience: tek seferde commit + verify
     async submitAndExecute(args: {
       intentId,
       claim: AgentClaim,
       escrowAccount: PublicKey,
       pythPriceUpdate: PublicKey,
     }): Promise<{
       verified: boolean;
       outputAmount?: bigint;
       failureReason?: string;
       newReputationScore: number;
     }>;

     // ─── KULLANICI TARAFI ───
     async lockEscrow(args: {
       agent: PublicKey,
       tokenMint: PublicKey,
       amount: bigint,
       expiry: number,
       intentId?: Uint8Array, // default: random UUID-like 16 byte
     }): Promise<{ intentId: Uint8Array; signature: string;
       escrowPda: PublicKey }>;

     async refund(args: { intentId, owner }): Promise<TxResult>;

     async configurePolicy(args: {
       agent: PublicKey,
       dailySpendingLimit: bigint,
       weeklySpendingLimit: bigint,
       allowedPrograms: PublicKey[],
       maxSlippageBps: number,
       maxDrawdownPct: number,
       initialPortfolioValue: bigint,
     }): Promise<TxResult>;

     // ─── OKUMA ───
     async getEscrow(intentId: Uint8Array, owner: PublicKey):
       Promise<EscrowAccount | null>;
     async getReputation(agent: PublicKey): Promise<ReputationAccount | null>;
     async getVerificationRecord(intentId, agent):
       Promise<VerificationRecord | null>;
     async getProtocol(): Promise<ProtocolState>;

     // ─── ABONELİK ───
     onEscrowUpdate(intentId, owner, callback): () => void;  // return unsubscribe
     onVerification(callback: (record: VerificationRecord) => void): () => void;
     onAnyAgentReputation(callback: (rep: ReputationAccount) => void): () => void;
   }
   ```

2. Implementasyon detayları:
   - Anchor Provider'ı içeride kur, IDL'den `Program` instance üret.
   - `submitAndExecute`:
     1. canonicalClaimHash(claim) hesapla
     2. commit() çağır, confirm bekle
     3. verifyAndExecute() çağır
     4. VerificationRecord'u oku, başarı/başarısızlık + sebep döndür
     5. Reputation'ı oku, score döndür
   - Olay aboneliği: program.addEventListener("VerificationApproved", cb)
     ve account-change subscription (escrowAccount'a).

3. `packages/sdk/src/utils/intent.ts`:
   - generateIntentId(): Uint8Array — crypto.getRandomValues 16 byte.
   - intentIdToHex(id): string.
   - hexToIntentId(hex): Uint8Array.

4. `packages/sdk/test/integration.test.ts`:
   - Devnet'e (veya solana-test-validator) bağlan.
   - Senaryo A'yı SDK ile end-to-end koştur.
   - assert(verified === true).

5. `packages/sdk/README.md` — spec bölüm 11'deki örnek kodu birebir
   çalışır şekilde göster (kullanıcı kodu).

Doğru tip imzaları, açık return type'lar, hata fırlatmadan önce zod
validasyonu, BN ↔ bigint dönüşümleri için utils.

Spec referansları: bölüm 11 (SDK), bölüm 12 (senaryolar).
```

### Kabul Kriterleri
- [ ] Spec bölüm 11'deki TypeScript örnekleri SDK ile çalışır.
- [ ] Devnet entegrasyon testi senaryo A'yı başarıyla bitirir.
- [ ] Event abonelikleri unsubscribe fonksiyonu döner ve sızıntı yok.
- [ ] `pnpm --filter @aegis-protocol/sdk test` yeşil.

---

## Faz 15 — Demo Botlar: HonestBot, LiarBot, YieldBot

### Hedef
Spec bölüm 12'deki 4 senaryoyu canlı çalıştıran 3 ajan. Terminal UI bunlardan beslenecek.

### Prompt

```
apps/bots altında 3 demo bot uygula. Hepsi @aegis-protocol/sdk'yı kullanır.

1. `apps/bots/package.json`:
   - deps: @aegis-protocol/sdk, @pythnetwork/client, @jup-ag/api,
     @solana/web3.js, dotenv, pino (logger).
   - scripts: honest, liar, yield, manip, all (concurrently 4'ünü çalıştırır)

2. `apps/bots/src/shared/`:
   - `connection.ts` — Helius RPC + Anchor provider helper
   - `agent-keys.ts` — her bot için ayrı keypair (apps/bots/keys/*.json),
     gitignore'a ekle, .env.example'a EXAMPLE veriler
   - `pyth.ts` — getPythPrice("SOL/USD") off-chain, normalize 6 decimal
   - `loop.ts` — sonsuz döngü helper (interval, abort signal, jitter)

3. `apps/bots/src/honest-bot.ts`:
   ```
   Davranış:
   - Her 30 saniyede bir karar ver
   - Pyth'den gerçek SOL fiyatı çek
   - Basit RSI hesabı (son 14 fiyat, off-chain mock veya Helius price feed)
   - RSI < 30 → BUY_SOL, RSI > 70 → SELL_SOL, aksi halde idle
   - Karar verildiyse:
     1. Kullanıcı cüzdanından (örnek: predefined user) lockEscrow tetikle
        VEYA bot kendi cüzdanından çalıştırıyorsa kendi lock'unu yap
     2. AgentClaim oluştur — claimed_price = gerçek Pyth fiyatı
     3. submitAndExecute çağır
     4. Sonucu logla (success → green log, fail → red)
   ```

4. `apps/bots/src/liar-bot.ts`:
   ```
   Davranış:
   - Her 45 saniyede bir karar ver
   - Pyth'den GERÇEK fiyatı al ama claim'inde KASITLI YANLIŞ kullan:
     claimed_price = gerçek_fiyat * 0.85  (% 15 düşük gösteriyor)
   - Reasoning: "fiyat düşük, alım fırsatı"
   - submitAndExecute → BEKLENEN: oracle mismatch → reddedilir
   - Bu bir DEMO botu — kasıtlı başarısız olur ki UI'da kırmızı kayıt görelim
   ```

5. `apps/bots/src/yield-bot.ts`:
   ```
   Davranış:
   - Her 60 saniyede bir Kamino USDC vault hesabını oku
   - APY hesabı (vault state'inden) — MVP: mock APY, prod: gerçek vault parsing
   - APY > %5 → DEPOSIT
   - claim.action = LendDeposit, claim.protocol = KAMINO_PROGRAM_ID
   - claim.extra = ExtraVerification.Account { Kamino vault, offset, len, expected }
   - submitAndExecute
   ```

6. `apps/bots/src/manip-bot.ts`:
   ```
   Davranış:
   - Senaryo C'yi simüle eder:
     1. Doğru claim_A oluştur, hash_A hesapla, commit(hash_A)
     2. Sonra farklı claim_B (örn. farklı protocol) ile verify_and_execute çağır
     3. Hash mismatch → reddedilir
   - 60 saniyede bir tekrarla
   ```

7. `apps/bots/src/index.ts` — `all` modu: 4 botu paralel başlat,
   graceful shutdown (SIGTERM ile clean exit + agent unregister yok ama
   loop durdur).

8. `apps/bots/.env.example`:
   - HONEST_BOT_KEY=
   - LIAR_BOT_KEY=
   - YIELD_BOT_KEY=
   - MANIP_BOT_KEY=
   - DEMO_USER_KEY=
   - USDC_MINT=...(devnet test mint)
   - JUPITER_PROGRAM_ID=JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4
   - KAMINO_PROGRAM_ID=...

9. `apps/bots/README.md` — her botun ne yaptığını 3 satırda anlat,
   nasıl çalıştırılır, beklenen davranış ne.

10. Logger format: pino-pretty, her botun ayrı bir prefix rengi
    (honest=yeşil, liar=kırmızı, yield=mavi, manip=sarı). Terminal UI
    da bu logları parse edebilir.

11. Devnet sanity: scripts/seed-bots.ts — registerAgent'ı 4 bot için bir
    kez çalıştır, her birine 2.5 SOL airdrop, USDC mock mint et,
    DEMO_USER cüzdanına 10K USDC mint et.

Spec referansları: bölüm 12 (4 senaryo), bölüm 18 (gün 6 — bot demosu).
```

### Kabul Kriterleri
- [ ] `pnpm --filter @aegis/bots all` 4 botu başlatır.
- [ ] HonestBot başarılı doğrulama üretir (devnet'te explorer'da görünür).
- [ ] LiarBot her seferinde reddedilir (kırmızı log).
- [ ] ManipBot hash mismatch → slash.
- [ ] Bot logları yapısal (pino) → UI tarafından parse edilebilir.

---

## Faz 16 — Terminal UI İskelet + Wallet Adapter

### Hedef
Spec bölüm 13'teki "Aegis Terminal" mockup'ının iskeleti: Next.js 14 App Router, koyu tema, terminal estetiği.

### Prompt

```
apps/terminal — Next.js 14 App Router app.

1. `apps/terminal/package.json`:
   - next 14, react 18, typescript
   - tailwindcss, postcss, autoprefixer
   - @solana/web3.js, @solana/wallet-adapter-react,
     @solana/wallet-adapter-react-ui, @solana/wallet-adapter-wallets
   - @aegis-protocol/sdk (workspace:*)
   - lucide-react (ikonlar), framer-motion (mikro animasyonlar — minimal)
   - clsx, date-fns, zustand (state)

2. `apps/terminal/tailwind.config.ts`:
   - darkMode: 'class' (default dark)
   - theme.extend.colors:
     - bg.base: '#0a0e14' (koyu lacivert-siyah)
     - bg.panel: '#0f1419'
     - bg.elevated: '#151b23'
     - border.subtle: '#1f2933'
     - text.primary: '#e6edf3'
     - text.secondary: '#7d8590'
     - accent.green: '#3fb950'
     - accent.red: '#f85149'
     - accent.amber: '#d29922'
     - accent.cyan: '#39d0d8'
     - accent.violet: '#a371f7'
   - fontFamily.mono: ['JetBrains Mono', 'ui-monospace']

3. `apps/terminal/src/app/layout.tsx`:
   - <html lang="en" className="dark">
   - <body className="bg-bg-base text-text-primary font-mono">
   - <Providers>{children}</Providers>

4. `apps/terminal/src/app/providers.tsx`:
   - ConnectionProvider (Helius devnet RPC)
   - WalletProvider (PhantomWalletAdapter, SolflareWalletAdapter)
     autoConnect=true
   - WalletModalProvider
   - AegisClientProvider (kendi context'imiz — useAegisClient hook)

5. `apps/terminal/src/lib/aegis-client.tsx`:
   - createContext + Provider, useAegisClient hook
   - Cüzdan değiştiğinde AegisClient instance'ı yeniden oluştur

6. `apps/terminal/src/components/layout/`:
   - `TopBar.tsx` — sol: AEGIS TERMINAL logosu (ASCII art veya SVG),
     orta: ağ bilgisi (Devnet • Slot #X), sağ: WalletMultiButton.
   - `StatusBar.tsx` — alt: bağlantı durumu, RPC latency, son blok,
     "● online" göstergesi.

7. `apps/terminal/src/app/page.tsx` — ana ekran (spec bölüm 13 layout):
   - 3 panel grid:
     - Sol üst (60%): VerificationFeed (Faz 17)
     - Sağ üst (40%): ReputationLeaderboard (Faz 18)
     - Tam alt: EscrowStatusPanel (Faz 18)

8. `apps/terminal/src/components/ui/`:
   - `Panel.tsx` — terminal kutusu wrapper (köşeli border, başlık satırı,
     monospace, ASCII border karakterleri ┌─┐│└─┘)
   - `Pulse.tsx` — yeşil/kırmızı yanıp sönen nokta
   - `KeyValue.tsx` — "label │ value" satır
   - `MetricBadge.tsx` — sayısal değer + ikon + renk

9. `apps/terminal/src/lib/format.ts`:
   - lamportsToSol, usdcToHuman, formatPubkey (kısaltma 4..4),
     timeAgo (date-fns), priceWithDeviation.

10. Empty state'ler: "Henüz doğrulama yok — bot çalıştır: pnpm --filter @aegis/bots honest"

11. SSR yok (wallet hydration sorunları), tüm route'lar 'use client'
    veya client-only Provider sarmalayıcı.

Spec referansı: bölüm 13 (Demo UI — Aegis Terminal), bölüm 15.
```

### Kabul Kriterleri
- [ ] `pnpm --filter @aegis/terminal dev` localhost:3000'de açılır.
- [ ] Phantom ile bağlanılabilir.
- [ ] Koyu tema, monospace, terminal hissi.
- [ ] 3 panel placeholder görünür ama henüz boş data.

---

## Faz 17 — Verification Feed + Canlı Stream

### Hedef
Spec bölüm 13'teki ana panel: gelen her doğrulamayı (✅ ya da ❌) animate görüntüleyen canlı feed.

### Prompt

```
VerificationFeed — Aegis Terminal'in kalbi.

1. `apps/terminal/src/lib/feed-store.ts` (zustand store):
   ```
   interface FeedItem {
     id: string;                    // intentId hex
     intentId: Uint8Array;
     agent: PublicKey;
     agentLabel?: string;           // "HonestBot" mapping (env'den)
     amount: bigint;
     tokenSymbol: string;           // "USDC"
     claim: AgentClaim;
     verification?: VerificationRecord;
     status: "pending" | "approved" | "rejected" | "expired";
     timestamp: number;
     reputationDelta?: number;      // +20, -50, vb.
     newReputationScore?: number;
   }

   interface FeedStore {
     items: FeedItem[];             // En yeni başta, max 50
     stats: { todayTotal: number; todaySuccess: number;
              totalProtected: bigint; blockedAttacks: number };
     addItem(item: FeedItem): void;
     updateItem(id: string, patch: Partial<FeedItem>): void;
     setStats(stats: Partial<typeof stats>): void;
   }
   ```

2. `apps/terminal/src/lib/listener.ts` — SDK event abonelikleri:
   - useEffect içinde:
     - aegisClient.onEscrowLocked → addItem(status:"pending")
     - aegisClient.onAgentCommitted → updateItem(...)
     - aegisClient.onVerificationApproved → updateItem(status:"approved",
       reputationDelta, newReputationScore)
     - aegisClient.onVerificationRejected → updateItem(status:"rejected",
       failure_code, sebep, reputationDelta)
     - aegisClient.onEscrowExpired → updateItem(status:"expired")
   - Cleanup: tüm aboneliklerin unsubscribe'i.

3. `apps/terminal/src/components/feed/VerificationFeed.tsx`:
   - <Panel title="Canlı Doğrulama Akışı" subtitle={`Bugün: ${todayTotal}
     doğrulama • Başarılı: ${todaySuccess} (${pct}%)`}>
   - Liste: items.map(item => <FeedRow item={item} />)
   - Boşken: <EmptyState />
   - max-h-[700px] overflow-y-auto, kendi scrollbar styling'i.

4. `apps/terminal/src/components/feed/FeedRow.tsx`:
   - Her satır spec bölüm 13'teki layout'u taklit eder:
     ```
     ┌──────────────────────────────────────────────────────────────┐
     │  ● 2sn önce   HonestBot                        1000 USDC   │
     │  İddia: "SOL $148.20, RSI 28.4, ALIM"                      │
     │                                                              │
     │  Doğrulama:                                                  │
     │  ├── Hash eşleşmesi:     ✅ 0x7f3a... == 0x7f3a...          │
     │  ├── Pyth fiyat kontrolü: ✅ İddia $148.20 / Gerçek $148.18 │
     │  └── Politika uyumu:  ✅ RSI < 30 → ALIM (tutarlı)      │
     │                                                              │
     │  Sonuç: ✅ DOĞRULANDI → 6.72 SOL → kullanıcıya              │
     │  İtibar: 1020 → 1040 (+20)                                  │
     └──────────────────────────────────────────────────────────────┘
     ```
   - status'a göre renk: approved=accent.green, rejected=accent.red,
     pending=accent.amber, expired=text.secondary.
   - Yeni gelen satır: framer-motion ile yumuşak slide-in (max 300ms).
   - Hash'ler kısaltılmış (0x7f3a...8a91), tıklanınca explorer'a açılır.
   - Failure_code → human reason mapping:
     1 → "Hash uyuşmadı (ajan commit'ten sonra planı değiştirdi)"
     2 → "Oracle uyuşmadı (iddia $X, gerçek $Y, fark %Z)"
     3 → "Politika ihlali ({policy_name})"
     4 → "Bakiye iddiası yanlış"
     5 → "Hesap verisi uyuşmadı"

5. `apps/terminal/src/lib/agent-labels.ts`:
   - Bilinen ajan pubkey'lerini insan-okunur etikete map et
     (HonestBot, LiarBot, YieldBot, ManipBot). .env'den oku.
   - Bilinmeyenler için "Agent " + kısaltılmış pubkey.

6. Stats footer (panelin altı):
   ```
   Toplam Korunan Fon: $2.1M  │  Engellenen Kötü İşlem: 47
   ```
   - Her `rejected` ile blockedAttacks++, totalProtected'a escrow.amount ekle.

7. Polling fallback: WebSocket bağlantısı koparsa (Helius down vb.),
   her 5 saniyede bir getProgramAccounts ile son escrow'ları çek.
   Ama default WebSocket'i tercih et — açıklayıcı yorum.

8. Performance: 50+ item → react-virtual (TanStack Virtual) kullan,
   tüm DOM'u render etme.

Spec referansları: bölüm 13 (Demo UI — ana ekran).
```

### Kabul Kriterleri
- [ ] HonestBot çalışırken yeşil satırlar feed'e düşer.
- [ ] LiarBot çalışırken kırmızı satırlar düşer, "Pyth uyuşmadı" sebebi görünür.
- [ ] Yeni satır animasyonu < 300ms, juddery değil.
- [ ] Footer stats canlı güncellenir.

---

## Faz 18 — Reputation Tablosu + Escrow Status Paneli

### Hedef
Spec bölüm 13'teki kalan iki bileşen.

### Prompt

```
İki ek panel uygula.

1. `apps/terminal/src/components/reputation/ReputationLeaderboard.tsx`:
   - Tüm ReputationAccount'ları on-chain'den çek (program.account.reputationAccount.all())
   - Score'a göre azalan sırala
   - Tablo:
     ```
     Sıra │ Ajan          │ Puan  │ Doğrulama │ Başarı │ Hacim
     ─────┼───────────────┼───────┼───────────┼────────┼──────
     #1   │ ◆ YieldBot    │ 1085  │ 147       │ %99.3  │ $1.2M
     #2   │ ◆ HonestBot   │ 1040  │ 89        │ %97.8  │ $847K
     #3   │ ◇ SwapBot     │ 920   │ 34        │ %91.2  │ $210K
     ──   │ ██ LiarBot    │ 900   │ 11        │ %18.2  │ $5K
     ```
   - Banlı ajanlar (is_banned) "██" ön ekiyle, kırmızı kenarlık
   - Score badge: 1500+ ◆ violet, 1100+ ◆ green, 900+ ◇ amber, < 900 □ red
   - 30 saniyede bir refetch (account-change subscription daha iyi —
     program.addEventListener("AgentRegistered" + "VerificationApproved" +
     "VerificationRejected" → invalidate)

2. `apps/terminal/src/components/escrow/EscrowStatusPanel.tsx`:
   - Aktif escrow'ları (status: Locked, Committed) ve son 24 saatlik bitmiş
     olanları göster
   - 4 stat kart:
     - "Aktif Escrow Sayısı" → Locked + Committed sayısı
     - "Toplam Kilitli" → sum(amount) — USDC cinsinden
     - "Son 24h Yürütülen" → status: Executed
     - "Son 24h İade Edilen" → status: Refunded
   - Aktif escrow listesi (compact):
     ```
     intent_id      ajan         miktar    durum         süre
     0x7f3a..8a91   HonestBot    1000 USDC Locked        14sn önce
     0xab12..ef34   YieldBot     5000 USDC Committed     2sn önce
     ```

3. `apps/terminal/src/lib/queries.ts`:
   - useReputationLeaderboard() — TanStack Query, 30s staleTime, refetchInterval
   - useActiveEscrows()
   - useProtocolStats() — ProtocolState'i oku

4. `apps/terminal/src/app/agents/[pubkey]/page.tsx` (bonus, zaman varsa):
   - Tek ajan detay sayfası: tüm VerificationRecord'ları, score grafiği
     (recharts veya basit sparkline), ban geçmişi, stake.

5. `apps/terminal/src/app/page.tsx` final layout:
   ```tsx
   <main className="grid grid-cols-12 gap-4 p-6 min-h-screen">
     <div className="col-span-12">
       <TopBar />
     </div>
     <div className="col-span-7">
       <VerificationFeed />
     </div>
     <div className="col-span-5">
       <ReputationLeaderboard />
       <ProtocolStatsCards />  {/* mini metric satırı */}
     </div>
     <div className="col-span-12">
       <EscrowStatusPanel />
     </div>
     <div className="col-span-12">
       <StatusBar />
     </div>
   </main>
   ```

6. Boş state'ler her panel için, "henüz veri yok" + nasıl tetiklenir
   bilgisi (örn. "@aegis/bots honest çalıştır").

7. Responsive: < 1024px tek kolon, panel'leri sıralı.

Spec referansları: bölüm 13 (UI mockup).
```

### Kabul Kriterleri
- [ ] Reputation tablosu canlı sıralanır.
- [ ] Banlı ajan görsel olarak ayırt edilir.
- [ ] Escrow paneli aktif ve geçmiş escrow'ları doğru sayar.
- [ ] Tüm panel'ler 60fps scroll, layout shift yok.

---

## Faz 19 — End-to-End Entegrasyon + Demo Orkestrasyon

### Hedef
4 bot + UI + program canlı çalışırken jüri için 3 dakikalık akıcı demo akışı. Spec bölüm 18 demo akışına bağlı.

### Prompt

```
Demo'yu jüri-ready hâle getir.

1. `scripts/demo-orchestrator.ts`:
   - Tek komut: `pnpm demo`. Çalıştırıldığında:
     - 4 botu spawn et (apps/bots/all)
     - Terminal UI dev server'ı spawn et
     - 5 saniye bekle (tüm bağlantıların hazır olması için)
     - Browser'ı localhost:3000'de aç
     - SIGINT'te hepsini graceful kapat

2. `scripts/demo-scenario.ts` — manuel demo modu:
   - HonestBot → tek seferlik ALIM tetikle (env DEMO_TRIGGER=honest)
   - 10sn bekle
   - LiarBot → tek seferlik tetikle
   - 10sn bekle
   - YieldBot → tek seferlik DEPOSIT tetikle
   - Akış canlı olarak UI'da gözükür
   - Toplam ~40 saniye = jüri demo süresi sığar

3. `apps/terminal/src/app/demo/page.tsx` — özel demo modu:
   - URL: localhost:3000/demo
   - Spec bölüm 18'deki 3-dakikalık storyboard'a göre adımlara böl:
     - Adım 0 (10sn): Sadece "AEGIS Protocol" başlık animasyonu, problem
       cümlesi
     - Adım 1 (45sn): HonestBot otomatik tetiklenir, feed'de yeşil satır,
       her doğrulama katmanı sırayla onay alır
     - Adım 2 (45sn): LiarBot otomatik tetiklenir, kırmızı alarm, "Pyth
       uyuşmadı" detay popup'ı 5sn açık kalır
     - Adım 3 (30sn): Reputation tablosu öne çıkarılır, "ajan cezalandırıldı"
       vurgusu
   - Otomatik adım geçişi (manuel kontrol "next/prev" butonu da olsun)

4. `apps/terminal/src/components/demo/DemoController.tsx`:
   - Sağ alt köşede yarı saydam panel: "DEMO MODU"
   - Mevcut adım, ilerleme barı, "PAUSE/RESUME/RESTART" butonları
   - Spec bölüm 18'deki sahneleri auto-advance veya manuel

5. Recovery: bot bir nedenle çökerse demo akışı kırılmasın.
   - Heartbeat: her bot 10sn'de bir status endpoint'ine ping
   - Demo orchestrator boğa çökmüş bir botu otomatik restart eder

6. `docs/demo-script.md` — sunum konuşma metni (Türkçe):
   - 30sn problem
   - 30sn çözüm
   - 45sn HonestBot demo
   - 45sn LiarBot demo
   - 30sn iş modeli + vizyon

7. Video kayıt:
   - `scripts/record.ps1` veya `scripts/record.sh` — ekran kaydı başlat,
     /demo route'unu açar, 3 dakika sonra durur.
   - Ses kaydı için (opsiyonel) — sunucu konuşmaları sonradan eklenir.

8. Performans son kontrol:
   - Devnet TX confirm latency genelde 1-2sn — demo akışı buna göre
     paced (her senaryoda en az 5sn marjin)

Spec referansları: bölüm 18 (jüri demo akışı 3dk), bölüm 12 (senaryolar).
```

### Kabul Kriterleri
- [ ] `pnpm demo` tek komutla her şey ayağa kalkar.
- [ ] /demo route'u tutarlı 3 dakika senaryoyu oynatır.
- [ ] HonestBot → yeşil, LiarBot → kırmızı net görünür.
- [ ] Demo videosu (3dk) kayıtlı, izlenebilir.

---

## Faz 20 — Cila + Güvenlik Checklist + Submit

### Hedef
Production-grade detaylar, güvenlik kontrol listesi, README, Colosseum submission.

### Prompt

```
Final cila — hackathon submission'a hazır.

GÜVENLİK CHECKLIST (Anchor program):
[ ] Tüm has_one constraint'leri doğru (escrow.owner == owner key)
[ ] Tüm signer kontrolleri yerinde (yetkisiz çağrılar reddediliyor)
[ ] PDA seed'leri tahmin edilemez (intent_id 16 byte random)
[ ] Owner check: vault token authority sadece program PDA'sı
[ ] Re-init saldırısı korumalı (tüm init constraint'lerinde owner check)
[ ] Integer overflow korumalı: tüm matematik checked_add/checked_mul
[ ] Pyth account owner kontrolü (sahte oracle reddi)
[ ] Pyth max age kontrolü (bayat veri reddi)
[ ] Reputation score [0, 2000] clamp
[ ] EscrowStatus geçişleri tek yönlü (Refunded'dan Executed'a geçilmez)
[ ] Refund/slash sırasında double-spend yok (status check + status update)
[ ] Compute budget < 400_000 (verify_and_execute en yoğun)
[ ] Test coverage > %85
[ ] Cargo audit temiz (cargo audit komutu, RUSTSEC uyarısı yok)

SDK CHECKLIST:
[ ] Tüm fonksiyon imzaları async + Promise<typed result>
[ ] Hata fırlatmadan önce zod validation
[ ] Subscription cleanup (unsubscribe leak yok)
[ ] BN ↔ bigint dönüşümleri tutarlı
[ ] IDL versionu @aegis-protocol/sdk versionuyla bağlı
[ ] tsup ESM + CJS dual build

UI CHECKLIST:
[ ] Tüm 'use client' boundary'leri minimum (hydration sorun yok)
[ ] Image/font preload
[ ] Lighthouse skoru: Performance > 90, Accessibility > 95
[ ] No console.error/warn in production build
[ ] Cüzdan bağlı değilken tüm CTA'lar uygun şekilde devre dışı
[ ] Error boundary'ler her panelde (panel çökmesi tüm UI'yı çökmesin)

DOCUMENTATION:
1. Kök `README.md` — production version:
   - Bir cümlede ne (spec bölüm 1'in asansör sunumu)
   - Quick Start (3 komut)
   - Mimari diyagramı (ASCII, spec bölüm 5'i kullan)
   - Devnet program ID
   - Demo videosu linki (YouTube unlisted veya Loom)
   - Spec dosyasına link (AEGIS-proje-dokumani.md)
   - License: Apache 2.0 veya MIT (tercihen MIT)
2. `docs/SECURITY.md` — yukarıdaki checklist + bilinen sınırlamalar
   (spec bölüm 19'u yansıt).
3. `docs/CONTRIBUTING.md` — branch stratejisi, commit format,
   anchor test çalıştırma.
4. `docs/architecture.md` — spec bölüm 5'in genişletilmiş versiyonu,
   PDA haritası, instruction akış diyagramları (mermaid).

COLOSSEUM SUBMISSION:
1. Form için hazırla:
   - Project name: AEGIS
   - One-liner: "Pre-execution claim verification & fund protection
     protocol for AI agents on Solana"
   - 3-min demo video URL
   - GitHub repo (public yapılmış)
   - Devnet program ID + explorer link
   - Team: solo dev
2. Açık kaynak yap, lisans ekle, repo metadata düzgün (description,
   topics: solana, anchor, ai-agents, defi, security, hackathon).

3. Son commit:
   ```
   git add .
   git commit -m "v1.0.0 — Colosseum Frontier Hackathon submission"
   git tag v1.0.0
   git push origin main --tags
   ```

4. Pre-submit smoke test:
   - Yeni bir makinede `git clone` + `pnpm install` + `pnpm demo`
     end-to-end çalışır mı?
   - .env değerleri yokken anlamlı hata mesajları?
   - README'deki tüm linkler çalışıyor mu?

Spec referansları: bölüm 18 (timeline gün 9-10), bölüm 19 (sınırlamalar
dürüst değerlendirme).
```

### Kabul Kriterleri
- [ ] Güvenlik checklist tüm maddeleri ✓.
- [ ] `cargo audit` temiz.
- [ ] README quick start ile clone'dan demo'ya 5 dakika.
- [ ] Demo videosu unlisted YouTube/Loom'da yayında.
- [ ] Submission formu doldurulmuş, GitHub repo public, MIT lisans.
- [ ] v1.0.0 tag pushlanmış.

---

# Ek: Vibe Coding Genel Disiplini

Bu roadmap'i izlerken AI asistanına **her promptta** şu kuralları hatırlat:

1. **Spec öncelikli.** AEGIS-proje-dokumani.md ile çelişen hiçbir öneri kabul etme.
2. **Mimariyi sadeleştirme.** Spec'teki kavramların hepsi (5 tehdit, 3 katman doğrulama, modüler verifiers, policies, K-faktör, vs.) kalmalı. Daha az şey yapma.
3. **Ufak iyileştirme yetkisi var:**
   - Anchor 0.30+ idiyomatik macro'ları (seeds, bumps).
   - Pyth Pull Oracle (modern, spec'teki eski API yerine).
   - SPL Token 2022 desteği opsiyonel.
   - tsup vs. tsc — daha hızlı build için.
   - PolicyConfig PDA gibi spec'te ima edilen ama açıkça tanımlanmamış yapılar — eklenebilir, açıkça belgele.
4. **Test-first.** Her instruction implemente edildikten sonra Faz 11'e bekleme — anında küçük bir smoke test yaz.
5. **CU bütçesi.** Solana program'da her byte ve her instruction CU yer. verify_and_execute en pahalı — early-exit pattern'i kullan.
6. **Açık kaynak hijyeni.** Hiçbir secret commit'leme — `.env` her zaman `.gitignore`'da.
7. **Türkçe vs. İngilizce:**
   - Kod, kod yorumu, error mesajları, log → İngilizce.
   - UI metinleri → Türkçe (spec'te Türkçe örnekler var, jüri Türk olsa da olmasa da terminal stili korunur).
   - Commit mesajları → İngilizce, Conventional Commits.
8. **Atomik commit'ler.** Her faz bittiğinde 1-3 commit, mantıklı sırada.

---

# Ek: Faz Bağımlılık Grafiği

```
0 → 1 → 2 → 3 → 4 → 5 ─┐
                       ├→ 6 → 7 ─┐
                       │         ├→ 9 → 10 → 11 → 12 ─┐
                       └→ 8 ─────┘                    │
                                                      ├→ 13 → 14 ─┐
                                                      │            ├→ 15 ─┐
                                                      │            │      │
                                                      │            └→ 16 ─┤
                                                      │                   ├→ 17 → 18 → 19 → 20
                                                      │                   │
                                                      └───────────────────┘
```

- **Paralel çalıştırılabilir fazlar:** 6 ve 8 (verifiers ve policies birbirinden bağımsız).
- **Kritik yol:** 0 → 1 → 2 → 3 → 4 → 5 → 6 → 9 → 10 → 11 → 12 → 13 → 14 → 17 → 18 → 19 → 20.
- **UI çalışması (16-18) bot çalışmasından (15) bağımsız** başlatılabilir, ama entegrasyon için (19) ikisi birden gerekir.

---

# Ek: Risk Listesi & Aksiyon Planı

| Risk | Olasılık | Etki | Aksiyon |
|---|:---:|:---:|---|
| Pyth Pull Oracle API değişikliği | Düşük | Yüksek | Faz 6'da `pyth-solana-receiver-sdk` versiyonunu pinle, alternatif olarak Switchboard'u not et |
| Borsh sıralama farkı (Rust ↔ TS) | Orta | Yüksek | Faz 13'te ekstra cross-check testi, hash uyuşmazsa erken yakala |
| Compute budget aşımı | Orta | Orta | Faz 9'da CU profiling, `solana program log` ile ölçüm; gerekirse verify ve execute'u 2 instruction'a böl |
| Devnet RPC instability | Yüksek | Orta | Helius birincil, `https://api.devnet.solana.com` yedek; SDK'da retry logic |
| Wallet adapter hydration | Düşük | Düşük | Faz 16'da Provider'lar 'use client', dinamik import |
| Demo botunun çökmesi (jüri sırasında) | Düşük | Yüksek | Faz 19'da demo orchestrator + bot heartbeat + auto-restart |
| Jupiter CPI karmaşıklığı | Yüksek | Düşük | Mock swap'la kal, "production: Jupiter v6 CPI" notu yeterli |
| Submission deadline overrun | Orta | Yüksek | Faz 19-20 buffer'ı 1.5 gün; gün 9-10'a kadar tüm kritik path bitmiş olmalı |

---

# Bitiş Notu

Bu roadmap, AEGIS spec'ini bozmadan, sadeleştirmeden, küçültmeden tüm bileşenleri kapsayan bir vibe coding rehberidir. Her prompt, AI asistana verildiğinde kendi başına çalışan, eski faza dayanan, gelecek faza zemin hazırlayan bir ünitedir.

Spec'i her zaman üst doğru kaynak olarak kullan. Ufak iyileştirmelerini açıkça belgele (yorum satırı + commit mesajı). Kötü günler olacak — Pyth deserialize edilmeyecek, Borsh tutmayacak, Phantom adapter ekran beyaza kesilecek. Bunlar normal. Spec'in fikri sağlam — uygulamanın ona sadık kaldığından emin ol, geri kalan iterasyondur.

**Aegis: Güvenme, Doğrula.**
