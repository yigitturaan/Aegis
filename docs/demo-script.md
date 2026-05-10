# AEGIS Protocol — Demo Sunum Metni (3 dakika)

## Sahne 0: Problem (0:00 – 0:30)

**[Ekranda: AEGIS PROTOCOL başlık animasyonu + problem cümlesi]**

> "AI ajanları DeFi'de 2 milyar doların üzerinde varlık yönetiyor. Ama bir sorun var:
> Bu ajanlar fiyat verisi iddia edebiliyor, işlem planlayabiliyor — ama kimse bu iddiaları
> yürütmeden önce doğrulamıyor."
>
> "Bir ajan 'SOL fiyatı 150 dolar' diyip aslında 170 dolar olan bir fiyattan
> işlem yaptırabilir. Kullanıcı parasını kaybeder, ajan ise cezasız kalır."
>
> "AEGIS bunu çözüyor."

---

## Sahne 1: Honest Agent Demo (0:30 – 1:15)

**[Ekranda: Feed'de yeşil satır beliriyor]**

> "HonestBot gerçek Pyth oracle fiyatını alıyor — SOL şu an 172 dolar civarında.
> Claim'ini oluşturuyor, hash'ini on-chain'e commit ediyor."
>
> "AEGIS üç katmanlı doğrulama yapıyor:"
>
> 1. **Hash doğrulama** — Ajan commit ettiği planı değiştirmedi mi? ✓
> 2. **Oracle doğrulama** — İddia edilen fiyat, Pyth'ten gelen gerçek fiyatla uyuşuyor mu? ✓
> 3. **Policy kontrolü** — Harcama limiti, whitelist, drawdown sınırları ihlal edilmedi mi? ✓
>
> "Üçü de geçti. İşlem onaylandı. Escrow serbest bırakıldı. Ajanın reputation puanı +5 arttı."

---

## Sahne 2: Liar Agent Demo (1:15 – 2:00)

**[Ekranda: Feed'de kırmızı alarm satırı]**

> "Şimdi LiarBot devreye giriyor. Gerçek fiyat 172 dolar iken, 146 dolar iddia ediyor —
> yüzde 15 sapma."
>
> "AEGIS aynı üç katmanlı doğrulamayı çalıştırıyor:"
>
> 1. **Hash doğrulama** — Commit edilen hash uyuşuyor ✓
> 2. **Oracle doğrulama** — $146 ≠ $172 — **%15 sapma tespit edildi** ✗
> 3. "İkinci katmanda yakalandı. İşlem **reddedildi**."
>
> "Kullanıcının fonları escrow'da güvende kaldı. LiarBot'un reputation puanı -50 düştü.
> Eğer bu devam ederse, ajan banlanır ve stake'i kesilir."

---

## Sahne 3: Reputation + İş Modeli (2:00 – 2:45)

**[Ekranda: Reputation tablosu öne çıkıyor]**

> "On-chain reputation sistemi her ajanı takip ediyor:"
> - "HonestBot: 1045 puan, %97 başarı oranı"
> - "LiarBot: 900 puan, düşüşte — bir kaç başarısız deneme daha ve banlanacak"
>
> "Her ajan 2 SOL stake ediyor — kötü davranışın gerçek bir maliyeti var."
>
> **İş Modeli:**
> - "Her doğrulanmış işlemden %0.05 protokol ücreti"
> - "Kesilen stake'ler treasury'ye aktarılıyor"
> - "Ajan sayısı arttıkça protocol geliri lineer büyüyor"

---

## Sahne 4: Kapanış (2:45 – 3:00)

> "AEGIS Protocol — AI ajanları için pre-execution claim verification.
> Her iddia doğrulanır, her ajan hesap verir, her kullanıcı korunur."
>
> "Tamamı Solana devnet'te canlı. Program, SDK, demo botlar ve bu terminal
> tamamen açık kaynak."
>
> "Teşekkürler."

---

## Teknik Notlar

- Demo URL: `http://localhost:3000/demo`
- Normal terminal: `http://localhost:3000`
- Tek komutla başlat: `pnpm demo`
- Devnet TX confirm: ~1-2 saniye
- Demo adımları arası minimum 5 saniye marjin var
