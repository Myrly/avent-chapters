export async function saveEpubPlan({ book, file, store, sources, createRecord, storePreview }) {
  if (!(file instanceof Blob)) return { error: "epub.error.reimportBeforePreview" };
  const record = createRecord(book);
  const saved = store.saveNew(record);
  if (saved.blocked) return { error: "epub.error.persistentRequired" };
  if (saved.mode !== "local") {
    const removed = store.remove(saved.savedId);
    if (removed.blocked || removed.records.some((item) => item.id === saved.savedId)) {
      return { error: "epub.error.sourceCleanupFailed" };
    }
    return { error: "epub.error.persistentRequired" };
  }
  const id = saved.savedId;
  let added = false;
  try {
    await sources.add(id, file);
    added = true;
    const current = store.read();
    if (current.blocked || current.mode !== "local" ||
        !matches(current.records.find((item) => item.id === id), record)) {
      throw new Error("The saved EPUB plan changed while its source was being stored.");
    }
    if (!storePreview(book, {
      savedId: id, savedUpdatedAt: record.updatedAt, savedBookSnapshot: JSON.stringify(book), autoSaved: true,
    })) throw new Error("The saved EPUB preview could not be prepared.");
    return { id };
  } catch (error) {
    console.error("Unable to retain the EPUB source:", error);
    const cleaned = await rollback(store, sources, id, record, added);
    if (!cleaned) return { error: "epub.error.sourceCleanupFailed" };
    return { error: error?.name === "QuotaExceededError"
      ? "epub.error.sourceQuota" : "epub.error.sourceStorageFailed" };
  }
}

function matches(current, record) {
  return current?.updatedAt === record.updatedAt &&
    JSON.stringify(current.book) === JSON.stringify(record.book);
}

async function rollback(store, sources, id, record, added) {
  const current = store.read();
  if (current.blocked || current.mode !== "local") return false;
  const existing = current.records.find((item) => item.id === id);
  if (existing && !matches(existing, record)) return false;
  if (existing) {
    const removed = store.remove(id);
    if (removed.blocked || removed.mode !== "local") return false;
  }
  if (added) {
    try {
      await sources.remove(id);
    } catch (error) {
      console.error("Unable to remove the unfinished EPUB source:", error);
      return false;
    }
  }
  return true;
}
