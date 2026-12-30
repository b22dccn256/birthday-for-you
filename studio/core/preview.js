// The iframe stays mounted while its viewport changes. Keep scaling in Studio,
// outside the standalone HTML that goes to the recipient.
export function viewport(stage, frame, tools) {
  let desktop = false;
  function fit() {
    if (!frame.isConnected || !stage.clientWidth) return;
    const w = desktop ? 1280 : 390,
      h = desktop ? 800 : 844;
    const scale = Math.min(stage.clientWidth / w, stage.clientHeight / h, 1);
    if (frame.width !== String(w)) frame.width = w;
    if (frame.height !== String(h)) frame.height = h;
    frame.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
    for (const button of tools.querySelectorAll("[data-device]")) {
      const active = (button.dataset.device === "desktop") === desktop;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    }
    const label = tools.querySelector("[data-viewport]");
    if (label) label.textContent = w + " × " + h;
  }
  for (const button of tools.querySelectorAll("[data-device]"))
    button.onclick = () => {
      desktop = button.dataset.device === "desktop";
      fit();
    };
  const observer = new ResizeObserver(fit);
  observer.observe(stage);
  fit();
  return { fit, disconnect: () => observer.disconnect() };
}

// Only status and Escape cross the sandbox boundary. Never forward card content.
export function interactivePreview(output, { chapter, photo, light, serial }) {
  const script = `<script>
    (() => {
      const quality=document.getElementById("quality");
      if (${light} && quality?.getAttribute("aria-pressed") !== "true") quality?.click();
      if (${chapter}>0) {
        document.querySelectorAll("#steps button")[${chapter}]?.click();
        if (document.body.dataset.step==="letter") document.querySelector("#seal")?.click();
        if (document.body.dataset.step==="album" && ${photo}>0) {
          document.querySelector("#browse")?.click();
          document.querySelectorAll(".previews button")[${photo}]?.click();
        }
      }
      function report(escape=false){
        parent.postMessage({studioPreview:${serial},step:document.body.dataset.step,
          light:quality?.getAttribute("aria-pressed")==="true",escape},"*");
      }
      new MutationObserver(()=>report()).observe(document.body,{attributes:true,attributeFilter:["data-step"]});
      document.addEventListener("qualitychange",()=>report());
      document.addEventListener("keydown",e=>{
        if(e.key==="Escape"&&!document.querySelector("dialog[open]"))report(true);
      });
      report();
    })();
  <\/script>`;
  return output.replace("</body>", () => script + "</body>");
}
