export function createIndexedDbAccess(indexedDB, databaseName, storeName, keyPath) {
  async function database() {
    if (!indexedDB) throw new DOMException("IndexedDB is unavailable", "NotSupportedError");
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      let blocked = false;
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(storeName)) db.createObjectStore(storeName, { keyPath });
      };
      request.onsuccess = () => {
        if (blocked) request.result.close();
        else resolve(request.result);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => {
        blocked = true;
        reject(new DOMException("Storage upgrade is blocked", "InvalidStateError"));
      };
    });
  }

  return async function request(operation) {
    const db = await database();
    return new Promise((resolve, reject) => {
      let transaction;
      let result;
      try {
        transaction = db.transaction(storeName, operation.mode || "readonly");
        result = operation.run(transaction.objectStore(storeName));
      } catch (error) {
        transaction?.abort();
        db.close();
        reject(error);
        return;
      }
      transaction.oncomplete = () => { db.close(); resolve(result?.result); };
      transaction.onerror = transaction.onabort = () => {
        db.close();
        reject(transaction.error || result?.error);
      };
    });
  };
}
