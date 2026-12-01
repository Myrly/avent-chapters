import { printLayout } from "./print-layout.js";
import { generateCardPdf } from "./pdf-layout.js";
import { downloadName } from "./download-name.js";

export function initializePdf(form, groups, design, text, book) {
  const fields = document.querySelector("[data-book-size]");
  const scale = document.querySelector("[data-book-scale]");
  const grid = document.querySelector("[data-grid-fields]");
  const dimensions = document.querySelector("[data-pdf-dimensions]");
  const error = document.querySelector("[data-pdf-error]");
  const status = document.querySelector("[data-pdf-status]");
  const warning = document.querySelector("[data-pdf-warning]");
  const preview = document.querySelector("[data-pdf-preview]");
  const download = document.querySelector("[data-pdf-download]");
  const button = document.querySelector('[form="print-form"]');
  let url, revision = 0, minimumDpi = Infinity;
  function invalidate() {
    revision += 1;
    if (url) URL.revokeObjectURL(url);
    url = null;
    preview.hidden = true;
    preview.removeAttribute("href");
    download.hidden = true;
    download.removeAttribute("href");
    status.hidden = true;
    warning.hidden = true;
    error.hidden = true;
  }
  function layout() {
    const e = form.elements;
    return printLayout(e.size.value, e.width.value, e.height.value, e.scale.value,
      e.arrangement.value === "grid" ? { columns: e.columns.value, rows: e.rows.value } : null);
  }
  function refresh() {
    fields.hidden = !["book", "custom"].includes(form.elements.size.value);
    scale.hidden = form.elements.size.value !== "book";
    grid.hidden = form.elements.arrangement.value !== "grid";
    form.elements.width.disabled = form.elements.height.disabled = fields.hidden;
    form.elements.scale.disabled = scale.hidden;
    form.elements.columns.disabled = form.elements.rows.disabled = grid.hidden;
    const custom = form.elements.size.value === "custom";
    document.querySelector("[data-size-width]").textContent =
      text()[custom ? "pdf.width" : "preview.book_width"];
    document.querySelector("[data-size-height]").textContent =
      text()[custom ? "pdf.height" : "preview.book_height"];
    const value = layout();
    dimensions.textContent = value ? text()["pdf.dimensions"]
      .replace("{width}", String(value.width)).replace("{height}", String(value.height))
      .replace("{columns}", String(value.columns)).replace("{rows}", String(value.rows)) : text()["pdf.invalid"];
    preview.title = text()["pdf.preview"];
    if (!warning.hidden) warning.textContent =
      text()["pdf.low_dpi"].replace("{dpi}", String(Math.floor(minimumDpi)));
  }
  for (const type of ["input", "change"]) form.addEventListener(type, () => {
    invalidate();
    refresh();
  });
  document.querySelector("[data-language-selector]")?.addEventListener("change", refresh);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    invalidate();
    const current = revision, value = layout();
    if (!value) {
      error.dataset.i18n = "pdf.invalid";
      error.textContent = text()["pdf.invalid"];
      error.hidden = false;
      return;
    }
    error.hidden = true;
    button.disabled = true;
    status.dataset.i18n = "pdf.progress";
    status.textContent = text()["pdf.progress"];
    status.hidden = false;
    try {
      const result = await generateCardPdf(value, groups, design);
      if (current !== revision) return;
      minimumDpi = result.minimumDpi;
      const filename = downloadName(book.title, book.dayCount, "pdf");
      url = URL.createObjectURL(new Blob([result.bytes], { type: "application/pdf" }));
      preview.href = url;
      preview.hidden = false;
      download.href = url;
      download.download = filename;
      download.hidden = false;
      status.dataset.i18n = "pdf.ready";
      status.textContent = text()["pdf.ready"];
      if (result.minimumDpi < 300 - 1e-9) {
        warning.textContent = text()["pdf.low_dpi"].replace("{dpi}", String(Math.floor(result.minimumDpi)));
        warning.hidden = false;
      }
    } catch (failure) {
      console.error("Unable to create card PDF:", failure);
      if (current === revision) {
        status.hidden = true;
        error.dataset.i18n = "pdf.failed";
        error.textContent = text()["pdf.failed"];
        error.hidden = false;
      }
    } finally {
      button.disabled = false;
    }
  });
  download.addEventListener("click", () => {
    status.dataset.i18n = "pdf.download_started";
    status.textContent = text()["pdf.download_started"];
  });
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) invalidate();
  });
  refresh();
  return { invalidate };
}
