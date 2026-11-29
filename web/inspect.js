// Only the embedded preview asks for anatomy or the current CSS values.
if (window.parent !== window) {
  let activePart = "";
  const marker = document.createElement("style");
  document.head.append(marker);
  window.addEventListener("message", event => {
    if (event.source !== window.parent) return;
    if (event.data?.type === "form-archive:mode") {
      window.formArchivePreset?.(event.data.value,event.data.role);
      return;
    }
    if (event.data?.type !== "form-archive:inspect") return;
    const key = event.data.part || "";
    if (!/^[a-z0-9-]*$/.test(key)) return;
    activePart = key;
    const selector = '[data-part~="' + key + '"]';
    marker.textContent = key ? selector + "{outline:3px dashed #e94621 !important;outline-offset:3px !important}" : "";
    report();
  });
  function report() {
    const matches = activePart ? [...document.querySelectorAll('[data-part~="' + activePart + '"]')] : [];
    const visible = matches.filter(node => node.getClientRects().length && getComputedStyle(node).visibility !== "hidden");
    window.parent.postMessage({
      type: "form-archive:state", part: activePart, count: visible.length,
      mode: document.querySelector("select[data-preset]")?.value || document.querySelector("button[data-mode][aria-pressed=true]")?.dataset.mode || "",
      role: document.querySelector("select[data-part=role]")?.value || "",
      css: document.querySelector("[data-export]")?.textContent || ""
    }, "*");
  }
  new MutationObserver(report).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["hidden", "open", "data-state"] });
  window.addEventListener("input", () => requestAnimationFrame(report));
  window.addEventListener("change", () => requestAnimationFrame(report));
  window.addEventListener("load", report);
}
