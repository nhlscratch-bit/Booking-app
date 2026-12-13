# Scratch Ink — approved artwork export
Source: STENCIL-Portfolio-v27.html (locked through #023, King of Cash).

## Contents
- assets/: 23 paired signature designs (46 files), plus 4 Dad name designs (shaded only).
- branding/: original logo and Return of the Scratch pricing flyer.
- catalog.json: approved design records, categories, relative image paths, dimensions, SHA-256 checksums, contact and flyer prices.
- catalog.csv: same design index in a simple tabular format.
- portfolio-reference.html: existing client catalog with the extracted images linked locally rather than embedded. Open after unzipping; keep the folder structure intact.
- CLAUDE_BUILD_BRIEF.md: suggested app requirements and handoff prompt.

## Integrity and scope
All 52 image files are decoded directly from the V27 embedded data URLs, preserving their exact bytes, native dimensions and formats. No images are generated, modified or substituted. All image files were verified as readable and every catalog path was checked. The four Dad entries have no approved outlines in V27. The Scorpio shaded guide includes selective color, as approved. Unapproved later concepts (including the bandaged portrait and laugh-now/cry-later drafts) are not included. The source is a design catalog, not a record of completed tattoos on clients. The extracted HTML is a reference, not a new booking backend; browser interactions have not been live-tested in this export.

Extract this ZIP before importing into an app project. If your Claude interface cannot accept ZIP files, upload the extracted catalog and images or add the folder to a Claude Code project. Use relative paths; do not rename image files without updating the catalog.
