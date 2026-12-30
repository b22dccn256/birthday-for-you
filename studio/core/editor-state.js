import { commitDraft } from "../drafts.js";

// The editor owns the working card. History retains references to immutable
// media strings and copies only card fields and the asset map.
export function createEditorState({ snapshot, status, saved, failed }) {
  let current,
    timeout,
    queue = Promise.resolve();
  let past, future, last, group, when;
  function remember() {
    const { card, assets } = snapshot(false);
    return { card: structuredClone(card), assets: { ...assets } };
  }
  function reset(existing) {
    clearTimeout(timeout);
    current = {
      id: existing?.id ?? crypto.randomUUID(),
      revision: existing?.revision ?? 0,
      name: existing?.name ?? "",
      edit: 0,
      saved: 0,
    };
    past = [];
    future = [];
    group = null;
    last = remember();
    return current;
  }
  function schedule() {
    current.edit++;
    status.textContent = "Đang lưu…";
    clearTimeout(timeout);
    timeout = setTimeout(flush, 650);
  }
  function change(field) {
    const now = Date.now();
    if (!field || field !== group || now - when > 900) {
      past.push(last);
      if (past.length > 30) past.shift();
    }
    when = now;
    group = field;
    future = [];
    last = remember();
    schedule();
  }
  function move(redo) {
    const from = redo ? future : past;
    if (!from.length) return;
    (redo ? past : future).push(last);
    last = from.pop();
    group = null;
    schedule();
    return { card: structuredClone(last.card), assets: { ...last.assets } };
  }
  function flush() {
    clearTimeout(timeout);
    const target = current;
    queue = queue
      .then(async () => {
        if (!target || current !== target || target.saved === target.edit)
          return;
        const edit = target.edit;
        let data;
        try {
          data = snapshot(true);
        } catch {
          status.textContent = "Sửa trường chưa hợp lệ để tự lưu";
          return;
        }
        target.revision = await commitDraft(target, data);
        target.saved = edit;
        if (current === target && target.edit === edit) saved(target.revision);
      })
      .catch((error) => {
        if (current === target) failed(error);
      });
    return queue;
  }
  function clear() {
    clearTimeout(timeout);
    current = past = future = last = group = undefined;
  }
  return {
    reset,
    change,
    schedule,
    move,
    clear,
    flush,
    canUndo: () => !!past?.length,
    canRedo: () => !!future?.length,
  };
}
