# Puffin demo video (2:00–2:30)

## Before you hit record (10 minutes)
- Run `npm run quote -- 1 wBRL`. Record the live send in whichever currency shows a price (Brazil or Nigeria are usually up).
- Have $2–3 of USD₮ on Celo in Rabby or MetaMask. No CELO needed.
- Sign in to the dashboard in a second tab, so it's ready.
- Open: the homepage, your Colombia payment's receipt (`/r/<id>`), `/proof`, `/dashboard/batch`.
- Browser zoom 110–125%, close other tabs, turn off notifications, hide bookmarks.
- Record at 1080p (OBS, Loom, or Win+Alt+R). Record the voice separately if that's easier, and keep the cursor slow.
- Don't show your face, school, location, email or wallet balance. Ask your Colombian user before showing their name.

## The script

**0:00–0:12 · Hook**
> "Sending $10 to family or a freelancer in Brazil, Colombia or Nigeria usually loses a few dollars to fees and takes a day. With Puffin, you send dollars and they get their own local money in seconds."

Show: homepage hero, slow scroll to the pay box.

**0:12–0:50 · A live payment**
> "Here's a real payment. I type $1, pick Brazil, and paste their wallet. Puffin shows exactly what they'll get at today's rate, and the fee is under a cent."

Show: type the amount, pick the currency, paste the wallet, pause on "They receive".
> "I connect my wallet and sign once. I don't need any CELO for gas, because Puffin's agent pays the network fee."

Show: Connect wallet → Send → the signature popup in Rabby → spinner.
> "And it's delivered. Every step is public: my payment, the conversion on Textile FX, and the payout."

Show: success animation, then hover the three Celoscan links and open one.

**0:50–1:10 · A real user**
> "This isn't just me testing. [Name], who lives in Colombia, was paid through Puffin in Colombian pesos."

Show: their receipt, then the payout on Celoscan.
(Only with their permission. Say it the way they described themselves. If they don't want to be named, say "a real user in Colombia".)

**1:10–1:40 · Batch payouts, for businesses**
> "Small businesses pay several people abroad. With Batch, you paste a list of names, wallets, currencies and amounts, and Puffin shows each person's local amount and the total."

Show: Dashboard → Batch → Try sample. Pause on the Review panel: flags, BRL and NGN amounts, total.
> "You sign once, and Puffin pays everyone in their own currency. Each person gets a receipt, and if one payout fails, only that person's dollars come back. This is sample data, so it won't send."

Show: the sample note and the disabled button.

**1:40–2:05 · Why you can trust it**
> "Puffin is an agent. It checks the market before taking any money, gets a firm quote, converts, pays out, and refunds automatically if something fails. It's registered on Celo as agent #10183, and every transaction carries the hackathon attribution tag. Every real payout is listed on our proof page."

Show: the homepage "How it works" flow and the three Safety cards, then `/proof`, scroll the payout list, open one tag/transaction.

**2:05–2:20 · Dashboard and get paid (cut this if you're over time)**
> "With an account you get saved people, your full history, monthly spending and a CSV for your accountant. And anyone can make a Get paid link or QR code to share on WhatsApp."

Show: dashboard overview, then Get paid with a QR code.

**2:20–2:30 · Close**
> "Puffin. Send dollars, they get local money. Six countries, live on Celo today."

Show: the "View transactions" button at the bottom of the homepage, then the URL on screen: puffin-v3fz.vercel.app

## If something goes wrong while recording
- **Currency unavailable:** switch to another one that's live. If you want, say so on camera: "Mexico depends on Textile's traders being online. When they're not, Puffin never takes your money." That shows good failure handling.
- **Slow payout:** cut the waiting out in editing.
- **Over 2:30:** drop the dashboard section first, then shorten the hook.
