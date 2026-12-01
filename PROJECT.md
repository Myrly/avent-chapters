This file contains a description of the project for context, as well as a map of the steps that will occur in order to achieve the project.

## Project explanation 
This project aims to let anyone divide any book into however many days they wish (default 24), to help them have a daily routine, or christmas advent calendar. The calculation is done using an epub file's headings, or manually inputted chapter starts. In manual mode, the last page of the story is required; EPUB mode can estimate reading positions by text length and optionally map them to an entered print-edition page count. The app then outputs on which page to start every day, aka on which page to put some marker if you wish to replicate advent novels at best. The app also outputs a new epub file with the dividers added. 

## Project roadmap
01. Set up technos, quite short in this project. Including the icon to use in browser's tab. ('./icon.png', move, rename, then remove this paranthesis, if needed)
01.5. Serve the generated static site over HTTP with Node.js built-in `node:http`, without introducing a dynamic application backend.
01.6. Localize the interface in French and English, default to French, and persist the selected language in a one-year cookie.
02. Implement the manual book and chapter entry form with title, edition, last story page, day count, keyboard-friendly section rows, validation, and a division preview.
02.2. Let manual users select whether the story begins on the first populated chapter page, and calculate the division from that page when selected.
02.3. Widen the responsive page layout and style all checkboxes consistently with the site's neobrutalist visual system.
02.4. Allow an approximate pages-per-day goal instead of a fixed day count. Step 6 supersedes the earlier sparse-section page-splitting behavior.
03. Parse EPUB metadata and normalize its navigation and section structure to the shared book/section model.
03.1. Let EPUB users provide an optional print-page total, balance days by readable characters when absent, and ignore/restore detected sections without losing their physical positions.
04. Integrate EPUB and manual workflows into the shared preview; allow users to edit, ignore/restore, or remove parsed sections, optionally correct each section's printed start page, and preserve same-tab EPUB draft progress without storing the uploaded file.
04.1. Show average, median, maximum, and minimum pages per day in the shared preview; reveal corresponding median/max/min days on hover/focus and require EPUB print-page total for page statistics.
05. Automatically save reading plans locally, list and reopen them, and offer confirmed deletion. Full records stay in localStorage; a small cookie holds only opaque IDs.
05.1. Preserve duplicate-ID plans, isolate temporary fallback copies from permanent storage, and test corrupt data, unsupported versions, blocked storage, quotas, and cookie failures.
06. Balance whole chapters by page/character workload, grouping short chapters into a day and long chapters across days without internal dividers; estimate daily statistics for multi-day chapters.
06.1. Preserve all visible EPUB heading titles that share a calculation boundary.
07. Display grouped separators and accessible target details; regenerate day counts as unsaved drafts and explicitly save updates. Print plain-text A5, A6, or book-sized cards via the browser on A4 sheets (controls now on the design page).
07.1. Let users choose a built-in PNG design from `artworks/*.png` or upload a custom PNG, preview it with cover/crop, and set its transparency (0% by default). Step 07.3 persists the design with saved plans; the existing plain-text print output still excludes artwork.
07.2. Add a separate design page (opened from the preview) with card size, several selectable artworks cycling across cards, and a one-card-at-a-time preview that centers the supplied overlay above the design with the day number (or range) as text at its center.
07.3. Persist design settings with saved divisions and custom PNG blobs in browser-local IndexedDB; deletion cleans up the selected plan's artwork.
07.4. Recolor the SVG overlay and day number together, using per-background automatic contrast or a global manual override; apply overlay/number transparency and contrasting shadows, and localize gallery names.
07.5. Limit automatic overlay colors to black, white, and dominant colors sampled from the whole artwork.
08. Implement EPUB editing that adds a designed numbered day separator using the selected PNG background, fixed overlay, and dynamic day number.
09. Download the locally generated EPUB with a safe filename; remove the retained original only after the user confirms the download was saved or deletes the plan.
Bonus. Remove plan duplication while retaining existing copies; simplify preview rows on small screens without reducing details in the dialog.
10. Build on browser print sizing to generate a dedicated PDF with custom size or an A4 grid. Reuse the selected background, transparency, overlay, and dynamic day number.
11. Button to Download the pdf
12. Completed: end-to-end static build and release review; primary flows, tests, privacy boundaries, and limitations reviewed.
13. Completed: `deploy.md` documents GitHub Pages through Actions and Linux MiniServer deployment with Nginx or the existing systemd-managed Node static server. MiniServer setup covers IPv4 router port-forwarding and direct IPv6 routing; Pages supports root-path sites only, not repository project paths under `/repo/`.
