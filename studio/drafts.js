// Keep the project list small. Read media only when opening a revision.
let connection;
function database() {
  return (connection ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("birthday-studio:" + location.pathname, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("projects", { keyPath: "id" });
      req.result.createObjectStore("versions");
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  }));
}

async function read(store, key) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const table = db.transaction(store).objectStore(store);
    const req = key === undefined ? table.getAll() : table.get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export const listDrafts = () => read("projects");
export const openDraft = (id, revision) => read("versions", [id, revision]);

// Compare and write inside one transaction, including deletion of stale versions.
export async function commitDraft({ id, revision }, snapshot) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["projects", "versions"], "readwrite");
    const projects = tx.objectStore("projects");
    const versions = tx.objectStore("versions");
    const req = projects.get(id);
    let conflict = false;
    tx.onabort = () => reject(conflict ? new Error("conflict") : tx.error);
    tx.oncomplete = () => resolve(revision + 1);
    req.onsuccess = () => {
      if ((req.result?.revision ?? 0) !== revision) {
        conflict = true;
        tx.abort();
        return;
      }
      if (revision > 1) versions.delete([id, revision - 1]);
      if (!snapshot) {
        projects.delete(id);
        versions.delete([id, revision]);
        return;
      }
      projects.put({
        id,
        revision: revision + 1,
        updated: Date.now(),
        recipient: snapshot.card.recipient,
        theme: snapshot.card.theme,
      });
      versions.put(snapshot, [id, revision + 1]);
    };
  });
}
