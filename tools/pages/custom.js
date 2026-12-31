const selected = new URLSearchParams(location.search).get("plan");
if (catalog.packages.some((item) => item.id === selected))
  $("plan").value = selected;
function updatePlan() {
  $("current-plan").textContent = plan().name + " · " + money(plan().price);
  $("summary").textContent = "Tổng cộng · " + money(plan().price);
  $("includes").textContent = features(plan()).join(" · ");
}
let pendingPreview;
$("sample").onload = () => {
  $("sample-wait").hidden = true;
};
function refreshCard() {
  clearTimeout(pendingPreview);
  $("sample").srcdoc = renderCard({
    ...example,
    name: $("recipient").value.trim() || example.name,
    words: $("words").value.trim() || example.words,
    signature: $("signature").value.trim() || example.signature,
    color: color(),
  });
  for (const b of $("swatches").children)
    b.setAttribute("aria-pressed", String(b.value === color().id));
}
for (const tone of catalog.colors) {
  const button = document.createElement("button");
  button.type = "button";
  button.value = tone.id;
  button.textContent = tone.name;
  button.style.setProperty("--tone", tone.accent);
  button.onclick = () => {
    $("color").value = tone.id;
    refreshCard();
  };
  $("swatches").append(button);
}
$("plan").onchange = updatePlan;
for (const field of ["recipient", "words", "signature"]) {
  $(field).oninput = () => {
    clearTimeout(pendingPreview);
    pendingPreview = setTimeout(refreshCard, 350);
  };
}
$("preview-order").onclick = () => {
  refreshCard();
  $("sample").scrollIntoView({ block: "center" });
  $("sample").focus({ preventScroll: true });
};
updatePlan();
refreshCard();
