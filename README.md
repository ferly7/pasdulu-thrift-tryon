# PasDulu — Thrift Try-On & Fit Check

HackTheFashion Global'26 entry (Fashion for Everyone track), built on the Clothsy AI try-on API.

Thrift and resale pieces are one of one: no other size, usually no returns. PasDulu lets a shopper
see the exact garment on themselves before paying, then checks the seller's real measurements
against their body and preferred fit, prices the piece per wear, and turns the result into a
ready-to-post seller caption. The AI preview answers "how does it look on me?"; the fit check
answers "will it actually fit?" — the two questions that decide a thrift purchase.

## Features
- Virtual try-on of a one-off garment photo on the shopper's own photo (Clothsy AI API)
- Fit-confidence score from garment vs body measurements, label size vs usual size, fit preference
- Cost-per-wear value check in IDR
- Saved shortlist on-device, seller caption generator with honest AI-preview disclosure
- Consent gate before any photo is processed; photos re-encoded in-browser (drops GPS metadata)

## Run
Node 20+, no dependencies.

```sh
CLOTHSY_API_KEY=<your key> node server.mjs
# open http://localhost:4173
```

The key is read only from the server environment. It never reaches the browser and must never be
committed to this repo. Without a key the page and fit check still run; try-on returns a clear
"no key configured" message.

## Submission checklist (Devpost, closes 31 Dec 2026 17:00 EST = 1 Jan 2027 05:00 WIB)
- [x] Live try-on verified with the team key + screenshots (21 Dec 2026)
- [x] Public repo with licence (MIT)
- [ ] Demo video 1–3 min, public on YouTube/Vimeo (script ready: DEMO-SCRIPT.md)
- [x] Testing link for judges (GitHub Pages: fit check + real sample; live try-on via local server)
- [x] Text description (SUBMISSION.md)
- [ ] Confirm Join Hackathon on Devpost under Ferly's account

## Sample photos
Sample shopper/garment photos are free-license stock via Pexels
(photos 8217535 and 16428589). The sample result was generated live with the
Clothsy AI try-on API on 21 Dec 2026. See `screenshots/` and `DEMO-SCRIPT.md`.
