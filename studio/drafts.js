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
    req.onsuccess = () => {
      req.result.onversionchange = () => {
        req.result.close();
        connection = undefined;
      };
      resolve(req.result);
    };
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
// Upgrade only the metadata, on read and the next write. Opening a 2.5/2.6
// draft must never rewrite its media or consume a recovery revision.
function metadata(item) {
  const updatedAt = item.updatedAt ?? item.updated;
  return {
    name: "",
    themeVersion: 1,
    favorite: false,
    deletedAt: null,
    createdAt: updatedAt,
    ...item,
    updatedAt,
  };
}
export async function listProjects() {
  return (await read("projects")).map(metadata);
}
export const listDrafts = async () =>
  (await listProjects()).filter((item) => !item.deletedAt);
export const openDraft = (id, revision) => read("versions", [id, revision]);
export async function renameDraft(project, name) {
  const item = await read("projects", project.id);
  if (
    !item ||
    item.deletedAt ||
    item.revision !== project.revision ||
    (item.name ?? "") !== project.name
  )
    throw new Error("conflict");
  await updateProject(metadata(item), { name });
}

// A rename or favorite changes no content. Reject stale writes, including
// an editor that is still open in another tab after a move to trash.
export async function updateProject(item, patch) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("projects", "readwrite");
    const table = tx.objectStore("projects");
    const req = table.get(item.id);
    tx.onabort = () => reject(tx.error ?? new Error("conflict"));
    tx.oncomplete = () => resolve();
    req.onsuccess = () => {
      const current = req.result && metadata(req.result);
      if (
        !current ||
        current.revision !== item.revision ||
        current.deletedAt !== item.deletedAt ||
        current.name !== item.name ||
        current.favorite !== item.favorite
      )
        return tx.abort();
      table.put({ ...current, ...patch });
    };
  });
}

// Compare and write inside one transaction, including deletion of stale versions.
export async function commitDraft({ id, revision, name }, snapshot) {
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
      if ((req.result?.revision ?? 0) !== revision || req.result?.deletedAt) {
        conflict = true;
        tx.abort();
        return;
      }
      if (revision > 1) versions.delete([id, revision - 1]);
      const now = Date.now();
      const existing = req.result && metadata(req.result);
      projects.put({
        id,
        name: existing?.name ?? name ?? "",
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        favorite: existing?.favorite ?? false,
        deletedAt: null,
        themeVersion: snapshot.card.themeVersion ?? 1,
        revision: revision + 1,
        updated: now,
        recipient: snapshot.card.recipient,
        theme: snapshot.card.theme,
      });
      versions.put(snapshot, [id, revision + 1]);
    };
  });
}
