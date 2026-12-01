import { initializePdf } from "/scripts/pdf-control.js";

export async function runPdfDownloadTests() {
  document.body.innerHTML = `
    <select data-language-selector></select>
    <form id="print-form">
      <select name="size"><option value="a6">A6</option></select>
      <div data-book-size><span data-size-width></span><input name="width">
        <span data-size-height></span><input name="height">
        <select name="scale" data-book-scale><option value="1">100%</option></select></div>
      <select name="arrangement"><option value="grid">Grid</option></select>
      <div data-grid-fields><input name="columns" value="2"><input name="rows" value="2"></div>
    </form>
    <span data-pdf-dimensions></span><p data-pdf-error hidden></p>
    <p data-pdf-status hidden></p><p data-pdf-warning hidden></p>
    <button form="print-form" type="submit">Prepare</button>
    <a data-pdf-download hidden>Download</a><a data-pdf-preview hidden>Print</a>`;
  const form = document.querySelector("#print-form");
  const download = document.querySelector("[data-pdf-download]");
  const preview = document.querySelector("[data-pdf-preview]");
  const status = document.querySelector("[data-pdf-status]");
  const error = document.querySelector("[data-pdf-error]");
  const button = document.querySelector('[form="print-form"]');
  const groups = Array.from({ length: 5 }, (_, i) => ({ first: i + 1, last: i + 1 }));
  let artwork = null;
  const design = { selection: { forCard: () => artwork }, color: { override: () => "#000000" },
    opacity: () => 1 };
  const text = () => ({ "pdf.progress": "progress", "pdf.ready": "ready", "pdf.failed": "failed",
    "pdf.download_started": "requested", "pdf.dimensions": "{width} {height} {columns} {rows}" });
  const pdf = initializePdf(form, groups, design, text, { title: "Test / Book", dayCount: 5 });
  download.addEventListener("click", (event) => event.preventDefault());
  try {
    await prepare(form, button);
    check(!download.hidden && !preview.hidden && download.href === preview.href, "both actions share PDF");
    check(download.download === "livrent-Test Book-5d.pdf", "safe PDF filename");
    const firstUrl = download.href;
    const blob = await (await fetch(firstUrl)).blob();
    const document = await PDFLib.PDFDocument.load(await blob.arrayBuffer());
    check(blob.type === "application/pdf" && document.getPageCount() === 2, "download has all pages");
    download.click();
    check(status.textContent === "requested", "download request is reported without claiming save");
    await prepare(form, button);
    check(download.href !== firstUrl, "regeneration replaces the PDF");
    await expectRevoked(firstUrl);
    const regeneratedUrl = download.href;
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    check(!download.hidden && (await fetch(regeneratedUrl)).ok, "back-forward cache retains PDF");
    form.elements.columns.value = "1";
    form.dispatchEvent(new Event("input", { bubbles: true }));
    check(download.hidden && preview.hidden && !download.hasAttribute("href"), "settings invalidate both actions");
    await expectRevoked(regeneratedUrl);
    await prepare(form, button);
    const secondUrl = download.href;
    check(secondUrl !== firstUrl, "regeneration creates a new URL");
    artwork = { id: "missing", url: "/missing-pdf-test-image.png" };
    pdf.invalidate();
    await prepare(form, button);
    check(!error.hidden && error.textContent === "failed", "generation failure is visible");
    check(form.elements.columns.value === "1" && download.hidden, "failure preserves settings");
    await expectRevoked(secondUrl);
    artwork = null;
    await prepare(form, button);
    check(!download.hidden && error.hidden, "retry succeeds");
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event("input", { bubbles: true }));
    await waitForGeneration(button);
    check(download.hidden && preview.hidden, "changes during generation discard stale result");
    return "PDF download, pages, invalidation, failure and retry passed";
  } finally {
    pdf.invalidate();
  }
}

async function prepare(form, button) {
  form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await waitForGeneration(button);
}

async function waitForGeneration(button) {
  for (let count = 0; button.disabled && count < 3000; count += 1) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  check(!button.disabled, "generation finished");
}

async function expectRevoked(url) {
  let rejected = false;
  try { await fetch(url); } catch { rejected = true; }
  check(rejected, "stale URL revoked");
}

function check(value, label) { if (!value) throw new Error(`Failed: ${label}`); }
