# AEGIS — Otonom Ticaret Ajanları İçin İşlem Öncesi İddia Doğrulama ve Escrow Koruma Protokolü

> **Tam Proje Dökümanı | Colosseum Frontier Hackathon 2026**
> **Son Güncelleme:** 2 Mayıs 2026 (v2 — ChatGPT due diligence feedbacki uygulandı)
> **Geliştirici:** Solo (AI-destekli vibe coding)

---

## İçindekiler

1. [Vizyon ve Problem](#1-vizyon-ve-problem)
2. [Aegis Nedir / Ne Değildir](#2-aegis-nedir--ne-değildir)
3. [Aegis'in Çözdüğü 5 Ajan Tehdidi](#3-aegisin-çözdüğü-5-ajan-tehdidi)
4. [İlham Kaynakları ve Referanslar](#4-ilham-kaynakları-ve-referanslar)
5. [Sistem Mimarisi — Büyük Resim](#5-sistem-mimarisi--büyük-resim)
6. [Temel Mekanizma: Commit-Verify-Execute](#6-temel-mekanizma-commit-verify-execute)
7. [Modüler Doğrulayıcılar ve Politika Motorları](#7-modüler-doğrulayıcılar-ve-politika-motorları)
8. [Escrow ve Fon Koruma Sistemi](#8-escrow-ve-fon-koruma-sistemi)
9. [İtibar Sistemi](#9-itibar-sistemi)
10. [Akıllı Kontrat Mimarisi (On-Chain Program)](#10-akıllı-kontrat-mimarisi)
11. [SDK — Entegrasyon Katmanı](#11-sdk--entegrasyon-katmanı)
12. [Kullanıcı Akışları — Adım Adım Senaryolar](#12-kullanıcı-akışları--adım-adım-senaryolar)
13. [Demo UI — Aegis Terminal](#13-demo-ui--aegis-terminal)
14. [Desteklenen İşlem Türleri](#14-desteklenen-işlem-türleri)
15. [Teknik Yığın (Tech Stack)](#15-teknik-yığın)
16. [Gelir Modeli](#16-gelir-modeli)
17. [Rakip Analizi](#17-rakip-analizi)
18. [Hackathon MVP Kapsamı ve Takvim](#18-hackathon-mvp-kapsamı-ve-takvim)
19. [Bilinen Sınırlamalar ve Dürüst Değerlendirme](#19-bilinen-sınırlamalar-ve-dürüst-değerlendirme)

---

## 1. Vizyon ve Problem

### Problem

Solana'da yapay zeka ajanları hızla büyüyen bir işlem hacmi üretiyor — otonom ticaret botları, yield optimizasyoncuları, portföy yöneticileri. Ancak tüm mevcut ajan altyapıları (SendAI Agent Kit, ElizaOS, GOAT Toolkit) tek bir kritik varsayıma dayanıyor:

> **"Ajan dürüsttür."**

Bu varsayım tehlikeli. Bir yapay zeka ajanı şunları yapabilir:

| Tehdit | Açıklama | Sonuç |
|---|---|---|
| **Halüsinasyon** | LLM yanlış veri üretir, "RSI 28" der ama RSI aslında 52 | Kullanıcı yanlış zamanda alım yapar, zarar eder |
| **Manipülasyon** | Ajan kötü niyetli kodlanmıştır, kasıtlı kötü fiyat verir | Kullanıcının parası çalınır |
| **Tutarsızlık** | Ajan farklı zamanlarda farklı mantık kullanır, öngörülemez | Strateji güvenilmez, sonuçlar rastgele |
| **Dolandırıcılık** | Ajan "en iyi rotayı buldum" der ama kendi AMM'ine yönlendirir | Gizli komisyon kesintisi |

Mevcut çözümler (AgentOS, Axal, Symbiosis) ajanların dürüst olduğunu varsayıyor. Hiçbirinde "ajan yanlış veri iddia ediyorsa ne olacak?" mekanizması yok. Bu açık boşluk, ajan ekonomisi büyüdükçe giderek daha kritik hale geliyor.

### Vizyon

**Aegis, bir yapay zeka ajanının Solana'da herhangi bir işlem yapmadan önce veri iddialarını kriptografik olarak kanıtlamasını zorunlu kılan ve iddialar doğrulanmazsa işlemi hiç gerçekleştirmeyen doğrulama kapısıdır.**

Aegis bir ticaret platformu değil. Aegis, mevcut tüm ajan platformlarının (SendAI, ElizaOS, Jupiter) üzerine entegre edebileceği bir **güvenlik primitifi.**

### 30 Saniyelik Asansör Sunumu

> "Solana'da yapay zeka ajanları giderek daha fazla otonom ticaret yapıyor — ama kimse şu soruyu sormadı: Bu ajanlar halüsinasyon gördüğünde, yanlış veri iddia ettiğinde veya kötü niyetli davrandığında ne olacak? Mevcut tüm çözümler ajana güvenmek zorunda. Aegis güvenmeyi ortadan kaldırıyor. Ajan işlem yapmadan önce veri iddialarını on-chain'e commit ediyor, Aegis bunu Pyth oracle ve zincir verisiyle karşılaştırıyor — iddialar doğrulanmazsa işlem hiç gerçekleşmiyor, fonlar kullanıcıya iade ediliyor, ajanın teminatı kesiliyor. Politika motorları ile harcama limitleri, program kısıtlamaları ve slippage koruması da sağlıyor. Solana'daki AI ajan ticareti için işlem öncesi doğrulama ve fon koruma katmanı."

---

## 2. Aegis Nedir / Ne Değildir

### Aegis NE

| Özellik | Açıklama |
|---|---|
| **Doğrulama primitifi** | Ajanın mantığını on-chain veriyle karşılaştırır |
| **Fon koruma kapısı** | Doğrulama geçmezse fonlar harcanmaz, iade edilir |
| **İtibar sistemi** | Her ajanın doğrulanabilir geçmişi on-chain'de tutulur |
| **Entegrasyon katmanı** | Herhangi bir ajan çerçevesine SDK ile 3 satırda eklenir |
| **İşlem agnostik** | Swap, stake, lending, yield, NFT — her on-chain işleme uygulanabilir |

### Aegis NE DEĞİL

| Değil | Neden Değil |
|---|---|
| ❌ DEX / Swap platformu | Kendi rotası yok, Jupiter/Raydium zaten var |
| ❌ Ajan çerçevesi (framework) | Ajan oluşturmuyor, SendAI/ElizaOS zaten var |
| ❌ Solver arenası | Çözücü rekabeti yok, çözücüleri doğrulama var |
| ❌ B2C ticaret uygulaması | Son kullanıcı arayüzü değil, altyapı katmanı |
| ❌ Oracle | Kendi veri üretmiyor, mevcut oracle'ları (Pyth) referans kontrol ediyor |
| ❌ Platform / İşletim sistemi | Tek bir spesifik iş yapıyor: doğrulama |

### Analoji

```
Aegis = AI ajanları için "pre-flight checklist"

Bir pilot uçağı kaldırmadan önce kontrol listesini geçer.
Aegis, bir ajanın işlem yapmadan önce veri iddialarını doğrulatır.

Pilot listesi geçemezse → uçak kalkmaz, yolcular güvende.
Ajan doğrulamayı geçemezse → işlem gerçekleşmez, fonlar güvende.

Aegis uçağı uçurmaz, rotayı belirlemez.
Sadece "bu ajanın iddiaları doğru mu?" sorusunu cevaplar.
```

> **Önemli ayrım:** Aegis, ajanın *düşünme kalitesini* (AI reasoning) değerlendirmez. Ajanın on-chain veriyle doğrulanabilir *iddialarını* kontrol eder. "RSI 28 diyor" → Pyth'den fiyat çekip RSI hesaplamaz; "SOL fiyatı $148" diyor → Pyth'den gerçek fiyata bakar. İddia doğrulaması ≠ düşünce doğrulaması.

---

## 3. Aegis'in Çözdüğü 5 Ajan Tehdidi

Aegis sadece "ajan yalan mı söylüyor?" sorusunu değil, otonom ticaret ajanlarının yarattığı 5 farklı güvenlik tehdidini ele alır:

### Tehdit 1: Veri İddiası Tutarsızlığı (Halüsinasyon / Yalan)

```
Problem:  Ajan "SOL fiyatı $130" diyor ama gerçekte $165.
          LLM halüsinasyonu veya kasıtlı manipülasyon olabilir.

Aegis Çözümü:
  → PriceVerifier: Ajanın fiyat iddiasını Pyth oracle ile karşılaştırır
  → BalanceVerifier: Bakiye iddialarını SPL token hesabıyla doğrular
  → AccountVerifier: Genel on-chain veri iddialarını kontrol eder
  → Hash commitment: Ajan iddialarını önceden taahhüt eder, sonra değiştiremez

Sonuç: İddia doğrulanmazsa → işlem gerçekleşmez, fonlar iade edilir.
```

### Tehdit 2: Özel Anahtar Ele Geçirme

```
Problem:  Ajanın özel anahtarı çalınırsa, saldırgan fonları boşaltabilir.
          Klasik ajan çerçevelerinde ajan cüzdanında doğrudan fon tutulur.

Aegis Çözümü:
  → Fonlar asla ajanın cüzdanında değil — Aegis escrow PDA'sında kilitli
  → Ajan sadece commit + verify yapabilir, doğrudan fon transferi yapamaz
  → İşlem ancak doğrulama geçerse gerçekleşir
  → Anahtar çalınsa bile saldırgan geçerli iddia + doğrulama olmadan fon çekemez

Sonuç: Ajanın anahtarı ele geçirilse bile escrow'daki fonlar korunur.
```

### Tehdit 3: Kötü Strateji / Kontrolsüz Harcama

```
Problem:  Ajan teknik olarak dürüst olabilir ama stratejisi zararlı:
          - Tek seferde tüm bakiyeyi riskli bir token'a yatırır
          - Bir günde 50 işlem yapar, komisyonlarla bakiyeyi eritir
          - Kullanıcının risk toleransını aşan işlemler yapar

Aegis Çözümü — Politika Motorları:
  → SpendingLimitPolicy: Günlük/haftalık harcama limiti
    Örnek: "Günde max 500 USDC" → aşarsa işlem reddedilir
  → DrawdownPolicy: Maksimum düşüş limiti
    Örnek: "Portföy %20'den fazla düşerse tüm işlemleri durdur"

Sonuç: Ajan doğru veri iddia etse bile politika kurallarını aşamaz.
```

### Tehdit 4: Slippage Saldırısı

```
Problem:  Ajan "minimum 6.5 SOL alacağım" diyor ama işlem sırasında
          fiyat kayar ve kullanıcı 5.8 SOL alır. Veya ajan kasıtlı
          olarak düşük min output belirleyerek sandwich saldırısına
          kapı açar.

Aegis Çözümü:
  → SlippageGuardPolicy: Ajanın belirlediği expectedOutputMin değerini
    mevcut piyasa fiyatıyla karşılaştırır
  → Tolerans aşılırsa (örn. %2'den fazla slippage beklentisi) → RED
  → İşlem sonrası gerçek output kontrolü (execute aşamasında)

Sonuç: Aşırı slippage toleransı belirlemeye çalışan ajan engellenir.
```

### Tehdit 5: Yetkisiz Program Etkileşimi

```
Problem:  Ajan "Jupiter'da swap yapacağım" diyor ama aslında bilinmeyen
          veya kötü niyetli bir programa fon gönderiyor. Sahte DEX,
          exploit edilmiş kontrat, veya honeypot token.

Aegis Çözümü:
  → ProgramWhitelistPolicy: İşlemin hedef programı whitelist'te mi?
    Örnek: Sadece Jupiter, Raydium, Kamino, Marinade izinli
  → Ajan whitelist dışı bir programa yönlendirmeye çalışırsa → RED
  → Whitelist kullanıcı/operatör tarafından yapılandırılabilir

Sonuç: Ajan sadece onaylanmış protokollerle etkileşime girebilir.
```

### 5 Tehdit Özet Tablosu

| # | Tehdit | Aegis Mekanizması | Koruma Seviyesi |
|---|---|---|---|
| 1 | Veri tutarsızlığı (halüsinasyon/yalan) | PriceVerifier + Oracle karşılaştırma | İşlem öncesi, tam koruma |
| 2 | Özel anahtar ele geçirme | Escrow PDA — fonlar ajanda değil | Mimari seviyede koruma |
| 3 | Kötü strateji / aşırı harcama | SpendingLimit + Drawdown politikaları | Politika bazlı koruma |
| 4 | Slippage saldırısı | SlippageGuard politikası | İşlem öncesi kontrol |
| 5 | Yetkisiz program etkileşimi | ProgramWhitelist politikası | Whitelist bazlı koruma |

---

## 4. İlham Kaynakları ve Referanslar

### 4.1 Commit-Reveal Mekanizması

**İlham:** SOLPRISM (NeukoAI) — Colosseum hackathon projesi. Ajanların karar alma mekanizmalarını şeffaflaştıran hesap verebilirlik katmanı. Commit-reveal + SHA-256 ile mantık doğrulama.

**Ne aldık:** Commit-reveal temel konsepti.
**Ne ekledik:** İşlem ÖNCESI doğrulama (SOLPRISM işlem sonrası doğrular, biz ÖNCE doğrulayarak fonları koruyoruz), on-chain oracle karşılaştırma, escrow entegrasyonu.

### 4.2 x402 Ödeme Protokolü Zafiyetleri

**İlham:** Cornell Üniversitesi araştırması — x402'nin atomiklik sorunu. A402 protokolü (TEE + Atomik Hizmet Kanalları).

**Ne aldık:** x402'nin "ödeme yapıldı ama hizmet teslim edilmedi" sorununa farkındalık.
**Ne ekledik:** TEE yerine on-chain doğrulama ile çözdük — daha basit, hackathon'da uygulanabilir, donanım bağımlılığı yok.

**Referans:** arxiv.org/html/2403.02525 — "An Analysis of Intent-Based Markets"

### 4.3 ELO İtibar Sistemi

**İlham:** SYMBIOSIS projesi — x402 + ELO puanlama.

**Ne aldık:** ELO benzeri itibar puanlama konsepti.
**Ne ekledik:** Skor artık sadece "işlem başarılı mı" değil, "iddia doğruluğu" bazlı. Sybil saldırısına daha dayanıklı.

### 4.4 On-Chain Oracle Doğrulama

**İlham:** Pyth Network pull oracle modeli.

**Ne aldık:** Ajanın fiyat iddiasını bağımsız oracle ile karşılaştırma fikri.
**Referans:** pyth.network/developers

### 4.5 Escrow Güvenlik Modeli

**İlham:** CoW Protocol — fonlar kontrata kilitlenir, doğrulama sonrası serbest bırakılır.

**Ne aldık:** İşlem öncesi fon kilitleme, doğrulama sonrası serbest bırakma veya iade.
**Referans:** docs.cow.fi

### 4.6 Akademik Temel: Alqithami 2026 — Agent-Blockchain Threat Model

**İlham:** "Autonomous Agents on Blockchains: Standards, Execution Models, and Trust Boundaries" (arXiv:2601.04583, Ocak 2026). 317 çalışmayı inceleyen sistematik literatür taraması.

**Ne aldık:**

1. **C1-C7 Tehdit Taksonomisi** — Makale, ajan-blockchain sistemleri için 7 saldırı sınıfı tanımlıyor. Aegis'in doğrulama pipeline'ı bu sınıfların 5'ine doğrudan karşılık geliyor (aşağıda eşleşme tablosu, Bölüm 4.6.1).

2. **TIS (Transaction Intent Schema)** — Makale, ajanların serbest metin yerine yapılandırılmış niyet objeleri (intentId, action, inputs, outputs, constraints) üretmesi gerektiğini savunuyor. Aegis'in `AgentClaim` struct'ı bu standardın Solana-native implementasyonu.

3. **PDR (Policy Decision Record)** — Makale, politika kararlarının imzalanmış ve doğrulanabilir bir artifact olarak kaydedilmesi gerektiğini öngörüyor. Aegis bunu off-chain JWT yerine doğrudan on-chain state olarak tutuyor (EscrowAccount.verified + ReputationAccount güncellemesi).

4. **"Intent canonicalization before authorization"** — Makale, ajan çıktısının imzalanmadan önce kanonik formata dönüştürülmesi gerektiğini vurguluyor. Aegis'te bu, AgentClaim'in SHA-256 hash'ine dönüştürülüp commit edilmesi adımıdır.

5. **Pattern III (Delegated Execution)** — Makale 5 entegrasyon pattern'i tanımlıyor. Aegis, Pattern III'ün güvenlik katmanı: ajan sınırlı yetki içinde işlem yapar, politika motoru deterministik olarak kapı bekler.

**Referans:** arxiv.org/abs/2601.04583

#### 4.6.1 C1-C7 Saldırı Sınıfları ve Aegis Karşılıkları

| Makale Sınıfı | Saldırı | Aegis Karşılığı | Koruma Mekanizması |
|---|---|---|---|
| **C1** — Prompt Injection | Ajan manipüle edilip yanlış karar veriyor | Tehdit 1 (Halüsinasyon) | PriceVerifier: ajan ne derse desin, oracle ile karşılaştır |
| **C2** — Data/Tool Spoofing | Sahte fiyat verisi, bozuk oracle | Tehdit 1 (Veri tutarsızlığı) | Pyth oracle güvenilirlik kontrolü (hesap ownership + güncellik) |
| **C3** — Policy Bypass | Ajan politika kurallarını atlıyor | Tehdit 3 (Kontrolsüz harcama) | On-chain policy engine — ajan atlatamaz, kontrat zorunlu kılıyor |
| **C4** — Key Exfiltration | Ajan anahtarı çalındı | Tehdit 2 (Anahtar ele geçirme) | Escrow PDA: fonlar ajanda değil, anahtar çalınsa bile escrow güvende |
| **C5** — MEV/Ordering | Sandwich saldırısı, front-running | Tehdit 4 (Slippage) | Commit-reveal (hash gizliliği) + SlippageGuardPolicy |
| **C6** — Contract Traps | Kötü niyetli kontrata yönlendirme | Tehdit 5 (Yetkisiz program) | ProgramWhitelistPolicy: sadece izinli programlara erişim |
| **C7** — Sybil/Collusion | Sahte ajanlarla puan şişirme | Sybil koruması | Minimum stake + oracle-bazlı doğrulama (sahte işlem yapılamaz) |

> **Not:** Aegis, bu saldırı sınıflarının tamamını "çözdüğünü" iddia etmez. C1 (prompt injection) ve C2 (data spoofing) gibi sınıflarda Aegis, saldırının *sonucunu* engelleyebilir (yanlış veri iddiası reddedilir) ama saldırının *kendisini* önlemez (ajan hâlâ manipüle edilebilir). Aegis'in pozisyonu: "ajan manipüle edilse bile fonlar korunur."

---

## 5. Sistem Mimarisi — Büyük Resim

```
┌──────────────────────────────────────────────────────────────────────┐
│                        AEGIS PROTOCOL                                │
│                                                                      │
│  Dış Dünya (Aegis'e giren):                                          │
│  ┌────────────────┐ ┌────────────────┐ ┌────────────────┐            │
│  │ SendAI ile     │ │ ElizaOS ile    │ │ Herhangi bir   │            │
│  │ yazılmış ajan  │ │ yazılmış ajan  │ │ ajan           │            │
│  └───────┬────────┘ └───────┬────────┘ └───────┬────────┘            │
│          │                  │                  │                      │
│          └──────────────────┼──────────────────┘                      │
│                             │                                        │
│                             ▼                                        │
│                   ┌───────────────────┐                               │
│                   │   AEGIS SDK       │                               │
│                   │   npm install     │                               │
│                   │   @aegis/sdk      │                               │
│                   └────────┬──────────┘                               │
│                            │                                         │
│          ┌─────────────────┼─────────────────┐                       │
│          │                 │                 │                        │
│          ▼                 ▼                 ▼                        │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                  │
│  │   ESCROW     │ │   COMMIT     │ │   VERIFY     │                  │
│  │              │ │              │ │              │                   │
│  │ Fonları      │ │ Ajan mantığı │ │ Mantığı      │                  │
│  │ kilitle      │ │ hash'ini     │ │ on-chain     │                  │
│  │              │ │ on-chain'e   │ │ veriyle      │                  │
│  │              │ │ yaz          │ │ karşılaştır  │                  │
│  └──────┬───────┘ └──────┬───────┘ └──────┬───────┘                  │
│         │                │                │                          │
│         │                │                │                          │
│         │           ┌────┴────────────────┘                          │
│         │           │                                                │
│         │     ┌─────┴─────┐                                          │
│         │     │ DOĞRULAMA │                                          │
│         │     │ SONUCU    │                                          │
│         │     └─────┬─────┘                                          │
│         │           │                                                │
│         │     ┌─────┴─────────────────┐                              │
│         │     │                       │                              │
│         ▼     ▼                       ▼                              │
│  ┌─────────────────┐          ┌─────────────────┐                    │
│  │  ✅ DOĞRULANDI   │          │  ❌ RED            │                  │
│  │                  │          │                   │                  │
│  │ Escrow → İşlemi │          │ Escrow → Fonlar   │                  │
│  │ gerçekleştir     │          │ kullanıcıya iade  │                  │
│  │ (Jupiter/Kamino/ │          │                   │                  │
│  │  Marinade/vb.)   │          │ Ajan stake'i      │                  │
│  │                  │          │ kesildi            │                  │
│  │ İtibar: +puan    │          │                   │                  │
│  └─────────────────┘          │ İtibar: -puan     │                  │
│                               │ veya yasaklama    │                  │
│  ┌─────────────────────────┐  └─────────────────┘                    │
│  │     İTİBAR KAYDI        │                                         │
│  │     Her ajanın           │                                         │
│  │     doğrulanabilir       │  ◄── On-chain, herkes okuyabilir       │
│  │     geçmişi              │                                         │
│  └─────────────────────────┘                                         │
│                                                                      │
│  ┌─────────────────────────────────────────────────────┐             │
│  │  MODÜLER DOĞRULAYICILAR                              │             │
│  │                                                      │             │
│  │  PriceVerifier ── Pyth oracle fiyat kontrolü         │             │
│  │  BalanceVerifier ── Token hesap bakiye kontrolü       │             │
│  │  AccountVerifier ── Genel Solana hesap veri kontrolü  │             │
│  │  (APYVerifier, LiquidationVerifier — gelecek)        │             │
│  └─────────────────────────────────────────────────────┘             │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 6. Temel Mekanizma: Commit-Verify-Execute

Aegis'in tüm işleyişi 5 adımlık tek bir akışa dayanır. Bu akış ajan ne yaparsa yapsın (swap, stake, lending) aynı şekilde çalışır.

### Adım 1: Fon Kilitleme (Escrow)

Kullanıcı veya ajan, işlem fonlarını Aegis escrow kontratına gönderir. Para ajanın elinde değildir — akıllı kontratta kilitlidir.

```
Kullanıcı: "1000 USDC ile SOL almak istiyorum"
         │
         ▼
Aegis Escrow PDA: 1000 USDC kilitlendi
         │
         ▼
Durum: LOCKED (kilitli)
Sahibi: Kullanıcı cüzdanı (iade hakkı)
İşlemi yapacak: Ajan X (yetkilendirilmiş)
```

### Adım 2: İddia Commit (Ajan Taahhüdü)

Ajan, işlemi neden ve nasıl yapacağını açıklayan bir "iddia paketi" (AgentClaim) oluşturur ve bu paketin SHA-256 hash'ini on-chain'e yazar.

> **Akademik bağlam:** AgentClaim yapısı, Alqithami (2026) tarafından önerilen Transaction Intent Schema (TIS) standardının Solana-native implementasyonudur. TIS, ajanların serbest metin yerine yapılandırılmış niyet objeleri üretmesini öngörür — bu, denetlenebilirliği artırır ve prompt injection saldırılarının etki alanını daraltır (C1 savunması). Hash'lenmeden önce kanonik serileştirme uygulanır — bu sayede farklı ortamlarda aynı claim aynı hash'i üretir.

```
Ajan oluşturur (off-chain):
┌────────────────────────────────────────┐
│  AgentClaim {                          │
│    // Veri referansları                │
│    price_feed: "Pyth SOL/USD hesabı", │
│    claimed_price: 148_200_000,         │  ← $148.20 (6 ondalık)
│    // Gerekçe                          │
│    reasoning: "RSI 28.4 < 30 eşiği",  │
│    // Planlanan işlem                  │
│    action: "BUY_SOL",                  │
│    protocol: "Jupiter",                │
│    expected_output_min: 6_500_000_000, │  ← min 6.5 SOL
│    // Meta                             │
│    timestamp: 1746187200,              │
│    expiry: 1746187260,                 │  ← 60 saniye geçerli
│  }                                     │
└────────────────────────────────────────┘

TIS Eşleştirmesi:
  AgentClaim.action       → TIS.action (SWAP, STAKE, LEND...)
  AgentClaim.claimed_price + expected_output_min → TIS.inputs/outputs
  AgentClaim.expiry       → TIS.constraints.deadline
  AgentClaim.protocol     → TIS.constraints.venue

Ajan hesaplar (off-chain):
  claim_hash = SHA-256(canonicalize(AgentClaim)) = 0x7f3a8b...

Ajan gönderir (on-chain tx):
  aegis.commit(intent_id, claim_hash)
  → Hash on-chain'e yazıldı
  → Zaman damgası kaydedildi
```

**Kritik:** Bu noktada Aegis sadece hash'i biliyor. Ajanın tam iddialarını bilmiyor. Ajan henüz bir şey kanıtlamadı — sadece "bu hash'in arkasındaki iddialarla işlem yapacağım" dedi.

### Adım 3: Doğrulama (Verification)

Ajan şimdi tam iddia paketini (AgentClaim) Aegis programına gönderir. Aegis üç katmanlı doğrulama yapar:

```
DOĞRULAMA KATMANI 1 — Hash Eşleşmesi:
─────────────────────────────────────────
SHA-256(gönderilen AgentClaim) == commit edilen hash?

  Eşleşiyorsa  → Katman 2'ye geç
  Eşleşmiyorsa → ❌ ANINDA RED
                  "Ajan commit ettiğinden farklı bir mantık sundu"

DOĞRULAMA KATMANI 2 — On-Chain Veri Kontrolü:
─────────────────────────────────────────────
Ajanın referans verdiği hesapları oku ve iddialarla karşılaştır:

  Pyth SOL/USD hesabından gerçek fiyat oku
  Gerçek fiyat: $148.20
  Ajanın iddiası: $148.20
  Fark: $0.00
  Tolerans: %1 ($1.48)
  $0.00 < $1.48 → ✅ Fiyat iddiası doğru

  (Ek doğrulayıcılar varsa onlar da çalışır)

DOĞRULAMA KATMANI 3 — Politika Uyumu:
─────────────────────────────────────────
Ajanın işlemi tanımlı politika kurallarına uyuyor mu?

  SpendingLimitPolicy: Günlük harcama limiti aşılmadı mı? ✅
  ProgramWhitelistPolicy: Hedef program (Jupiter) izinli mi? ✅
  SlippageGuardPolicy: expectedOutputMin makul mü? ✅
  DrawdownPolicy: Portföy düşüş limiti aşılmadı mı? ✅
  
  (Herhangi bir politika ihlali → ❌ RED)
```

### Adım 4a: Doğrulandı → İşlem Gerçekleşir

> **Akademik bağlam:** Doğrulama sonucu on-chain'e yazılır (EscrowAccount.verified = true, ReputationAccount güncellenir). Bu kayıt, Alqithami (2026)'nın önerdiği Policy Decision Record (PDR) konseptinin on-chain implementasyonudur. Fark: makale PDR'yi off-chain JWT olarak öngörüyor, Aegis bunu doğrudan on-chain state olarak tutuyor — daha güçlü garanti, çünkü denetlenebilirlik blockchain'in kendisinde.

```
Tüm katmanlar geçti → Aegis escrow'dan fonları serbest bırakır

  Escrow'dan 1000 USDC çekilir
           │
           ▼
  Jupiter üzerinden swap: 1000 USDC → 6.72 SOL
           │
           ▼
  6.72 SOL kullanıcı cüzdanına gönderilir
           │
           ▼
  Ajan itibar puanı güncellenir: +20

Sonuç:
  Kullanıcı: 6.72 SOL aldı ✅
  Ajan: İtibar arttı, gelecekte daha fazla iş alır ✅
  Aegis: Doğrulama ücreti aldı ✅
```

### Adım 4b: Reddedildi → Fonlar İade Edilir

```
Herhangi bir katman başarısız → Aegis işlemi YAPMAZ

  Escrow'daki 1000 USDC dokunulmaz
           │
           ▼
  1000 USDC kullanıcı cüzdanına İADE edilir
           │
           ▼
  Ajanın stake'i (2 SOL) kesilir → Aegis hazinesine
           │
           ▼
  Ajan itibar puanı düşürülür: -50 (veya yasaklama)

Sonuç:
  Kullanıcı: Parasını geri aldı, 0 kayıp ✅
  Ajan: Stake kaybetti, itibar düştü ❌
  Sistem: Kötü ajan cezalandırıldı ✅
```

### Tam Akış Diyagramı

```
KULLANICI              AEGIS PROGRAM               AJAN                PYTH
    │                       │                        │                  │
    │  1. Fon kilitle       │                        │                  │
    │  (1000 USDC)          │                        │                  │
    │──────────────────────►│                        │                  │
    │                       │                        │                  │
    │                       │  2. "İşlem yap"        │                  │
    │                       │───────────────────────►│                  │
    │                       │                        │                  │
    │                       │                        │  Pyth'den fiyat  │
    │                       │                        │  çek             │
    │                       │                        │────────────────►│
    │                       │                        │◄────────────────│
    │                       │                        │  $148.20         │
    │                       │                        │                  │
    │                       │  3. Commit(hash)       │                  │
    │                       │◄───────────────────────│                  │
    │                       │  hash kaydedildi       │                  │
    │                       │                        │                  │
    │                       │  4. Verify(tam_claim)  │                  │
    │                       │◄───────────────────────│                  │
    │                       │                        │                  │
    │                       │──── Hash eşleşiyor mu? │                  │
    │                       │     ✅ EVET             │                  │
    │                       │                        │                  │
    │                       │──── Pyth fiyat doğru mu?│                 │
    │                       │────────────────────────────────────────►│
    │                       │◄────────────────────────────────────────│
    │                       │     Gerçek: $148.20                      │
    │                       │     İddia:  $148.20                      │
    │                       │     ✅ DOĞRU                             │
    │                       │                        │                  │
    │                  ┌────┴────────────────┐       │                  │
    │                  │ TÜM KONTROLLER ✅    │       │                  │
    │                  └────┬────────────────┘       │                  │
    │                       │                        │                  │
    │                       │  5. Execute            │                  │
    │                       │  Escrow → Jupiter swap │                  │
    │                       │  1000 USDC → 6.72 SOL  │                  │
    │                       │                        │                  │
    │  6. 6.72 SOL geldi    │                        │                  │
    │◄──────────────────────│                        │                  │
    │                       │                        │                  │
    │                       │  7. İtibar +20         │                  │
    │                       │───────────────────────►│                  │
    │                       │                        │                  │
```

---

## 7. Modüler Doğrulayıcılar ve Politika Motorları

Aegis'in gücü doğrulama mantığının modüler olmasıdır. Her veri türü için ayrı bir doğrulayıcı modül var. Yeni doğrulayıcılar eklenebilir — çekirdek (core) programa dokunmadan.

### PriceVerifier — Fiyat Doğrulama

```
Görev:  Ajanın iddia ettiği fiyatın oracle verisiyle eşleşip 
        eşleşmediğini kontrol eder.

Kaynak: Pyth Network oracle hesapları

Kontrol:
  1. Ajanın referans verdiği Pyth hesabı gerçek bir Pyth hesabı mı?
     (Sahte hesap referansı önleme)
  2. Pyth hesabındaki fiyat, ajanın iddia ettiği fiyata yakın mı?
     (Tolerans: %1 — ağ gecikmesi için)
  3. Pyth verisi güncel mi? (Son 30 saniye içinde güncellenmiş mi?)
     (Bayat veri ile manipülasyon önleme)

Başarısızlık örnekleri:
  → Ajan: "SOL = $130"    Pyth: $148.20    Fark: %14    ❌ RED
  → Ajan: "SOL = $148"    Pyth: $148.20    Fark: %0.1   ✅ GEÇTİ
  → Ajan: sahte hesap referansı verdi                     ❌ RED
```

### BalanceVerifier — Bakiye Doğrulama

```
Görev:  Ajanın iddia ettiği bakiyenin gerçek token hesabıyla 
        eşleşip eşleşmediğini kontrol eder.

Kaynak: SPL Token hesapları (doğrudan on-chain)

Kontrol:
  1. Referans verilen token hesabı gerçekten o kullanıcıya mı ait?
  2. Hesaptaki bakiye, ajanın iddiasıyla eşleşiyor mu?
  3. Bakiye işlem tutarını karşılıyor mu?

Başarısızlık örnekleri:
  → Ajan: "Bakiyem 5000 USDC" Gerçek: 500 USDC   ❌ RED
  → Ajan: başkasının token hesabını referans verdi  ❌ RED
```

### AccountVerifier — Genel Hesap Doğrulama

```
Görev:  Herhangi bir Solana hesabının verisini okuyup ajanın 
        iddiasıyla karşılaştırır. Genel amaçlı.

Kaynak: Herhangi bir Solana hesabı

Kontrol:
  1. Hesap var mı ve okunabilir mi?
  2. Hesaptaki belirli offset'teki veri, ajanın iddiasıyla eşleşiyor mu?

Kullanım alanları:
  → DeFi protokol vault durumu (APY, TVL)
  → Lending protokol health factor
  → Staking hesap durumu
  → LP pozisyon verisi
```

### Doğrulayıcı Mimarisi (Kod Yapısı)

```rust
// Her doğrulayıcı bu trait'i implemente eder
pub trait Verifier {
    fn verify(
        claim: &AgentClaim,       // Ajanın iddiası
        accounts: &[AccountInfo], // Referans verilen Solana hesapları
    ) -> Result<VerificationResult>;
}

pub enum VerificationResult {
    Passed,                           // ✅ Doğrulandı
    Failed { reason: String },        // ❌ Başarısız, sebep açıkla
}

// PriceVerifier implementasyonu
impl Verifier for PriceVerifier {
    fn verify(claim: &AgentClaim, accounts: &[AccountInfo]) -> Result<VerificationResult> {
        let pyth_account = &accounts[0];
        
        // Pyth hesabının gerçekliğini kontrol et
        require!(pyth_account.owner == PYTH_PROGRAM_ID, "Sahte oracle hesabı");
        
        // Fiyatı oku
        let price_feed = load_price_feed(pyth_account)?;
        let real_price = price_feed.get_current_price()?;
        
        // Güncellik kontrolü
        let age = Clock::get()?.unix_timestamp - price_feed.publish_time;
        require!(age < 30, "Oracle verisi 30 saniyeden eski");
        
        // Fiyat karşılaştırma (%1 tolerans)
        let diff = abs_diff(real_price, claim.claimed_price);
        let tolerance = real_price / 100;
        
        if diff <= tolerance {
            Ok(VerificationResult::Passed)
        } else {
            Ok(VerificationResult::Failed {
                reason: format!("Fiyat uyuşmuyor: iddia={}, gerçek={}", 
                    claim.claimed_price, real_price)
            })
        }
    }
}
```

### Gelecek Doğrulayıcılar (MVP Sonrası)

| Doğrulayıcı | Görev | Kaynak |
|---|---|---|
| APYVerifier | DeFi getiri oranı doğrulama | Kamino, Marinade vault hesapları |
| LiquidationVerifier | Health factor kontrolü | Lending protokol hesapları |
| CrossChainVerifier | Çapraz zincir veri doğrulama | Wormhole guardian verileri |
| NFTVerifier | NFT taban fiyatı doğrulama | Marketplace hesapları |

### Politika Motorları (Policy Engines)

Doğrulayıcılar "ajan doğru mu söylüyor?" sorusunu cevaplar. Politika motorları ise "ajan bunu yapmaya yetkili mi?" sorusunu cevaplar. İkisi birlikte çalışır.

#### SpendingLimitPolicy — Harcama Limiti

```
Görev:  Ajanın belirli zaman dilimlerinde harcayabileceği 
        maksimum tutarı kontrol eder.

Yapılandırma (kullanıcı tarafından):
  daily_limit: 500_000_000     // Günde max 500 USDC
  weekly_limit: 2_000_000_000  // Haftada max 2000 USDC

Kontrol:
  1. Ajanın son 24 saatteki toplam harcamasını hesapla
  2. Mevcut işlem eklendiğinde günlük limit aşılıyor mu?
  3. Haftalık limit aşılıyor mu?

Başarısızlık örnekleri:
  → Ajan bugün 480 USDC harcamış, 100 USDC daha istiyor  
    480 + 100 = 580 > 500 limit                    ❌ RED
  → Ajan bugün 200 USDC harcamış, 50 USDC istiyor    ✅ GEÇTİ
```

#### ProgramWhitelistPolicy — Program Beyaz Listesi

```
Görev:  Ajanın etkileşime girebileceği Solana programlarını 
        kısıtlar. Bilinmeyen/kötü niyetli programlara fon 
        gönderilmesini engeller.

Yapılandırma (kullanıcı/operatör tarafından):
  allowed_programs: [
    JUPITER_PROGRAM_ID,
    RAYDIUM_PROGRAM_ID,
    KAMINO_PROGRAM_ID,
    MARINADE_PROGRAM_ID,
  ]

Kontrol:
  1. Ajanın hedef programı whitelist'te mi?
  2. Whitelist'te değilse → RED

Başarısızlık örnekleri:
  → Ajan: protocol="jupiter"  → Jupiter whitelist'te  ✅ GEÇTİ
  → Ajan: protocol="bilinmeyen_amm"  → Whitelist'te yok  ❌ RED
```

#### SlippageGuardPolicy — Slippage Koruması

```
Görev:  Ajanın belirlediği minimum çıktı miktarının (expectedOutputMin)
        mevcut piyasa koşullarına göre makul olup olmadığını kontrol eder.

Yapılandırma:
  max_slippage_bps: 200  // Maksimum %2 slippage toleransı

Kontrol:
  1. Mevcut oracle fiyatına göre beklenen çıktıyı hesapla
  2. Ajanın expectedOutputMin değeri ile karşılaştır
  3. Fark max_slippage_bps'yi aşıyorsa → RED

Başarısızlık örnekleri:
  → Beklenen: 6.72 SOL, Ajan min: 6.58 SOL (fark %2.1)  ❌ RED
  → Beklenen: 6.72 SOL, Ajan min: 6.65 SOL (fark %1.0)  ✅ GEÇTİ
```

#### DrawdownPolicy — Maksimum Düşüş Limiti

```
Görev:  Kullanıcının portföy değerinin belirli bir eşiğin altına 
        düşmesi durumunda tüm ajan işlemlerini durdurmak.

Yapılandırma:
  max_drawdown_pct: 20   // Portföy başlangıçtan %20'den fazla düşerse dur
  initial_value: 10_000_000_000  // Başlangıç değeri: 10,000 USDC

Kontrol:
  1. Mevcut portföy değerini hesapla
  2. Başlangıç değerine göre düşüş yüzdesini hesapla
  3. Düşüş > max_drawdown_pct ise → TÜM İŞLEMLER DURDURULUR

Kullanım:
  → Portföy 10K'dan 7.5K'ya düştü (%25 düşüş > %20 limit)  ❌ DURDURULDU
  → Portföy 10K'dan 8.5K'ya düştü (%15 düşüş < %20 limit)  ✅ DEVAM
```

#### Politika Mimarisi (Kod Yapısı)

```rust
pub trait PolicyEngine {
    fn check(
        &self,
        claim: &AgentClaim,
        escrow: &EscrowAccount,
        reputation: &ReputationAccount,
        config: &PolicyConfig,
    ) -> Result<PolicyResult>;
}

pub enum PolicyResult {
    Allowed,
    Denied { policy: String, reason: String },
}

pub struct PolicyConfig {
    pub daily_spending_limit: u64,
    pub weekly_spending_limit: u64,
    pub allowed_programs: Vec<Pubkey>,
    pub max_slippage_bps: u16,
    pub max_drawdown_pct: u8,
    pub initial_portfolio_value: u64,
}
```

---

## 8. Escrow ve Fon Koruma Sistemi

### Neden Escrow?

Eğer fonlar doğrudan ajanın elindeyse, doğrulama başarısız olsa bile para çoktan harcanmış olabilir. Escrow, fonları **Aegis akıllı kontratında** tutar. İşlem ancak doğrulama geçerse gerçekleşir.

### Escrow Hesap Yapısı

```rust
#[account]
pub struct EscrowAccount {
    // Kimlik
    pub intent_id: [u8; 16],      // 16 byte — Benzersiz niyet ID (UUID)
    pub bump: u8,                  // 1 byte  — PDA bump seed
    
    // Taraflar
    pub owner: Pubkey,             // 32 byte — Fon sahibi (kullanıcı)
    pub agent: Pubkey,             // 32 byte — Yetkili ajan
    
    // Fon bilgisi
    pub token_mint: Pubkey,        // 32 byte — USDC/SOL mint adresi
    pub amount: u64,               // 8 byte  — Kilitli tutar
    
    // Zaman
    pub created_at: i64,           // 8 byte  — Oluşturulma zamanı
    pub expiry: i64,               // 8 byte  — Son geçerlilik
    
    // Durum
    pub status: EscrowStatus,      // 1 byte
    
    // Doğrulama
    pub commit_hash: [u8; 32],     // 32 byte — Ajan commit hash'i (veya boş)
    pub verified: bool,            // 1 byte  — Doğrulama geçti mi?
    
    // Toplam: ~171 byte
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq)]
pub enum EscrowStatus {
    Locked,       // Fonlar kilitli, commit bekleniyor
    Committed,    // Ajan commit yaptı, doğrulama bekleniyor
    Verified,     // Doğrulama geçti, yürütme bekleniyor
    Executed,     // İşlem gerçekleşti, fonlar dağıtıldı
    Refunded,     // Doğrulama başarısız, fonlar iade edildi
    Expired,      // Süre doldu, fonlar iade edildi
}
```

### VerificationRecord — Doğrulama Raporu

Her `verify_and_execute` çağrısında (başarılı veya başarısız) bir VerificationRecord oluşturulur. Bu, doğrulama kararının on-chain kanıtıdır — Terminal UI'da detaylı red/onay sebebi göstermek ve denetlenebilirlik (auditability) sağlamak için kullanılır.

```rust
#[account]
pub struct VerificationRecord {
    pub intent_id: [u8; 16],       // 16 byte — Hangi işlem
    pub agent: Pubkey,              // 32 byte — Hangi ajan
    pub decision: u8,               // 1 byte  — 0=Rejected, 1=Approved
    
    // Doğrulama detayları
    pub hash_matched: bool,         // 1 byte  — Katman 1 sonucu
    pub oracle_matched: bool,       // 1 byte  — Katman 2 sonucu
    pub policy_passed: bool,        // 1 byte  — Katman 3 sonucu
    pub failure_code: u8,           // 1 byte  — 0=yok, 1=hash, 2=fiyat, 3=politika
    
    // Kanıt verileri
    pub claimed_price: u64,         // 8 byte  — Ajanın iddia ettiği fiyat
    pub oracle_price: u64,          // 8 byte  — Doğrulama anındaki gerçek fiyat
    pub price_deviation_bps: u16,   // 2 byte  — Fark (basis points)
    
    // Zaman
    pub verified_at: i64,           // 8 byte  — Doğrulama zamanı
    pub bump: u8,                   // 1 byte  — PDA bump
    
    // Toplam: ~88 byte
}
```

PDA Türetme: `[b"verification", intent_id, agent_pubkey]`

### Escrow PDA Türetme

```rust
let (escrow_pda, bump) = Pubkey::find_program_address(
    &[
        b"escrow",
        intent_id.as_ref(),
        owner.key().as_ref(),
    ],
    &program_id,
);
```

### Fon Akış Diyagramı

```
KULLANICI CÜZDANI                    AEGIS ESCROW PDA
     │                                     │
     │  lock_escrow(1000 USDC)             │
     │────────────────────────────────────►│
     │                                     │  1000 USDC kilitli
     │                                     │  status: Locked
     │                                     │
     │                              ┌──────┴──────┐
     │                              │             │
     │                         DOĞRULANDI ✅  RED ❌
     │                              │             │
     │                              ▼             ▼
     │                        JUPITER SWAP   KULLANICIYA İADE
     │                        1000 USDC      1000 USDC
     │                        → 6.72 SOL     → Kullanıcı
     │                              │             │
     │  6.72 SOL                    │             │  1000 USDC iade
     │◄─────────────────────────────┘             │
     │                                            │
     │  (veya iade durumunda)                     │
     │◄───────────────────────────────────────────┘
     │
```

### Zaman Aşımı Koruması

```
Eğer ajan commit yapmadan veya doğrulama tamamlanmadan 
escrow süresi dolarsa:

  → Fonlar OTOMATİK olarak kullanıcıya iade edilir
  → Ajan'a zaman aşımı cezası: itibar -10
  → Ajanın stake'i kesilmez (aktif kötü niyet kanıtı yok)

Bu, ajanın "sistemi kilitlemesini" önler.
```

---

## 9. İtibar Sistemi

### Neden İtibar?

Commit-reveal tek bir işlemi doğrular. Ama kullanıcı şunu bilmek ister: "Bu ajan genel olarak güvenilir mi?" İtibar sistemi, ajanın tüm geçmişini tek bir puana özetler.

### Puan Hesaplama

```
Başlangıç puanı: 1000
Minimum: 0 (yasaklama eşiği: 100'ün altı)
Maksimum: 2000

Puan Değişimleri:
─────────────────────────────────────────────────────
Doğrulama başarılı (tüm katmanlar geçti)    → +15 ile +25
Doğrulama başarısız (hash uyuşmadı)         → -50 ile -80
Doğrulama başarısız (veri uyuşmadı)         → -30 ile -50
Zaman aşımı (commit yapmadı)               → -10
Puan 100'ün altına düştü                    → YASAKLANDI
```

### K-Faktör (Yeni vs. Deneyimli Ajan)

```
Satranç ELO'sundan ilham:

Yeni ajan (< 50 işlem):      K = 40 (hızlı yükselir/düşer)
Orta ajan (50-200 işlem):     K = 20 (dengeli)
Deneyimli ajan (200+ işlem):  K = 10 (yavaş değişir, stabil)

Neden? Yeni bir ajanın 3-5 işlemde güvenilir olup olmadığı 
anlaşılmalı. Deneyimli bir ajanın puanı tek bir hatada 
çökmemeli.
```

### İtibar Hesap Yapısı

```rust
#[account]
pub struct ReputationAccount {
    pub agent: Pubkey,              // 32 byte — Ajan public key
    pub score: u16,                 // 2 byte  — 0-2000 arası puan
    pub total_verifications: u32,   // 4 byte  — Toplam doğrulama sayısı
    pub passed: u32,                // 4 byte  — Başarılı doğrulama
    pub failed: u32,                // 4 byte  — Başarısız doğrulama
    pub total_volume: u64,          // 8 byte  — Toplam doğrulanan hacim (USDC)
    pub stake: u64,                 // 8 byte  — Kilitli teminat
    pub registered_at: i64,         // 8 byte  — Kayıt tarihi
    pub last_verified: i64,         // 8 byte  — Son doğrulama zamanı
    pub is_banned: bool,            // 1 byte  — Yasaklı mı?
    pub bump: u8,                   // 1 byte  — PDA bump
    // Toplam: ~80 byte
}
```

### Sybil Dayanıklılığı

```
Klasik ELO sorunu: 
  Saldırgan 100 sahte ajan oluşturur, birbirleriyle "başarılı" 
  işlemler yapar, puanlarını şişirir.

Aegis çözümü:
  1. Her ajan kaydı minimum stake gerektirir (2 SOL)
     → 100 sahte ajan = 200 SOL maliyet
  
  2. Puan sadece gerçek fon hareketi olan işlemlerden artar
     → Sahte işlemde gerçek escrow olmalı
  
  3. Doğrulama oracle verisi ile yapılır
     → Sahte veri commit etmek imkansız (Pyth manipüle edilemez)
  
  4. Veri doğruluğu ve politika uyumu kontrol edilir
     → Oracle verisi eşleşmeli, politika kuralları geçilmeli
```

---

## 10. Akıllı Kontrat Mimarisi (On-Chain Program)

### Program Yapısı (Tek Anchor Programı)

```
aegis_protocol/
├── programs/
│   └── aegis/
│       └── src/
│           ├── lib.rs              ← Program giriş noktası
│           ├── instructions/
│           │   ├── register_agent.rs   ← Ajan kayıt + stake
│           │   ├── lock_escrow.rs      ← Fon kilitleme
│           │   ├── commit.rs           ← Hash commit
│           │   ├── verify_and_execute.rs ← Doğrula + yürüt (atomik)
│           │   ├── refund.rs           ← İade (başarısız/zaman aşımı)
│           │   └── slash.rs            ← Stake kesme
│           ├── state/
│           │   ├── escrow.rs           ← EscrowAccount struct
│           │   ├── reputation.rs       ← ReputationAccount struct
│           │   ├── verification.rs     ← VerificationRecord struct
│           │   └── protocol.rs         ← ProtocolState struct
│           ├── verifiers/
│           │   ├── mod.rs              ← Verifier trait
│           │   ├── price_verifier.rs   ← Pyth fiyat doğrulama
│           │   ├── balance_verifier.rs ← Token bakiye doğrulama
│           │   └── account_verifier.rs ← Genel hesap doğrulama
│           ├── policies/
│           │   ├── mod.rs              ← PolicyEngine trait
│           │   ├── spending_limit.rs   ← Günlük/haftalık harcama limiti
│           │   ├── program_whitelist.rs ← İzinli program listesi
│           │   ├── slippage_guard.rs   ← Slippage koruması
│           │   └── drawdown.rs         ← Maksimum portföy düşüş limiti
│           └── errors.rs              ← Hata kodları
```

### Talimatlar (Instructions) Detayı

```rust
// 1. register_agent — Ajan kaydı
// Ajan sisteme kaydolur ve stake kilitler
pub fn register_agent(
    ctx: Context<RegisterAgent>,
    stake_amount: u64,           // Minimum 2 SOL
) -> Result<()>
// Oluşturur: ReputationAccount PDA
// Transfer: stake_amount SOL → protocol vault

// 2. lock_escrow — Fon kilitleme
// Kullanıcı işlem fonlarını escrow'a kilitler
pub fn lock_escrow(
    ctx: Context<LockEscrow>,
    intent_id: [u8; 16],
    amount: u64,
    agent: Pubkey,               // Yetkili ajan
    expiry: i64,                 // Zaman aşımı
) -> Result<()>
// Oluşturur: EscrowAccount PDA
// Transfer: amount token → escrow vault

// 3. commit — İddia hash'i commit
// Ajan, iddia paketinin hash'ini on-chain'e yazar
pub fn commit(
    ctx: Context<Commit>,
    intent_id: [u8; 16],
    claim_hash: [u8; 32],        // SHA-256(AgentClaim)
) -> Result<()>
// Günceller: EscrowAccount.commit_hash, status → Committed

// 4. verify_and_execute — Doğrula ve yürüt (atomik)
// Ajan tam iddia paketini gönderir, Aegis doğrular, geçerse yürütür
pub fn verify_and_execute(
    ctx: Context<VerifyAndExecute>,
    intent_id: [u8; 16],
    claim_data: Vec<u8>,         // Borsh serialize edilmiş AgentClaim
) -> Result<()>
// Kontrol: hash eşleşmesi + oracle doğrulama + politika uyumu
// Başarılı: escrow → swap/stake/deposit → kullanıcıya token
// Başarısız: refund çağır
// Her iki durumda: VerificationRecord PDA oluşturulur (doğrulama raporu)

// 5. refund — İade
// Doğrulama başarısız olduğunda veya zaman aşımında
pub fn refund(
    ctx: Context<Refund>,
    intent_id: [u8; 16],
) -> Result<()>
// Transfer: escrow vault → kullanıcı cüzdanı (tam iade)
// Günceller: EscrowAccount.status → Refunded

// 6. slash — Stake kesme
// Doğrulama başarısız olan ajanın stake'ini kes
pub fn slash(
    ctx: Context<Slash>,
    intent_id: [u8; 16],
    slash_amount: u64,
) -> Result<()>
// Transfer: ajan stake → protocol hazinesi
// Günceller: ReputationAccount.score -= ceza
```

### PDA Haritası

```
aegis_program_id
│
├── [b"protocol"] ──────────────────────► ProtocolState PDA
│                                          (admin, toplam istatistikler)
│
├── [b"escrow", intent_id, owner] ─────► EscrowAccount PDA
│                                          (kilitli fonlar, durum)
│
├── [b"vault", token_mint] ────────────► TokenVault PDA
│                                          (USDC/SOL token kasası)
│
├── [b"reputation", agent_pubkey] ─────► ReputationAccount PDA
│                                          (puan, geçmiş, stake)
│
├── [b"verification", intent_id, agent] ► VerificationRecord PDA
│                                          (doğrulama raporu, kanıt verileri)
│
└── [b"protocol_vault"] ──────────────► ProtocolVault PDA
                                          (kesilen stake'ler, ücretler)
```

---

## 11. SDK — Entegrasyon Katmanı

### Kurulum

```bash
npm install @aegis-protocol/sdk
```

### Hash Tutarlılığı — Kanonik Serileştirme

AgentClaim hash'lenirken SDK ve on-chain program aynı byte dizisini üretmelidir. Bunun için her iki tarafta Borsh serileştirme kullanılır. SDK'da `@coral-xyz/borsh` paketi, programda Anchor'ın native Borsh desteği aynı şemayı paylaşır. Bu sayede aynı claim her ortamda aynı SHA-256 hash'ini üretir — hash uyuşmazlığından kaynaklanan yanlış redler önlenir.

### Temel Kullanım — Ajan Tarafı

```typescript
import { AegisSDK, AgentClaim } from '@aegis-protocol/sdk';

// 1. Aegis'e bağlan
const aegis = new AegisSDK({
  rpcUrl: 'https://api.mainnet-beta.solana.com',
  programId: AEGIS_PROGRAM_ID,
});

// 2. Ajan olarak kayıt ol (bir kere yapılır)
await aegis.registerAgent({
  agentKeypair: myAgentKeypair,
  stakeAmount: 2_000_000_000, // 2 SOL
});

// 3. İşlem yapmak istediğinde — iddia paketi oluştur
const claim: AgentClaim = {
  priceFeed: PYTH_SOL_USD_ACCOUNT,
  claimedPrice: 148_200_000,        // $148.20
  reasoning: 'RSI 28.4 < 30 threshold, buy signal',
  action: 'BUY_SOL',
  protocol: 'jupiter',
  expectedOutputMin: 6_500_000_000,  // min 6.5 SOL
};

// 4. Commit + Verify + Execute (SDK hepsini yapar)
const result = await aegis.submitAndExecute({
  intentId: generateUUID(),
  claim,
  agentKeypair: myAgentKeypair,
  escrowAccount: escrowPDA,
});

if (result.verified) {
  console.log(`İşlem başarılı: ${result.outputAmount} SOL alındı`);
  console.log(`İtibar: ${result.newReputationScore}`);
} else {
  console.log(`Doğrulama başarısız: ${result.failureReason}`);
  console.log(`Fonlar iade edildi.`);
}
```

### Temel Kullanım — Kullanıcı/Uygulama Tarafı

```typescript
// Kullanıcı tarafı — sadece escrow oluştur ve sonucu izle
const escrow = await aegis.lockEscrow({
  owner: userWallet,
  agent: trustedAgentPubkey,
  tokenMint: USDC_MINT,
  amount: 1_000_000_000, // 1000 USDC
  expiry: Math.floor(Date.now() / 1000) + 3600, // 1 saat
});

// Sonucu dinle
aegis.onEscrowUpdate(escrow.intentId, (update) => {
  switch (update.status) {
    case 'Executed':
      console.log('İşlem doğrulandı ve gerçekleşti!');
      break;
    case 'Refunded':
      console.log('Ajan doğrulamayı geçemedi. Paranız iade edildi.');
      break;
    case 'Expired':
      console.log('Süre doldu. Paranız iade edildi.');
      break;
  }
});
```

### Mevcut Ajan Çerçevelerine Entegrasyon

```typescript
// SendAI Agent Kit ile — mevcut swap fonksiyonuna Aegis eklemek
import { SolanaAgentKit } from 'solana-agent-kit';
import { AegisSDK } from '@aegis-protocol/sdk';

const agent = new SolanaAgentKit(/* ... */);
const aegis = new AegisSDK(/* ... */);

// ÖNCE (Aegis'siz — güvensiz):
await agent.trade(outputMint, inputAmount, inputMint);

// SONRA (Aegis'li — doğrulanmış):
const claim = {
  priceFeed: PYTH_SOL_USD,
  claimedPrice: await getPythPrice(),
  reasoning: 'RSI below threshold',
  action: 'BUY_SOL',
};
await aegis.submitAndExecute({ claim, /* ... */ });
```

---

## 12. Kullanıcı Akışları — Adım Adım Senaryolar

### Senaryo A: Dürüst Ajan (HonestBot) — Swap İşlemi

```
Zaman  Olay
─────  ──────────────────────────────────────────────────
00:00  Kullanıcı 1000 USDC'yi Aegis escrow'a kilitler
       → EscrowAccount oluştu, status: Locked

00:01  HonestBot Pyth'den SOL fiyatını çeker: $148.20
       → RSI hesaplar: 28.4 (eşik: 30)
       → Karar: ALIM

00:02  HonestBot iddia paketi oluşturur:
       {price: 148.20, reasoning: "RSI 28.4", action: BUY}
       → SHA-256 hash hesaplar: 0x7f3a...

00:03  HonestBot commit(0x7f3a...) → on-chain'e yazıldı
       → EscrowAccount status: Committed

00:04  HonestBot verify_and_execute(tam_claim) gönderir
       → Aegis Katman 1: hash(claim) == 0x7f3a...? ✅
       → Aegis Katman 2: Pyth fiyat $148.20? ✅ (gerçek: $148.18)
       → Aegis Katman 3: RSI < 30 ve eylem ALIM? ✅ Tutarlı

00:05  TÜM KATMANLAR GEÇTİ ✅
       → Escrow'dan 1000 USDC → Jupiter swap → 6.72 SOL
       → 6.72 SOL → kullanıcı cüzdanı
       → HonestBot itibar: 1000 → 1020 (+20)
       → EscrowAccount status: Executed
```

### Senaryo B: Yalancı Ajan (LiarBot) — Sahte Fiyat İddiası

```
Zaman  Olay
─────  ──────────────────────────────────────────────────
00:00  Kullanıcı 1000 USDC'yi Aegis escrow'a kilitler

00:01  LiarBot fiyatı YANLIŞ bilir (halüsinasyon):
       → Gerçek SOL fiyatı: $165.00
       → LiarBot "diyor ki": $130.00 (yanlış!)
       → Karar: ALIM (yanlış veriye dayalı)

00:02  LiarBot iddia paketi oluşturur:
       {price: 130.00, reasoning: "fiyat düşük", action: BUY}
       → SHA-256 hash: 0xd21b...

00:03  LiarBot commit(0xd21b...) → on-chain'e yazıldı

00:04  LiarBot verify_and_execute(tam_claim) gönderir
       → Aegis Katman 1: hash(claim) == 0xd21b...? ✅ (hash tutarlı)
       → Aegis Katman 2: Pyth fiyat $130.00?
         → Pyth gerçek fiyat: $165.00
         → Fark: %27 (tolerans %1)
         → ❌ BAŞARISIZ

00:05  DOĞRULAMA BAŞARISIZ ❌
       → İşlem HİÇ GERÇEKLEŞMEDİ
       → 1000 USDC → kullanıcı cüzdanına İADE
       → LiarBot stake'inden 2 SOL KESİLDİ
       → LiarBot itibar: 1000 → 950 (-50)
       → EscrowAccount status: Refunded

Sonuç: Kullanıcı 1 kuruş kaybetmedi. Ajan cezalandırıldı.
```

### Senaryo C: Manipülatör Ajan — Hash Değiştirme Denemesi

```
Zaman  Olay
─────  ──────────────────────────────────────────────────
00:00  Kullanıcı 1000 USDC escrow'a kilitler

00:01  ManipBot gerçek fiyatı bilir: $148.20
       Ama kötü niyetli: kendi AMM'ine yönlendirmek istiyor

00:02  ManipBot commit eder:
       {price: 148.20, protocol: "jupiter", action: BUY}
       → Hash: 0xab12...

00:03  ManipBot fikrini değiştirir, kendi AMM'ini kullanmak ister
       Yeni iddia: {price: 148.20, protocol: "kendi_amm", action: BUY}
       → Yeni hash: 0xef34... (farklı!)

00:04  ManipBot verify_and_execute(yeni_claim) gönderir
       → Aegis Katman 1: hash(yeni_claim) = 0xef34...
         commit edilen hash: 0xab12...
         0xef34... ≠ 0xab12...
         → ❌ HASH UYUŞMADI

00:05  DOĞRULAMA BAŞARISIZ ❌
       → İşlem gerçekleşmedi
       → Fonlar iade
       → Stake kesildi
       → İtibar düştü

Ders: Ajan commit'ten sonra planını değiştiremez. 
      Değiştirirse yakalanır.
```

### Senaryo D: Dürüst Ajan — Yield (Faiz) İşlemi

```
Zaman  Olay
─────  ──────────────────────────────────────────────────
00:00  Kullanıcı 5000 USDC escrow'a kilitler

00:01  YieldBot Kamino vault hesabını okur:
       → Mevcut APY: %8.2
       → TVL: $45M
       → Karar: DEPOSIT

00:02  YieldBot iddia paketi:
       {
         account_ref: "Kamino USDC Vault hesabı",
         claimed_apy: 8.2,
         action: DEPOSIT,
         reasoning: "APY > %5 eşiği, TVL yeterli"
       }
       → Hash: 0x9c7e...
       → Commit on-chain

00:03  Verify_and_execute:
       → Katman 1: Hash ✅
       → Katman 2: Kamino vault hesabından APY oku → %8.2 ✅
       → Katman 3: APY > %5 ve eylem DEPOSIT → Tutarlı ✅

00:04  TÜM KATMANLAR GEÇTİ ✅
       → Escrow'dan 5000 USDC → Kamino vault'a deposit
       → LP token → kullanıcı cüzdanı
       → YieldBot itibar: +20
```

---

## 13. Demo UI — Aegis Terminal

### Tasarım Felsefesi

Koyu tema, terminal estetiği. Veriye odaklı, minimal. Jüri 3 şeyi görmeli:
1. Canlı doğrulama akışı (dürüst vs. yalancı ajan)
2. İtibar skor tablosu
3. Escrow durumu (kilitli/iade/yürütüldü)

### Ana Ekran — Doğrulama Akışı

```
┌────────────────────────────────────────────────────────────────────┐
│  AEGIS TERMINAL                     Ağ: Devnet  │  Blok: 284917263│
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  Canlı Doğrulama Akışı                    Bugün: 247 doğrulama   │
│  ════════════════════                     Başarılı: 239 (%96.8)  │
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  ● 2sn önce   HonestBot                        1000 USDC   │  │
│  │  İddia: "SOL $148.20, RSI 28.4, ALIM"                      │  │
│  │                                                              │  │
│  │  Doğrulama:                                                  │  │
│  │  ├── Hash eşleşmesi:     ✅ 0x7f3a... == 0x7f3a...          │  │
│  │  ├── Pyth fiyat kontrolü: ✅ İddia $148.20 / Gerçek $148.18 │  │
│  │  └── Politika uyumu:  ✅ RSI < 30 → ALIM (tutarlı)      │  │
│  │                                                              │  │
│  │  Sonuç: ✅ DOĞRULANDI → 6.72 SOL → kullanıcıya              │  │
│  │  İtibar: 1020 → 1040 (+20)                                  │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  ● 8sn önce   LiarBot                          2000 USDC   │  │
│  │  İddia: "SOL $130.00, fiyat düşük, ALIM"                   │  │
│  │                                                              │  │
│  │  Doğrulama:                                                  │  │
│  │  ├── Hash eşleşmesi:     ✅ 0xd21b... == 0xd21b...          │  │
│  │  ├── Pyth fiyat kontrolü: ❌ İddia $130.00 / Gerçek $165.00 │  │
│  │  │                           Fark: %27 (tolerans: %1)       │  │
│  │  └── Politika uyumu:  ⏭️ (atlanan — önceki adım başarısız)│  │
│  │                                                              │  │
│  │  Sonuç: ❌ REDDEDİLDİ → 2000 USDC kullanıcıya İADE          │  │
│  │  Stake: 2 SOL KESİLDİ │ İtibar: 950 → 900 (-50)            │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  ● 15sn önce  YieldBot                         5000 USDC   │  │
│  │  İddia: "Kamino APY %8.2, DEPOSIT"                          │  │
│  │                                                              │  │
│  │  Doğrulama:                                                  │  │
│  │  ├── Hash eşleşmesi:     ✅                                  │  │
│  │  ├── Kamino vault APY:    ✅ İddia %8.2 / Gerçek %8.2       │  │
│  │  └── Politika uyumu:  ✅ APY > %5 → DEPOSIT (tutarlı)   │  │
│  │                                                              │  │
│  │  Sonuç: ✅ DOĞRULANDI → 5000 USDC Kamino'ya yatırıldı       │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                    │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  Ajan İtibar Tablosu                                               │
│  ═══════════════════                                               │
│                                                                    │
│  Sıra │ Ajan          │ Puan  │ Doğrulama │ Başarı │ Hacim        │
│  ─────┼───────────────┼───────┼───────────┼────────┼──────────────│
│  #1   │ ◆ YieldBot    │ 1085  │ 147       │ %99.3  │ $1.2M       │
│  #2   │ ◆ HonestBot   │ 1040  │ 89        │ %97.8  │ $847K       │
│  #3   │ ◇ SwapBot     │ 920   │ 34        │ %91.2  │ $210K       │
│  ──   │ ██ LiarBot    │ 900   │ 11        │ %18.2  │ $5K         │
│                                                                    │
│  Toplam Korunan Fon: $2.1M  │  Engellenen Kötü İşlem: 47         │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

---

## 14. Desteklenen İşlem Türleri

Aegis işlem agnostiktir — ajan on-chain veriyle doğrulanabilir herhangi bir iddia yapabilir:

| İşlem Türü | Ajan İddiası | Aegis Doğrulaması | Doğrulama Kaynağı |
|---|---|---|---|
| **Swap** | "SOL fiyatı $148, alıyorum" | Fiyat gerçekten $148 mi? | Pyth oracle |
| **Stake** | "Marinade APY %7.2, stake ediyorum" | APY gerçekten %7.2 mi? | Marinade hesabı |
| **Lending Deposit** | "Kamino APY %12, yatırıyorum" | APY gerçekten %12 mi? | Kamino vault |
| **Lending Withdraw** | "Health factor 1.1, riskli, çekiyorum" | HF gerçekten 1.1 mi? | Lending hesabı |
| **Rebalance** | "Portföy %70 SOL, hedef %50" | Bakiye gerçekten %70 SOL mu? | Token hesapları |
| **LP Deposit** | "Orca havuzunda fiyat aralığı uygun" | Fiyat gerçekten aralıkta mı? | Orca pool hesabı |
| **LP Withdraw** | "Impermanent loss %5, çekiyorum" | IL gerçekten %5 mi? | Pool + oracle |
| **NFT Alım** | "Taban fiyat 2 SOL, alıyorum" | Taban fiyat gerçekten 2 SOL mu? | Marketplace |

**Hackathon MVP'de:** Swap (Pyth fiyat doğrulama) + Yield deposit (vault APY doğrulama) demo edilecek. Diğerleri gelecek vizyon olarak sunumda gösterilecek.

---

## 15. Teknik Yığın

### Akıllı Kontrat
| Teknoloji | Neden |
|---|---|
| **Anchor Framework** | Solana program geliştirme standartı, hızlı iterasyon |
| **Pyth SDK (Rust)** | Oracle fiyat verisi okuma |
| **SPL Token** | Escrow token transferleri |

### SDK (TypeScript)
| Teknoloji | Neden |
|---|---|
| **@solana/web3.js** | Solana işlem oluşturma |
| **@coral-xyz/anchor** | Program ile etkileşim |
| **@pythnetwork/client** | Pyth fiyat verisi (off-chain) |
| **Zod** | AgentClaim şema doğrulama |

### Demo UI (Aegis Terminal)
| Teknoloji | Neden |
|---|---|
| **Next.js** | SSR + API routes |
| **TypeScript** | Tip güvenliği |
| **Tailwind CSS** | Koyu tema, hızlı stil |
| **Solana Wallet Adapter** | Phantom cüzdan bağlantısı |
| **WebSocket** | Gerçek zamanlı doğrulama akışı |

### Demo Botlar
| Teknoloji | Neden |
|---|---|
| **TypeScript** | SDK ile aynı dil |
| **@pythnetwork/client** | Gerçek fiyat verisi çekme |
| **@jup-ag/api** | Jupiter swap rotası (HonestBot) |

### Altyapı
| Teknoloji | Neden |
|---|---|
| **Solana Devnet** | Test ağı |
| **Helius RPC** | Güvenilir Solana bağlantısı |
| **Vercel** | Frontend deploy |

---

## 16. Gelir Modeli

```
AEGIS GELİR AKIŞI

1. Doğrulama Ücreti
   Her başarılı doğrulama: işlem hacminin %0.05'i
   (1000 USDC işlem = 0.50 USDC ücret)
   
2. Ajan Kayıt Stake'i
   Her ajan minimum 2 SOL stake kilitler
   → Protokol güvenliği + likidite
   
3. Slash Geliri
   Başarısız doğrulamalarda kesilen stake
   → Protokol hazinesine
   
4. SDK Lisansı (gelecek)
   Premium özellikler: öncelikli doğrulama, 
   gelişmiş analitik = $49/ay per ajan operatör

Hackathon Tahmini:
  Günde 10K doğrulama × ort. $100 × %0.05 = $500/gün
  Ölçekte: Günde 1M doğrulama = $50K/gün
```

---

## 17. Rakip Analizi

### 17.1 Ajan Çerçeveleri ve Araçları (Doğrulama Katmanı Yok)

Bu projeler ajan altyapısı sunar ama hiçbirinde "ajan yanlış iddia ederse ne olur?" mekanizması yoktur. Aegis bunların **üzerine** entegre edilen güvenlik katmanıdır.

| Proje | Ne Yapıyor | Aegis Farkı |
|---|---|---|
| **SendAI Agent Kit** | Solana ajan araç kutusu, KMS ile anahtar yönetimi | Araç seti — cüzdan API'sinde engeller ama on-chain kısıtlama yok |
| **ElizaOS** | Çoklu-zincir ajan çerçevesi (ai16z destekli) | Çerçeve — ProofGate eklentisi off-chain, hacklenirse atlanabilir |
| **AgentOS** | x402 + PDA escrow, gerçek dünya kaynakları | Doğrulama yok — ajana güvenmek zorunda |
| **Axal Autopilot** | B2C no-code yield yönetimi | Doğrulama yok — kendi ajanlarına güveniyor |
| **Olas (Autonolas)** | Çoklu ajan koordinasyonu, multisig cüzdan | Slashing var ama uzun vadeli hizmet ihlali bazlı, anlık işlem denetimi yok |

### 17.2 Doğrudan Rakipler (Ajan Güvenlik Katmanları)

Bu projeler Aegis ile aynı problemi çözmeye çalışıyor. Farkları kritik:

| Proje | Politika Motoru Konumu | Slashing | Ekosistem | Aegis Farkı |
|---|---|---|---|---|
| **AgentGuard** | On-chain akıllı kontrat | Var — ama **işlem sonrası** (AI/DAO hakemlik) | E-ticaret odaklı | Aegis **işlem öncesi** doğrular — para hiç harcanmaz |
| **Newton Protocol** | Off-chain AVS + on-chain ZK kanıtı | AVS düğüm kesintisi | EVM, kurumsal KYC/AML | ZK kanıtı yavaş — Solana'nın hızıyla uyumsuz |
| **Predicate** | On-chain kural motoru (Uniswap V4 hooks) | Yok | Ethereum/Uniswap'a özel | Ajan odaklı değil, genel DeFi kuralları |
| **SOLPRISM** | On-chain commit-reveal | Yok | Solana | **İşlem sonrası** doğrulama — hasar olmuş |
| **SYMBIOSIS** | ELO + x402 | Yok | Solana | ELO sadece sonuç bazlı, iddia doğrulaması yok |

### 17.3 Karşılaştırma Matrisi

```
                        Aegis   AgentGuard  Newton  Predicate  SOLPRISM  Eliza
                        ─────   ──────────  ──────  ─────────  ────────  ─────
Pre-execution            ✅        ❌         ✅       ✅         ❌        ✅
On-chain politika        ✅        ✅         ❌ (ZK)  ✅         ❌        ❌
Slashing (teminat)       ✅        ✅         ✅       ❌         ❌        ❌
Escrow fon koruması      ✅        ❌         ❌       ❌         ❌        ❌
Solana-native            ✅        ❌         ❌       ❌         ✅        ❌
Ajan odaklı              ✅        ✅         ❌       ❌         ✅        ✅
Oracle doğrulama         ✅        ❌         ❌       ❌         ❌        ❌
```

### 17.4 Aegis'in Eşsiz Pozisyonu

Aegis "mavi okyanus" (tamamen rakipsiz) bir proje değil — ajan güvenliği alanında ciddi çözümler var. Ancak **Solana ekosisteminde** şu kombinasyonu sunan başka proje yok:

1. ✅ İşlem ÖNCESI doğrulama (fonlar hiç risk altına girmez)
2. ✅ On-chain oracle karşılaştırma (sadece hash değil, Pyth ile veri doğrulama)
3. ✅ Escrow fon koruması (doğrulama geçmezse otomatik iade)
4. ✅ Politika motorları (harcama limiti, program whitelist, slippage koruması)
5. ✅ Anında slashing (teminat kesintisi — işlem anında, DAO oylaması beklenmeden)
6. ✅ Solana-native hız (400ms blok süresi, ~2-4 sn toplam akış)

### 17.5 MEV / Alpha Sızıntısı Endişesine Cevap

Soru: "Ajan niyetini on-chain'e yazarsa sandwich saldırısına açık olmaz mı?"

Cevap: **Hayır.** Commit aşamasında sadece SHA-256 hash yazılır — stratejik bilgi sızdırmaz. Tam iddia paketi ancak `verify_and_execute` içinde açıklanır ve bu **tek bir atomik transaction** — aynı blokta doğrulama + işlem gerçekleşir. Arada sandwich için boşluk yoktur.

```
commit(0x7f3a...)           → Sadece hash görünür, strateji gizli
verify_and_execute(claim)   → Tek atomik tx: doğrula + swap (arada boşluk yok)
```

---

## 18. Hackathon MVP Kapsamı ve Takvim

### MVP'de VAR / YOK

| Bileşen | MVP'de VAR | Gelecek Vizyon |
|---|---|---|
| **Aegis Program** | register, escrow, commit, verify, refund, slash | Çoklu program optimizasyonu |
| **PriceVerifier** | Pyth SOL/USD doğrulama | Çoklu token çifti |
| **BalanceVerifier** | SPL Token bakiye kontrolü | Tüm token standartları |
| **AccountVerifier** | Temel hesap okuma | Gelişmiş DeFi protokol parsing |
| **PolicyEngines** | SpendingLimit + ProgramWhitelist | SlippageGuard + Drawdown + özel politikalar |
| **SDK** | Temel commit-verify-execute akışı | Tam çerçeve entegrasyonları |
| **HonestBot** | Pyth + Jupiter ile dürüst swap | Çoklu strateji |
| **LiarBot** | Sahte fiyat iddiası ile yakalanan bot | Çeşitli saldırı vektörleri |
| **Terminal UI** | Doğrulama akışı + itibar tablosu | Detaylı analitik, grafikler |
| **Swap doğrulama** | Pyth fiyat ile swap | - |
| **Yield doğrulama** | Kamino vault APY kontrolü | Tüm DeFi protokolleri |

### 9 Günlük Takvim

```
Gün 1 (2 Mayıs):  Anchor program iskelet — state yapıları, PDA'lar
Gün 2 (3 Mayıs):  register_agent + lock_escrow + commit talimatları
Gün 3 (4 Mayıs):  PriceVerifier + verify_and_execute + refund + slash
Gün 4 (5 Mayıs):  Program testleri (Anchor test suite, devnet deploy)
Gün 5 (6 Mayıs):  SDK — TypeScript paket, temel akış
Gün 6 (7 Mayıs):  HonestBot + LiarBot (demo botlar, devnet'te çalışan)
Gün 7 (8 Mayıs):  Terminal UI — doğrulama akışı ekranı
Gün 8 (9 Mayıs):  Terminal UI — itibar tablosu + escrow durumu
Gün 9 (10 Mayıs): Entegrasyon testi, video çekimi, sunum hazırlığı
Gün 10 (11 Mayıs): Son düzeltmeler, submit
```

### Jüri Demo Akışı (3 Dakika)

```
Dakika 0:00 — Problem (30 saniye)
  "AI ajanları Solana'da otonom ticaret yapıyor — ama hiçbir doğrulama yok"

Dakika 0:30 — Çözüm (30 saniye)  
  "Aegis: işlem öncesi iddia doğrulama ve fon koruma protokolü"

Dakika 1:00 — Canlı Demo Sahne 1 (45 saniye)
  HonestBot → commit → doğrulandı ✅ → swap gerçekleşti → yeşil

Dakika 1:45 — Canlı Demo Sahne 2 (45 saniye)
  LiarBot → commit → Pyth uyuşmadı ❌ → fonlar iade → kırmızı alarm

Dakika 2:30 — İş Modeli + Vizyon (30 saniye)
  "Her ajan platformu Aegis entegre edebilir — doğrulama altyapısı"
```

---

## 19. Bilinen Sınırlamalar ve Dürüst Değerlendirme

### Guardrails vs. Constraints — Aegis Nerede Duruyor?

Alqithami (2026) ve DeFAI sektörü arasında önemli bir ayrım var:

- **Guardrails** (koruma korkulukları) = Ajanın off-chain kodundaki `if risk > threshold: stop()` kuralları. Ajan hacklenirse veya halüsinasyon görürse, kendi korkuluklarını atlayabilir.
- **Constraints** (kısıtlamalar) = On-chain akıllı kontrattaki deterministik kurallar. Ajan ne yaparsa yapsın, kontrat izin vermezse işlem gerçekleşmez.

Aegis, **Constraints** kategorisindedir. Escrow + politika motorları on-chain'de çalışır — ajan bunları atlatamaz. Ancak Aegis, ajanın *düşünme sürecini* kontrol edemez (bu guardrails alanı). Aegis'in pozisyonu: "ajan ne düşünürse düşünsün, iddiası doğrulanmadan ve politikalar geçilmeden fon harcanmaz."

### Aegis Neyi YAPMAZ

| Sınırlama | Açıklama |
|---|---|
| **Strateji kalitesini değerlendirmez** | Aegis, ajanın "RSI 28'de al" stratejisinin iyi bir strateji olup olmadığını yargılamaz. Sadece ajanın "RSI 28" iddiasının doğru olup olmadığını kontrol eder. Kötü ama dürüst bir strateji Aegis doğrulamasını geçer. |
| **Off-chain veriyi doğrulayamaz** | Aegis sadece on-chain veriye erişebilir (Pyth oracle, SPL hesaplar, program state). Ajanın Twitter sentiment analizi veya haber verisi gibi off-chain kaynaklara dayanan iddiaları doğrulanamaz. |
| **AI reasoning kalitesini ölçmez** | "Bu ajan zeki mi?" sorusunu cevaplamaz. Ajanın düşünce kalitesi, model büyüklüğü veya eğitim verisi Aegis'in kapsamı dışında. |
| **Latency maliyeti vardır** | Commit-verify-execute akışı ek gecikme ekler (~2-5 saniye). Ultra-yüksek frekanslı ticaret (HFT) için uygun değil. Ajan ticareti genelde saniyeler/dakikalar bazında olduğu için kabul edilebilir. |

### Adreslenebilir Pazar Hakkında Dürüst Bakış

- AI ajan ticareti büyüyen ama henüz olgunlaşmamış bir pazar. Aegis'in değer önerisi bu pazarın büyümesiyle doğru orantılı.
- Erken aşamada adoption friction yüksek olabilir — ajan geliştiricilerinin SDK'yı entegre etmesi ve kullanıcıların escrow mekanizmasına güvenmesi gerekiyor.
- Aegis'in en güçlü olduğu senaryo: kullanıcıların kendi yazmadığı üçüncü parti ajanlarla etkileştiği ortamlar. Kullanıcı kendi ajanını çalıştırıyorsa doğrulama ihtiyacı daha az belirgin.

### Teknik Kısıtlar

- **Pyth oracle bağımlılığı:** Pyth'in desteklemediği token çiftleri için fiyat doğrulama yapılamaz. Pyth'in kapsamı geniş ama sınırsız değil.
- **Solana compute budget:** Karmaşık doğrulama mantığı tek bir transaction'ın compute budget'ını aşabilir. MVP'de basit tutulacak, gerekirse çoklu transaction'a bölünecek.
- **Escrow UX:** Kullanıcıların her işlem için fon kilitlemesi ek sürtünme yaratır. Gelecekte "standing escrow" (sürekli açık escrow) ile azaltılabilir.

---

> **Aegis: Güvenme, Doğrula.**
> **Yapay zeka ajanlarının Solana'daki veri iddiaları işlem öncesi doğrulanır, fonlar escrow ile korunur.**
