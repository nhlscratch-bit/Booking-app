# Claude handoff — Scratch Ink portfolio and booking app

Build a polished, mobile-first client-facing portfolio and booking app for Scratch Ink using the supplied approved artwork. Use catalog.json as the source of truth and preserve the exact image files. The existing portfolio-reference.html is a visual/functional reference, not a requirement to copy its layout.

## Brand and gallery
- Luxury streetwear meets rebellious cartoon art. Dark charcoal/black, white, neon lime #B6FF2E. Use the supplied logo and flyer; do not invent new branding.
- Show all 23 signature designs and 4 name choices with stable IDs and their original categories. Search, category filtering, favorites, detail view, zoom and shaded/stencil toggle. Use shaded artwork as the default; make stencil access artist-only if desired, configurable rather than deleting it.
- Name designs: Dad dropdown with four choices. Allow clients to request a personalized name and optional date. Do not fabricate a missing stencil; hide the toggle for entries with null stencil_image.
- Keep artwork uncropped in detail views, responsive, and readable on iPhone. Label designs as available concepts, not healed tattoo photos. Do not add unapproved art or alter any existing piece.

## Suggested booking workflow (proposed, not yet configured)
- Client selects a design or submits a custom tattoo inquiry, chooses placement and approximate size, and provides contact info and preferred dates. Optional reference upload.
- Show flyer pricing as guidance; final quote and appointment require artist confirmation. Use booking request status (pending, confirmed, declined/cancelled) and a simple artist dashboard to review requests and availability.
- Use the supplied contact details and flyer prices from catalog.json. Do not invent deposit amounts, policies, hours, availability, payment providers or booking confirmations. Ask the artist to configure these before launch.
- If implementing a backend, use secure authentication for artist/admin functions, validate requests, restrict access to client contact data and uploaded photos, and document setup. Do not claim a booking or payment was completed unless the backend confirms it.
- Keep the gallery and booking experience clearly separated from artist-only stencil and management tools where appropriate.

Deliver a working app with setup instructions and a straightforward way to add new approved designs using the same catalog schema. Preserve source files and IDs. The asset package includes exact originals; no AI regeneration is needed.
