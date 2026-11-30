import { createIndexedDbAccess } from "./indexed-db.js";

export function createDividerImageStore(indexedDB = globalThis.indexedDB) {
  const request = createIndexedDbAccess(
    indexedDB, "livrent-divider-artwork", "images", ["divisionId", "imageId"],
  );

  return {
    get(divisionId, imageId) {
      return request({ run: (store) => store.get([divisionId, imageId]) });
    },
    putMany(divisionId, images) {
      return request({
        mode: "readwrite",
        run: (store) => images.forEach(({ id, blob }) => store.put({ divisionId, imageId: id, blob })),
      });
    },
    deleteMany(divisionId, imageIds) {
      return request({
        mode: "readwrite",
        run: (store) => imageIds.forEach((id) => store.delete([divisionId, id])),
      });
    },
  };
}
