# PalmRead: market research notes

Researched 9 Dec 2026. Notes are paraphrased observations of flows and pricing, not copied text, branding or images. Several of the "best app" roundups below are published by competing vendors, so I treated their pricing claims as indicative and cross-checked them against each other.

## Sources

| Source | What it is | Link |
| --- | --- | --- |
| Palmist (palmist.io) | AI palm reader, web + iOS; the reference site the owner asked about | https://palmist.io |
| PalmSays comparison | Roundup of six palm apps with store prices; checklist for honest apps | https://palmsays.com/blog/best-palm-reading-apps/ |
| Life Palmistry buyer's guide | "7 things to check" plus free vs paid report structure | https://lifepalmistry.com/blog/best-palm-reading-app-features |
| TripodTerra 12-app comparison | Pricing table incl. Palmist, Palm Reader: Palmistry Fortune | https://www.tripodterra.com/articles/best-palm-reading-apps-2026 |
| PalmVision free-sites comparison | Free vs paid models, privacy postures | https://palmvisionai.com/articles/best-free-palm-reading-websites-2026 |
| ThePalmReading blog | One-time-fee vs subscription argument | https://blog.thepalmreading.com/best-palm-reading-apps/ |

## Flows seen

1. **Photo-first (Palmist, most apps):** land on a big "drop your palm photo" box, scan animation, instant reading, then upsell to chat/astrologers (Palmist charges per message or call minute, e.g. ₹4/message) or a weekly/monthly subscription in the iOS app.
2. **Quiz-first (e.g. "Palm Reading & Fortune Teller"):** no camera; the user answers questions about their palm. Honest about not scanning, priced as in-app purchases.
3. **Free map, paid report (Life Palmistry):** free line map plus a short written reading; paid 17-chapter PDF.
4. **Free core, paid extras (PalmVision, Creen):** full reading free, optional premium PDFs.

Common structure: capture -> short "analysing" animation -> teaser -> paywall. The paywall is the pain point: store reviews and comparison sites repeatedly complain about weekly auto-renewing subscriptions and forced sign-up before any value.

## What they cover (the common core)

- **Lines:** heart, head, life, fate; then sun/Apollo, Mercury (health/business), marriage/relationship, money, travel, intuition as extras. Palmist's own guide stresses that the life line measures vitality and not lifespan, and that a missing fate line is common and meaningful (self-made path).
- **Method per line:** where it starts, how deep it is, its path and where it ends; breaks, chains, forks and islands are read as events or qualities.
- **Mounts:** Venus (thumb base), Jupiter (index), Saturn (middle), Apollo (ring), Mercury (little finger), Luna (outer palm), Mars (upper and lower).
- **Hand shape / elements:** Earth (square palm, short fingers), Air (square palm, long fingers), Fire (long palm, short fingers), Water (long palm, long fingers).
- **Fingers and thumb:** relative finger lengths (index vs ring is the classic ratio), thumb flexibility as adaptability vs willpower.
- **Dominant vs non-dominant hand:** dominant = lived life, other = inherited potential. Some schools (older Indian convention) read right hand for men and left for women; most modern readers use dominant hand.

## Pricing patterns

| Pattern | Examples | Typical price |
| --- | --- | --- |
| Weekly subscription with trial | Palmist (iOS), Nebula, Astroline | $7.99 per week, $14.99-$24.99 per month |
| Monthly subscription | Palm Reader: Palmistry Fortune | about $12.99 per month |
| Bundles/IAP | Palm Reading & Fortune Teller, PalmistryHD | $4.99-$49.99 per unlock |
| One-time full report | Life Palmistry | $9.99 (17 chapters, about 5,500-6,800 words, 14-day refund) |
| Micro one-time | ThePalmReading, PalmSays | $2.99 for a few readings |
| Free core | PalmVision, Creen | $0, upsell PDFs |

**Takeaway:** $10 one-time sits at the top of the one-time range, so the full reading has to feel substantial (long, structured, printable) and the free preview has to prove quality without giving the report away. Competitors' strongest trust signals were: price shown up front, no forced account, one-time fee, refund window, photo privacy stated plainly, and not making health or lifespan claims.

## Design decisions for PalmRead

- **No fake "AI scan".** Several competitors imply line detection. We do not analyse photos at all: the user identifies their own lines from illustrated options, and the reading is composed from a written interpretation database. This is stated plainly in the FAQ, About, Terms and footer.
- **Photo stays on-device**, shown with a scan animation purely as a ritual and as a reference while answering. No upload.
- **Free preview = hand type + heart line + head line**, with the six remaining sections shown as blurred locked cards. The server only sends the preview text before payment; the full text is never in the page until a payment is verified.
- **One-time price, no subscription, no account**, with a 7-day refund promise.
- **Content depth:** full reading has seven sections (overview, love, career, health/vitality, life path, strengths and challenges, lucky elements plus reflection prompts), deterministic per answer set, with cross-line rules (e.g. warm heart line + practical head line).
- **Safety/honesty:** no lifespan, illness, death or marriage-date predictions; entertainment/self-reflection note in footer, About, Terms and the reading itself.
- **Likely future upgrades:** both-hands comparison (TripodTerra's selling point), PDF email delivery, more languages (Palmist offers 12 Indian languages), an on-device line detector (would need a trained model and honest accuracy claims first).
