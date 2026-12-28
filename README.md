# Gonzalez Roofing quiz funnel

Static 4-step quiz: service, roof type or problem, timing, contact details, then a thank-you screen.

## Run it
    python3 -m http.server 8000

On localhost the form shows the thank-you screen without sending anything.

## Deploy (Netlify)
Import this repo. No build command; publish directory is the root (`netlify.toml`).
In Netlify, turn on form detection, redeploy, then add an email notification for the `estimate-quiz` form.

## Settings (`config.js`)
Phone number, Meta Pixel ID and an optional webhook URL for a CRM.

## Pixel events
`PageView`, `QuizStart` (first answer), `QuizTimeline` (timing answered), `QuizContactSubmit`, `Lead` (form accepted).

## Before running ads
- [ ] Confirm the phone number and service area
- [ ] Add the Meta Pixel ID
- [ ] Send a test lead on the live site and confirm it arrives
- [ ] Confirm the photos are Gonzalez Roofing jobs
- [ ] Get permission to show the two customer reviews
- [ ] Client to review `privacy.html` and `terms.html`

## A2P / SMS (GoHighLevel)
- `text-us.html` is the only SMS opt-in: paste the GHL chat widget code at the marked comment.
- `privacy.html` and `terms.html` carry the SMS wording. The footer on every page links to all three.
- The business name and address in the footer and legal pages must match the EIN letter and GHL Business Profile.
