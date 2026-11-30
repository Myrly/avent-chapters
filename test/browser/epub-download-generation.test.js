import { browserEpubFixture } from "../helpers/browser-epub-fixture.js";
import { parseEpubFile } from "/scripts/domain/services/epub/parse.js";
import { calculateEpubDivision } from "/scripts/domain/services/epub/divide.js";
import { openZipArchive } from "/scripts/domain/services/epub/zip-archive.js";
import { createEpubSourceStore } from "/scripts/domain/services/storage/epub-source-store.js";
import { createSavedRecord, savedStore } from "/scripts/saved-storage.js";
import { initializeEpubGeneration } from "/scripts/epub-generation-control.js";

export async function runDownloadGenerationTests() {
  const file = browserEpubFixture();
  const book = (await parseEpubFile(file)).book;
  book.dayCount = 2;
  const record = createSavedRecord(book);
  const store = createEpubSourceStore();
  const section = document.createElement("section");
  section.dataset.epubGeneration = "";
  section.hidden = true;
  section.innerHTML = `<button data-epub-generate>Generate</button><button data-epub-cancel hidden>Cancel</button>
    <p data-epub-generation-status hidden></p><a data-epub-download hidden>Download</a>
    <div data-epub-download-confirmation hidden><button data-epub-download-confirm>Confirm</button>
    <button data-epub-download-keep>Keep</button></div>`;
  document.body.prepend(section);
  const button = section.querySelector("[data-epub-generate]");
  const cancel = section.querySelector("[data-epub-cancel]");
  const link = section.querySelector("[data-epub-download]");
  const status = section.querySelector("[data-epub-generation-status]");
  const fetchOriginal = window.fetch;
  let savedId = null, sourceAdded = false;
  try {
    const saved = savedStore.saveNew(record);
    savedId = saved.savedId;
    check(saved.mode === "local" && savedId === record.id, "test plan saved");
    await store.add(record.id, file);
    sourceAdded = true;
    const generation = initializeEpubGeneration({
      payload: { savedId, book }, days: calculateEpubDivision(book),
      design: { selection: { forCard: () => null }, color: { override: () => null }, opacity: () => 1 },
      ratio: () => 1, text: () => new Proxy({}, { get: (_, key) => key }),
    });
    let release;
    window.fetch = (input, ...args) => String(input).endsWith("/assets/overlay.svg")
      ? new Promise((resolve) => { release = () => resolve(fetchOriginal(input, ...args)); })
      : fetchOriginal(input, ...args);
    button.click();
    await waitFor(() => Boolean(release));
    cancel.click();
    release();
    await waitFor(() => !button.disabled);
    check(status.dataset.i18n === "design.epub_cancelled" && link.hidden && await store.get(savedId),
      "cancelled generation retains source and discards output");
    window.fetch = (input, ...args) => String(input).endsWith("/assets/overlay.svg")
      ? Promise.reject(new Error("Fixture fetch failure")) : fetchOriginal(input, ...args);
    button.click();
    await waitFor(() => !button.disabled);
    check(status.dataset.i18n === "design.epub_failed" && await store.get(savedId),
      "generation failure retains source");
    window.fetch = fetchOriginal;
    button.click();
    await waitFor(() => !button.disabled);
    check(!link.hidden && link.download === "livrent-Fixture-2d.epub", "retry enables download");
    const blob = await (await fetch(link.href)).blob();
    const zip = await openZipArchive(await blob.arrayBuffer());
    check(await zip.readText("mimetype") === "application/epub+zip", "download blob is EPUB ZIP");
    generation.invalidate();
    check(link.hidden, "design change invalidates download");
    return "EPUB generation cancellation, failure, retry, and download blob passed";
  } finally {
    window.fetch = fetchOriginal;
    if (sourceAdded) await store.remove(record.id);
    if (savedId) savedStore.remove(savedId);
    section.remove();
  }
}

async function waitFor(condition) {
  for (let count = 0; count < 300; count += 1) {
    if (condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("Timed out waiting for EPUB generation");
}

function check(value, label) { if (!value) throw new Error(`Failed: ${label}`); }
