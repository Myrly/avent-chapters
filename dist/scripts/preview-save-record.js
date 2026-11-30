export function savePreviewRecord(store, payload, createRecord) {
  const current = store.read();
  if (current.blocked) return { error: "saved.blocked" };
  const original = current.records.find((record) => record.id === payload.savedId);
  if (payload.savedId && (!original || original.updatedAt !== payload.savedUpdatedAt ||
      JSON.stringify(original.book) !== payload.savedBookSnapshot)) {
    return { error: "preview.save_conflict" };
  }
  const record = createRecord(payload.book, payload.savedId);
  const result = payload.savedId ? store.save(record) : store.saveNew(record);
  if (result.blocked) return { error: "saved.blocked" };
  payload.savedId = result.savedId || record.id;
  payload.savedUpdatedAt = record.updatedAt;
  payload.savedBookSnapshot = JSON.stringify(record.book);
  return { result };
}
