import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../../", import.meta.url));
const require = createRequire(import.meta.url);
const json = async file => JSON.parse(await readFile(file, "utf8"));
const save = (file, data) => writeFile(file, JSON.stringify(data) + "\n");
const names = id => id.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" ");

async function persist(id, packageName, meta, files, records) {
  const dir = path.join(root, "vendor", id);
  const pkg = path.join(root, "node_modules", packageName);
  const {version} = await json(path.join(pkg,"package.json"));
  await mkdir(dir, {recursive:true});
  await copyFile(path.join(pkg, "LICENSE"), path.join(dir, "LICENSE"));
  await save(path.join(dir, "files.json"), files);
  await save(path.join(root, "catalog/providers", id + ".json"), {...meta, version, license:"MIT", records});
}

const iconPackage = "@radix-ui/react-icons";
const dir = path.join(root, "node_modules", iconPackage);
const svgIcons = require(iconPackage);
const manifest = (await json(path.join(dir, "manifest.json"))).icons[":15"];
const map = await json(path.join(dir, "dist/react-icons.esm.js.map"));
const iconFiles = {};
const bySymbol = new Map(Object.keys(svgIcons).map(k => [k.slice(0,-4).toLowerCase(), k]));
const iconRecords = Object.keys(manifest).sort().map(id => {
  const symbol = bySymbol.get(id.replaceAll("-", "").toLowerCase());
  if (!symbol) throw Error("Missing Radix icon export: " + id);
  const tsx = "src/" + symbol + ".tsx";
  const source = map.sources.indexOf("../" + tsx);
  if (source < 0) throw Error("Missing original TSX: " + symbol);
  const vector = "svg/" + id + ".svg";
  iconFiles[tsx] = map.sourcesContent[source];
  iconFiles[vector] = renderToStaticMarkup(createElement(svgIcons[symbol], {xmlns:"http://www.w3.org/2000/svg"}));
  return {id, kind:"icon", title:names(id), group:"15 px", alias:symbol, vector,
    url:"https://www.radix-ui.com/icons", description:"15 × 15 SVG · " + symbol,
    implementations:[{id:"react", label:"Radix Icons", files:[vector,tsx], examples:[], import:"import { " + symbol + " } from '@radix-ui/react-icons'"}]};
});
if (iconRecords.length !== Object.keys(svgIcons).length) throw Error("Icon manifest and exports disagree");
await persist("radix-icons",iconPackage,{title:"Radix Icons",url:"https://www.radix-ui.com/icons",source:"https://github.com/radix-ui/icons"},iconFiles,iconRecords);

const packageName = "@radix-ui/colors";
const colors = require(packageName);
const scaleFiles = {};
const records = [];
const roots = [...Object.keys(colors).filter(k => /^[a-z]+$/.test(k)), "black", "white"].sort();
for (const id of roots) {
  const neutralAlpha = id === "black" || id === "white";
  const variants = [], originals = new Set();
  for (const [space,alpha] of [["sRGB",false],["sRGB",true],["Display P3",false],["Display P3",true]]) {
    if(neutralAlpha && !alpha) continue;
    const suffix=(space==="Display P3"?"P3":"")+(alpha?"A":"");
    const light=colors[id+suffix], dark=neutralAlpha?light:colors[id+"Dark"+suffix];
    if(!light || !dark)throw Error("Missing Radix color scale: "+id+suffix);
    const v={id:(space==="sRGB"?"srgb":"p3")+(alpha?"-alpha":""), label:space+(alpha?" · 알파":" · 불투명"),
      light:Object.values(light), dark:Object.values(dark)};
    // Names come from the CSS distribution, including --blue-a1 through --blue-a12.
    const cssFile=id+(alpha?"-alpha":"")+".css";
    const css=await readFile(path.join(root,"node_modules",packageName,cssFile),"utf8");
    v.variables=[...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)].slice(0,12).map(m=>m[1]);
    for(const file of [cssFile,...(neutralAlpha?[]:[id+"-dark"+(alpha?"-alpha":"")+".css"])]){
      originals.add(file);scaleFiles[file]=await readFile(path.join(root,"node_modules",packageName,file),"utf8");
    }
    variants.push(v);
  }
  const first=variants[0];
  records.push({id,title:names(id),kind:"palette",group:neutralAlpha?"Transparent overlays":"12-step scales",
    description:neutralAlpha?"모든 테마가 공유하는 투명도 12단계입니다.":"명암·투명도·색역별 12단계와 원본 CSS 변수입니다.", sharedModes:neutralAlpha,
    light:first.light,dark:first.dark,variants,url:"https://www.radix-ui.com/colors/docs/palette-composition/scales",
    implementations:[{id:"css",label:"Radix Colors",files:[...originals],examples:[]}]});
}
await persist("radix-colors",packageName,{title:"Radix Colors",url:"https://www.radix-ui.com/colors",source:"https://github.com/radix-ui/colors"},scaleFiles,records);
console.log(iconRecords.length + " icons, " + records.length + " color families");
