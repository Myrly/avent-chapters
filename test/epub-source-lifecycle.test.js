import test from "node:test";
import assert from "node:assert/strict";
import { saveEpubPlan } from "../src/services/storage/epub-plan-save.js";
import { removeSavedDivision } from "../public/scripts/saved-remove.js";
import { sourceContext as setup } from "./helpers/epub-source-context.js";
test("saves the original only after a persistent plan exists and hands its ID to preview", async () => {
  const context = setup();
  const file = new Blob(["original epub"]);
  let preview;
  const result = await saveEpubPlan({
    ...context, file, storePreview: (book, identity) => { preview = { book, ...identity }; return true; },
  });
  assert.equal(result.id, "plan-1");
  assert.equal(await context.blobs.get(result.id).text(), "original epub");
  assert.equal(preview.savedId, result.id);
  assert.equal(preview.autoSaved, true);
  assert.equal(preview.savedBookSnapshot, JSON.stringify(context.book));
  assert.equal(context.records.size, 1);
});
test("blocks absent files and temporary plans without retaining source bytes", async () => {
  const context = setup("session");
  assert.deepEqual(await saveEpubPlan({ ...context, storePreview: () => true }),
    { error: "epub.error.reimportBeforePreview" });
  assert.deepEqual(await saveEpubPlan({ ...context, file: new Blob(["epub"]), storePreview: () => true }),
    { error: "epub.error.persistentRequired" });
  assert.equal(context.records.size, 0);
  assert.equal(context.blobs.size, 0);
});

test("rolls back the saved plan on quota errors and both assets on preview failure", async () => {
  const context = setup();
  const quota = new DOMException("Full", "QuotaExceededError");
  const failingSources = { ...context.sources, add: async () => { throw quota; } };
  const failure = await saveEpubPlan({
    ...context, file: new Blob(["epub"]), sources: failingSources, storePreview: () => true,
  });
  assert.equal(failure.error, "epub.error.sourceQuota");
  assert.equal(context.records.size, 0);
  const previewFailure = await saveEpubPlan({
    ...context, file: new Blob(["epub"]), storePreview: () => false,
  });
  assert.equal(previewFailure.error, "epub.error.sourceStorageFailed");
  assert.equal(context.records.size, 0);
  assert.equal(context.blobs.size, 0);
});

test("deleting a saved plan leaves other existing plans and sources untouched", async () => {
  const context = setup();
  const original = context.createRecord(context.book);
  context.store.saveNew(original);
  await context.sources.add(original.id, new Blob(["epub"]));
  const other = context.createRecord(context.book);
  context.store.saveNew(other);
  await context.sources.add(other.id, new Blob(["other epub"]));
  const removed = await removeSavedDivision(original, { ...context, deleteImages: async () => {} });
  assert.equal(removed.notice, "saved.delete_done");
  assert.equal(context.blobs.has(original.id), false);
  assert.equal(await context.blobs.get(other.id).text(), "other epub");
});

test("does not delete persistent files when a deletion falls back to temporary storage", async () => {
  const context = setup();
  const original = context.createRecord(context.book);
  context.store.saveNew(original);
  await context.sources.add(original.id, new Blob(["epub"]));
  context.store.remove = function (id) { this.mode = "session"; context.records.delete(id); return this.read(); };
  let artworkDeleted = false;
  await removeSavedDivision(original, {
    ...context, deleteImages: async () => { artworkDeleted = true; },
  });
  assert.equal(context.blobs.has(original.id), true);
  assert.equal(artworkDeleted, false);
});

