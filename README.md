# Scratch Ink

The Scratch Ink portfolio and booking app: an iPhone-first Expo app for browsing the approved flash, saving favorites, requesting a design or a name tattoo, and a private artist dashboard for handling requests and artwork.

```
app/                 the Expo app (SDK 58)
  assets/art/        the 50 approved tattoo images, byte-for-byte from the V27 export (checksums in catalog.json)
  assets/thumbs/     smaller copies used only in the gallery grid
  assets/branding/   the original logo and Return of the Scratch flyer
  assets/fonts/      Dacherry (brand lettering)
  src/catalog.json   source of truth: IDs, titles, categories, file paths, contact, flyer prices
supabase/migrations/ backend schema with row-level security
tools/               scripts to add new designs
docs/                the original build brief, catalog.csv and export notes
```

## What clients get
- **Designs:** all 23 signature designs and the 4 Dad name designs, with search (title, theme, number), category filters, favorites, a detail view showing the full uncropped art, and full-screen pinch zoom.
- **Shaded / stencil:** shaded is the default. The stencil switch shows only for designs with an approved stencil, and only if the artist allows it (see below). The Dad designs have no stencil, so they never show the switch.
- **Names:** a dropdown of the four Dad designs, the name to tattoo, and an optional date.
- **Pricing:** the flyer prices exactly as printed, the flyer itself (zoomable), and contact links. Deposit, policy and hours text appear only after the artist enters them.
- **Booking requests:** pick a design, a name tattoo, or describe a custom idea; placement, approximate size, a cover-up toggle, up to 4 reference photos, up to 3 preferred dates (or "flexible"), and contact info. A matching flyer price is shown as a guide only. The app says "sent" only after the server stores the request, and it never says anything is booked or paid.
- **Your requests:** each request's live status (pending, confirmed, declined, cancelled) plus any message from the artist, checked with a private token stored only on the client's phone. Clients can cancel a pending request.

## What the artist gets
Open **Home → profile icon → Artist dashboard**.
- **Requests:** filter by status, open one to see everything (including reference photos through short-lived private links), call/text/email/DM the client, set the status, write a message the client sees, and keep private notes.
- **Artwork:** hide or show any design, mark designs as featured (they lead the home screen), set stencil visibility for everything or per design, and add new approved designs (uploaded exactly as picked, with no editing or re-compression).
- **Settings:** turn requests on or off, and fill in deposit, booking policy and hours. All three are **blank until you fill them in**. The app never invents them.

## Setup
1. **Supabase:** create a project, then run `supabase/migrations/001_scratch_ink.sql` in the SQL editor (or `supabase db push`). It creates the tables, row-level security, a private `references` bucket for client photos and a public `artwork` bucket for designs added later.
2. **Keys:** on expo.dev, set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` (the project's publishable key) for the preview environment. The publishable key is safe in the app: the database rules decide who can read what.
3. **Claim the artist account:** open the app → Artist dashboard → Create the artist account. **The first account created becomes the artist and nobody can claim it after that**, so do this right away. If Supabase email confirmation is on, confirm the email and then sign in.
4. **Fill in Settings** (deposit, policy, hours) before sharing the app.
5. **Publish:** `cd app && npx eas update --branch preview --environment preview --platform ios`.

Without the Supabase keys, the app still runs: the gallery, names and pricing work, and booking shows the phone number and Instagram instead of the form.

## Security notes
- Clients never sign in. They can only create **pending** requests; they can't read anyone's requests, contact details or photos.
- Status checks go through `request_status(id, token)`, which returns only status, the artist's client message and the update time.
- Reference photos are private; only the artist can view them, through signed links that expire after 30 minutes.
- Settings, overrides and added artwork can only be changed by the artist account.
- Uploads are limited to images: 10 MB for references, 15 MB for artwork.

## Adding a new approved design
**From the app:** Artist dashboard → Artwork → *Add a new approved design*. Give it the next ID (like `024`), a title and categories, then pick the shaded file and an optional stencil.

**Bundled with the app** (the same way as the original 27):
1. Put the files in `app/assets/art/` (keep their names, for example `024-shaded.webp` and `024-outline.webp`).
2. Add an entry to `app/src/catalog.json` using the same schema (`id`, `title`, `categories`, `description`, `collection`, `approved`, `shaded_image`, `stencil_image`, using `null` when there's no stencil), plus its `image_metadata`.
3. Run `python3 tools/make_thumbs.py && python3 tools/build_art_index.py`, then publish.

Never rename an image without updating the catalog, and never edit the original files.
