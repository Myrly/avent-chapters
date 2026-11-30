import { browserEpubFixture } from "../helpers/browser-epub-fixture.js";
import { parseEpubFile } from "/scripts/domain/services/epub/parse.js";
import { createEpubSourceStore } from "/scripts/domain/services/storage/epub-source-store.js";
import { createSavedRecord, savedStore } from "/scripts/saved-storage.js";
import { initializeEpubDownload } from "/scripts/epub-download-control.js";

export async function runEpubDownloadTests() {
  const file = browserEpubFixture();
  const book = (await parseEpubFile(file)).book;
  book.dayCount = 2;
  const record = createSavedRecord(book);
  const copyId = `${record.id}-copy`;
  const sourceStore = createEpubSourceStore();
  const section = document.createElement("section");
  section.hidden = true;
  section.innerHTML = `<a data-epub-download hidden>Download</a>
    <div data-epub-download-confirmation hidden>
      <button data-epub-download-confirm>Confirm</button><button data-epub-download-keep>Keep</button>
    </div>`;
  document.body.appendChild(section);
  let message = "";
  const download = initializeEpubDownload(section, { savedId: record.id, book }, (key) => { message = key; });
  const link = section.querySelector("[data-epub-download]");
  const confirm = section.querySelector("[data-epub-download-confirm]");
  const panel = section.querySelector("[data-epub-download-confirmation]");
  let savedId = null;
  let sourceAdded = false;
  let copyAdded = false;
  link.addEventListener("click", (event) => event.preventDefault());
  try {
    const saved = savedStore.saveNew(record);
    savedId = saved.savedId;
    check(saved.mode === "local" && saved.savedId === record.id, "test plan saved");
    await sourceStore.add(record.id, file);
    sourceAdded = true;
    await sourceStore.add(copyId, file);
    copyAdded = true;
    download.setBlob(file);
    check(link.download === "livrent-Fixture-2d.epub", "download filename");
    check((await fetch(link.href)).ok, "generated blob URL");
    link.click();
    check(!panel.hidden && message === "design.epub_download_started", "confirmation after request");
    section.querySelector("[data-epub-download-keep]").click();
    check(panel.hidden && await sourceStore.get(record.id), "declined confirmation retains source");
    link.click();
    savedStore.save({ ...record, book: { ...book, title: "Changed" } });
    confirm.click();
    await waitForCleanup(confirm);
    check(message === "design.epub_cleanup_failed" && await sourceStore.get(record.id),
      "changed plan retains source and permits retry");
    savedStore.save(record);
    confirm.click();
    await waitForCleanup(confirm);
    check(message === "design.epub_source_removed" && !await sourceStore.get(record.id), "confirmed removal");
    check(await sourceStore.get(copyId), "independent copy retained");
    const url = link.href;
    download.invalidate();
    check(link.hidden && !link.hasAttribute("href"), "invalidation hides download");
    await fetch(url).then(() => { throw new Error("Blob URL was not revoked"); }, () => {});
    return "EPUB download confirmation, retry, cleanup, and invalidation passed";
  } finally {
    download.invalidate();
    if (sourceAdded) await sourceStore.remove(record.id);
    if (copyAdded) await sourceStore.remove(copyId);
    if (savedId) savedStore.remove(savedId);
    section.remove();
  }
}

async function waitForCleanup(button) {
  for (let count = 0; button.disabled && count < 100; count += 1) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  check(!button.disabled, "cleanup completed");
}

function check(value, label) { if (!value) throw new Error(`Failed: ${label}`); }
