"use strict";
const FAExamples = (() => {
  const styles = {"css-modules":"CSS Modules",tailwind:"Tailwind"};

  // The Base UI docs publish the same interaction with two sets of styles.
  // Keep the original example for URLs, runnable modules and the source reader.
  function behaviors(variant) {
    const items = variant.imp?.examples || [];
    if (variant.p !== "base-ui" || !items.length) return null;
    const groups = new Map();
    for (const item of items) {
      const [slug,style] = item.id.split("/");
      if (!Object.hasOwn(styles,style)) return null;
      if (!groups.has(slug)) groups.set(slug,{});
      groups.get(slug)[style] = item;
    }
    return groups;
  }

  function behaviorName(slug) {
    const titles = {hero:"Default",async:"Async search",limit:"Limit results",zod:"Zod validation"};
    return titles[slug] || (slug[0].toUpperCase()+slug.slice(1)).replaceAll("-"," ");
  }

  function label(example, provider, title, examples) {
    if (provider==="astryx" && title==="Context Menu Item") {
      if(example.id==="showcase-context-menu-item-default")return "With icons";
      if(example.id==="example-context-menu-item-basic")return "Text only";
    }
    let name = example.label.replace(/^`([^`]+)`$/,"$1");
    if (provider === "number-flow" && /^[a-z]+$/.test(name)) name = name[0].toUpperCase() + name.slice(1);
    if (/^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(name)) {
      name = name.charAt(0).toUpperCase() + name.slice(1).replaceAll("-", " ");
      name = name.replace(/\breact\b/g, "React").replace(/\breadme\b/g, "README");
    }
    if (example.section === "showcase") {
      if (name === title) name = "Showcase";
      else if (examples.some(other => other !== example && other.label === name)) name += " (showcase)";
    } else if (name === "Basic example" && examples.some(other => other.label === "Basic")) {
      name = "Demo";
    }
    if(example.embeddedResource?.only)return name+" (online)";
    return example.module || provider === "loading" ? name : name + " (code)";
  }

  function toolbar(variants, selected, example, href) {
    const options = selected.imp?.examples || [];
    const grouped = behaviors(selected);
    const names = options.map(item => label(item,selected.p,selected.r.title,options));
    if (!grouped && variants.length === 1 && options.length < 2) {
      const title=names[0];
      return title && title!==selected.r.title && !/^(?:default|basic(?: example)?|preview|demo|showcase)$/i.test(title)
        ? '<p class="example-current example-caption"><strong>'+esc(title)+'</strong></p>' : '';
    }
    if (!grouped && variants.length === 1 && names.length <= 8 && names.join(" ").length <= 100) {
      const choices = options.map((item,i) => '<a data-example="' + i + '" href="' + esc(href(selected,item)) + '"' +
        (item === example ? ' aria-current="page"' : '') + '>' + esc(names[i]) + '</a>');
      return '<nav class="example-tabs" aria-label="Examples">' + choices.join("") + '</nav>';
    }
    const [slug,style] = example?.id.split("/") || [];
    const current = grouped ? behaviorName(slug) : example ? names[options.indexOf(example)] : "Source reference";
    const source = variants.length > 1 && variants.every(v=>v.p === selected.p) ? selected.imp?.label || selected.name : selected.name;
    const twins = grouped?.get(slug);
    const multipleStyles = twins && Object.keys(twins).length > 1;
    const styleLinks = multipleStyles ? '<nav class="example-styles" aria-label="Example styling">'+Object.entries(twins).map(([key,item])=>
      '<a data-style="'+esc(key)+'" href="'+esc(href(selected,item))+'"'+(key===style?' aria-current="true"':'')+'>'+esc(styles[key])+'</a>').join("")+'</nav>' : "";
    const caption = variants.length === 1 && grouped?.size === 1 && slug === "hero" ? "" : '<strong>'+esc(current)+'</strong>';
    const hasIndex = variants.length > 1 || (grouped?.size ?? options.length) > 1;
    const button = variants.some(v=>v.imp?.examples?.length) ? "All examples" : "Sources";
    return '<section class="example-selection" aria-label="Example selection"><div class="example-toolbar">' +
      '<div class="example-heading"><div class="example-current">'+caption+'<span>'+esc(source)+(twins && !multipleStyles?' · '+esc(styles[style]):'')+'</span></div>'+styleLinks+'</div>'+
      (hasIndex ? '<button id="example-switch" type="button" aria-controls="example-index" aria-expanded="false">'+button+'</button>' : '')+'</div>' +
      (hasIndex ? '<div class="example-browser" id="example-index" role="region" aria-label="Example index" hidden></div>' : '')+'</section>';
  }

  function snapshot(id) {
    const panel = document.getElementById("example-index");
    if (!panel || panel.hidden || panel.dataset.asset !== id) return null;
    const sources = panel.querySelector(".chooser-sources"), options = panel.querySelector(".chooser-options");
    const focused = document.activeElement;
    return {
      source: sources?.querySelector('[aria-pressed="true"]')?.dataset.variant,
      sourceTop: sources?.scrollTop || 0, optionsTop: options.scrollTop,
      query: panel.querySelector("input")?.value || "",
      keyboardFocus: focused.matches(":focus-visible"),
      focus: focused.hasAttribute("data-style") ? "style" : focused.id === "example-switch" ? "trigger" : focused.matches('input') && panel.contains(focused) ? "search" :
        sources?.contains(focused) ? "source" : options.contains(focused) ? "option" : ""
    };
  }

  function reveal(button) {
    if (!button) return;
    const pane = button.closest(".chooser-sources,.chooser-options");
    const row = button.getBoundingClientRect(), area = pane.getBoundingClientRect();
    if (row.top < area.top) pane.scrollTop += row.top - area.top;
    else if (row.bottom > area.bottom) pane.scrollTop += row.bottom - area.bottom;
  }

  function bind(id, variants, selected, example, onChoose, previous) {
    const tabs = document.querySelector(".example-tabs");
    const options = selected.imp?.examples || [];
    const selectedBehaviors = behaviors(selected);
    const styleLinks = document.querySelector(".example-styles");
    const preferredStyle = selected.p === "base-ui" && example ? example.id.split("/")[1] : "css-modules";
    if (styleLinks) styleLinks.onclick = event => {
      const link = event.target.closest("a[data-style]");
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const item = selectedBehaviors.get(example.id.split("/")[0])[link.dataset.style];
      if (item !== example) onChoose(selected,item,event.detail === 0);
    };
    if (tabs) {
      const active = tabs.querySelector("[aria-current]");
      if (active) tabs.scrollLeft = Math.max(0,active.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2);
      tabs.onclick = event => {
        const link = event.target.closest("[data-example]");
        if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const item = options[Number(link.dataset.example)];
        if (item !== example) onChoose(selected,item,event.detail === 0);
      };
      return;
    }
    const trigger = document.getElementById("example-switch");
    if (!trigger) return;
    const browser = document.getElementById("example-index");
    browser.dataset.asset = id;
    const groups = new Map();
    for (const variant of variants) {
      if (!groups.has(variant.p)) groups.set(variant.p,[]);
      groups.get(variant.p).push(variant);
    }
    let inspecting, grouped;
    function sources() {
      if (variants.length === 1) return "";
      const items = [...groups.values()].map(group => {
        const heading = group.length > 1 && groups.size > 1 ? '<h3>' + esc(group[0].providerName) + '</h3>' : "";
        const rows = group.map(v => {
          const name = group.length > 1 ? v.imp?.label || v.providerName : v.name;
          return '<button type="button" data-variant="' + variants.indexOf(v) + '" aria-pressed="' + (v === inspecting) + '">' + esc(name) + '</button>';
        });
        return '<div>' + heading + rows.join("") + '</div>';
      });
      return '<div class="chooser-sources" role="group" aria-label="Source">' + items.join("") + '</div>';
    }
    function results(query = "") {
      const items = inspecting.imp?.examples || [], needle = query.trim().toLowerCase();
      const choices = grouped ? [...grouped].map(([slug,twins])=>[twins[preferredStyle] || Object.values(twins)[0],behaviorName(slug)])
        : items.map(item=>[item,label(item,inspecting.p,inspecting.r.title,items)]);
      const rows = choices.flatMap(([item,name]) => {
        if (!name.toLowerCase().includes(needle)) return [];
        const active = inspecting === selected && item === example;
        return ['<button type="button" data-example="' + items.indexOf(item) + '"' + (active ? ' aria-current="true"' : '') + '>' + esc(name) + '</button>'];
      });
      browser.querySelector(".chooser-options").innerHTML = rows.join("") || (items.length ? '<p role="status">No matching examples.</p>' : '<button type="button" data-reference>View source details</button>');
    }
    function renderChoices() {
      grouped = inspecting === selected ? selectedBehaviors : behaviors(inspecting);
      const total = grouped?.size ?? inspecting.imp?.examples?.length ?? 0;
      const search = total > 10 ? '<input type="search" aria-label="Find an example" placeholder="Find an example">' : '';
      browser.querySelector(".chooser-results").innerHTML = search +
        '<div class="chooser-options"'+(grouped?' data-behaviors':'')+' role="group" aria-label="Examples from ' + esc(inspecting.name) + '"></div>';
      results();
    }
    function close() {
      browser.hidden = true;
      trigger.setAttribute("aria-expanded","false");
      trigger.focus({preventScroll:true});
    }
    function expand(state) {
      inspecting = selected;
      browser.classList.toggle("has-sources",variants.length > 1);
      browser.innerHTML = sources() + '<div class="chooser-results"></div>';
      renderChoices();
      browser.hidden = false;
      trigger.setAttribute("aria-expanded","true");
      const source = browser.querySelector('.chooser-sources [aria-pressed="true"]'), input = browser.querySelector("input");
      if (source && state) source.closest(".chooser-sources").scrollTop = state.sourceTop;
      const sameSource = state && source?.dataset.variant === state.source;
      if (sameSource) {
        const chosen = example && (selectedBehaviors ? behaviorName(example.id.split("/")[0]) : label(example,selected.p,selected.r.title,options));
        if (input && state.query && chosen?.toLowerCase().includes(state.query.trim().toLowerCase())) {
          input.value = state.query;
          results(state.query);
        }
        browser.querySelector(".chooser-options").scrollTop = state.optionsTop;
      }
      const active = browser.querySelector(".chooser-options [aria-current],.chooser-options [data-reference]");
      reveal(source);
      reveal(active);
      if (state?.focus) {
        const focus = {source, option:active, style:styleLinks?.querySelector("[aria-current]"), search:input, trigger}[state.focus] || trigger;
        if (!state.keyboardFocus && focus.matches("button")) {
          focus.dataset.pointerFocus = "";
          focus.addEventListener("keydown",()=>focus.removeAttribute("data-pointer-focus"),{once:true});
          focus.addEventListener("blur",()=>focus.removeAttribute("data-pointer-focus"),{once:true});
        }
        focus.focus({preventScroll:true});
      }
    }
    trigger.onclick = () => browser.hidden ? expand() : close();
    if (previous) expand(previous);
    browser.onclick = event => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-variant")) {
        const index = Number(button.dataset.variant);
        if (variants[index] === inspecting) return;
        const next=variants[index],items=next.imp?.examples || [];
        const item=items.find(other=>example && other.id===example.id) || items.find(other=>other.id===next.r.defaultExample) || items.find(other=>other.module) || items[0];
        onChoose(next,item,event.detail===0);
      } else if (button.hasAttribute("data-example") || button.hasAttribute("data-reference")) {
        const item = inspecting.imp?.examples?.[Number(button.dataset.example)];
        if (inspecting !== selected || item !== example) onChoose(inspecting,item,event.detail === 0);
      }
    };
    browser.oninput = event => { if (event.target.matches("input")) results(event.target.value); };
    trigger.closest(".example-selection").onkeydown = event => {
      if (event.key === "Escape" && !browser.hidden) { event.preventDefault(); close(); return; }
      if (!browser.contains(event.target) || !["ArrowDown","ArrowUp","ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
      if (event.target.matches("input") && event.key !== "ArrowDown") return;
      const group = event.target.closest(".chooser-sources") || browser.querySelector(".chooser-options");
      const buttons = [...group.querySelectorAll("button")];
      if (!buttons.length) return;
      const columns = getComputedStyle(group).gridTemplateColumns.split(" ").length;
      if ((event.key==="ArrowRight" || event.key==="ArrowLeft") && columns===1) return;
      event.preventDefault();
      const index = buttons.indexOf(event.target);
      const step = {ArrowDown:columns,ArrowUp:-columns,ArrowLeft:-1,ArrowRight:1}[event.key] || 0;
      const next = index<0 || event.key==="Home" ? 0 : event.key==="End" ? buttons.length-1 : Math.min(buttons.length-1,Math.max(0,index+step));
      buttons[next].focus();
    };
  }
  return {toolbar,bind,snapshot};
})();
