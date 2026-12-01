# Roadmap Status

Step 13.0 is complete. All currently planned roadmap steps are complete; no
next implementation step is defined yet. The deployment guide is in
[deploy.md](./deploy.md).

## Step 13.0 complete

- Added a GitHub Pages Actions workflow example that tests/builds the project and publishes only `dist/`; it explains the root-path requirement and `/avent-chapters/` limitation.
- Documented Linux MiniServer deployment with Nginx static hosting and a systemd-managed Node server behind Nginx.
- Split MiniServer networking into IPv4 port-forwarding and direct IPv6 sections, including DNS, firewall, public/dynamic address, TLS, and external verification guidance. The Node port must remain private.

## Step 12.0 complete

- Rebuilt the static distribution and verified `npm run serve`, every generated page, shared scripts, PDF library and gallery assets. The static server rejects POST requests; the removed plain-text print module and route are absent.
- All 127 Node tests pass. Browser checks exercised EPUB 3/2 generation, malformed EPUB errors, EPUB download/retry/cancellation, saved-plan and custom-artwork persistence across reloads, manual entry, PDF generation/download, shadow rendering, and responsive button/spacing checks.
- Small (2.7 KiB), medium (1 MiB), and large (20 MiB) EPUB fixtures were generated and reparsed in-browser. The medium and large fixtures preserved the untouched entry's checksum and compressed size.
- Browser smoke checks observed same-origin asset requests only and no uploads or external requests. Storage fallback and unsupported PDF dimensions are covered by unit tests. The supervisor confirmed PDF viewing/printing; the integrated test browser PDF renderer remains unreliable. See README.md for browser/API limits, EPUB constraints, and privacy details.

## Step 11.0 complete

- The design page prepares one local PDF, then offers a primary download and a separate viewer for printing. The download filename uses the same sanitization and 200-byte UTF-8 limit as EPUB downloads. A download request is reported without claiming that the browser saved the file.
- Layout or design changes and regeneration invalidate both links and revoke the previous Blob URL. Changes during generation discard its result; failed generation preserves the settings and allows retry. A page restored from the back-forward cache retains its valid PDF.
- Browser tests parsed the downloadable Blob into a two-page PDF, checked both links, filename, invalidation, retry, and in-flight changes. A real UI download was requested, but the integrated browser did not confirm a saved file; its PDF viewer previously crashed. The supervisor confirmed viewing and printing during step 10.0.

## Step 10.0 complete

- The supervisor clarified that printed PDF cards should contain only the designed card: no book title, page range, or chapter text. Readers use the website to find the corresponding pages. Multi-day groups still use one range-numbered card.
- The supervisor approved adding a PDF library for browser-local generation. `pdf-lib` is installed and copied into the static build.
- The design page offers custom millimetre sizes and fixed-size A4 grids, retaining automatic tiling and A5/A6/book sizing. It generates an artwork-only PDF, opens the result in a separate viewer, and warns below 300 effective artwork DPI. Background PNGs retain their original resolution; centered overlays and numbers are rasterized at 200 DPI to limit memory use.
- Browser fixture checks parsed A4 size, pagination, clipping rectangles, rotated cards, grouped days, artwork resolution, and DPI calculation. Native macOS `sips` rendered generated A5 rotated cards, A6 artwork cards, and a 90 x 90 mm custom grid; their first pages showed correct placement, cropping, numbers, colors, and shadows. Both the A6 and custom fixtures had additional pages, but only their first pages were visually inspected.
- Chromium in the integrated browser crashed when navigating directly to a generated PDF, as it previously did inside an iframe. Popup automation did not expose a separate viewer. The supervisor subsequently reported that the PDF viewer opened and looked correct and that printing at 100% was correct; the browser and printer were not specified.
- The obsolete plain-text print module was removed during the release review; printed cards contain artwork and day numbers only.

## EPUB download handoff

1. `public/scripts/epub-generation-control.js` generates a Blob in memory; design, size, and language changes invalidate its download URL. Cancellation discards the result while in-flight processing finishes. `epub-download-control.js` offers the Blob as a local download; never upload book bytes.
2. The browser cannot confirm that a download was saved. The supervisor chose explicit user confirmation before removing that plan's original; declining, cancellation and errors retain it. Cleanup failure is reported and retryable. Deleting a plan affects only its own source; previously saved copies remain independent. Once removed, the source cannot be regenerated for that plan without creating a new plan.
3. Missing-source legacy plans must be recreated from their original EPUB. Storage failures block initial preview, and a restored draft requires re-analysis. Never store EPUB bytes in cookies, localStorage, or sessionStorage.
4. The editor supports only navigation group boundaries that can be associated with sibling entries; unsupported structures fail visibly. It reserves IDs across each XML document, preserves NCX page/nav target play-order relationships, and updates existing depth metadata; missing or invalid auxiliary play orders are rejected. Generated EPUB 3 and EPUB 2 NCX fixtures reparse in the project's parser, including multi-day groups and external SVG objects for EPUB 2, but no external validator or reader was available. SVG/CSS effects and navigation vary across readers.
5. ZIP rewriting preserves untouched compressed bytes, but does not verify their CRCs or retain ZIP extra fields, timestamps, comments or empty directories. It rejects signed/encrypted archives, ZIP64 and unsupported compression. A browser test with a 20 MiB untouched resource remained responsive; this does not establish a bound for all large XHTML documents.
6. Filename, cancellation, retry, cleanup, independent-source and Blob ZIP tests are in the Node/browser suites. A real downloaded fixture passed `unzip -t`; no external EPUB validator or reader was available.
7. Step 9.1 accepts and preserves ZIP general-purpose bit 4 on stored/deflated entries. A supplied EPUB with flags `0x816` generated successfully in Chromium; ask the user to verify their Firefox flow as that browser was not automated in this session.

Step 3.0 parses EPUB 3 nav, EPUB 2 NCX, or spine XHTML headings into shared models. Step 3.1 adds cumulative character offsets, optional print-page estimates, a 24-day default, the shared pages-per-day goal, and reversible ignored-section state.

Keep the uploaded `File` browser-local. The step 8.0 source copy is retained only for saved divisions and never leaves the browser. Parsed EPUB sections retain `startPage: null`; `epubOffset.characterOffset` is the raw whole-book position, including ignored content, while day targets exclude ignored text. Never label character-derived print pages as exact.

Steps 4.0 and 4.1 are complete. Manual and EPUB books now use the same preview route. EPUB users can edit titles, ignore/restore or remove sections, enter an optional print-page total, and apply ordered exact printed-page overrides per section; blank overrides remain estimated. Same-tab refresh/back recovery stores parsed draft data in `sessionStorage` without storing the uploaded `File`.

The shared preview includes average, median, maximum, and minimum pages/day. Median/max/min expose all matching day numbers on hover and keyboard focus. EPUB statistics use estimated page ranges when a print-page total exists; otherwise the box is hidden and the preview explains why.

Step 5.0 automatically saves calculated previews to versioned localStorage records, indexed by opaque IDs in a cookie. The list supports opening and confirmed deletion; plan duplication was removed, but existing copies remain untouched. It warns when persistent storage is unavailable. The temporary handoffs remain separate. Session fallback survives same-tab navigation; memory-only fallback cannot survive navigation or refresh.

Step 5.1 preserves valid duplicate-ID records with collision-checked IDs, retains unsupported versions, and warns while keeping temporary fallback snapshots separate from permanent storage. Do not silently merge or overwrite permanent data when access returns; cookies contain only opaque IDs, never book details or EPUB bytes.

Step 6.0 balances whole chapters by squared daily workload deviations in manual pages or non-ignored EPUB characters. Short sections can share one day; a single long section can span multiple days without specified internal cuts. Results retain one record per day and mark grouped days with `groupStartDay`, `groupEndDay`, and `sectionTitles`; shared page ranges on multi-day groups must not be interpreted as separate daily ranges. UI groups them into one taller row and labels evenly divided page statistics as estimates. The former 65%/20% splitting policy is superseded. More days than readable pages/characters are rejected; legacy saved plans remain stored.

Step 6.1 preserves all visible EPUB heading titles that share a readable offset, in reading order, while keeping them at a single calculation boundary.

Step 7.0 adds accessible grouped-day details and in-memory day-count regeneration. Changes are lost on navigation or refresh until explicitly saved to the existing record; changed or deleted records cannot be overwritten. Keep `Book.pagesPerDayGoal` metadata when regenerating.

On screens up to 700px, preview rows show only day/range and starting page for manual plans, or day/range and first/last chapter for EPUB plans. Full summaries remain in the details dialog and on wider screens.

The design page now generates an artwork-only A4 PDF, one card per group, with automatic or fixed-grid tiling and A5, A6, custom, and 90%/100% book dimensions. Native rendering of representative first pages was checked; the supervisor confirmed the viewer and physical print worked.

Steps 7.1–7.5 add the design page and persist design settings with saved plans. The static build copies PNGs from root `artworks/` (leaving originals in place) and generates `assets/gallery/manifest.json`; it copies root `overlay.svg` to `assets/overlay.svg`. Custom uploads are PNG-signature and browser-decode checked locally; invalid files report an error and keep the existing selection. Several artworks cycle card by card in selection order. Explicit Save Design stores versioned settings in the saved plan and custom PNG blobs in IndexedDB; old plans without design settings restore to an empty design. Deletion removes only that plan's saved artwork. If IndexedDB fails, the current preview remains usable but persistence is reported as failed.

The design page loads the plan with `plan-source.js` (saved ID or session handoff) and shows one composed card at a time: an opaque, cover-cropped background; a centered SVG overlay (60% of card width, its own ratio); and the live day number/range. The overlay and number share the chosen color, opacity `1 - transparency / 100`, and matching contrasting shadows. The shared shadow color preserves hue/saturation and maps dark HSL lightness to 75–100% and light HSL lightness to 0–25%. Automatic color is selected per background by choosing the greatest squared RGB distance from the visible centered overlay area's mean among black, white, and dominant whole-artwork colors; see `divider-color.js` for alpha-weighted binning and thresholds. Custom color overrides all cards until reset. Version 1 saved designs reset overlay transparency to 0% and use automatic color, keeping artwork. If `overlay.svg` is missing or invalid, the card is replaced by a localized unavailable message. Gallery names are localized while stable filename IDs are preserved. Reuse these composition and color rules in EPUB and PDF output.

The browser connection timed out during step 7.4; visually verify SVG alignment, color/shadows, and narrow-screen layout when browser access is available.

Preserve `Book.storyStartPage` and `Book.pagesPerDayGoal`, manual author metadata, and the shared preview day shape. Keep browser-local processing and the static-only server boundary; localize new copy in French and English and follow `AGENTS.md` / `STYLE.md`.
