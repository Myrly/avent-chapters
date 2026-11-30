import { EpubParseError } from "./domain/services/epub/errors.js";
import { generateSavedEpub } from "./epub-generate.js";
import { initializeEpubDownload } from "./epub-download-control.js";

export function initializeEpubGeneration({ payload, days, design, ratio, text }) {
  const section = document.querySelector("[data-epub-generation]");
  const button = section.querySelector("[data-epub-generate]");
  const cancel = section.querySelector("[data-epub-cancel]");
  const status = section.querySelector("[data-epub-generation-status]");
  let revision = 0;
  let cancelled = false;
  section.hidden = payload.book.source !== "epub";

  function show(key) {
    status.dataset.i18n = key;
    status.textContent = text()[key];
    status.hidden = false;
  }
  function invalidate() {
    revision += 1;
    download.invalidate();
    if (!button.disabled) status.hidden = true;
  }
  const download = initializeEpubDownload(section, payload, show);
  cancel.addEventListener("click", () => {
    cancelled = true;
    revision += 1;
    cancel.hidden = true;
    show("design.epub_cancelled");
  });
  button.addEventListener("click", async () => {
    download.invalidate();
    const started = revision;
    cancelled = false;
    button.disabled = true;
    cancel.hidden = false;
    show("design.epub_generating");
    try {
      const blob = await generateSavedEpub({ payload, days, design, ratio: ratio(), text: text() });
      if (cancelled) return;
      if (revision !== started) show("design.epub_changed");
      else {
        download.setBlob(blob);
        show("design.epub_ready");
      }
    } catch (error) {
      console.error("Unable to generate the edited EPUB:", error);
      if (!cancelled) {
        const key = error instanceof EpubParseError ? `epub.error.${error.code}` : "";
        show(text()[key] ? key : "design.epub_failed");
      }
    } finally {
      button.disabled = false;
      cancel.hidden = true;
    }
  });
  document.querySelector("[data-language-selector]")?.addEventListener("change", () => {
    invalidate();
  });
  return { invalidate };
}
