import { commitDraft, openDraft, updateProject } from "../drafts.js";
export const title = (item) => item.name || "Sinh nhật " + item.recipient;
export const key = (theme) => theme.id + "@" + theme.version;
export const searchable = (value) =>
  value
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");

export async function revision(item, offset = 0) {
  const data = await openDraft(item.id, item.revision - offset);
  if (!data) throw Error("Bản nháp đã thay đổi. Hãy mở lại danh sách.");
  return data;
}
export async function duplicate(item, offset = 0) {
  const data = await revision(item, offset);
  const name =
    title(item) + (offset ? " · v" + (item.revision - offset) : " · Bản sao");
  await commitDraft({ id: crypto.randomUUID(), revision: 0, name }, data);
}
export function trash(item) {
  return updateProject(item, { deletedAt: item.deletedAt ? null : Date.now() });
}
export function downloadFile(output, recipient, json) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([output], {
      type: json ? "application/json" : "text/html;charset=utf-8",
    }),
  );
  a.download =
    "Birthday-" +
    recipient.replace(/[^\p{L}\p{N}_-]/gu, "-") +
    (json ? ".json" : ".html");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function backup(item) {
  const { card, assets } = await revision(item);
  downloadFile(
    JSON.stringify({ ...card, assets }, null, 2),
    card.recipient,
    true,
  );
}
