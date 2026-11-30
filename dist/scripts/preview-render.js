import { renderDayList } from "./preview-days.js";
import { renderPlanStatistics } from "./preview-statistics.js";
import { openDivisionDetails } from "./preview-details.js";

export function renderPreview(payload, days, text) {
  const book = payload.book;
  const isEpub = book.source === "epub";
  const key = isEpub ? "preview.epub_summary" : book.pagesPerDayGoal
    ? "preview.book_summary_pages_goal" : "preview.book_summary";
  document.querySelector("[data-preview-summary]").textContent = text[key]
    .replace("{title}", book.title)
    .replace("{author}", book.author || text["preview.no_author"])
    .replace("{edition}", book.edition || text["preview.no_edition"])
    .replace("{pages}", Number.isSafeInteger(book.totalPages)
      ? String(book.totalPages) : text["preview.no_print_pages"])
    .replace("{days}", String(book.dayCount))
    .replace("{goal}", String(book.pagesPerDayGoal || ""));
  const note = document.querySelector("[data-preview-note]");
  note.hidden = !isEpub;
  if (isEpub) note.textContent = text[Number.isSafeInteger(book.totalPages)
    ? "preview.epub_pages_note" : "preview.epub_text_note"];
  const back = document.querySelector("[data-preview-back]");
  back.href = isEpub ? "/epub.html" : "/manual.html";
  back.textContent = text[isEpub ? "preview.back_epub" : "preview.back"];
  renderPlanStatistics(book, days, text);
  renderDayList(days, book, text, isEpub, (group, summary) =>
    openDivisionDetails(group, summary, book, text));
  document.querySelector("[data-preview-results]").hidden = false;
  const duplicates = document.querySelector("[data-preview-duplicates]");
  duplicates.hidden = !payload.duplicatePages?.length;
  if (!duplicates.hidden) duplicates.textContent = text["preview.duplicates"]
    .replace("{pages}", payload.duplicatePages.join(", "));
}
