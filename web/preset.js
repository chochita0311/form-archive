// Both a shared standalone URL and the inspector can restore the same example state.
(() => {
  let pendingObserver;
  function restore(mode, role) {
    pendingObserver?.disconnect();
    if (typeof mode !== "string" || !mode) return;
    function apply() {
      const select = document.querySelector("select[data-preset]");
      const buttons = document.querySelectorAll("button[data-mode]");
      if (!select && !buttons.length) return false;
      pendingObserver?.disconnect();
      if (select) {
        if (![...select.options].some(option => option.value === mode)) return true;
        select.value = mode;
        select.dispatchEvent(new Event("input",{bubbles:true}));
        select.dispatchEvent(new Event("change",{bubbles:true}));
      } else {
        const button = [...buttons].find(node => node.dataset.mode === mode);
        if (!button) return true;
        button.click();
      }
      const roleSelect = document.querySelector("select[data-part=role]");
      if (role && roleSelect && [...roleSelect.options].some(option => option.value === role)) {
        roleSelect.value = role;
        roleSelect.dispatchEvent(new Event("change",{bubbles:true}));
      }
      const opener = document.querySelector("[data-preset-open]");
      if (opener) requestAnimationFrame(() => opener.click());
      return true;
    }
    if (!apply()) {
      // A bundled React example may mount just after the containing document becomes ready.
      pendingObserver = new MutationObserver(apply);
      pendingObserver.observe(document.body,{childList:true,subtree:true});
    }
  }
  window.formArchivePreset = restore;
  const state = new URLSearchParams(location.hash.slice(1));
  restore(state.get("mode"),state.get("role"));
})();
