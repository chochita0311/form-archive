import { english } from "./display-english.mjs";
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, readdir, copyFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const path = (...parts) => join(root, ...parts);
const read = relative => readFile(path(relative), "utf8");
const json = async relative => JSON.parse(await read(relative));
const encodeScript = script => script.replace(/<\/script/gi, "<\\/script");
const out = path("dist");
const pkg = await json("package.json");
const families = english(await json("catalog/families.json"));
const sources = (await json("catalog/sources.json")).map(source=>({...english(source),kindKey:source.kind}));
const rolePalettes = await json("catalog/palettes.json");
const paletteNames = await json("catalog/palette-names.json");
for (const set of rolePalettes.sets) set.ko = paletteNames[set.id] || set.name;
const specimens = [];
for (const family of families) {
  const entries = await json("catalog/" + family.id + ".json");
  specimens.push(...entries.map(entry => ({ ...english(entry), ko:entry.ko, searchAliases:[entry.ko,entry.intent,...entry.tags], family:family.id })));
}
const byId = new Set(specimens.map(item => item.id));
const sourceIds = new Set(sources.map(item => item.id));
const slug = /^[a-z][a-z0-9-]*$/;
function insist(condition, note) { if (!condition) throw new Error(note); }
insist(byId.size === specimens.length && sources.length === sourceIds.size, "Duplicate IDs in the catalog");
insist(sourceIds.has(rolePalettes.source) && rolePalettes.license.includes("Permission is hereby granted"), "Missing palette provenance");
insist(new Set(rolePalettes.sets.map(p => p.id)).size === rolePalettes.sets.length, "Duplicate palette ID");
insist(rolePalettes.roles.length === new Set(rolePalettes.roles).size && rolePalettes.roles.every(key => slug.test(key)), "Invalid palette roles");
for (const set of rolePalettes.sets) {
  insist(slug.test(set.id) && set.name && set.values.length === rolePalettes.roles.length, "Incomplete palette " + set.id);
  insist(set.values.every(value => /^#[0-9a-f]{6}$/i.test(value) || /^rgba\([0-9., ]+\)$/.test(value)), "Invalid color in " + set.id);
}
for (const source of sources) {
  insist(slug.test(source.id) && source.name && source.note && source.kind && (source.checkedAt || source.terms?.length), "Incomplete source " + source.id);
  for (const [, id] of source.terms || []) insist(byId.has(id), "Unknown term target " + id);
}
for (const entry of specimens) {
  for (const field of ["id", "name", "ko", "intent", "parts", "states", "check", "use", "tags", "sources", "related"]) {
    insist(entry[field]?.length, entry.id + " is missing " + field);
  }
  insist(slug.test(entry.id), "Invalid specimen slug " + entry.id);
  for (const id of entry.sources) insist(sourceIds.has(id), entry.id + " references unknown source " + id);
  for (const id of entry.related) insist(byId.has(id) && id !== entry.id, entry.id + " references invalid neighbor " + id);
  for (const [key, label, role] of entry.parts) insist(slug.test(key) && label && role, "Invalid part on " + entry.id);
}
const frameCSS = await read("web/frame.css");
const inspector = await read("web/inspect.js");
const presetScript = await read("web/preset.js");
const licenseCache = new Map();
async function licenses(inputs) {
  const notices = new Set();
  for (const input of Object.keys(inputs)) {
    if (!input.includes("node_modules/") || input.startsWith("(disabled):")) continue;
    let dir = dirname(resolve(root, input));
    while (dir.startsWith(root) && basename(dir) !== "node_modules") {
      if (!licenseCache.has(dir)) {
        const names = await readdir(dir);
        const file = names.find(name => /^licen[cs]e(?:\.md|\.txt)?$/i.test(name));
        licenseCache.set(dir, file ? await readFile(join(dir, file), "utf8") : null);
      }
      const license = licenseCache.get(dir);
      if (license) { notices.add(license.trim()); break; }
      dir = dirname(dir);
    }
  }
  return [...notices].join("\n\n");
}
async function bundleExample(entry) {
  const imports = ["react", "react-dom", ...entry.packages];
  for (const name of imports) insist(pkg.dependencies[name], entry.id + " needs a declared dependency for " + name);
  entry.install = "npm install " + imports.map(name => name + "@" + pkg.dependencies[name]).join(" ");
  const jsxPath = "./specimens/" + entry.id + ".jsx";
  const built = await build({
    absWorkingDir: root,
    stdin: {
      contents: "import { createRoot } from 'react-dom/client'; import Demo from '" + jsxPath + "'; createRoot(document.getElementById('root')).render(<Demo />);",
      resolveDir: root, loader: "jsx"
    },
    jsx: "automatic", bundle: true, write: false, minify: true, metafile: true,
    define: { "process.env.NODE_ENV": '"production"' }, legalComments: "inline"
  });
  const notice = await licenses(built.metafile.inputs);
  return "\n<script>\n" + encodeScript(built.outputFiles[0].text) + "\n</script>\n<script type=\"text/plain\" id=\"third-party-notices\">\n" + encodeScript(notice) + "\n</script>";
}
await Promise.all(["examples", "code", "fonts"].map(dir => mkdir(join(out, dir), { recursive: true })));
for (const entry of specimens) {
  const source = await read("specimens/" + entry.id + ".html");
  const markup = source.replace("<!-- @form-archive/role-palettes -->", () =>
    '<script type="application/json" id="role-palettes">' + encodeScript(JSON.stringify(rolePalettes)) + '</script>');
  let runtime = "";
  let jsx = "";
  if (entry.packages) {
    jsx = await read("specimens/" + entry.id + ".jsx");
    runtime = await bundleExample(entry);
  }
  for (const [key] of entry.parts) {
    insist((markup + jsx).includes('data-part="' + key + '"'), entry.id + " lacks the declared part " + key);
  }
  if (/data-preset|data-mode/.test(markup + jsx)) runtime += "\n<script>\n" + encodeScript(presetScript) + "\n</script>";
  const title = entry.name.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const doc = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' + title + ' · Form Archive</title>\n<style>\n' + frameCSS + '</style>\n</head>\n<body>\n' + markup + runtime + '\n</body>\n</html>\n';
  // Both the library and the exported file run this exact document. Inspection lives in the parent-controlled preview only.
  await writeFile(join(out, "examples", entry.id + ".html"), doc);
  await writeFile(join(out, "code", entry.id + ".js"), "window.formArchiveCode[" + JSON.stringify(entry.id) + "] = " + JSON.stringify({ markup, jsx, html: doc }) + ";\n");
}
const paletteMarkup = await read("specimens/swatch-fan.html");
const paletteData = paletteMarkup.match(/<script type="application\/json" id="palette-editions">([^<]+)<\/script>/);
insist(paletteData, "Missing swatch editions");
const palettes = JSON.parse(paletteData[1]);
for (const palette of palettes) {
  insist(slug.test(palette.id) && palette.name && palette.colors.length && palette.colors.every(hex => /^#[0-9a-f]{6}$/i.test(hex)), "Invalid swatches " + palette.id);
}
const coverage = await json("catalog/requested-links.json");
const requestedLinks = {
  date: coverage.date,
  furtherCollections: coverage.furtherCollections,
  entries: coverage.entries.map(({title, status, scope, local, refs}) => ({
    ...english({title, status, scope, local, refs}),
    statusKey: status
  }))
};
const catalog = { families, sources, specimens, palettes, rolePalettes, requestedLinks };
await writeFile(join(out, "catalog.js"), "window.formArchiveCatalog = " + JSON.stringify(catalog) + ";\n");
await writeFile(join(out, "inspect.js"), "window.formArchiveInspector = " + JSON.stringify(inspector) + ";\n");
for (const file of ["appearance.js", "pickers.js", "preview-editor.js", "app.js", "library.css"]) await copyFile(path("web", file), join(out, file));
const paletteTools=await build({
  absWorkingDir:root,entryPoints:["web/palette-tools.js"],format:"iife",globalName:"FAPaletteTools",
  platform:"browser",bundle:true,minify:true,write:false,metafile:true,
  define:{"process.env.NODE_ENV":'"production"'}
});
await writeFile(join(out,"palette-tools.js"),paletteTools.outputFiles[0].text+"\n/*\n"+(await licenses(paletteTools.metafile.inputs)).replaceAll("*/","* /")+"\n*/\n");
const font = path("node_modules", "@fontsource-variable/dm-sans");
await copyFile(join(font, "files", "dm-sans-latin-wght-normal.woff2"), join(out, "fonts", "dm-sans.woff2"));
await copyFile(join(font, "LICENSE"), join(out, "fonts", "dm-sans.woff2.LICENSE.txt"));

const { buildLibrary } = await import("./build-library.mjs");
await buildLibrary();

// Reloading the local entry opens a matching set of scripts and styles after a rebuild.
const shell=await read("web/index.html");
const shellAsset=/\b(?:src|href)="([\w./-]+\.(?:css|js))"/g;
const assetVersions=new Map();
for(const [,file] of shell.matchAll(shellAsset)){
  const digest=createHash("sha256").update(await readFile(join(out,file))).digest("hex");
  assetVersions.set(file,digest.slice(0,12));
}
await writeFile(join(out,"index.html"),shell.replace(shellAsset,(attribute,file)=>attribute.replace(file,file+"?v="+assetVersions.get(file))));
console.log(specimens.length + " specimens, " + sources.length + " sources. Open dist/index.html.");
