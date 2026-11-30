import { createIndexedDbAccess } from "./indexed-db.js";

export function createEpubSourceStore(indexedDB = globalThis.indexedDB) {
  const request = createIndexedDbAccess(indexedDB, "livrent-epub-sources", "files", "divisionId");
  return {
    get(divisionId) {
      return request({ run: (store) => store.get(divisionId) });
    },
    add(divisionId, blob) {
      if (!(blob instanceof Blob)) throw new TypeError("An EPUB file is required.");
      return request({ mode: "readwrite", run: (store) => store.add({ divisionId, blob }) });
    },
    remove(divisionId) {
      return request({ mode: "readwrite", run: (store) => store.delete(divisionId) });
    },
  };
}
