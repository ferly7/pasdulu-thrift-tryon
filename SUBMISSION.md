# Devpost submission draft — PasDulu

**Project name:** PasDulu — Thrift Try-On & Fit Check
**Track:** Fashion for Everyone

## Inspiration
Thrift and resale are huge in Indonesia, but every piece is one of one: no other
size, usually no returns. Shoppers guess from a hanger photo and a label size,
then either miss a great piece or buy something that does not fit.

## What it does
PasDulu answers the two questions that decide a thrift purchase:
1. "How does it look on me?" — virtual try-on of the exact garment photo on the
   shopper's own photo, powered by the Clothsy AI try-on API.
2. "Will it actually fit?" — a fit-confidence score from the seller's real
   measurements vs the shopper's body, label size vs usual size, and preferred
   fit, plus a cost-per-wear value check in IDR.
It also saves a shortlist on-device and generates an honest seller caption that
discloses the AI preview while keeping the real measurements front and centre.

## How we built it
Zero-dependency Node server + plain HTML/CSS/JS. The server holds the Clothsy
API key in an environment variable only — it never reaches the browser. Flow:
consent gate → photos re-encoded in-browser (drops GPS metadata, caps size) →
server uploads both images to Clothsy (`POST /images`), starts a try-on with an
idempotency key and the garment title (`POST /tryons`), then polls
(`GET /tryons/{id}`) until the result image is ready. Verified live on
21 Dec 2026 with the hackathon key: a denim work jacket rendered onto the
shopper photo in under a minute (see screenshots/).

## Challenges
Try-on previews can look right while the garment is the wrong size, so the fit
check deliberately uses measurements, not the image. We also had to handle slow
upstream responses gracefully (long timeouts, tolerant polling) and keep the
key server-side while still giving judges a public testing link.

## Accomplishments
A working end-to-end try-on plus fit/value scoring in a single page a thrift
seller could actually use, with consent and AI-disclosure built in.

## What's next
Seller-side bulk listings, size-profile memory per shopper, and marketplace
integrations (chat-based thrift shops) so the try-on sits where the sale happens.

## Built with
Clothsy AI try-on API, Node.js, HTML, CSS, JavaScript.

## Links
- Repo: https://github.com/ferly7/pasdulu-thrift-tryon
- Testing: https://ferly7.github.io/pasdulu-thrift-tryon/ (fit check + real
  sample; live try-on via local server with a Clothsy key, see README)
- Video: (fill after upload)
