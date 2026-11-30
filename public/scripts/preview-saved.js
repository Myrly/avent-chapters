import { createSavedRecord, savedStore } from "./saved-storage.js";
import { savedWarning } from "./saved-status.js";
import { savePreviewRecord } from "./preview-save-record.js";

export function readSavedPreview(id) {
  const result = savedStore.clean();
  if (result.blocked) return { error: "saved.blocked" };
  const record = result.records.find((item) => item.id === id);
  if (!record) return { error: "saved.missing" };
  return {
    payload: {
      book: record.book, savedId: record.id, savedUpdatedAt: record.updatedAt,
      savedBookSnapshot: JSON.stringify(record.book), design: record.design,
    },
    warning: savedWarning(result),
  };
}

export function autosavePreview(payload, key) {
  const record = createSavedRecord(payload.book, payload.savedId);
  const result = payload.savedId ? savedStore.save(record) : savedStore.saveNew(record);
  if (result.blocked) return "saved.blocked";
  payload.savedId = result.savedId || record.id;
  payload.savedUpdatedAt = record.updatedAt;
  payload.savedBookSnapshot = JSON.stringify(record.book);
  return preservePreview(payload, key, savedWarning(result) || "saved.auto");
}

export function savePreview(payload, key) {
  const { result, error } = savePreviewRecord(savedStore, payload, createPlanRecord);
  if (error) return error;
  return preservePreview(payload, key, savedWarning(result) || "preview.saved");
}

function createPlanRecord(book, id) {
  const record = createSavedRecord(book, id);
  const existing = id && savedStore.read().records.find((item) => item.id === id);
  if (existing?.design) record.design = existing.design;
  return record;
}

function preservePreview(payload, key, status) {
  if (!key) return status;
  try {
    sessionStorage.setItem(key, JSON.stringify(payload));
  } catch (error) {
    console.warn("Unable to preserve the saved preview identity:", error);
    return status === "saved.auto" || status === "preview.saved" ? "saved.warning" : status;
  }
  return status;
}
