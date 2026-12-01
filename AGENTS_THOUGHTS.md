# Development Notes

## Step 1.0 and 1.1 implementation

- The project starts with no existing source code, so a small dependency-light static build was introduced.
- EJS is compiled at build time; the application itself has no server-side routes or runtime.
- The core calculation is represented by plain serializable objects and pure functions.
- Boundary selection uses least absolute distance, then the lower page number as the documented tie-break.

## Instruction review

- Problem description: good; the plan and project documents provided an explicit static-app and feature scope.
- Ambiguity: low; the only minor ambiguity was missing source files, which were resolved by creating the minimal foundation rather than guessing at later features.
- Markdown clarity: good; AGENTS.md, architecture, style, and project guidance were sufficient.
- Review ratings: problem 6/6, ambiguity 6/6, context 6/6.

## Server technology planning update

- The user selected static HTTP hosting only, using Node.js built-in `node:http`; EJS remains build-time only.
- Added step 1.5 before manual-form work and documented a static-only server boundary. The existing preview server is to be audited against that step rather than presumed complete.
- Problem description: clear after the server responsibility and runtime choice were confirmed. Rating: 6/6.
- Ambiguity: resolved; the user specified static hosting and Node.js built-in HTTP. Rating: 6/6.
- Markdown context: sufficient; existing technology and architecture notes did not previously describe the serving process. Rating: 5.5/6.

## Localization roadmap update

- The user requested French/English localization, French as the default, and a language selector whose choice persists in cookies.
- Added step 1.6 while preserving later step IDs, as explicitly selected. The planned browser-side implementation remains compatible with static hosting and build-time EJS.
- Problem description: clear after confirming numbering and cookie lifetime. Rating: 6/6.
- Ambiguity: numbering and persistence duration were clarified; locale scope is the current interface with future steps required to translate new user-facing copy. Rating: 6/6.
- Markdown context: sufficient and consistent after updating the roadmap, technology, architecture, and handoff notes. Rating: 6/6.

## Step 1.5 and 1.6 implementation review

- Hardened the built-in HTTP static server for GET/HEAD, safe path resolution including symlinks, clear status codes, and common asset MIME types. Added French-default/English-selectable browser localization with a one-year cookie.
- Validation: 16 tests pass; static build succeeds; HTTP smoke checks returned 200 for pages/scripts, 404 for missing content, 405 for POST, and 400 for traversal.
- Problem description: detailed acceptance requirements made both steps actionable. Rating: 6/6.
- Ambiguity: none remained; server scope, locale defaults, and cookie lifetime were specified. Rating: 6/6.
- Markdown clarity: plan and technology/architecture guidance were sufficient; the marker and next-step handoff now point to step 2.0. Rating: 6/6.

## Step 1.7 footer review

- Made the page a full-height flex column so short-page content pushes the footer to the viewport bottom; removed the footer panel styling.
- Updated the footer to `Made with ❤️ - by @Myrly` / `Fait avec le ❤️ - par @Myrly` and kept both strings in the locale dictionaries.
- Problem description: clear and directly actionable. Rating: 6/6.
- Ambiguity: the heart representation was clarified as the emoji in both locales. Rating: 6/6.
- Markdown context: sufficient; the plan and localization rules identified the relevant shared footer and translation files. Rating: 6/6.
- Validation: 17 tests pass, build succeeds, and browser checks confirmed the footer sits at viewport bottom, has no background/border, and persists English across navigation.

## Divider artwork roadmap review

- The user selected PNG for gallery artwork, both PDF and EPUB outputs, static overlay, and dynamic day number. Gallery files and `overlay.png` will be supplied later.
- Added planned 7.1–7.3 work for PNG selection/transparency, layered overlay/day number, and IndexedDB persistence of custom art. Existing EPUB/PDF milestones now consume the shared design; the plan records the PNG/PDF tradeoff and a 300-DPI warning threshold for print output.
- Problem description: clear after the export list, PNG/PDF tradeoffs, and image behavior were confirmed. Rating: 6/6.
- Ambiguity: image fit, transparency semantics, asset availability, and custom-image persistence were clarified. Rating: 6/6.
- Markdown context: the existing plan exposed the correct insertion point between separator preview and EPUB/PDF export. Rating: 6/6.

## Deployment documentation roadmap review

- Added final roadmap step 13.0 for a future `deploy.md`, covering GitHub Pages Actions and both Nginx and Node.js service deployments on Linux. Added the missing step 12.0 release-review entry to `PROJECT.md`; `NEXT.md` remains on step 2.0.
- Problem description: clear, with the hosting platforms and deployment alternatives specified. Rating: 6/6.
- Ambiguity: Linux hosting and Pages deployment methods were clarified; Pages documentation is root-path only because the current templates use root-absolute URLs. Rating: 6/6.
- Markdown context: project build, serving scripts, and hosting boundaries provided enough information to define a bounded roadmap step. Rating: 6/6.

## Step 2.0 manual workflow review

- Implemented the localized manual book/section form, explicit duplicate-start confirmation, keyboard row actions, shared input parsing, and a client-side division preview. The preview handoff uses only same-tab `sessionStorage`; no book data is sent to the server.
- Problem description: the plan specified required fields, validation, keyboard flow, and the preview outcome. Rating: 6/6.
- Ambiguity: the exact preview handoff was unspecified; a transient same-tab storage handoff was chosen to preserve static hosting and avoid putting book details in the URL. Rating: 5.5/6.
- Markdown context: AGENTS.md, architecture, style, technology, plan, and handoff files provided sufficient implementation boundaries. Rating: 6/6.
- Validation: 22 tests pass, the static build succeeds, and browser checks covered duplicate confirmation, page calculation, keyboard navigation, section reordering/removal, range errors, and locale switching.

## Step 2.1 defect trace

- Reproduction: calculate a 100-page, 4-day manual book with sections starting on pages 10, 35, 60, and 85. The first day currently starts on page 10, leaving pages 1–9 out of every division.
- Expected behavior: when no section starts on page 1, the first day still begins at page 1; represent the book's implicit beginning as a calculation boundary.
- Files to change: `src/services/calculation/division.js` and `test/calculation.test.js`.
- Resolution: prepend a synthetic page-1 "Beginning" boundary only when normalized sections do not already start at page 1. The regression test now verifies that the first day's range begins at page 1 and ends before the next selected boundary.
- Problem description: step 2.1 clearly limits work to manual-form defects and direct calculation integration. Rating: 6/6.
- Ambiguity: none remained after reproducing that the initial pages were omitted. Rating: 6/6.
- Markdown context: the plan's regression requirements and current calculation notes identified the precise files and expected behavior. Rating: 6/6.
- Validation: the new test failed before the fix (first start was page 10), then passed; the build succeeds and all 23 tests pass.

## Step 2.2 story start and last-page wording

- The user specified one checkbox on the first entered chapter, checked by default, with its checked state following the new first row after reordering. The field label should be “Last page of the story”; `totalPages` remains the internal final-page property.
- Added `storyStartPage` handling to manual parsing and division targets. Earlier section boundaries are excluded only when the checkbox selects a later story start; the default page-1 behavior remains for unselected starts and other model consumers.
- The UI creates one checkbox control and moves it into the first populated row, preserving its state. Added French and English checkbox, last-page, and synthetic story-start preview strings.
- Focused tests cover start target ranges, page-1 compatibility, selected and unselected manual starts, ignored earlier sections, and invalid start bounds.
- Problem description: clear and specific, including default state, reordering behavior, and the visible label change. Rating: 6/6.
- Ambiguity: none remained; the user confirmed the default checked state and state-carry behavior in the preceding interaction. Rating: 6/6.
- Markdown context: AGENTS.md, architecture, project roadmap, plan, style, technology, and next-step notes provided enough context. Rating: 6/6.
- Validation: 28 tests pass, the static build succeeds, and browser checks confirmed one default-checked checkbox follows row reordering; checked and unchecked behavior plus French preview copy render as expected.

## Step 2.3 responsive width and checkbox styling

- Increased the centered responsive content maximum from 960px to 1200px while retaining the existing 92vw narrow-screen limit.
- Added a reusable `.brutal-checkbox` style with a square ink border, pink checked state and mark, and visible focus ring. Applied it to story-start and duplicate-confirmation controls; the story-start label now has a pale panel and offset ink shadow.
- Added the step to the plan, project roadmap, and style guide. `NEXT.md` remains on step 3.0.
- Problem description: clear about using more available width and applying the established neobrutalist design. Rating: 6/6.
- Ambiguity: no blocking ambiguity; 1200px was selected as a responsive maximum, with the existing 92vw behavior retained. Rating: 5.5/6.
- Markdown context: AGENTS.md, architecture, project roadmap, plan, style, technology, and next-step notes provided sufficient constraints. Rating: 6/6.
- Validation: 28 tests pass and the build succeeds. Browser checks measured 1200px content at desktop and 359px at a 390px viewport with no horizontal overflow; both checkbox controls retain their duplicate-confirmation workflow.

## Step 2.4 sparse sections and pages-per-day goal

- The user selected a strict 65% section-count threshold, allowed balanced page starts inside chapters when below it, chose nearest-integer conversion for pages/day, and kept fixed day count as the default.
- Added the fallback to shared division calculation. Valid real section starts remain preferred within 20% of the ideal day interval; otherwise the even page target is used, with page order and final coverage preserved.
- Added an alternate manual form mode for an integer pages-per-day goal (default 30). It derives day count from the inclusive `storyStartPage`–`totalPages` range and retains `Book.pagesPerDayGoal` for localized preview output.
- Updated `AGENTS.md`, `STYLE.md`, `ARCHITECTURE.md`, `PROJECT.md`, `PLAN.md`, and `NEXT.md` so future agents preserve the responsive/neobrutalist UI conventions and reuse the goal metadata and sparse-boundary behavior.
- Problem description: clear after the cutoff, fallback strategy, rounding, and default mode were confirmed. Rating: 6/6.
- Ambiguity: initially the threshold, within-chapter behavior, goal rounding, and default mode needed decisions; the user resolved each through the clarification form. Rating: 6/6.
- Markdown context: project instructions, architecture, style, plan, and next-step notes provided sufficient implementation boundaries. Rating: 6/6.
- Validation: 32 tests pass, build succeeds, and browser checks confirmed both input modes, a 30-page goal deriving 3 days for a 91-page story range, page-based starts, and localized goal summary.

## Step 3.0 EPUB parsing

- Implemented a browser-local ZIP/OPF parser with EPUB 3 navigation, EPUB 2 NCX, and spine-XHTML heading fallbacks. ZIP stored/deflate entries are CRC-checked and bounded; encrypted and ZIP64 archives return explicit errors.
- Parsed books use the shared models. EPUB sections retain `startPage: null` and spine-relative `epubOffset` data so section order is never presented as printed pagination.
- Added a bilingual EPUB upload/results view. Metadata and detected headings render locally; no-heading fallback opens manual entry in a new tab to keep the selected file in the current page.
- Problem description: the plan provided clear parsing priority, normalization, privacy, and fallback requirements. Rating: 6/6.
- Ambiguity: physical page numbers are unavailable in EPUB input; this is handled explicitly with null page values and preserved offsets. Rating: 6/6.
- Markdown context: architecture, technology, plan, style, and next-step notes provided sufficient constraints and clarified that editing/page mapping belong to step 4.0. Rating: 6/6.
- Validation: 39 tests pass, the static build succeeds, and real-browser checks parsed a deflated EPUB with native `DOMParser`, confirmed localized results, verified the no-heading manual fallback retains the selected file, and found no narrow-screen overflow.

## Step 3.1 EPUB print-page estimates and ignored sections

- Added cumulative spine character offsets, character-weighted day division, optional estimated print-page markers, shared 24-day/pages-per-day goals, and reversible ignore/restore controls. Ignored text is excluded from day weights while raw offsets retain its position for page estimates.
- Updated the plan, roadmap, architecture, UI guidance, style conventions, and next-step handoff. No dependencies or server-side EPUB handling were added.
- Browser verification caught and fixed two UI defects: section cards were not being appended as elements, and editing goal inputs did not recalculate the displayed plan. Confirmed estimated pages, character-only output, pages-per-day recalculation, ignore/restore and all-ignored feedback, French/English copy, and no mobile horizontal overflow.
- Problem description: clear and actionable, with concrete requirements for optional pagination, balancing behavior, and reversible ignored sections. Rating: 6/6.
- Ambiguity: none remained; prior clarification specified the 24-day default, page-goal availability, and ignored-section weighting. Rating: 6/6.
- Markdown context: reviewed `AGENTS.md`, `NEXT.md`, `TECHNOLOGIES.md`, `ARCHITECTURE.md`, `PROJECT.md`, and `STYLE.md`; these provided sufficient boundaries and UI guidance. Rating: 6/6.
- Validation: all 43 tests pass, the static build succeeds, and browser checks exercised the complete step 3.1 page flow with a local EPUB fixture.

## Step 4.0 shared preview integration

- Connected manual and EPUB planning to one preview route and day result shape. Added manual author metadata, editable/removable EPUB sections, reversible ignore/restore, optional exact per-section print-page overrides with interpolation for blank values, and same-tab draft recovery that never stores the uploaded `File`.
- When no usable EPUB sections remain, manual entry opens in the same tab with the parsed title and author prefilled. The new shared preview copy is bilingual; translation dictionaries were split by locale/domain to stay within the project file-size limit.
- Browser verification exposed and fixed two UI defects: parsing status text remained visible after successful parsing, and section page-override controls did not appear immediately when a print-page total was entered. Confirmed page mapping, preview/back/refresh preservation, all-section manual fallback, manual author summary, French copy, and no mobile overflow.
- Problem description: clear and actionable, with step 4.0 scope and the previous per-section exact-page decision available. Rating: 6/6.
- Ambiguity: none remained; blank exact-page fields explicitly retain the estimated value and physical-page overrides must be ordered. Rating: 6/6.
- Markdown context: `AGENTS.md`, `NEXT.md`, `PLAN.md`, `TECHNOLOGIES.md`, `ARCHITECTURE.md`, `PROJECT.md`, and `STYLE.md` provided sufficient architecture and UI constraints. Rating: 6/6.
- Validation: 46 tests pass, the static build succeeds, and browser checks exercised both shared-preview paths, EPUB edit/ignore/restore/remove, refresh/back, no-section fallback, French localization, and mobile overflow. `NEXT.md` now points to step 5.0.

## Step 4.1 reading-plan statistics

- Added inclusive per-day page counts and shared-preview statistics for average, median, maximum, and minimum. EPUB statistics reuse page estimates only when a total print-page count is known; otherwise the box is hidden and a localized explanation is shown.
- Median, maximum, and minimum expose all corresponding day numbers, including ties, through hover titles and keyboard-focusable accessible labels. Values use locale-aware formatting to one decimal place at most.
- Problem description: clear about the four metrics and day details; scope and behavior for EPUB without a print-page total were clarified before implementation. Rating: 5.5/6.
- Ambiguity: initially “last 3” and missing EPUB pagination were unclear; user selected median/max/min day tooltips and estimated ranges only when a print-page total exists. Rating: 6/6 after clarification.
- Markdown context: `AGENTS.md`, `NEXT.md`, `PLAN.md`, `TECHNOLOGIES.md`, `ARCHITECTURE.md`, `PROJECT.md`, and `STYLE.md` provided sufficient UI, localization, and static-app constraints. Rating: 6/6.
- Validation: 48 tests pass, the static build succeeds, and browser checks confirmed manual and estimated EPUB statistics, hidden/unavailable state without EPUB pagination, localized tooltips, and no mobile overflow. `NEXT.md` remains on step 5.0.

## Step 5.0 browser-local saved divisions

- Added automatic preview saving, versioned localStorage records with an opaque-ID cookie index, a bilingual saved-plans list, shared-preview details, duplication, and confirmed deletion. Browser storage failures warn and fall back to same-tab session storage or memory.
- Invalid individual records are removed; malformed collections are quarantined if possible, while unsupported versions are preserved. No uploaded EPUB bytes or book details are put in cookies.
- Problem description: the roadmap specified the main persistence and list requirements; automatic saving and deletion behavior needed clarification. Rating: 5.5/6.
- Ambiguity: resolved by confirming automatic saving, deletion confirmation, and localStorage with a privacy-preserving cookie index. Rating: 6/6.
- Markdown context: project and architecture documentation established the static, browser-local, bilingual constraints; the step's storage fallback needed careful interpretation. Rating: 5.5/6.
- Validation: 53 tests pass and the static build succeeds. Browser checks cover automatic manual/EPUB saving, refresh, list/open/duplicate/delete, localized copy, and narrow-screen layout.

## Unnumbered header navigation fix

- The shared header now applies the existing primary button style and `aria-current="page"` only to the current navigation page; other navigation links use the secondary style. Pages without a matching navigation link highlight none.
- Problem description: the screenshot and request clearly identified the incorrect active style. Rating: 6/6.
- Ambiguity: none for the three navigation pages; pages without a corresponding tab have no active tab. Rating: 6/6.
- Markdown context: the existing style and architecture guidance provided sufficient context. Rating: 6/6.
- Validation: seven targeted navigation/localization tests pass, the static build succeeds, and a browser check confirms EPUB uses the primary colors and `aria-current` while the other tabs remain secondary.

## Step 5.1 storage revisions

- Valid duplicate-ID plans are retained with collision-checked opaque IDs; repairs are persisted on read, and new saves and duplicates cannot replace an existing plan on an ID collision. Empty malformed JSON is quarantined rather than treated as an empty collection.
- Temporary session/memory snapshots stay separate from permanent storage after recovery, with localized warnings; memory is isolated per store. Unsupported schema versions and unquarantinable malformed data remain untouched.
- Problem description: the roadmap specified the edge cases and privacy boundaries clearly. Rating: 5.5/6.
- Ambiguity: duplicate-ID and storage-recovery policies required clarification and were confirmed by the user. Rating: 6/6.
- Markdown context: project guidance and prior handoff supplied sufficient storage, localization, and architecture context. Rating: 6/6.
- Validation: 65 tests pass and the build succeeds. An isolated in-memory check of the built preview verified autosave identity and temporary-warning propagation; browser UI verification was unavailable because the browser could not access the local server or create an isolated context.

## Step 6.0 whole-chapter equitable division

- Replaced the earlier sparse split policy with global least-squares grouping over manual pages or non-ignored EPUB characters. Short consecutive sections can share a day; a single long section can span days without invented internal breaks. The shared day shape retains a record per day and identifies grouped ranges explicitly.
- Both reading-plan views render multi-day groups as one taller localized row. Page statistics distribute a multi-day chapter's pages evenly as an explicitly labeled estimate. Invalid goals exceeding available pages/characters are rejected; legacy saved plans remain stored.
- Problem description: the roadmap specified global balancing, but conflicted with the previous sparse split policy. Rating: 5/6.
- Ambiguity: the user clarified chapter grouping, multi-day presentation, rejection limits, EPUB scope, and estimated statistics. Rating: 6/6.
- Markdown context: architecture and handoff guidance documented prior behavior but needed updates for the changed policy and future exports. Rating: 5/6.
- Validation: 74 tests pass, the static build succeeds, and 2,400 seeded cases match an exhaustive optimizer. A 2,000-section fixture verifies coverage and practical execution. Browser UI verification was unavailable because the newly opened browser page handle disappeared; focused DOM tests verify the grouped rows and localization.

## Step 6.1 calculation revisions

- Fixed EPUB section titles disappearing when visible headings share a readable offset. Their titles now remain in reading order at one calculation boundary; ignored headings remain excluded, and both single- and multi-day groups retain the titles.
- Problem description: the roadmap defined a bounded calculation-revision step but did not report a specific defect. Rating: 5/6.
- Ambiguity: none for the reproduced lost-title defect; existing grouping and ignore behavior remain unchanged. Rating: 6/6.
- Markdown context: the plan and architecture described the calculation contract and next-step handoff sufficiently. Rating: 6/6.
- Validation: the new regression failed before the fix and passes afterward; all 75 tests pass and the static build succeeds.

## Step 7.0 preview and printing

- Added grouped-day details, editable day-count drafts, explicit saving with conflict detection, and stale-data recovery links. Existing pages-per-day metadata is preserved.
- Added plain-text browser printing for A5, A6, and 90%/100% book-size cards on portrait A4, with automatic rotation, overflow detection, and one card per multi-day group. Artwork and dedicated PDF generation remain future steps.
- Problem description: the roadmap specified the preview but left print and save behavior open; the supervisor supplied the missing choices. Rating: 5/6.
- Ambiguity: save persistence, dialog behavior, group cards, print sizing, and stale-data handling were clarified before implementation. Rating: 6/6.
- Markdown context: prior grouping and storage details were sufficient; the roadmap and handoff now record the new choices. Rating: 5.5/6.
- Validation: all 81 tests pass and the static build succeeds. Browser checks covered editing, saving, conflict detection, keyboard dialog behavior, localization, responsive layout, and print-media A4 tiling. The browser protocol could not generate a PDF for inspection; physical printer clipping also remains device-dependent.

## Step 7.1 divider artwork

- Added a build-time PNG gallery manifest and a browser-local selector with validated custom PNG upload, cover/crop preview, and adjustable background transparency. Missing gallery assets and the unfinished overlay are explained; plain-text printing is unchanged.
- Selection is temporary until step 7.3. Invalid uploads keep the previous valid selection, as clarified by the supervisor.
- Problem description: the roadmap specified the feature and deferred persistence and overlay composition. Rating: 5.5/6.
- Ambiguity: handling invalid uploads was clarified before implementation. Rating: 6/6.
- Markdown context: the plan and handoff clearly described asset locations and the static/browser boundary. Rating: 6/6.
- Validation: all 85 tests pass and the static build succeeds. Browser checks covered upload, mocked gallery selection, localization, and narrow-screen layout. The gallery-error path is covered by an automated test; the browser connection timed out during its final check, so temporary test storage could not be cleaned.

## Step 7.2 design page, overlay, and day number

- Added `design.html` (opened from the preview): card size and print controls (moved from the preview), several selectable artworks that cycle across cards in selection order, background-only transparency, and a one-card-at-a-time composed preview (cover-cropped background at the card ratio, centered overlay, live day/range text). `overlay.png` is copied by the build; absent or undecodable overlays replace the card with a localized unavailable message. The preview loader was extracted into `plan-source.js` and shared.
- The supervisor's answers changed the scope (separate page, multiple artworks, moved print controls, A6/A5/book ratio); the plan, handoff, and architecture notes were updated, including step 7.3's persistence of an ordered list.
- Problem description: PLAN.md described a single-image preview and did not anticipate the new page, multi-image cycling, or card ratios. Rating: 4/6.
- Ambiguity: preview location, circle position, card shape, and day assignment were clarified in two rounds. Rating: 5/6 (the overlay size, 60% of the card, and text color were my own styling choices, undocumented before).
- Markdown context: file and asset locations were clear, but the plan and handoff needed the new page flow added. Rating: 5/6.
- Validation: all 91 tests pass and the static build succeeds, with a warning that `overlay.png` is absent. Served pages and the import graph were checked over HTTP. No visual or interactive browser verification of the design page was possible because the browser connection timed out repeatedly, and the real overlay/gallery assets were never supplied, so the composition has not been seen. Three stray temporary files were also written outside the project by mistake during this step and removed immediately (`/tmp/preview_new.js`, `/tmp/unused-placeholder.ejs`, `/tmp/should-not-exist.js`).

## Step 7.3 artwork persistence

- Added optional versioned design metadata to saved plans and stores custom PNG `Blob`s in IndexedDB by plan/image ID. Design restoration, explicit saving, replacement cleanup, independent duplicate image references, and deletion cleanup now share the persisted record lifecycle. Legacy records without design metadata remain valid.
- Kept image bytes out of localStorage and cookies. Duplicates with custom art are first saved without design metadata, then receive cloned metadata only after the IndexedDB copy succeeds, avoiding a persisted broken reference on clone failure.
- Connected the supplied project-root `artworks/` and `overlay.png` to the static build without moving the originals; verified all 14 gallery PNGs and the overlay match their source bytes.
- Problem description: PLAN.md precisely specified ordered selections, transparency, custom blobs, duplication/deletion, and legacy behavior. Rating: 6/6.
- Ambiguity: none that affected scope; persistent design saving is explicit and image failures must not claim success. Rating: 6/6.
- Markdown context: sufficient, though several older asset-path and temporary-persistence notes needed reconciliation. Rating: 5.5/6.
- Validation: all 94 tests pass, changed JavaScript passes syntax checks, and `npm run build` succeeds. Browser visual verification could not run because the integrated browser connection timed out; source and generated assets were verified directly.

## Step 7.4 overlay color and gallery names

- Replaced the preview overlay asset with the supplied SVG and use its alpha as a tintable mask. The overlay and live day text share color and transparency and have black shadows; the artwork stays opaque.
- Automatic mode samples the centered, cover-cropped background area and picks the largest mean RGB distance from a palette of black, white and RGB primary/secondary colors; transparent pixels are blended with the plain-card color. Each background is analyzed independently. A manually chosen color applies to all cards until reset, and analysis failures are visible.
- Saved design metadata is now version 2 with a nullable color override. Version 1 designs retain artwork but reset transparency to zero and default to automatic color. Gallery labels are localized in French and English while preserving preset filenames and custom upload names.
- Updated the plan, architecture, project roadmap, technology list, and handoff to carry the composition rules into EPUB/PDF work.
- Problem description: the desired fixes were clear and the supplied SVG and gallery filenames were available. Rating: 5.5/6.
- Ambiguity: the supervisor clarified automatic/manual color scope, overlay and number transparency, legacy transparency migration, and a broader color palette. Rating: 6/6.
- Markdown context: prior design and persistence notes supplied the needed context, though they required updates for the changed composition. Rating: 5.5/6.
- Validation: 100 tests pass, the static build succeeds, and the built SVG matches the supplied asset; all 14 gallery entries remain present. The integrated browser connection timed out, so actual visual rendering and narrow-screen layout could not be verified in a browser.

## Step 7.5 artwork-derived automatic color

- Replaced the fixed saturated-color candidates with black, white, and up to eight dominant colors sampled from the whole artwork. RGB bins are alpha-weighted and small accents below 10% of the leading bin are excluded. The candidate still maximizes RGB distance from the centered overlay area's mean; manual override, reset, and saved design settings are unchanged.
- Problem description: the blue-image example clearly identified the undesirable unrelated colors. Rating: 5.5/6.
- Ambiguity: the supervisor clarified that the palette should use dominant colors from the whole artwork; the sampling and bin thresholds are implementation choices. Rating: 6/6.
- Markdown context: the preceding design and storage notes identified the calculation and downstream EPUB/PDF reuse requirements. Rating: 6/6.
- Validation: all 101 tests pass and the static build succeeds. Tests cover a blue background without unrelated saturated colors, dominant colors that win, small accents, transparency, whole-artwork sampling, and manual override. Browser verification was not available: the previously shared page was no longer present and its local server was offline.

## Step 8.0 EPUB separator foundation (incomplete)

- Added and tested a boundary mapper from calculated EPUB day groups to original spine paths and fragments. It keeps shared multi-day groups together, chooses visible headings at shared offsets, handles a synthetic first boundary, and rejects invalid or unordered data.
- The supervisor chose inline cards at chapter boundaries in shared XHTML files, with part-level table-of-contents entries; a local original EPUB copy for saved divisions; requiring save before EPUB editing; and independent copies for duplicates. Source retention, EPUB rewriting, TOC changes, and export have not been implemented.
- `PLAN.md` retains step 8.0 as the current step, and `NEXT.md` details the remaining work, storage lifecycle, validation risks, and acceptance checks. The complete feature needs further work before users can generate an EPUB.
- Problem description: the roadmap specified the output but not shared-file chapter placement or source retention. Rating: 5/6.
- Ambiguity: placement, part-level navigation, source retention, unsaved plans, and duplicate ownership were clarified with the supervisor. Rating: 6/6.
- Markdown context: useful for EPUB parsing and privacy, but older source-retention and separate-spine assumptions needed revision. Rating: 5/6.
- Validation: all 105 tests pass and the static build succeeds. No EPUB generation or reader compatibility has been verified because that functionality is not implemented.

## Step 8.0 ZIP rewrite foundation (incomplete)

- Added a browser-local EPUB ZIP rewrite primitive. It preserves untouched compressed resource bytes, produces a first uncompressed mimetype entry, and rejects unsupported ZIP features, unsafe archive changes, and signed or encrypted EPUBs. Added localized signed-archive errors.
- The writer regenerates ZIP headers and does not retain ZIP extra fields, comments, timestamps or empty directories; it validates the mimetype CRC but not untouched resources' CRCs. These limits need review before integration.
- Source retention and its lifecycle, actual separator composition/insertion, navigation changes, and an in-memory generated book remain unimplemented; download remains deferred as agreed. `PLAN.md` stays at step 8.0 and `NEXT.md` records the remaining work.
- Problem description: the generation-first priority was clear, but the complete editor spans multiple coupled pieces. Rating: 5.5/6.
- Ambiguity: earlier supervisor decisions clarify placement, ownership and download scope; ZIP metadata preservation still requires careful compatibility analysis. Rating: 5.5/6.
- Markdown context: the plan and handoff identify the required privacy and compatibility constraints. Rating: 6/6.
- Validation: all 109 tests pass and the static build succeeds. A real-browser stored/deflate round trip and `unzip -t` pass. A full generated EPUB and an EPUB reader/validator cannot yet be tested.

## Step 8.0 source retention (incomplete)

- Added persistent browser-local EPUB sources keyed by saved-division ID, before preview navigation. Duplication clones the source independently; persistent deletion cleans its source, while temporary deletion leaves persistent files untouched. IndexedDB access is shared with artwork storage.
- The supervisor chose to block and allow retry when persistent source storage fails. Restored drafts lack their original file and require re-analysis, which resets draft edits. Missing sources on older saved plans still need a safe recovery path; export cleanup, EPUB editing, and generation remain unimplemented.
- Problem description: the overall generation goal is clear but spans several interdependent components. Rating: 5.5/6.
- Ambiguity: the storage-failure behavior was clarified; safe recovery for older plans still needs an editing-stage design. Rating: 5.5/6.
- Markdown context: the continuation notes identified the source lifecycle and temporary-storage risks. Rating: 6/6.
- Validation: all 117 tests and the build pass. Real-browser checks covered quota failure/retry, source persistence, duplicate/delete independence, draft re-import messaging, and narrow-screen width. No generated EPUB has been validated because editing is not implemented.

## Step 8.0 EPUB generation

- Implemented local source validation, inline separator placement, packaged artwork and overlays, EPUB 3 navigation and NCX grouping, and a design-page in-memory generation control. EPUB 2 cards use external SVG objects and fallback text; EPUB 3 uses inline SVG. Download and successful-export cleanup remain step 9.
- Browser fixtures cover generated EPUB reparsing, shared-file placement, nested navigation, synthetic boundaries, source mismatch, missing anchors, multi-day groups, and EPUB 2-only input. A 20 MiB untouched resource was processed while a timer ran. The saved-plan UI retained the original, invalidated output on design changes, reported a missing source, and fit a 320px viewport.
- Limitations: no external EPUB validator or reader was available; SVG/CSS and navigation support varies. ZIP extra fields, timestamps, comments and empty directories are not preserved, and untouched resources' CRCs are not checked.
- Problem description: the plan described the feature and acceptance checks. Rating: 5.5/6.
- Ambiguity: earlier supervisor decisions resolved placement and source lifecycle; reader compatibility cannot be guaranteed. Rating: 5.5/6.
- Markdown context: the plan and handoff provided implementation and privacy constraints. Rating: 6/6.
- Validation: 120 Node tests and the build pass; browser generation fixtures and the actual saved-plan flow pass.

## Step 8.1 EPUB compatibility revisions

- Generated package, XHTML, and NCX IDs now avoid both `id` and `xml:id` across the entire document. NCX ordering preserves original relationships for page and auxiliary navigation targets, including repeated destinations; declared depth is updated. Auxiliary targets with missing or invalid ordering are rejected rather than corrupted.
- The original browser fixture and focused regressions cover package and XML ID collisions, escaped labels, repeated NCX destinations, auxiliary targets, declared depth, and invalid ordering. External reader/validator compatibility remains unverified.
- Problem description: the revision scope identified the relevant compatibility defect classes. Rating: 5.5/6.
- Ambiguity: no specific defects were reported, so the existing editor and fixtures were reviewed for concrete failures. Rating: 5.5/6.
- Markdown context: the plan and handoff documented the existing pipeline and limits. Rating: 6/6.
- Validation: 120 Node tests, the static build, and the original plus new real-browser generation fixtures pass.

## Step 9.0 EPUB download

- Added cancellable local EPUB preparation, a sanitized title/day-count download filename, and confirmation-based source cleanup. The supervisor chose explicit confirmation after the user verifies the download, and cancellation of both preparation and confirmation. Cleanup errors retain retry controls; duplicates remain independent.
- The browser cannot verify that a download was saved; the interface says so and warns that confirming source deletion prevents regeneration without a new plan. A real download was saved to a project-local test directory, passed `unzip -t`, and was removed after testing.
- Problem description: the plan covered the feature and acceptance checks. Rating: 5.5/6.
- Ambiguity: download success and cancellation behavior required clarification; both were resolved with the supervisor. Rating: 6/6.
- Markdown context: the handoff correctly identified the browser download and source-lifecycle limitations. Rating: 6/6.
- Validation: 123 Node tests, the static build, generation and download browser fixtures, mobile-width checks, and ZIP verification pass. External EPUB reader/validator compatibility remains unverified.

## Step 9.1 ZIP flag compatibility

- The reported EPUB used general-purpose flags `0x816` on every entry; bit 4 caused the rewriter to reject it independently of browser. The original archive's CRC checks passed. The writer now preserves this flag for stored/deflated entries, retaining rejection of other unsupported flags.
- Problem description: the error and stack trace identified the failing ZIP rewrite path. Rating: 6/6.
- Ambiguity: the original browser-specific report was clarified by the shared EPUB and the cross-browser reproduction. Rating: 6/6.
- Markdown context: the ZIP rewriter limits and privacy requirements were documented. Rating: 6/6.
- Validation: 124 Node tests and the build pass; a Chromium browser generated an edited EPUB with 24 groups from the supplied file. Firefox itself was not automated, so its end-to-end verification remains outstanding.

## Bonus: saved plans and compact preview

- Removed plan duplication and its unused cloning helpers without changing existing records. At widths up to 700px, manual rows show the starting page and EPUB rows show the first and last section titles; full details remain in the dialog and desktop rows.
- Problem description: the requested actions and mobile content were clear. Rating: 6/6.
- Ambiguity: existing saved copies and grouped-day labels were clarified before implementation. Rating: 6/6.
- Markdown context: the architecture and handoff described storage cleanup and grouped preview behavior. Rating: 6/6.
- Validation: 123 Node tests, the static build, and EPUB download/generation browser regressions pass. Chromium checks at 320px and desktop widths covered manual and EPUB summaries, details, localization, no overflow, and independent plan deletion. Firefox/Safari were not tested.

## Responsive spacing audit

- Separated adjacent navigation actions, EPUB section controls and messages, preview statuses, and gallery captions. Long text wraps within cards; button spacing accommodates offset shadows. Added a browser geometry regression helper.
- Problem description: the desired spacing and cross-page audit were clear. Rating: 5.5/6.
- Ambiguity: no exact spacing was specified; existing design-system gaps were reused. Rating: 5.5/6.
- Markdown context: the responsive and neobrutalist guidelines identified the intended styling constraints. Rating: 6/6.
- Validation: the static build and 123 Node tests pass. Chromium checks covered French and English, 320–1440px widths, manual and EPUB workflows, errors, dialogs, previews, design and download confirmation. Other browsers were not tested.

## Step 10.0 groundwork (incomplete)

- Added tested custom-size and fixed-grid calculations to the existing A4 layout helper without changing the existing print interface. The supervisor requested artwork-only cards and approved a browser-local PDF library; these requirements still need implementation.
- Problem description: the roadmap specified dimensions, rendering, and resolution requirements. Rating: 5.5/6.
- Ambiguity: card text, PDF approach, and grid sizing were clarified with the supervisor. Rating: 6/6.
- Markdown context: the existing print limitations and preview composition were documented. Rating: 6/6.
- Validation: eight targeted layout, preview, and print tests pass. The PDF, controls, DPI warnings, and real-output validation remain outstanding.

## Step 10.0 continued (incomplete)

- Added custom sizing, fixed-grid controls, local pdf-lib generation, original-resolution PNG embedding, 200-DPI overlay rasterization, grouped cards, and below-300-DPI warnings. A separate viewer replaces an embedded preview after Chromium repeatedly crashed while displaying the PDF.
- Problem description: the handoff stated the required continuation and remaining checks. Rating: 6/6.
- Ambiguity: earlier supervisor decisions resolved the card contents and grid behavior. Rating: 6/6.
- Markdown context: the handoff documented the existing layout and composition. Rating: 6/6.
- Validation: 125 Node tests and the build pass. Browser fixtures checked PDF geometry, pagination, rotation, clipping, source artwork resolution, DPI, custom controls, and a 24-card blank-background file. PDF viewer rendering and printing remain unverified after the embedded-viewer crashes; step 10.0 remains open.

## Step 10.0 output verification (incomplete)

- Native macOS rendering of generated PDF first pages showed the rotated A5, A6 artwork grid, grouped day numbers, and custom 90 x 90 mm grid. The integrated browser still crashed when navigating directly to the generated PDF, so an ordinary browser viewer and actual printing require supervisor verification.
- Problem description: the handoff clearly identified the remaining checks. Rating: 6/6.
- Ambiguity: existing supervisor decisions specify the card content and grid behavior; printer and viewer compatibility require real-world testing. Rating: 6/6.
- Markdown context: the handoff and plan documented the incomplete verification and constraints. Rating: 6/6.
- Validation: 125 Node tests and the existing PDF browser fixture pass. First pages were independently rendered, but the additional pages were not visually inspected and printing remains unverified.

## Step 10.0 completion

- The supervisor confirmed the PDF viewer opened and looked correct and printing at 100% was correct. The browser and printer were not specified; integrated Chromium still crashes on the PDF viewer.
- Problem description: the handoff clearly identified the remaining checks. Rating: 6/6.
- Ambiguity: the supervisor's confirmation resolved the viewer and print verification blocker. Rating: 6/6.
- Markdown context: the plan and handoff documented the scope and limitations. Rating: 6/6.
- Validation: 125 Node tests and the PDF browser fixture pass; representative PDF first pages were rendered natively and the supervisor confirmed viewing and printing.

## Step 11.0 PDF download

- Added a primary PDF download and separate print-viewer link sharing one Blob URL, with EPUB-compatible safe naming, progress and honest download-request status. Both links are invalidated on design or layout changes and regeneration; failures preserve settings and back-forward cache restores keep valid links.
- Problem description: the plan described the download, print, invalidation, and failure requirements. Rating: 6/6.
- Ambiguity: none blocking; the existing PDF viewer and EPUB filename conventions supplied the implementation pattern. Rating: 6/6.
- Markdown context: the plan, handoff, architecture, and UI guidelines provided sufficient context. Rating: 6/6.
- Validation: 126 Node tests and the build pass. Browser checks parsed a multipage downloadable Blob and covered regeneration, stale URL revocation, in-flight changes, failure and retry, French/English UI, and 320px layout. A download was requested, but saving it was not independently confirmed; the integrated PDF viewer remains unverified as noted in step 10.0.

## Card shadows and button typography

- Updated preview, PDF, and EPUB shadows using a shared hue/saturation-preserving contrasting-lightness rule. Reduced offset and increased blur proportionally; standardized button, button-link, gallery, preview-row, and file-picker text at 1rem while retaining compact padding.
- Problem description: the desired shadow behavior and consistent button sizing were clear. Rating: 5.5/6.
- Ambiguity: midtone contrast and exact shadow softness needed clarification; the supervisor approved the chosen ranges and dimensions. Rating: 6/6.
- Markdown context: architecture, style, and handoff documented the existing rendering and UI patterns. Rating: 6/6.
- Validation: 128 Node tests and the build pass. Browser checks covered preview colors, PDF shadow pixels, generated EPUB shadows, and button sizing/spacing at 320–1440px across pages and populated manual/EPUB views. EPUB-reader effects remain reader-dependent.

## Step 12.0 release review

- Rebuilt and served the generated static app; removed the disconnected legacy plain-text printing code and stylesheet. README now documents clean install/build/test/serve, client-side data handling, browser capabilities, unsupported EPUB cases, estimates, download limitations, and the `/repo/` Pages restriction.
- Problem description: the roadmap enumerated the workflows and release checks. Rating: 6/6.
- Ambiguity: none blocking; scope was a final audit, with no request to expand hosting features. Rating: 6/6.
- Markdown context: the architecture and handoff documented the static boundary and remaining browser limitations. Rating: 6/6.
- Validation: re-ran `npm test` (127 passed, 0 failed) and `npm run build` (success). `npm run serve` returned all pages/assets and rejected POST. Browser checks passed EPUB 3/2 generation and downloads, malformed EPUB feedback, manual preview and PDF export, custom image persistence across reload, no external requests during EPUB processing, and small/medium/large viewport button and spacing checks. In-browser EPUB generation and reparsing passed for 2.7 KiB, 1 MiB, and 20 MiB fixtures; the untouched resource in medium/large fixtures retained its checksum and compressed size. Storage fallback, invalid PDF dimensions, missing overlay behavior and large chapter workloads are covered by unit tests. No external EPUB validator or comprehensive Firefox/Safari matrix was available.

## Step 12.0 verification follow-up

- The small/medium/large EPUB fixture requirement is now directly verified in the browser, including preservation of untouched resource metadata/content checksums in the larger cases. The release step was already marked complete; no feature or code change was necessary.
- Problem description: clear and bounded to final acceptance review. Rating: 6/6.
- Ambiguity: none; the roadmap states the required fixture sizes/categories and generation outcomes. Rating: 6/6.
- Markdown context: PLAN.md, NEXT.md, and the static-app/privacy guidance provided sufficient context. Rating: 6/6.

## Step 13.0 deployment guide

- Added `deploy.md` for GitHub Pages Actions and Linux MiniServer deployment. The MiniServer instructions separate IPv4 router forwarding from globally routed IPv6/firewall access, include Nginx and systemd/Node options, and keep the Node port private.
- Problem description: the roadmap clearly specified deployment targets; the user added the explicit IPv4/IPv6 networking requirement. Rating: 6/6.
- Ambiguity: “GitHub release” could mean Pages or a downloadable GitHub Release; clarified with the supervisor, who selected GitHub Pages via Actions. Rating: 6/6.
- Markdown context: `AGENTS.md`, `NEXT.md`, `PLAN.md`, `TECHNOLOGIES.md`, `ARCHITECTURE.md`, `PROJECT.md`, `STYLE.md`, and the repository's build/serve files provided enough context to keep deployment static and accurate. Rating: 6/6.
- Validation: reviewed the workflow against current GitHub Pages documentation and deployment commands/configuration against the repository and Nginx/systemd guidance. Documentation-only change; no application tests were needed.
