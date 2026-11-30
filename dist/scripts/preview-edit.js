import { calculateBookDivision } from "./domain/services/calculation/book-division.js";
import { InsufficientReadingUnitsError } from "./domain/services/calculation/grouped-division.js";
import { savePreview } from "./preview-saved.js";

export function initializePreviewEdit(state, key, getText, render) {
  const form = document.querySelector("[data-preview-edit]");
  const save = document.querySelector("[data-preview-save]");
  const error = document.querySelector("[data-preview-edit-error]");
  const status = document.querySelector("[data-preview-edit-status]");
  form.elements.dayCount.value = String(state.payload.book.dayCount);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const raw = form.elements.dayCount.value.trim();
    const count = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(count) || count < 1) {
      return show(error, "preview.invalid_days");
    }
    const book = { ...state.payload.book, dayCount: count };
    let days;
    try {
      days = calculateBookDivision(book);
      if (days.length !== count) throw new RangeError("No readable sections");
    } catch (failure) {
      if (!(failure instanceof RangeError)) throw failure;
      console.warn("Unable to regenerate the reading plan:", failure);
      return show(error, failure instanceof InsufficientReadingUnitsError
        ? book.source === "epub" ? "epub.error.tooManyDays" : "manual.error.tooManyDays"
        : "preview.invalid_data");
    }
    state.payload = { ...state.payload, book };
    state.days = days;
    state.dirty = true;
    save.disabled = false;
    document.querySelector("[data-saved-status]").hidden = true;
    error.hidden = true;
    show(status, "preview.unsaved");
    render();
  });
  save.addEventListener("click", () => {
    const result = savePreview(state.payload, key);
    show(status, result);
    if (result !== "saved.blocked" && result !== "preview.save_conflict") {
      state.dirty = false;
      save.disabled = true;
      render();
    }
  });
  function show(node, message) {
    node.dataset.i18n = message;
    node.textContent = getText()[message];
    node.hidden = false;
  }
}
