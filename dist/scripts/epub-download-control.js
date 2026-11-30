import { createEpubSourceStore } from "./domain/services/storage/epub-source-store.js";
import { savedStore } from "./saved-storage.js";
import { epubDownloadName } from "./epub-download-name.js";

export function initializeEpubDownload(section, payload, show) {
  const link = section.querySelector("[data-epub-download]");
  const confirmation = section.querySelector("[data-epub-download-confirmation]");
  const confirm = section.querySelector("[data-epub-download-confirm]");
  const keep = section.querySelector("[data-epub-download-keep]");
  let url = null;
  let removed = false;

  function invalidate() {
    confirmation.hidden = true;
    link.hidden = true;
    link.removeAttribute("href");
    if (url) URL.revokeObjectURL(url);
    url = null;
  }
  function setBlob(blob) {
    const name = epubDownloadName(payload.book.title, payload.book.dayCount);
    url = URL.createObjectURL(blob);
    link.href = url;
    link.download = name;
    link.hidden = false;
  }
  link.addEventListener("click", () => {
    show("design.epub_download_started");
    confirmation.hidden = removed;
  });
  keep.addEventListener("click", () => {
    confirmation.hidden = true;
    show("design.epub_source_kept");
  });
  confirm.addEventListener("click", async () => {
    confirm.disabled = true;
    keep.disabled = true;
    try {
      const saved = savedStore.read();
      const record = saved.records.find((item) => item.id === payload.savedId);
      if (saved.blocked || saved.mode !== "local" || !record ||
          JSON.stringify(record.book) !== JSON.stringify(payload.book)) {
        throw new Error("The saved plan changed or is no longer available.");
      }
      await createEpubSourceStore().remove(payload.savedId);
      removed = true;
      confirmation.hidden = true;
      show("design.epub_source_removed");
    } catch (error) {
      console.error("Unable to remove the retained EPUB source:", error);
      show("design.epub_cleanup_failed");
    } finally {
      confirm.disabled = false;
      keep.disabled = false;
    }
  });
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) invalidate();
  });
  return { invalidate, setBlob };
}
