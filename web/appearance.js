/* Run before the stylesheets so the first paint uses the selected appearance. */
(() => {
  const key = "form-archive:appearance:v1";
  const system = matchMedia("(prefers-color-scheme: dark)");
  let choice;
  try { choice = localStorage.getItem(key); } catch { /* Private windows can keep a session choice. */ }
  function apply() {
    const dark = choice === "dark" || (choice !== "light" && system.matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]').content = dark ? "#121212" : "#ffffff";
    const button = document.getElementById("theme-toggle");
    if (button) {
      button.setAttribute("aria-pressed", String(dark));
      button.title = dark ? "Switch to light mode" : "Switch to dark mode";
    }
    document.querySelectorAll('iframe[data-appearance]').forEach(frame => {
      frame.contentWindow?.postMessage({type:"form-archive:appearance",dark}, "*");
    });
    document.dispatchEvent(new CustomEvent("form-archive:appearance", {detail:{dark}}));
  }
  apply();
  document.addEventListener("load",event=>{
    const frame=event.target;
    if(frame instanceof HTMLIFrameElement && frame.hasAttribute("data-appearance")){
      frame.contentWindow?.postMessage({type:"form-archive:appearance",dark:document.documentElement.dataset.theme==="dark"},"*");
    }
  },true);
  system.addEventListener("change", apply);
  addEventListener("storage", event => {
    if (event.key === key || event.key === null) { choice = event.newValue; apply(); }
  });
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    document.getElementById("theme-toggle").addEventListener("click", () => {
      choice = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, choice); } catch { /* Apply in this window. */ }
      apply();
    });
  });
})();
