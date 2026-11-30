import test from "node:test";
import assert from "node:assert/strict";
import { savePreviewRecord } from "../public/scripts/preview-save-record.js";

test("saving a regenerated plan updates its existing record only after explicit save", () => {
  const original = { id: "one", updatedAt: "old", book: { title: "Test", dayCount: 4 } };
  const payload = {
    book: { ...original.book, dayCount: 5 }, savedId: "one", savedUpdatedAt: "old",
    savedBookSnapshot: JSON.stringify(original.book),
  };
  let written;
  const store = { read: () => ({ records: [original] }), save: (record) => {
    written = record;
    return { mode: "local", warning: false };
  } };
  const result = savePreviewRecord(store, payload,
    (book, id) => ({ id, book, updatedAt: "new" }));
  assert.equal(result.result.mode, "local");
  assert.equal(written.id, "one");
  assert.equal(written.book.dayCount, 5);
  assert.equal(payload.savedUpdatedAt, "new");
  assert.equal(original.book.dayCount, 4);
});

test("refuses to overwrite a changed or deleted saved plan", () => {
  const payload = {
    book: { title: "Draft" }, savedId: "one", savedUpdatedAt: "same",
    savedBookSnapshot: JSON.stringify({ title: "Original" }),
  };
  for (const records of [
    [],
    [{ id: "one", updatedAt: "later", book: { title: "Original" } }],
    [{ id: "one", updatedAt: "same", book: { title: "Changed" } }],
  ]) {
    const store = { read: () => ({ records }), save() { assert.fail("must not overwrite"); } };
    assert.equal(savePreviewRecord(store, payload, () => assert.fail("must not create")).error,
      "preview.save_conflict");
  }
});
