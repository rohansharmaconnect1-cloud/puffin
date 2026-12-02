# Puffin

**Send dollars. They get local money.**

Puffin lets anyone send USD₮ on Celo and have the recipient receive **their own currency**: Brazilian reais (wBRL), Nigerian naira (cNGN), Argentine pesos (wARS), Indonesian rupiah (IDRX), Mexican pesos (wMXN) and Colombian pesos (wCOP). Puffin's agent converts each payment on **Textile FX** and pays the recipient in seconds, on Celo mainnet.

Built for Celo's **Agents Open for Business** hackathon, Stablecoin Corridors track.

- **Live site:** https://puffin-v3fz.vercel.app
- **Proof of real payments:** https://puffin-v3fz.vercel.app/proof
- **Agent:** [`0x0251…350C`](https://celoscan.io/address/0x0251928992f437bAac3E9D665590c28dFBAE350C), registered on the ERC-8004 Identity Registry as **#10183**
- **Attribution tag (ERC-8021):** `celo_20d8b810d7d1`, on every agent transaction

## For judges: try it in 2 minutes

1. Open the live site. The pay box on the homepage is the real product.
2. Pick a country, enter $1 to $25 and the recipient's Celo wallet, then **Connect wallet → Send**.
3. Puffin verifies your USD₮ transfer on-chain, converts it on Textile FX, and pays the recipient. The success screen links **your payment, the conversion and the payout** on Celoscan, plus a shareable receipt.
4. Create an account (`/signup`) to see the **dashboard**: payment history with Celoscan links, a spending chart (24H to All), saved wallets, Get paid links and QR codes, CSV export, and settings with a profile photo.
5. Open **/proof** to see every real payout with its transactions and a live check of the attribution tag.

Don't have USD₮ on Celo? The proof page and the Celoscan links show real mainnet payouts, including a $10 → ₦14,454.56 payment to a recipient in Nigeria.

## How a payment works

```
Sender's wallet ──USD₮ transfer + memo──▶ Puffin agent (Celo)
                                             │ 1. verifies the transfer on-chain:
                                             │    amount, destination, memo (recipient + currency)
                                             │ 2. firm quote on Textile FX (EIP-712 taker proof)
                                             │ 3. swap USD₮ → local stablecoin
                                             │ 4. pay the recipient
                                             ▼
                                   Recipient's wallet (wBRL, cNGN, …)
         If anything fails, or the amount is outside $1–$25, the USD₮ is refunded automatically.
```

- **Memo binding:** the recipient and currency are appended to the USD₮ transfer's calldata (`PFN1` + recipient + currency index), so the agent pays exactly who the sender chose, and a payment can only be processed once.
- **Every agent transaction is tagged** with ERC-8021 via `@celo/attribution-tags`.
- **Limits:** $1–$25 per payment during beta.

## What's in the repo

| Path | What it is |
|---|---|
| `agent/` | The agent: Celo clients, Textile FX quotes and execution, memo encoding, refunds, CLI scripts (`npm run quote`, `payout`, `register`, `verify`) |
| `src/app/api/pay` | Verifies a sender's on-chain transfer, converts and pays out, records the payment |
| `src/app/proof` | Public proof page: real payouts, receipt numbers, tag checks, agent status |
| `src/app/dashboard` | Accounts: history, chart, saved wallets, Send, Get paid, settings |
| `src/lib` | Auth (scrypt passwords, signed session cookie), Supabase storage with a local-file fallback |
| `supabase/schema.sql` | Database tables (Row Level Security on, server-only access) |

## Run it locally

```bash
npm install
cp .env.example .env   # then fill in the values below
npm run dev
```

Environment variables:

| Name | What |
|---|---|
| `AGENT_PRIVATE_KEY` | The agent wallet's key (server only, never commit) |
| `ATTRIBUTION_CODE` | ERC-8021 attribution code |
| `SESSION_SECRET` | Long random string for signing session cookies |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Optional. Without them, data is stored in local JSON files |

## Stack

Next.js 16 (App Router), React 19, Tailwind 4, viem, Celo mainnet, Textile FX RFQ v2, ERC-8004, ERC-8021, Supabase, Vercel.

## Roadmap

- Gasless sending (permit signatures, so senders need no CELO) and MiniPay support
- Phone wallets via WalletConnect
- Batch payouts and invoices for businesses
- Card and bank on/off-ramps through licensed partners
