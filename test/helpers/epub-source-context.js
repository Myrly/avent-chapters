export function sourceContext(mode = "local") {
  const records = new Map();
  const blobs = new Map();
  let serial = 0;
  const store = {
    mode,
    read() { return { records: [...records.values()], mode: this.mode }; },
    saveNew(record) {
      records.set(record.id, record);
      return { ...this.read(), savedId: record.id };
    },
    remove(id) { records.delete(id); return this.read(); },
    update(id, changes) {
      const record = { ...records.get(id), ...changes };
      records.set(id, record);
      return { ...this.read(), record };
    },
  };
  const sources = {
    async add(id, blob) {
      if (blobs.has(id)) throw new Error("Source already exists.");
      blobs.set(id, blob);
    },
    async remove(id) { blobs.delete(id); },
  };
  const createRecord = (book) => ({
    id: `plan-${++serial}`, updatedAt: "2026-01-01T00:00:00.000Z", book,
  });
  const book = { source: "epub", title: "Test", sections: [] };
  return { store, sources, records, blobs, createRecord, book };
}
