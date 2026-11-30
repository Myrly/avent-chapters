import test from "node:test";
import assert from "node:assert/strict";
import { createDividerImageStore } from "../src/services/storage/divider-image-store.js";

class FakeIndexedDB {
  constructor() { this.data = new Map(); this.ready = false; }
  open() {
    const request = {};
    setImmediate(() => {
      request.result = {
        objectStoreNames: { contains: () => this.ready },
        createObjectStore: () => { this.ready = true; },
        transaction: () => ({
          objectStore: () => ({
            get: (key) => this.request(() => this.data.get(key.join(":"))),
            put: (value) => this.request(() => this.data.set(`${value.divisionId}:${value.imageId}`, value)),
            delete: (key) => this.request(() => this.data.delete(key.join(":"))),
          }),
          set oncomplete(callback) { setImmediate(callback); },
          set onerror(callback) { this.error = callback; },
          set onabort(callback) { this.abort = callback; },
          abort() {},
        }),
        close() {},
      };
      if (!this.ready) request.onupgradeneeded();
      request.onsuccess();
    });
    return request;
  }
  request(run) {
    const request = {};
    setImmediate(() => {
      request.result = run();
      request.onsuccess?.();
    });
    return request;
  }
}

test("stores and removes custom PNG blobs independently by division", async () => {
  const store = createDividerImageStore(new FakeIndexedDB());
  const first = new Blob(["first"], { type: "image/png" });
  const second = new Blob(["second"], { type: "image/png" });
  await store.putMany("source", [{ id: "custom-a", blob: first }, { id: "custom-b", blob: second }]);
  assert.equal(await (await store.get("source", "custom-a")).blob.text(), "first");
  await store.putMany("other", [{ id: "custom-a", blob: second }]);
  await store.deleteMany("source", ["custom-a", "custom-b"]);
  assert.equal(await store.get("source", "custom-a"), undefined);
  assert.equal(await (await store.get("other", "custom-a")).blob.text(), "second");
});

test("reports IndexedDB unavailability rather than pretending success", async () => {
  await assert.rejects(createDividerImageStore(undefined).get("id", "custom-id"),
    { name: "NotSupportedError" });
});
