"use strict";
// Only edits are retained in memory. The files used by the archive's source reader stay original.
const FAPreviewEditor = (() => {
  const drafts = new Map();
  function controls(css, label) {
    return '<textarea rows="'+(css?1:3)+'" aria-label="'+label+'" spellcheck="false" autocapitalize="off" disabled></textarea>'+
      '<div class="editor-actions"><button type="button" data-run disabled>'+(css?"Apply CSS":"Run changes")+'</button>'+
      '<button type="button" data-reset-edit disabled>Reset</button><button type="button" data-export-edit disabled>'+(css?"Copy CSS":"Download edited HTML")+'</button>'+
      '<output aria-live="polite"></output></div>';
  }
  function markup(language) {
    const css = language === "CSS";
    return '<details class="preview-editor" data-language="'+(css?"CSS":"HTML")+'"><summary>'+(css?"Edit preview CSS":"Edit specimen markup")+'</summary>'+
      (css?"":'<p>Edit the HTML and styles, then run this copy in the preview.</p>')+
      controls(css,css?"Preview CSS":"Specimen markup")+'</details>';
  }
  function studyControls() {
    return '<div class="preview-editor study-editor" id="study-editor" data-language="HTML" hidden>'+controls(false,"Study HTML")+'</div>';
  }
  function localDocument(html) {
    const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; form-action 'none'; base-uri 'none'">`;
    return "<!doctype html>"+policy+html.replace(/^\s*<!doctype html\s*>/i,"");
  }
  function bind(host, {key, initial, apply, exportValue}) {
    const field = host.querySelector("textarea"), status = host.querySelector("output");
    let state = drafts.get(key) || {text:initial, applied:null};
    field.value = state.text;
    field.disabled = false;
    host.querySelector("[data-run]").disabled = false;
    function buttons() {
      field.rows = Math.max(host.dataset.language==="CSS"?1:3,Math.min(14,field.value.split("\n").length));
      host.querySelector("[data-run]").disabled = field.value === (state.applied ?? initial);
      host.querySelector("[data-reset-edit]").disabled = state.applied === null && field.value === initial;
      const exportable=state.applied ?? (host.dataset.language==="CSS" ? initial : "");
      host.querySelector("[data-export-edit]").disabled = !exportable.trim() || exportable !== field.value;
    }
    function applyDraft() {
      try {
        apply(field.value);
        state.applied = state.text = field.value;
        drafts.set(key,state);
        field.removeAttribute("aria-invalid");
        status.textContent = host.dataset.language==="CSS" ? "Applied until reload." : "Applied.";
      } catch (error) {
        field.setAttribute("aria-invalid","true");
        status.textContent = error.message;
      }
      buttons();
    }
    field.oninput = () => {
      state.text = field.value;
      drafts.set(key,state);
      field.removeAttribute("aria-invalid");
      status.textContent = "";
      buttons();
    };
    field.onkeydown = event => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        applyDraft();
      }
    };
    host.querySelector("[data-run]").onclick = applyDraft;
    host.querySelector("[data-reset-edit]").onclick = () => {
      apply(null);
      drafts.delete(key);
      state = {text:initial,applied:null};
      field.value = initial;
      field.removeAttribute("aria-invalid");
      status.textContent = "Original restored.";
      buttons();
    };
    host.querySelector("[data-export-edit]").onclick = async () => {
      try { await exportValue(field.value); }
      catch (error) { status.textContent = error.message; }
    };
    if (state.applied !== null) apply(state.applied);
    buttons();
  }
  function bindCSS(host, frame, key) {
    const connect = () => {
      const channel = new MessageChannel();
      channel.port1.onmessage = ({data:padding}) => {
        channel.port1.close();
        if (!host.isConnected || typeof padding!=="string")return;
        bind(host,{
          key:"css/"+key, initial:"#demo { padding: "+padding+"; }",
          apply(css) {
            if (css?.trim()) {
              const sheet = new CSSStyleSheet();
              sheet.replaceSync(css);
              if (!sheet.cssRules.length) throw Error("Enter a CSS rule, for example #demo { padding: 2rem; }");
            }
            frame.contentWindow.postMessage({type:"form-archive:preview-css",css:css||""},"*");
          },
          async exportValue(css) {await copyText(css);announce("CSS copied.");}
        });
      };
      frame.contentWindow.postMessage({type:"form-archive:read-stage"},"*",[channel.port2]);
    };
    frame.addEventListener("load",connect);
    // The next rendition may already be painted when the catalog swaps it in.
    if(frame.hasAttribute("data-prepared"))connect();
  }
  return {markup,bind,bindCSS,studyControls,localDocument};
})();
