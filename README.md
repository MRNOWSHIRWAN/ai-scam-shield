# AI Scam Shield

Paste a suspicious SMS, WhatsApp message, email, link or offer. The app returns a 0-100 risk score, explains each warning sign in plain language, and tells you what to do next.

Built for PromptWars x Sphoorthy: "AI Scam Shield: Detect, Explain & Prevent Digital Scams".

## What it checks
- **Message tactics:** urgency, requests for OTP/PIN/passwords, hard-to-reverse payments (gift cards, crypto, fees), fake prizes, threats ("digital arrest"), secrecy and remote-access requests, job/loan fee scams.
- **Links:** raw IPs, `@` tricks, punycode, shorteners, risky endings, brand look-alikes and typosquats (for example `paypa1.com`), sensitive keywords on unknown domains.
- **Email headers:** display-name vs address mismatch, Reply-To mismatch, free webmail posing as official.
- **Combination rules** raise the score for classic scam recipes (urgency plus credentials, fake brand plus login, and so on).

Every verdict lists the evidence it saw and why it matters, then gives safer-decision steps tailored to the risk level (including India's 1930 helpline and cybercrime.gov.in).

## AI layer
The rule engine always runs and is the default. The Gemini second opinion is opt-in: the user must tick a box that says their text (up to 4,000 characters, with emails, phone numbers, long numbers and OTP-style codes masked on a best-effort basis) goes to Google's Gemini API. Nothing is sent to Gemini otherwise. If `GEMINI_API_KEY` is set on the server the option works; the key stays server-side. The app does not store submissions.

## Limits
Pattern-based detection can miss novel scams and can flag odd but legitimate messages. It does not browse the linked site or check domain age. Treat results as guidance, not proof.

## Run
```
npm test
node server.js   # http://localhost:3000
```
Deploys to Vercel as-is (static root files plus `api/analyze.js`).
