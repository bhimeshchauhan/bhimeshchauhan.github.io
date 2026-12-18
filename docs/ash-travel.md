# Ash Travel journal (Phase 1)

Lives in the existing hub at `/ash/travel/` (Grow menu). Code: `src/hub/travel/`, page `src/pages/ash/travel.js`.

## Setup (one time)
1. Run `supabase/migrations/20261218_ash_travel.sql` on the Supabase project (SQL editor or `supabase db push`). It creates the tables, row-level security, and the private `travel-private` storage bucket.
2. Supabase dashboard > Auth: add the site URL and `/ash/travel/` to the redirect allow-list; turn **off** "Allow new users to sign up" (the app also passes `shouldCreateUser:false`).
3. Fill `supabase/private/puerto-vallarta.json` (git-ignored: it holds flights and hotel), then:
   `SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-trip.mjs supabase/private/puerto-vallarta.json`
4. `GATSBY_SUPABASE_URL` / `GATSBY_SUPABASE_ANON_KEY` are already derived from `SUPABASE_URL` / `SUPABASE_ANON_KEY` in `gatsby-config.js`.

5. Passcode sign-in (the passcode is NOT in the repo; set it as a secret):
   `supabase secrets set ASH_TRAVEL_PASSCODE='<passcode>'`
   `supabase functions deploy ash-travel-login`
   Sign-in is passcode only (no email box).

## Privacy model
- Repo is public: no trip content is committed. Trip data lives only in Supabase; access is by trip membership + RLS.
- Photos: private bucket, short-lived (1 h) signed URLs, path `<trip>/<user>/<file>`.
- The owner (Ash) decides per guest whether they see photos, photo locations, and flights/hotel (Private details tab). Default: none.
- No facial recognition, no tracking. Location is read only from a photo's own EXIF.

## What Phase 1 does
Trips (create more without code), itinerary with been-there / skip / undo (original plan is frozen in `activities.original`), Open-Meteo weather (cached 30 min, marked stale on failure) with plain-spoken suggestions, photo upload (multi-file, drag/drop, camera via the phone picker, progress, retry, duplicate detection by SHA-256, EXIF time/GPS/orientation/camera), photos ordered by capture time, "Looks like X, that's it?" activity suggestion within 250 m, never auto-applied.

## Not built yet (honest list)
Reverse geocoding / place names; map and journey replay; AI captions, daily stories, chapters, storybook, PDF; memory wall / scrapbook; wall-art studio and print exports; weather alerts (no source wired); marine data is shown only when Open-Meteo has it; routing/opening hours; offline queue persisted across reloads (uploads retry in-session and pause when offline); HEIC previews outside Safari; server-side thumbnails (Sharp); rate limiting beyond Supabase defaults; EXIF stripping on exports; AI-consent flow; voice notes; sharing links. No AI or image-generation provider is configured.

## Atlas and map (added)
- `/ash/travel/` opens on one zoomable world map (MapLibre + OpenFreeMap dark style: free, no API key). One pin per trip, gold = hers, pink heart = together, dashed arcs from Vancouver are illustrative only. Tapping a pin (or its card in the rail) flies into the city and opens the trip over a frosted version of the same map; opening a photo zooms the map to where it was taken (zoom capped at 15, so tile requests never reveal more than a few streets).
- Scale: the atlas loads only the trip rows. A trip's days, places and photos load when you open it; photo thumbnails are signed only when they scroll near the screen; day pages use `content-visibility: auto`. `maplibre-gl` is loaded on demand, only on this page.
- Sample board photos (`static/ash/travel/`, `src/hub/travel/inspiration.json`) are CC BY-SA from Wikimedia Commons, credited in the viewer and on the cover.
- Migration `20261218_ash_travel_cover.sql` adds `travel_trips.cover` and `travel_trips.together`; run `supabase db push`. Until then covers and hearts are not saved.
- Do not use tile.openstreetmap.org for this: it blocks apps that don't follow its tile policy (it returned 403 in the browser).

## Travel Wallet and page layout (added)
- Trip page order: cover, jump bar, **Trip essentials** (countdown, next event, ticket-style flights with booking codes, boarding-pass slots, online check-in link + QR, hotel with directions / "Show to the driver" / copy address) with **Suggestions** in a side column, then Photos, Day by day, and a collapsed Ideas board.
- Private data: `supabase/private/puerto-vallarta.json` (git-ignored) holds the reservations, including booking codes, Expedia number, hotel address, traveller names and the check-in QR. It is the source of truth: re-run `scripts/seed-trip.mjs` after editing (it replaces the reservations for that trip). Never commit it, and keep the original `reservations.json` / `Mexico.html` out of the repo.
- Boarding passes: uploaded in the Wallet to the private bucket under `<trip>/<user>/docs/…`, rows in `travel_documents`, opened only by 5-minute signed URLs. "Save offline" stores a copy in the browser's Cache Storage on that device; the last-seen reservations are kept in localStorage. Both are wiped on sign-out. The page itself must already be loaded (the site has no service worker), so open it once with signal before flying.
- Migration `20261219_ash_travel_wallet.sql` adds `travel_documents` and restricts document files in storage to the "reservations" permission. Run `supabase db push`, then re-seed.

## Boarding passes arrive by themselves (trip inbox)
The airline gives no way for a website to fetch a boarding pass, so this starts from the email it sends after check-in.
`supabase/functions/ash-travel-inbox` takes a forwarded email, checks that it mentions a booking code held in the Wallet, picks the flight by the flight number in the text, and stores the PDF/image under that flight. Each phone then saves it offline on its own next time the page is open with signal.
1. `supabase secrets set ASH_TRAVEL_INBOX_KEY="$(openssl rand -hex 24)"` (note the value), then `supabase functions deploy ash-travel-inbox`.
2. Webhook URL: `https://<project-ref>.supabase.co/functions/v1/ash-travel-inbox?key=<that value>`.
3. Give it an email address that POSTs to that URL. Options: Postmark Inbound (its JSON is understood as-is), Mailgun Routes, or a Cloudflare Email Worker that posts `{ subject, text, from, attachments: [{ name, type, content(base64) }] }`. Gmail has to confirm the forwarding address first; the confirmation mail will reach the provider's log, not this function (it has no booking code, so it is ignored).
4. In the Gmail that receives the airline's mail, add a filter (from the airline's domain, subject has "boarding") that forwards to that address.
Limits: Apple Wallet `.pkpass` files and emails that only contain a link (no PDF/image) are not stored; the Wallet then still shows "add it yourself". Never put the key in the repo.

## Filing a boarding pass by hand (no mail forwarding needed)
`node scripts/add-document.mjs <file.pdf|png|jpg> --flight WS123` files a pass under that flight in the Wallet (private bucket + `travel_documents`); running it twice with the same file does nothing. Needs `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the environment. Phones then save it offline the next time the page is open with signal.
