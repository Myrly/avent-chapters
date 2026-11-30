import { calculateBookDivision } from "./domain/services/calculation/book-division.js";
import { InsufficientReadingUnitsError } from "./domain/services/calculation/grouped-division.js";
import { readSavedPreview } from "./preview-saved.js";

// Returns { payload, key, status, savedDetail, alreadySaved } or { error, source }.
export function loadPlanSource() {
  const savedId = new URLSearchParams(window.location.search).get("id");
  if (savedId !== null) {
    const saved = readSavedPreview(savedId);
    if (saved.error) return { error: saved.error };
    return { payload: saved.payload, status: saved.warning, savedDetail: true };
  }
  let serialized;
  let key;
  try {
    key = sessionStorage.getItem("livrent.epub-preview")
      ? "livrent.epub-preview" : "livrent.manual-preview";
    serialized = sessionStorage.getItem(key);
  } catch (error) {
    console.error("Unable to read the preview from session storage:", error);
    return { error: "preview.storage_error" };
  }
  if (!serialized) return { error: "preview.no_data" };
  let payload;
  try {
    payload = JSON.parse(serialized);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    console.error("The stored preview is not valid JSON:", error);
    return { error: "preview.invalid_data" };
  }
  if (!payload?.book || !Array.isArray(payload.book.sections)) return { error: "preview.invalid_data" };
  if (!payload.savedId) return { payload, key, status: "" };
  const saved = readSavedPreview(payload.savedId);
  if (saved.error) return { error: saved.error, source: payload.book.source };
  return {
    payload: { ...saved.payload, duplicatePages: payload.duplicatePages },
    key, status: saved.warning || (payload.autoSaved ? "saved.auto" : ""), alreadySaved: true,
  };
}

// Returns { days } or { error, source }.
export function divideBook(book) {
  try {
    const days = calculateBookDivision(book);
    if (days.length !== book.dayCount) throw new RangeError("No readable sections");
    return { days };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    console.error("The stored book cannot be divided:", error);
    return {
      error: error instanceof InsufficientReadingUnitsError
        ? "preview.too_many_days" : "preview.invalid_data",
      source: book.source,
    };
  }
}
