import { messages } from "./i18n-messages.js";
import { divideBook, loadPlanSource } from "./plan-source.js";
import { initializePdf } from "./pdf-control.js";
import { initializeDividerDesign } from "./divider-design.js";
import { initializeCardPreview } from "./divider-card-preview.js";
import { cardGroups } from "./card-groups.js";
import { cardShape } from "./card-size.js";
import { initializeEpubGeneration } from "./epub-generation-control.js";

if (document.querySelector("[data-design-results]")) {
  loadDesign().catch((failure) => {
    console.error("Unable to initialize the card design page:", failure);
    showError("design.page_failed");
  });
}

async function loadDesign() {
  const plan = loadPlanSource();
  if (plan.error) return showError(plan.error, plan.source);
  const division = divideBook(plan.payload.book);
  if (division.error) return showError(division.error, division.source);
  const { book } = plan.payload;
  const groups = cardGroups(division.days);
  const form = document.querySelector("[data-pdf-form]");
  const fallback = document.querySelector("[data-design-size-fallback]");
  const back = document.querySelector("[data-design-back]");
  if (plan.payload.savedId) back.href = `/preview.html?id=${encodeURIComponent(plan.payload.savedId)}`;
  let preview;
  let epubGeneration;
  let pdf;
  const design = await initializeDividerDesign(
    currentMessages, () => { preview?.refresh(); epubGeneration?.invalidate(); pdf?.invalidate(); },
    plan.payload.design, plan.payload.savedId,
  );
  preview = initializeCardPreview(groups, currentMessages, () => {
    const shape = cardShape(form);
    fallback.hidden = !shape.fallback || !["book", "custom"].includes(form.elements.size.value);
    return { artworkFor: design.selection.forCard, opacity: design.opacity(), ratio: shape.ratio,
      color: design.color };
  });
  pdf = initializePdf(form, groups, design, currentMessages, book);
  epubGeneration = initializeEpubGeneration({
    payload: plan.payload, days: division.days, design,
    ratio: () => cardShape(form).ratio, text: currentMessages,
  });
  for (const type of ["input", "change"]) form.addEventListener(type, () => {
    preview.refresh();
    epubGeneration.invalidate();
  });
  const summary = document.querySelector("[data-design-summary]");
  const renderSummary = () => {
    summary.textContent = currentMessages()["design.summary"].replace("{title}", book.title)
      .replace("{days}", String(book.dayCount)).replace("{cards}", String(groups.length));
  };
  renderSummary();
  document.querySelector("[data-language-selector]")?.addEventListener("change", () => {
    renderSummary();
    preview.refresh();
  });
  document.querySelector("[data-design-results]").hidden = false;
}

function showError(key, source) {
  const error = document.querySelector("[data-design-error]");
  error.dataset.i18n = key;
  error.textContent = currentMessages()[key];
  error.hidden = false;
  const input = document.querySelector("[data-design-input]");
  input.hidden = false;
  if (source) {
    input.href = source === "epub" ? "/epub.html" : "/manual.html";
    input.dataset.i18n = source === "epub" ? "preview.back_epub" : "preview.back";
    input.textContent = currentMessages()[input.dataset.i18n];
  }
  document.querySelector("[data-design-back]").hidden = true;
}

function currentMessages() {
  return messages[document.documentElement.lang] || messages.fr;
}
