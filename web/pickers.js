/* The archive shell owns this list. Embedded component examples handle their own inputs. */
(() => {
  let field, list, scrollAtOpen, typedPrefix = "", typedAt = 0;

  function selectFor(target) {
    const select = target.closest?.("main select");
    return select && !select.multiple && select.size <= 1 && !select.disabled ? select : null;
  }

  function close() {
    if (!field) return;
    list.remove();
    field.removeAttribute("aria-activedescendant");
    field.removeAttribute("aria-controls");
    field.setAttribute("aria-expanded", "false");
    field = list = null;
    typedPrefix = "";
    document.body.style.removeProperty("--picker-space");
  }

  function highlight(index) {
    const row = list.children[index];
    if (!row || field.options[index].disabled) return;
    list.dataset.index = String(index);
    for (const option of list.children) option.toggleAttribute("data-active", option === row);
    field.setAttribute("aria-activedescendant", row.id);
    const bounds = list.getBoundingClientRect(), item = row.getBoundingClientRect();
    if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
    else if (item.top < bounds.top) list.scrollTop -= bounds.top - item.top;
  }

  function choose(index) {
    if (!field?.options[index] || field.options[index].disabled) return;
    const select = field, changed = select.selectedIndex !== index;
    select.selectedIndex = index;
    close();
    if (changed) {
      select.dispatchEvent(new Event("input", {bubbles:true}));
      select.dispatchEvent(new Event("change", {bubbles:true}));
    }
  }

  function open(select) {
    close();
    const height = Math.min(select.options.length * 36 + 8, 260, Math.floor(innerHeight * .45));
    const shift = Math.ceil(select.getBoundingClientRect().bottom + height + 14 - innerHeight);
    if (shift > 0) {
      const spare = document.documentElement.scrollHeight - innerHeight - scrollY;
      if (shift > spare) document.body.style.setProperty("--picker-space", (shift - spare) + "px");
      window.scrollBy({top:shift, behavior:"instant"});
    }
    field = select;
    scrollAtOpen = {x:scrollX, y:scrollY};
    field.focus({preventScroll:true});
    const bounds = field.getBoundingClientRect();
    list = document.createElement("div");
    list.id = "archive-picker-list";
    list.className = "archive-picker";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", field.getAttribute("aria-label") || field.labels?.[0]?.firstChild?.textContent?.trim() || "Options");
    Object.assign(list.style, {left:bounds.left+"px", top:(bounds.bottom+5)+"px", width:bounds.width+"px", maxHeight:Math.min(260,Math.max(36,innerHeight-bounds.bottom-12))+"px"});
    for (const option of field.options) {
      const row = document.createElement("div");
      row.id = "archive-option-" + option.index;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(option.selected));
      row.setAttribute("aria-disabled", String(option.disabled));
      row.textContent = option.label;
      row.addEventListener("pointerdown", event => event.preventDefault());
      row.addEventListener("click", () => choose(option.index));
      list.append(row);
    }
    document.body.append(list);
    field.setAttribute("aria-expanded","true");
    field.setAttribute("aria-controls",list.id);
    highlight(field.selectedIndex);
  }

  document.addEventListener("pointerdown", event => {
    if (list?.contains(event.target)) return;
    const select = selectFor(event.target);
    if (!select || event.button !== 0) { close(); return; }
    event.preventDefault();
    select.focus({preventScroll:true});
  }, true);
  document.addEventListener("click", event => {
    const select = selectFor(event.target);
    if (!select) return;
    event.preventDefault();
    if (select === field) close();
    else open(select);
  }, true);
  document.addEventListener("keydown", event => {
    const select = selectFor(event.target);
    if (!select) return;
    const key = event.key;
    if (key === "Tab" || key === "Escape") {
      if (list && key === "Escape") event.preventDefault();
      close();
      return;
    }
    if (key === "F4" || (event.altKey && key === "ArrowDown")) {
      event.preventDefault();
      if (list) close(); else open(select);
      return;
    }
    if (!list) {
      if ([" ", "Enter", "ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
        event.preventDefault();
        open(select);
      }
      return;
    }
    const index = Number(list.dataset.index), options = [...select.options];
    if (key === " " || key === "Enter") { event.preventDefault(); choose(index); return; }
    if (["Home", "End", "ArrowUp", "ArrowDown"].includes(key)) {
      event.preventDefault();
      const step = key === "End" || key === "ArrowUp" ? -1 : 1;
      let next = key === "Home" ? 0 : key === "End" ? options.length-1 : index+step;
      while (options[next]?.disabled) next += step;
      if (options[next]) highlight(next);
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      const now = performance.now();
      typedPrefix = (now - typedAt < 650 ? typedPrefix : "") + key.toLowerCase();
      typedAt = now;
      const ordered = options.slice(index+1).concat(options.slice(0,index+1));
      const match = ordered.find(o => !o.disabled && o.label.toLowerCase().startsWith(typedPrefix));
      if (match) highlight(match.index);
    }
  }, true);
  document.addEventListener("focusout", event => { if (event.target === field) close(); });
  document.addEventListener("wheel", event => { if (list && !list.contains(event.target)) close(); }, {capture:true,passive:true});
  document.addEventListener("scroll", event => {
    if (!list || list.contains(event.target)) return;
    if (event.target === document && scrollX === scrollAtOpen.x && scrollY === scrollAtOpen.y) return;
    close();
  }, {capture:true,passive:true});
  window.addEventListener("resize", close);
  window.addEventListener("hashchange", close);
})();
