<div align="center">

# 🏆 Winner: "Why didn't I think of that"

### [Banao Express 2026](https://www.banao.pk/express/train/)

72-hour buildathon · 264 teams · 168 submissions

</div>

---

# Gimme

**Split the bill. Gimme does the awkward asking.**

**Try it: [gimme-app.pages.dev](https://gimme-app.pages.dev)** (best on a phone, no password needed)

You paid for the biryani. Everyone said "kal pakka". Asking for your money back feels rude, so you don't.
Gimme splits the bill, then asks for you with a funny truck-art card.

![Gimme cards in five moods: sweet, drama, mum, notice and straight](design/cards/english.jpg)

More cards: [Roman Urdu](design/cards/roman-urdu.jpg) · [Urdu](design/cards/urdu.jpg)

## What it does

- **Split a bill**, or add one friend who owes you.
- **Just say it.** Speak in Urdu or English, and Gimme fills in the bill. Nothing is saved until you approve it.
- **Funny cards** in five moods: Sweet, Drama, Mum, Notice and Straight. Use a ready joke or write your own.
- **Three languages:** English, Roman Urdu and Urdu.
- **Send it your way:** inside Gimme, on WhatsApp, or as a picture or link. You always press send yourself.
- **Friends and chat:** add friends with a private link, send reminders in the chat, and see when they were opened.
- **No app needed for your friend.** They open the link and press "I've paid", "Need more time" or "This isn't right".
- **A happy ending:** when you confirm the money arrived, your friend gets a certificate.

## Kind and safe by design

- Gimme never holds or moves money, and never asks for a PIN, OTP, password, card number or CNIC.
- "I've paid" is only a claim. A debt is marked paid only when the person who is owed confirms it.
- Reminders are private and one to one, at most one a day. There is no public list of who owes what.
- Links use long random codes, stay out of search engines, and stop working when the item is deleted.
- WhatsApp previews and reminder notifications never show the amount.
- People cannot be searched by name. You can remove a friend, or delete your account and its data, at any time.

## How it is built

| Part | What it uses |
| --- | --- |
| App | Plain JavaScript, HTML and CSS, with no framework. Installable, and opens offline |
| Cards | Drawn in code on a canvas |
| Server | Cloudflare Workers and Pages |
| Database | Cloudflare D1 |
| Voice | Cloudflare Workers AI: Whisper to hear, Gemma to understand |
| Notifications | Web Push |

| Folder | What is inside |
| --- | --- |
| `public/` | The app: screens, card art, jokes and translations |
| `src/` | The server: accounts, bills, chat, voice and notifications |
| `migrations/` | Database tables |
| `test/` | Automatic tests |
| `pages/` | Publishing to the live address |
| `design/` | Early design and the card boards |

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer.

```
git clone https://github.com/rstrings26/Gimme.git
cd Gimme
npm install
npm run dev
```

Then open http://localhost:8797. Voice runs on Cloudflare, so it needs your own Cloudflare account: put your `account_id` in `wrangler.jsonc`.

Run the tests with `npm test`.
