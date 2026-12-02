"use strict";

const { families, sources, specimens } = window.formArchiveCatalog;
const familyNames = new Map(families.map(item => [item.id, item.name]));
const sourceById = new Map(sources.map(item => [item.id, item]));
const byId = new Map(specimens.map(item => [item.id, item]));
const main = document.querySelector("main");
const bookmark = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6.5 3.5h11v17L12 17l-5.5 3.5z" stroke-linejoin="round"/></svg>';
const shelf = "form-archive:saved:v1";
let saved = new Set();
try {
  const values = JSON.parse(localStorage.getItem(shelf) || "[]");
  if (Array.isArray(values)) saved = new Set(values.map(FACollection.canonicalId).filter(id => byId.has(id) || FACollection.index.has(id)));
} catch { /* This window can still keep a selection when persistent storage is unavailable. */ }
window.formArchiveCode = Object.create(null);
const loadingCode = new Map();
let listingHash = "", listOffset = 0, current = null;
let collectionReturn;
let detailId = "", activeTab = "anatomy", activePart = "", selectedCode = "markup", liveValues = "";
let activeSourceKind = "", downloadUrl = "", noticeTimer;

const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
function route() {
  const [path, query = ""] = (location.hash.slice(1) || "/").split("?");
  const [view = "", id = ""] = path.split("/").slice(1);
  return { view, id: view === "asset" ? FACollection.canonicalId(id) : id, params: new URLSearchParams(query) };
}
function announce(message) {
  const area = document.querySelector("#notice");
  area.textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { area.textContent = ""; }, 2600);
}
function saveButton(item) {
  const active = saved.has(item.id);
  return '<button class="icon" data-save="' + item.id + '" data-save-name="' + esc(item.name) + '" aria-pressed="' + active + '" aria-label="' + (active ? 'Remove bookmark for ' : 'Save ') + esc(item.name) + '" title="' + (active ? "Remove bookmark" : "Save") + '">' + bookmark + '</button>';
}
const icons = {
  home:'<path d="m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
  all:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
  components:'<rect x="3" y="4" width="18" height="15" rx="2"/><path d="M3 9h18M8 9v10"/>',
  motion:'<path d="m11 4 9 8-9 8zM4 7h3M2 12h5M4 17h3"/>',
  color:'<rect x="4" y="3" width="7" height="17" rx="2"/><path d="m12 7 4-2 3 5-6 5m3-2h4v7h-9"/><path d="M7.5 16h.01"/>',
  palettes:'<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M8 5v14m6-14v14"/>',
  type:'<path d="M3 5h12M9 5v15M6 20h6M14 11h7m-3.5 0v9"/>',
  layout:'<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M12 4v16m0-8h9"/>',
  patterns:'<path d="M3 7h4l2-3h3M3 17h4l2 3h3m-1-8h9m-4-4 4 4-4 4"/>',
  saved:'<path d="M6 3.5h12v17L12 17l-6 3.5z"/>',
  sources:'<path d="M3 5.5c3-1.2 6-1 9 1 3-2 6-2.2 9-1v14c-3-1.2-6-1-9 1-3-2-6-2.2-9-1zM12 6.5v14"/>',
  grid:'<rect x="3" y="4" width="8" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><path d="M3 15h8m3 0h7M3 19h5m6 0h5"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"/>',
  arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',
  left:'<path d="m15 5-7 7 7 7"/>',
  external:'<path d="M13 4h7v7m-9 2 9-9M10 6H5v13h13v-5"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  right:'<path d="m9 5 7 7-7 7"/>'
};
function icon(name) { return '<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>'; }
const introductions = {
  components:"Compare buttons, tabs, and command menus in their resting and active states.",
  motion:"Play and adjust easing, repetition, and scene transitions.",
  color:"Try palettes, explore color gamuts, and measure text contrast.",
  type:"Adjust type size and reveal order to compare readability.",
  layout:"Change widths and spacing to see how a layout responds.",
  patterns:"Try loading, success, error, and undo states."
};
const shelfPicks = {
  components:["press-button","tab-strip","accordion-stack"], motion:["easing-curves","orbit-loader","morph-icon"],
  color:["role-palette","oklch-gamut","contrast-pair"], type:["type-scale","kinetic-type"],
  layout:["bento-grid","snap-rail","spacing-rhythm"], patterns:["undo-toast","loading-states"]
};
const countOf = id => specimens.filter(item => item.family === id).length;
const field = document.querySelector("#search");
const directory = document.querySelector("#directory"), menu = document.querySelector("#browse-menu");
const smallScreen = matchMedia("(max-width: 800px)");
function searchPrompt(label) {
  field.setAttribute("aria-label",label);
  field.placeholder=smallScreen.matches?"Search":label;
}
smallScreen.addEventListener("change",()=>searchPrompt(field.getAttribute("aria-label")));
let extraPalettes = 0;
const roleLibrary = window.formArchiveCatalog.rolePalettes;
const swatchRoles = ["primary","secondary","accent","background","foreground"];
const editions = window.formArchiveCatalog.palettes.map(p => ({
  id:p.id,name:p.name,ko:p.ko,colors:p.colors,labels:[],source:"studio",url:"#/s/swatch-fan?mode=" + p.id
}));
const productPalettes = roleLibrary.sets.map(p => ({
  id:p.id,name:p.name,ko:p.ko,colors:swatchRoles.map(key => p.values[roleLibrary.roles.indexOf(key)]),labels:swatchRoles,
  source:"uupm",url:"#/s/role-palette?mode=" + p.id,searchValues:p.values
}));
const oklchPalettes=window.FAIndex.paletteScales.map(p=>({id:p.id,name:p.title,ko:p.group,colors:p.light,labels:[],source:"oklch",url:"#/asset/oklch-"+p.id,searchValues:[...p.light,...p.dark]}));
const radixPalettes=window.FAIndex.radixScales.map(p=>({id:p.id,name:p.title,ko:p.group,colors:p.light,labels:[],source:"radix",url:"#/asset/radix-colors-"+p.id,searchValues:p.values}));
const tailwindPalettes=window.FAIndex.tailwindScales.map(p=>({id:p.id,name:p.title,ko:"Tailwind",colors:p.light,labels:p.steps.map(String),source:"shadcn",url:"#/asset/shadcn-"+p.id,searchValues:p.values}));
const allPalettes = [...oklchPalettes,...radixPalettes,...tailwindPalettes,...editions,...productPalettes];
function linkTo(view = "", family = "", query = "", layout = "") {
  const p = new URLSearchParams();
  if (family) p.set("family", family);
  if (query) p.set("q", query);
  if (layout === "list") p.set("view", "list");
  return "#/" + (view || "studio") + (p.size ? "?" + p : "");
}
function navLink(id, label, href, count, group = false) {
  return '<a href="' + esc(href) + '" data-nav="' + id + '"' + (group ? ' data-family="' + id + '"' : '') + '>' + icon(id) + '<span>' + esc(label) + '</span>' + (count === undefined ? '' : '<small' + (id === "saved" ? ' id="saved-count"' : '') + '>' + count + '</small>') + '</a>';
}
function updateNav(section, family = "", caption = "") {
  FACollection.navigation(section==="all"?"studio":section,caption||familyNames.get(family)||"Studio");
  const title = caption || (family && familyNames.get(family)) || ({all:"All elements",saved:"Saved",sources:"Source notes",palettes:"Color palettes"}[section]);
  const crumbs = ['<a href="#/" aria-label="Library home">' + icon("home") + '</a>'];
  if (caption && family) crumbs.push('<a href="' + esc(linkTo("",family)) + '">' + esc(familyNames.get(family)) + '</a>');
  if (caption && section === "palettes") crumbs.push('<a href="#/palettes">Color palettes</a>');
  if (caption && section === "sources") crumbs.push('<a href="#/sources">Source notes</a>');
  crumbs.push('<span>' + esc(title) + '</span>');
  document.querySelector("#crumb").innerHTML = crumbs.join(icon("right"));
  const placeholder = current.view === "sources" ? "Search sources" : current.view === "palettes" ? "Search palettes" : "Search elements";
  searchPrompt(placeholder);
  field.value = ["","studio","saved","browse","sources","palettes"].includes(current.view) ? current.params.get("q") || "" : "";
}
function closeMenu() { if (menu.open) menu.close(); }
function positionDirectory() {
  if (!smallScreen.matches) closeMenu();
  document.querySelector(smallScreen.matches ? "#mobile-nav" : "#rail").append(directory);
}
document.querySelector("#menu-open").onclick = () => { if (!menu.open) { menu.showModal(); document.querySelector("#menu-open").setAttribute("aria-expanded","true"); } };
document.querySelector("#menu-close").onclick = closeMenu;
menu.addEventListener("click", e => { if (e.target === menu || e.target.closest("a")) closeMenu(); });
menu.addEventListener("close", () => document.querySelector("#menu-open").setAttribute("aria-expanded","false"));
smallScreen.addEventListener("change", positionDirectory);
positionDirectory();
function normalize(value) { return String(value).normalize("NFKC").toLocaleLowerCase().trim(); }
function words(query) { return normalize(query).split(/\s+/).filter(Boolean); }
const termIndex = new Map();
for (const source of sources) for (const [term, id] of source.terms || []) {
  if (!termIndex.has(id)) termIndex.set(id, []);
  termIndex.get(id).push(term);
}
const searchIndex = new Map(specimens.map(item => [item.id, normalize([item.id,item.name,...item.searchAliases,item.intent,familyNames.get(item.family),...item.tags,...(termIndex.get(item.id)||[]),...item.sources.map(id => sourceById.get(id).name)].join(" "))]));

function replaceViewParams(params) {
  const query = params.toString();
  listingHash = "#/" + current.view + (query ? "?" + query : "");
  history.replaceState(null, "", listingHash);
}
function stage(item) {
  return '<iframe sandbox="allow-scripts" loading="lazy" src="examples/' + item.id + '.html" title="' + esc(item.name) + ' preview"></iframe>';
}
function card(item) {
  const href = "#/s/" + item.id;
  return '<article class="card"><div class="stage">' + stage(item) + '</div><div class="card-meta"><a class="card-title" href="' + href + '" aria-label="View details for ' + esc(item.name) + '"><h3>' + esc(item.name) + icon("right") + '</h3></a>' + saveButton(item) + '</div></article>';
}
function viewButtons(isList) {
  return '<div class="view-buttons" aria-label="Display"><button data-view="grid" aria-pressed="' + !isList + '">' + icon("grid") + '<span>Preview</span></button><button data-view="list" aria-pressed="' + isList + '">' + icon("list") + '<span>List</span></button></div>';
}
function paletteCard(p) {
  const isProduct = p.source === "uupm";
  const href = current.view === "palettes" && p.url.startsWith("#/asset/")
    ? p.url + "?" + new URLSearchParams({back:"palettes" + (current.params.size ? "?" + current.params : "")})
    : p.url;
  const bands = p.colors.map((c,i) => {
    const label = (p.labels[i] ? p.labels[i] + " · " : "") + c;
    return '<button data-color="' + esc(c) + '" style="--pigment:' + esc(c) + '" title="Copy ' + esc(label) + '" aria-label="Copy ' + esc(label) + '"></button>';
  });
  return '<article class="palette"><div class="strips" aria-label="' + esc(p.name) + ' Color">' + bands.join("") + '</div><a href="' + esc(href) + '"><strong>' + esc(p.name) + '</strong><span>' + esc(isProduct ? '16 color roles' : p.colors.length + ' colors') + '</span></a></article>';
}
function paletteShelf() {
  return '<section class="shelf palettes"><div class="shelf-heading"><div class="shelf-label"><h2>Color palettes</h2><span>Click a swatch to copy its hex value.</span></div><a href="#/palettes">' + allPalettes.length + ' total ' + icon("arrow") + '</a></div><div class="palette-grid">' + editions.map(paletteCard).join("") + '</div></section>';
}
const paletteScopes = [["","All"],["oklch","OKLCH"],["radix","Radix Colors"],["shadcn","shadcn/ui"],["studio","Form Archive"],["uupm","UI UX Pro Max"]];
const paletteNotes = {
  oklch: "Light and dark scales",
  radix: "sRGB, Display P3 and alpha",
  shadcn: "Tailwind steps 50–950",
  studio: "Five-color sets",
  uupm: "Five of 16 roles shown"
};
function renderPalettes() {
  const scope = current.params.get("source") || "", terms = words(current.params.get("q") || "");
  const matches = allPalettes.filter(p => (!scope || p.source === scope) && terms.every(term => normalize([p.name,p.ko,p.source,...(p.searchValues || p.colors)].join(" ")).includes(term)));
  document.querySelector("#palette-count").textContent = matches.length + (matches.length===1 ? " palette" : " palettes");
  document.getElementById("palette-source").value=scope;
  const host = document.querySelector("#palette-sets");
  const limit = (scope || terms.length ? 18 : 6) + extraPalettes;
  let hasMore = false;
  host.innerHTML = paletteScopes.slice(1).map(([id,label]) => {
    const items = matches.filter(p => p.source === id);
    if (!items.length) return "";
    if (items.length > limit) hasMore = true;
    const all = !scope && items.length > limit ? '<button type="button" class="scope-all" data-palette-source="' + id + '" aria-label="View all ' + items.length + ' ' + label + ' palettes">All ' + items.length + ' '+icon("arrow")+'</button>' : "";
    const source = id === "uupm" && scope ? '<a href="#/source/uupm-colors">Source data</a>' : "";
    return '<section class="palette-scope"><header><h2>' + label + '</h2><span>' + paletteNotes[id] + '</span>' + all + source + '</header><div class="palette-grid">' + items.slice(0,limit).map(paletteCard).join("") + '</div></section>';
  }).join("") || '<div class="empty"><p>No palettes match your search.</p><button class="text-action" data-palette-reset>Show all palettes</button></div>';
  document.querySelector("#more-palettes").hidden = !hasMore;
}
function setPaletteSource(id, showAll = false) {
  if(id)current.params.set("source",id);else current.params.delete("source");
  replaceViewParams(current.params);
  extraPalettes=showAll ? allPalettes.filter(p=>p.source===id).length : 0;
  renderPalettes();
}
function paletteDirectory() {
  updateNav("palettes");
  listingHash = location.hash;
  const options=paletteScopes.map(([id,label])=>'<option value="'+id+'">'+(id?label:"All sources")+'</option>').join("");
  main.innerHTML = '<header class="catalog-heading directory-heading"><h1>Color palettes</h1><p class="collection-intro">Color scales and role palettes for interfaces.</p></header>' +
    '<div class="catalog-filters palette-toolbar"><label>Source<select id="palette-source" aria-label="Source">'+options+'</select></label><span class="index-count" id="palette-count" role="status"></span><a class="tool-entry" href="#/palettes/create">Palette tools '+icon("arrow")+'</a></div>' +
    '<div id="palette-sets"></div><button id="more-palettes" type="button">More palettes</button>';
  document.getElementById("palette-source").onchange=event=>setPaletteSource(event.target.value);
  document.querySelector("#more-palettes").onclick = () => {
    const visible = new Set([...hostLinks()].map(link => link.hash));
    extraPalettes += 36;
    renderPalettes();
    [...hostLinks()].find(link => !visible.has(link.hash))?.focus();
  };
  function hostLinks() { return document.querySelectorAll("#palette-sets .palette a"); }
  renderPalettes();
}
function galleryGroup(family, items, home, isList) {
  const name = familyNames.get(family), url = linkTo("",family);
  const heading = '<div class="shelf-heading"><h2>' + esc(current.params.get("family") === family && current.view !== "saved" ? (family === "color" ? "Color tools" : "Elements") : name) + '</h2>' + (home ? '<a href="' + esc(url) + '">' + countOf(family) + ' total ' + icon("arrow") + '</a>' : '') + '</div>';
  const entries = isList ? '<div class="index-items">' + items.map(item => '<div class="index-item"><a class="index-title" href="#/s/' + item.id + '"><b>' + esc(item.name) + '</b></a>' + saveButton(item) + '</div>').join("") + '</div>' : '<div class="cards">' + items.map(card).join("") + '</div>';
  return '<section class="shelf" aria-label="' + esc(name) + '">' + heading + entries + '</section>';
}
function renderCards() {
  const family = current.params.get("family") || "", query = current.params.get("q") || "", terms = words(query);
  const isSaved = current.view === "saved", isList = current.params.get("view") === "list";
  const home = !isSaved && !family && !terms.length && !isList;
  const entries = specimens.filter(item => (!isSaved || saved.has(item.id)) && (!family || item.family === family) && terms.every(term => searchIndex.get(item.id).includes(term)));
  const host = document.querySelector("#cards");
  const groups = families.map(f => {
    let items = entries.filter(item => item.family === f.id);
    if (!items.length) return "";
    if (home) items = (shelfPicks[f.id] || items.map(item => item.id)).map(id => byId.get(id)).filter(Boolean);
    if (isList) items.sort((a,b) => a.name.localeCompare(b.name,"en"));
    return galleryGroup(f.id,items,home,isList);
  });
  document.querySelector("#results-count").textContent = entries.length + " elements";
  document.querySelector("#clear").hidden = !terms.length;
  document.querySelector("#display").innerHTML = viewButtons(isList);
  const palette = !isList && !isSaved && !terms.length && (!family || family === "color") ? paletteShelf() : "";
  const empty = isSaved && !saved.size ? '<p>Save an element with its bookmark to find it here.</p><a class="link" href="#/">Browse all elements</a>' : '<p>No matching elements.</p><button class="text-action" data-reset>Clear filters</button>';
  const wanted = !isSaved && !family && terms.length ? allPalettes.filter(p => terms.every(term => normalize([p.name,p.ko,p.source,...(p.searchValues || p.colors)].join(" ")).includes(term))) : [];
  const matchingColors = wanted.length ? '<section class="shelf palettes"><div class="shelf-heading"><h2>Matching palettes</h2><a href="#/palettes?q=' + encodeURIComponent(query) + '">' + wanted.length + ' total ' + icon("arrow") + '</a></div><div class="palette-grid">' + wanted.slice(0,3).map(paletteCard).join("") + '</div></section>' : "";
  if (wanted.length) document.querySelector("#results-count").textContent = entries.length + " elements · " + wanted.length + " palettes";
  host.innerHTML = entries.length || wanted.length ? palette + matchingColors + groups.join("") : '<div class="empty">' + empty + '</div>';
}
function gallery() {
  const isSaved = current.view === "saved", family = current.params.get("family") || "";
  listingHash = location.hash || "#/";
  updateNav(isSaved ? "saved" : "all",family);
  const title = isSaved ? "Saved" : familyNames.get(family) || "Design element library";
  const intro = isSaved ? "Your bookmarks are stored in this browser." : introductions[family] || "Try a control, choose a color, or take the code with you.";
  const familySelect = isSaved ? '<label class="saved-filter">Category <select id="saved-family"><option value="">All</option>' + families.map(f => '<option value="' + f.id + '"' + (f.id === family ? ' selected' : '') + '>' + esc(f.name) + '</option>').join("") + '</select></label>' : "";
  main.innerHTML = '<header class="lead"><h1>' + esc(title) + '</h1><p>' + esc(intro) + '</p></header><div class="list-tools"><div><span id="results-count" role="status"></span>' + familySelect + '<button id="clear" class="text-action" data-clear-query>Clear search</button></div><div id="display"></div></div><div id="cards"></div>';
  if (isSaved) document.querySelector("#saved-family").onchange = e => { navigate(linkTo("saved",e.target.value,current.params.get("q"),current.params.get("view"))); };
  renderCards();
}
function codeFor(id) {
  if (window.formArchiveCode[id]) return Promise.resolve(window.formArchiveCode[id]);
  if (!loadingCode.has(id)) {
    const promise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "code/" + id + ".js";
      script.onload = () => resolve(window.formArchiveCode[id]);
      script.onerror = () => { loadingCode.delete(id); reject(new Error("Could not load the specimen source.")); };
      document.head.append(script);
    });
    loadingCode.set(id, promise);
  }
  return loadingCode.get(id);
}
function srcLink(source) { return '<a class="link" href="#/source/' + source.id + '">' + esc(source.name) + '</a>'; }
function related(ids) { return '<div class="tag-links">' + ids.map(id => '<a href="#/s/' + id + '">' + esc(byId.get(id).name) + '</a>').join("") + '</div>'; }
function block(title, body) { return '<section class="block"><h3>' + title + '</h3>' + body + '</section>'; }
function list(values) { return '<ul>' + values.map(value => '<li>' + esc(value) + '</li>').join("") + '</ul>'; }
function embedMarkup(item) {
  return '<iframe src="./' + item.id + '.html" title="' + esc(item.name) + '" loading="lazy" sandbox="allow-scripts" style="width:100%;height:320px;border:0"></iframe>';
}
function syncPart() {
  document.querySelector("#live-frame")?.contentWindow?.postMessage({type:"form-archive:inspect",part:activePart},"*");
}
function renderValues() {
  const box = document.querySelector("#values");
  if (!box) return;
  box.hidden = !liveValues;
  if (liveValues) document.querySelector("#current-css").textContent = liveValues;
}
function showInspector() {
  const item = byId.get(detailId), pane = document.querySelector("#inspector-content");
  document.querySelectorAll("[data-tab]").forEach(button => button.setAttribute("aria-pressed", button.dataset.tab === activeTab));
  if (activeTab === "anatomy") {
    pane.innerHTML = block("Anatomy", '<p class="inspect-hint">Select a part to highlight it in the preview.</p><div class="parts">' + item.parts.map(([key,label,note]) => '<button class="part" data-part-key="' + key + '" aria-pressed="' + (key === activePart) + '"><b>' + esc(label) + '</b>' + esc(note) + '</button>').join("") + '</div><span class="part-status" id="part-status" role="status"></span>') +
      block("States and behavior",list(item.states)) + block("What to check","<p>" + esc(item.check) + "</p>") +
      '<section class="block" id="values" hidden><h3>Current CSS</h3><pre class="codebox compact-code" id="current-css"></pre><button class="text-action" data-copy="css">Copy CSS</button></section>';
    renderValues(); syncPart();
  } else if (activeTab === "reuse") {
    const code = window.formArchiveCode[item.id];
    pane.innerHTML = block("Usage","<p>" + esc(item.use) + "</p>") + (item.install ? block("Packages",'<pre class="codebox compact-code">' + esc(item.install) + '</pre><button class="text-action" data-copy="install">Copy install command</button>') : '<p class="count">Native HTML and CSS' + (code?.markup.includes("<script>") ? " · JavaScript" : "") + '</p>') +
      (item.packages ? '<div class="filters"><button data-format="jsx" aria-pressed="' + (selectedCode === "jsx") + '">React example</button><button data-format="markup" aria-pressed="' + (selectedCode === "markup") + '">Styles and mount point</button></div>' : "") +
      '<pre id="source-code" class="codebox"></pre><div class="actions"><button data-copy="snippet">Copy displayed code</button><button data-copy="html">Copy full HTML</button>' + (downloadUrl ? '<a class="button-link primary" href="' + downloadUrl + '" download="' + item.id + '.html">Download HTML</a>' : '<span>Preparing HTML…</span>') + '</div>' +
      '<details class="block"><summary>Embed</summary><p>Place the downloaded HTML beside your page and use this snippet for each independent instance.</p><pre class="codebox" id="embed-code">' + esc(embedMarkup(item)) + '</pre><button class="text-action" data-copy="embed">Copy embed code</button></details>';
    document.querySelector("#source-code").textContent = code ? code[selectedCode] : "Loading source…";
  } else {
    pane.innerHTML = block(item.packages ? "Implementation source" : "How it is built", "<p>" + (item.packages ? esc(item.packages.join(", ")) + " The example bundles its dependencies. The downloaded HTML includes their license notices." : "Form Archive authored this standalone example using the references below.") + "</p>") +
      block("References",item.sources.map(id => { const source=sourceById.get(id); return '<div class="source-ref">' + srcLink(source) + '<p>' + esc(source.note) + '</p></div>'; }).join(""));
  }
}
function detail(item) {
  detailId = item.id; activeTab = "anatomy"; activePart = ""; liveValues = ""; selectedCode = item.packages ? "jsx" : "markup";
  const fromPalettes = listingHash.startsWith("#/palettes") || (!listingHash && current.params.has("mode") && ["swatch-fan","role-palette"].includes(item.id));
  updateNav(fromPalettes ? "palettes" : "all",fromPalettes ? "" : item.family,item.name);
  const back = listingHash || (fromPalettes ? "#/palettes" : linkTo("",item.family));
  main.innerHTML = '<a class="back" href="' + esc(back) + '">← ' + (back.startsWith("#/source/") ? "Source notes" : "Back to list") + '</a><header class="detail-head"><div><h1>' + esc(item.name) + '</h1><p>' + esc(item.intent) + '</p></div>' + saveButton(item) + '</header><div class="workbench"><section class="live" aria-label="Live example"><div class="live-bar"><h2>Preview</h2><a class="link" id="open-example" href="examples/' + item.id + '.html" target="_blank" rel="noopener">Open example ↗</a></div><iframe class="live-frame" id="live-frame" sandbox="allow-scripts" title="' + esc(item.name) + ' Study"></iframe>' + FAPreviewEditor.markup("HTML") + '</section><aside class="inspector" aria-label="Specimen details"><div class="toggle-row">' + [["anatomy","Anatomy"],["reuse","Code and export"],["origin","Source"]].map(([key,name]) => '<button data-tab="' + key + '">' + name + '</button>').join("") + '</div><div id="inspector-content"></div></aside></div><section class="related"><h2>Related elements</h2>' + related(item.related) + '</section>';
  const frame = document.querySelector("#live-frame");
  showInspector();
  codeFor(item.id).then(code => {
    if (document.querySelector("#live-frame") !== frame) return;
    downloadUrl = URL.createObjectURL(new Blob([code.html], {type:"text/html;charset=utf-8"}));
    frame.onload = () => {
      syncPart();
      const mode = current.params.get("mode");
      if (mode) frame.contentWindow.postMessage({type:"form-archive:mode", value:mode, role:current.params.get("role")}, "*");
    };
    function showDocument(html) {
      const end = html.lastIndexOf("</body>");
      frame.srcdoc = html.slice(0,end) + "<script>" + window.formArchiveInspector + "<\/script>" + html.slice(end);
    }
    const editedDocument = markup => code.html.replace(code.markup, () => markup);
    showDocument(code.html);
    FAPreviewEditor.bind(frame.parentElement.querySelector(".preview-editor"), {
      key:"studio/" + item.id, initial:code.markup,
      apply(markup) {
        showDocument(markup === null ? code.html : FAPreviewEditor.localDocument(editedDocument(markup)));
      },
      exportValue(markup) { FACollection.download(item.id + "-edited.html",editedDocument(markup),"text/html;charset=utf-8"); }
    });
    if (activeTab === "reuse") showInspector();
  }).catch(error => { if (frame.isConnected) { frame.parentElement.querySelector(".preview-editor").remove(); frame.src = "examples/" + item.id + ".html"; announce(error.message); } });
}
function sourceItems(source) {
  const ids = new Set((source.terms || []).map(([,id]) => id));
  for (const item of specimens) if (item.sources.includes(source.id)) ids.add(item.id);
  return [...ids];
}
function renderSourceList() {
  const query = document.querySelector("#search").value;
  const matches = sources.filter(s => (!activeSourceKind || s.kind === activeSourceKind) && words(query).every(term => normalize([s.name,s.note,s.kind,...(s.terms||[]).map(([t])=>t)].join(" ")).includes(term)));
  const groups=Map.groupBy(matches,source=>source.kind);
  const listing=[...groups].map(([kind,records])=>'<section class="reference-group"><h2>'+esc(kind)+'</h2>'+records.map(s=>
    '<a class="source-row" href="#/source/'+esc(s.id)+'" aria-labelledby="note-'+esc(s.id)+'"><strong class="source-title" id="note-'+esc(s.id)+'">'+esc(s.name)+'</strong><span class="source-note">'+esc(s.note)+'</span>'+icon("right")+'</a>'
  ).join("")+'</section>').join("");
  document.querySelector("#source-results").innerHTML=listing || '<div class="empty">No sources found.</div>';
  document.querySelector("#source-count").textContent=matches.length+(matches.length===1?" source":" sources");
}
function renderLinkRows() {
  const {entries}=window.formArchiveCatalog.requestedLinks;
  const terms=words(field.value), status=current.params.get("status");
  const matches=entries.filter(row=>(!status||row.status===status||row.statusKey===status)&&terms.every(term=>normalize([row.title,row.status,row.scope,...row.refs.flat(),...row.local.map(([name])=>name)].join(" ")).includes(term)));
  document.querySelector("#link-count").textContent=matches.length+(matches.length===1?" entry":" entries");
  document.querySelector(".further-collections").hidden=Boolean(status || terms.length);
  function resources(title,links,external){
    if(!links.length)return "";
    return '<div class="coverage-resources"><h3>'+title+'</h3><ul>'+links.map(([name,href])=>'<li><a href="'+esc(href)+'"'+(external?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc(name)+(external?icon("external"):'')+'</a></li>').join("")+'</ul></div>';
  }
  const groups=Map.groupBy(matches,row=>row.status);
  document.querySelector("#link-rows").innerHTML=[...groups].map(([name,rows])=>'<section class="coverage-group"><h2>'+esc(name)+'</h2><div>'+rows.toSorted((a,b)=>a.title.localeCompare(b.title,"en")).map(row=>
    '<details class="link-audit"'+(matches.length===1?' open':'')+'><summary><strong>'+esc(row.title)+'</strong>'+icon("right")+'</summary><div class="coverage-reading">'+row.scope.split("\n\n").map(paragraph=>'<p>'+esc(paragraph)+'</p>').join("")+resources("In the archive",row.local,false)+resources("Publisher links",row.refs,true)+'</div></details>'
  ).join("")+'</div></section>').join("")||'<p class="empty">No links match your search.</p>';
}
function linkAudit() {
  FACollection.navigation("links","Source coverage");
  searchPrompt("Search sources, URLs, and coverage");
  const {entries,furtherCollections}=window.formArchiveCatalog.requestedLinks;
  const statuses=[...new Map(entries.map(row=>[row.status,row.statusKey])).entries()];
  main.innerHTML='<header class="catalog-heading directory-heading"><h1>Source coverage</h1><p class="collection-intro">Find local examples, source files, and publisher links.</p></header><div class="catalog-filters coverage-filters"><label>Availability <select id="link-status" aria-label="Availability"><option value="">All</option>'+statuses.map(([s,key])=>'<option value="'+esc(s)+'"'+([s,key].includes(current.params.get("status"))?' selected':'')+'>'+esc(s)+'</option>').join("")+'</select></label><span class="index-count" id="link-count" role="status"></span></div><div id="link-rows"></div>';
  document.getElementById("link-status").onchange=event=>{
    const p=new URLSearchParams(current.params);
    if(event.target.value)p.set("status",event.target.value);else p.delete("status");
    navigate("#/links"+(p.size?"?"+p:""));
    document.getElementById("link-status").focus({preventScroll:true});
  };
  const further=document.createElement("details");
  further.className="further-collections";
  further.innerHTML='<summary>Examples on other sites'+icon("right")+'</summary><div>'+furtherCollections.map(row=>'<article><h3><a href="'+esc(row.url)+'" target="_blank" rel="noreferrer">'+esc(row.example)+icon("external")+'</a></h3><p>'+esc(row.detail)+'</p><small>'+esc(row.name)+' · <a href="'+esc(row.licenseUrl)+'" target="_blank" rel="noreferrer">'+esc(row.license)+'</a></small></article>').join("")+'</div>';
  main.append(further);
  renderLinkRows();
}
function sourceList() {
  updateNav("sources");
  const requestedKind = current.params.get("kind");
  const kind = ["Local video", "로컬 영상"].includes(requestedKind) ? "Video glossary" : requestedKind;
  activeSourceKind = sources.find(s=>s.kind===kind||s.kindKey===kind)?.kind || "";
  const options=[...new Set(sources.map(s=>s.kind))].map(kind=>'<option'+(activeSourceKind===kind?' selected':'')+'>'+esc(kind)+'</option>').join("");
  main.innerHTML='<header class="catalog-heading directory-heading"><h1>Source notes</h1><p class="collection-intro">The libraries, references, and guides behind the examples.</p></header><div class="catalog-filters"><label>Type<select id="source-kinds" aria-label="Type"><option value="">All types</option>'+options+'</select></label><span class="index-count" id="source-count" role="status"></span></div><div id="source-results"></div>';
  document.getElementById("source-kinds").onchange=event=>{
    activeSourceKind=event.target.value;
    if(activeSourceKind)current.params.set("kind",activeSourceKind);else current.params.delete("kind");
    replaceViewParams(current.params);
    renderSourceList();
  };
  renderSourceList();
}
function sourceDetail(source) {
  updateNav("sources","",source.name);
  listingHash = location.hash;
  const ids = sourceItems(source);
  const attribution = [
    source.checkedAt && "Checked " + source.checkedAt,
    source.license && "Repository license " + source.license,
    source.author && "Author " + source.author
  ].filter(Boolean).map(esc).join("  · ");
  main.innerHTML = '<a class="back" href="#/sources">Back to sources</a><div class="source-body"><header class="detail-head"><div><div class="eyeline">' + esc(source.kind) + '</div><h1>' + esc(source.name) + '</h1><p>' + esc(source.note) + '</p></div></header>' +
    (source.url ? '<div class="tag-links"><a target="_blank" rel="noopener noreferrer" href="' + esc(source.url) + '">Open source</a>' + (source.permalink ? '<a target="_blank" rel="noopener noreferrer" href="' + esc(source.permalink) + '">File at the pinned revision</a>' : '') + '</div>' : "") +
    block("Source record",'<p>' + attribution + '</p>' + (source.rev && source.file ? '<p><code>' + esc(source.file) + '</code></p><p><code>Git ' + esc(source.rev) + '</code></p>' + (source.fileSha256 ? '<p><code>SHA-256 ' + esc(source.fileSha256) + '</code></p>' : '') : '')) +
    (source.terms ? block("Video terms and examples",'<div class="term-list">' + source.terms.map(([term,id,mode]) => '<a href="#/s/' + id + (mode ? "?mode=" + encodeURIComponent(mode) : "") + '">' + esc(term) + '</a>').join("") + '</div>') : "") +
    block("Linked specimens", ids.length ? related(ids) : "<p>A reference for collecting related examples.</p>") + '</div>';
}
function navigate(hash) {
  if (hash !== location.hash) history.pushState(null,"",hash);
  renderRoute();
}
document.addEventListener("click",event => {
  const link = event.target.closest('a[href^="#/"]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === "_blank") return;
  event.preventDefault();
  navigate(link.getAttribute("href"));
});
function renderRoute() {
  FAComponentGallery.reset();
  const last = current;
  const returnTo = listingHash;
  closeMenu();
  if (downloadUrl) { URL.revokeObjectURL(downloadUrl); downloadUrl = ""; }
  if (last && ["","saved","palettes"].includes(last.view)) listOffset = window.scrollY;
  current = route(); detailId = "";
  const {view,id} = current;
  if (view === "asset" && ["browse","saved","palettes"].includes(last?.view)) {
    const href = "#/" + last.view + (last.id ? "/" + last.id : "") + (last.params.size ? "?" + last.params : "");
    collectionReturn = {href,scroll:window.scrollY};
  }
  const returning = last?.view === "asset" && location.hash === collectionReturn?.href;
  if (last && ["browse","saved","stories"].includes(view) && last.view===view && last.id===id && last.params.get("page")!==current.params.get("page")) {
    const filters = params => {const copy=new URLSearchParams(params); copy.delete("page"); copy.sort(); return copy.toString();};
    if (filters(last.params)===filters(current.params) && document.querySelector("#catalog-results")) {
      FACollection.turnPage();
      return;
    }
  }
  if (view === "s" && byId.has(id)) detail(byId.get(id));
  else if (view === "source" && sourceById.has(id)) sourceDetail(sourceById.get(id));
  else if (view === "sources") sourceList();
  else if (view === "links") linkAudit();
  else if (view === "palettes" && ["create","convert"].includes(id)) FAPaletteTools.render(id,current.params);
  else if (view === "palettes") { if (!(returning || (last?.view === "s" && location.hash === returnTo))) extraPalettes = 0; paletteDirectory(); }
  else if (view === "studio" || (!view && current.params.has("family"))) { gallery(); }
  else if ((!view && current.params.has("q")) || ["browse","asset","stories","saved",""].includes(view)) { FACollection.render(); }
  else {
    updateNav("all"); main.innerHTML = '<section class="lead"><h1>Item not found</h1><a class="link" href="#/">Browse all elements</a></section>';
  }
  document.title = (main.querySelector("h1")?.textContent || "Design element library") + " · Form Archive";
  if (last && !(view === "asset" && last.view === view && last.id === id)) {
    const previousItem = returning && [...main.querySelectorAll('a[href^="#/asset/"]')].find(link => link.tabIndex >= 0 && link.hash.split("?")[0] === "#/asset/" + last.id);
    (previousItem || main).focus({preventScroll:true});
    const studioReturn = last.view === "s" && (location.hash || "#/") === returnTo && ["","saved","palettes"].includes(view);
    window.scrollTo({top:returning ? collectionReturn.scroll : studioReturn ? listOffset : 0,behavior:"instant"});
  }
  if (view !== "asset") collectionReturn = undefined;
}
window.addEventListener("message", event => {
  if (!detailId || event.source !== document.querySelector("#live-frame")?.contentWindow || event.data?.type !== "form-archive:state") return;
  const data = event.data;
  const open = document.querySelector("#open-example");
  if (open && data.mode) {
    const state = new URLSearchParams({mode:data.mode});
    if (data.role) state.set("role",data.role);
    open.href = "examples/" + detailId + ".html#" + state;
  }
  if (liveValues !== data.css) { liveValues = data.css; renderValues(); }
  if (data.part === activePart) {
    const status = document.querySelector("#part-status");
    if (status) status.textContent = !activePart ? "" : data.count ? "Highlighting " + data.count + (data.count===1 ? " match" : " matches") : "This part is hidden in the current state.";
  }
});
async function copyText(text) {
  if (!text) throw new Error("There is no value to copy.");
  try { await navigator.clipboard.writeText(text); }
  catch {
    const prior = document.activeElement, field = document.createElement("textarea");
    field.value = text; field.style.cssText = "position:fixed;top:0;left:-300vw";
    document.body.append(field); field.select();
    const copied = document.execCommand("copy"); field.remove(); prior?.focus({preventScroll:true});
    if (!copied) throw new Error("Copy was blocked. Select the code or download the HTML.");
  }
}
document.addEventListener("click", async event => {
  const button = event.target.closest("button");
  if (!button) return;
  const data = button.dataset;
  if ("save" in data) {
    const id = data.save, removing = saved.has(id);
    if (removing) saved.delete(id); else saved.add(id);
    let persistent = true;
    try { localStorage.setItem(shelf, JSON.stringify([...saved])); } catch { persistent = false; }
    document.querySelector("#saved-count").textContent = saved.size;
    button.setAttribute("aria-pressed", !removing);
    button.setAttribute("aria-label", (removing ? "Save " : "Remove bookmark for ") + data.saveName);
    button.title = removing ? "Save" : "Remove bookmark";
    if (current.view === "saved") { FACollection.libraryRows(); (document.querySelector("#catalog-results [data-save],#catalog-results a") || main).focus({preventScroll:true}); }
    announce(persistent ? (removing ? "Bookmark removed." : "Saved.") : "Saved for this window. Browser storage is unavailable.");
  } else if ("color" in data) {
    try { await copyText(data.color); announce(data.color + " copied"); }
    catch { announce("Color value " + data.color); }
  } else if ("paletteSource" in data || "paletteReset" in data) {
    if ("paletteReset" in data) { current.params.delete("q"); field.value = ""; }
    setPaletteSource(data.paletteSource, "paletteSource" in data);
    if ("paletteReset" in data) field.focus();
    else document.getElementById("palette-source").focus();
  } else if ("view" in data) {
    if (data.view === "list") current.params.set("view","list"); else current.params.delete("view");
    replaceViewParams(current.params); updateNav(current.view === "saved" ? "saved" : "all",current.params.get("family") || ""); renderCards();
    document.querySelector('[data-view="' + data.view + '"]').focus({preventScroll:true});
  } else if ("clearQuery" in data || "reset" in data) {
    current.params.delete("q");
    if ("reset" in data) current.params.delete("family");
    replaceViewParams(current.params); gallery(); field.focus();
  } else if ("tab" in data) {
    activeTab = data.tab; activePart = ""; syncPart(); showInspector();
  } else if ("partKey" in data) {
    activePart = activePart === data.partKey ? "" : data.partKey;
    document.querySelectorAll("[data-part-key]").forEach(b => b.setAttribute("aria-pressed", b.dataset.partKey === activePart)); syncPart();
  } else if ("format" in data) { selectedCode = data.format; showInspector(); document.querySelector('[data-format="' + selectedCode + '"]').focus(); }
  else if ("copy" in data) {
    try {
      const item = byId.get(detailId), code = await codeFor(detailId);
      await copyText({css:liveValues, install:item.install, snippet:code[selectedCode], html:code.html, embed:embedMarkup(item)}[data.copy]);
      announce("Copied to clipboard.");
    } catch (error) { announce(error.message); }
  }
});
field.addEventListener("input", () => {
  if(current.view==="palettes" && current.id){navigate("#/palettes"+(field.value?"?"+new URLSearchParams({q:field.value}):""));field.focus();return;}
  if (["browse","stories","saved"].includes(current.view) || (!current.view && !current.params.has("family"))) {
    if (!current.view) {navigate("#/browse"+(field.value?"?q="+encodeURIComponent(field.value):""));field.focus();return;}
    current.params.delete("page");if(field.value)current.params.set("q",field.value);else current.params.delete("q");
    history.replaceState(null,"","#/"+current.view+(current.id?"/"+current.id:"")+(current.params.size?"?"+ current.params:""));
    FACollection.render();return;
  }
  if (!["","studio","sources","links","palettes"].includes(current.view)) return;
  if (field.value) current.params.set("q",field.value); else current.params.delete("q");
  replaceViewParams(current.params);
  if (current.view === "links") renderLinkRows();
  else if (current.view === "sources") renderSourceList();
  else if (current.view === "palettes") { extraPalettes = 0; renderPalettes(); }
  else renderCards();
});
document.querySelector("#find").onsubmit = event => {
  event.preventDefault();
  if (!["","studio","saved","browse","stories","sources","links","palettes"].includes(current.view)) navigate(FACollection.browse("",field.value?{q:field.value}:{}));
  else main.focus({preventScroll:true});
};
document.querySelector(".skip").onclick = event => { event.preventDefault(); main.focus(); };
document.addEventListener("keydown", event => {
  if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey && !event.target.closest("input,textarea,[contenteditable=true]") && document.querySelector("#search")) {
    event.preventDefault(); document.querySelector("#search").focus();
  }
});
window.addEventListener("hashchange", renderRoute);
renderRoute();
