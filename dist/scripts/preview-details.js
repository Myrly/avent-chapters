export function openDivisionDetails(group, summary, book, text) {
  const dialog = document.querySelector("[data-preview-dialog]");
  const first = group[0];
  const isEpub = book.source === "epub";
  const noPages = first.startPage === null;
  const actualKey = noPages ? "preview.actual_character" : isEpub && !first.startPageIsExact
    ? "preview.actual_estimated_page" : "preview.actual_page";
  const actualValue = noPages ? first.startCharacterOffset : first.startPage;
  document.querySelector("[data-preview-detail-summary]").textContent = summary;
  document.querySelector("[data-preview-detail-actual]").textContent =
    text[actualKey].replace("{value}", String(actualValue));
  const note = document.querySelector("[data-preview-detail-note]");
  note.hidden = group.length === 1;
  note.textContent = text["preview.targets_note"];
  const targets = document.querySelector("[data-preview-detail-targets]");
  targets.replaceChildren(...group.map((day) => {
    const key = noPages ? "preview.target_character" : isEpub
      ? "preview.target_estimated_page" : "preview.target_page";
    const value = noPages ? day.targetCharacterOffset : day.targetPage;
    const item = document.createElement("li");
    item.textContent = text[key].replace("{day}", String(day.day))
      .replace("{value}", new Intl.NumberFormat(document.documentElement.lang, {
        maximumFractionDigits: 1,
      }).format(value));
    return item;
  }));
  dialog.showModal();
  document.querySelector("[data-preview-dialog-close]").focus();
}

export function initializeDivisionDialog() {
  const dialog = document.querySelector("[data-preview-dialog]");
  document.querySelector("[data-preview-dialog-close]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
  });
}
