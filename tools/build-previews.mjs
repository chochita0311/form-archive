import { sliderRecipes } from "./slider-recipes.mjs";
import { numberFlowPresentations, radixChoiceRecipes, vaulPresentations } from "./example-presentations.mjs";
import { frameworkPresentations, numberFlowCompiler } from "./number-flow-frameworks.mjs";
import { build, transformSync as transformCSS } from "esbuild";
import postcss from "postcss";
import { transformSync } from "@swc/core";
import { createHash } from "node:crypto";
import { readFile, readdir, mkdir, writeFile, copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const where = (...parts) => path.join(root, ...parts);
const read = file => readFile(where(file), "utf8");
const hash = value => createHash("sha256").update(value).digest("hex");
const suffixes = ["", ".tsx", ".ts", ".jsx", ".js", ".json", "/index.tsx", "/index.ts", "/index.js"];
const posix = path.posix;
// The archive has its own appearance switch. Keep the publisher's colors and
// specificity, but select its dark rules using the iframe's chosen appearance.
function baseUIStyles(css) {
  const flat=transformCSS(css,{loader:"css",supported:{nesting:false}}).code;
  const sheet=postcss.parse(flat);
  sheet.walkAtRules("media",query=>{
    if(!/^\(prefers-color-scheme:\s*dark\)$/.test(query.params))return;
    query.walkRules(rule=>{
      rule.selectors=rule.selectors.map(selector=>':where(html[data-appearance="dark"]) '+selector);
    });
    query.replaceWith(...query.nodes);
  });
  return sheet.toString();
}
const nextLink = 'import React from "react"; export default React.forwardRef(function Link({href,as,prefetch,replace,scroll,shallow,locale,passHref,legacyBehavior,...props}, ref){return <a ref={ref} href={typeof href==="string"&&href.startsWith("#")?href:"#"} {...props}/>})';
const nextImage = 'import React from "react"; export default function Image({src,fill,priority,quality,unoptimized,loader,placeholder,blurDataURL,style,...props}){const s=typeof src==="string"?src:src?.src;return <img {...props} src={s?.startsWith("/")?"assets"+s:s} style={fill?{position:"absolute",inset:0,width:"100%",height:"100%",...style}:style}/> }';
const nextFont = 'export function Vazirmatn(){return {className:"preview-vazirmatn",style:{fontFamily:"Vazirmatn, sans-serif"}}}';
const adaptIcons = (source) => {
  if (!source.includes("icon-placeholder")) return source;
  const icons = new Set();
  const result = source.replace(/<IconPlaceholder\b([^>]*?)\/>/gs, (tag, attrs) => {
    const icon = attrs.match(/\blucide=["']([A-Za-z0-9]+)["']/)?.[1];
    if (!icon) return tag;
    icons.add(icon);
    return "<FA" + icon + attrs.replace(/\s+(lucide|hugeicons|tabler|phosphor|remixicon)=["'][^"']*["']/g,"") + "/>";
  });
  return result + "\nimport { " + [...icons].map(i=>i+" as FA"+i).join(", ") + " } from 'lucide-react';";
};

export async function buildPreviews(providers, blockFiles) {
  const out = where("dist/library"), bundleDir=path.join(out,"js");
  await mkdir(bundleDir,{recursive:true});
  const providerIds=Object.keys(providers).filter(id=>providers[id].records.some(r=>r.implementations?.some(i=>i.examples?.some(e=>e.entry))));
  const raw={}, files={};
  for (const id of providerIds) {
    raw[id]=await read("vendor/"+id+"/files.json");
    files[id]=JSON.parse(raw[id]);
  }
  const generated = {};
  const hook = providers.cmdk.records.find(row=>row.id==="use-command-state").implementations[0].examples[0];
  hook.entry=hook.previewFile="archive/search-state.tsx";
  hook.label="Search commands";
  hook.adaptation="Form Archive supplies a command menu for the publisher’s search-state snippet.";
  generated.cmdk={[hook.entry]:await read("specimens/cmdk-search-state.tsx")};
  Object.assign(files.cmdk,generated.cmdk);
  generated["number-flow"] = {
    ...numberFlowPresentations(providers["number-flow"], files["number-flow"]),
    ...frameworkPresentations(providers["number-flow"], files["number-flow"])
  };
  generated.vaul = vaulPresentations(providers.vaul, files.vaul);
  Object.assign(files["number-flow"], generated["number-flow"]);
  Object.assign(files.vaul, generated.vaul);
  for(const [name,content] of Object.entries(blockFiles))files.shadcn[name]??=content;
  if (files["radix-primitives"]) {
    generated["radix-primitives"] = {
      ...sliderRecipes(providers["radix-primitives"], files["radix-primitives"], await read("web/collection/slider-recipe.css")),
      ...radixChoiceRecipes(providers["radix-primitives"], files["radix-primitives"])
    };
    Object.assign(files["radix-primitives"], generated["radix-primitives"]);
  }
  const runtime = await read("web/collection/runtime.jsx");
  const boot = await read("web/collection/preview.js");
  const entries = new Map();
  for(const id of providerIds) for(const rec of providers[id].records) for(const impl of rec.implementations || []) for(const example of impl.examples || []) {
    if (!example.entry) continue;
    const key=id+":"+example.entry;
    example.module="e-"+hash(key).slice(0,16);
    entries.set(example.module,key);
  }
  const stamp=hash([await read("tools/build-previews.mjs"),await read("tools/number-flow-frameworks.mjs"),await read("package-lock.json"),runtime,JSON.stringify(generated),JSON.stringify(blockFiles),...Object.values(raw), ...entries.keys()].join("\n"));
  const cache=path.join(bundleDir,".build-id");
  const names=await readdir(bundleDir),chunks=await readdir(path.join(bundleDir,"chunks")).catch(()=>[]);
  const existing=new Set([...names,...chunks.map(c=>"chunks/"+c)]);
  const previous=await readFile(path.join(bundleDir,".outputs.json"),"utf8").then(JSON.parse).catch(()=>[]);
  const cached=(await readFile(cache,"utf8").catch(()=>""))===stamp && previous.length>0 && previous.every(f=>existing.has(f));
  if (!cached) {
    const inputs=Object.fromEntries([["runtime","preview:runtime"],...Array.from(entries,([id,key])=>[id,"preview:"+key])]);
    const virtual = {dynamic:'import React from "react"; export default function dynamic(load,options={}){const Lazy=React.lazy(load),Loading=options.loading;return function LocalDynamic(props){return <React.Suspense fallback={Loading?<Loading/>:null}><Lazy {...props}/></React.Suspense>}}',styles:'export const STYLES=[{name:"nova",title:"Nova"}]',fonts:'export const FONTS=[{value:"geist",name:"Geist"}]',params:'export function useDesignSystemSearchParams(){return [{iconLibrary:"lucide",style:"nova",base:"radix",theme:"neutral",font:"geist",fontHeading:"geist"}]}',link:nextLink,image:nextImage,font:nextFont,placeholder:'import React from "react"; import { Circle } from "lucide-react"; export function IconPlaceholder({lucide,hugeicons,tabler,phosphor,remixicon,...props}){return <Circle {...props}/>}'};
    const plugin={name:"archive-source", setup(b){
      b.onResolve({filter:/^preview:/},args=>{
        const name=args.path.slice(8);
        if(name==="runtime")return {path:name,namespace:"fa-bridge"};
        const colon=name.indexOf(":");return {namespace:name.slice(0,colon),path:name.slice(colon+1)};
      });
      b.onLoad({filter:/.*/,namespace:"fa-bridge"},args=>({contents:args.path==="runtime"?runtime:virtual[args.path],loader:"tsx",resolveDir:root}));
      for (const id of providerIds) {
        const source=files[id];
        b.onResolve({filter:/.*/,namespace:id},async args=>{
          const q=args.path;
          if(id==="base-ui"&&q.startsWith("@base-ui/react"))return b.resolve(q.replace("@base-ui/react","base-ui-current"),{resolveDir:root,kind:args.kind});
          if(id==="magic-ui"&&q==="@/lib/utils")return {namespace:id,path:"registry/lib/utils.ts"};
          if(id==="magic-ui"&&q==="lucide-react")return b.resolve("magic-lucide",{resolveDir:root,kind:args.kind});
          if(id==="astryx" && q==="lucide-react")return b.resolve("astryx-lucide",{resolveDir:root,kind:args.kind});
          if(id==="shadcn" && q==="@/registry/styles")return {namespace:"fa-bridge",path:"styles"};
          if(id==="shadcn" && q==="@/app/(create)/lib/fonts")return {namespace:"fa-bridge",path:"fonts"};
          if(q.endsWith("/lib/search-params"))return {namespace:"fa-bridge",path:"params"};
          if(q.startsWith("next/") || q.endsWith("/icon-placeholder")){
            const bridge={"next/link":"link","next/image":"image","next/font/google":"font","next/dynamic":"dynamic"}[q] || (q.endsWith("/icon-placeholder")?"placeholder":null);
            if(bridge) return {namespace:"fa-bridge",path:bridge};
          }
          if(q.startsWith(".")||q.startsWith("@/")) {
            const target=q.startsWith("@/")?q.slice(2).replace(/^registry\//,"styles/"):posix.normalize(posix.join(posix.dirname(args.importer),q));
            const style=args.importer.match(/styles\/([^/]+)/)?.[1] || ((args.importer.match(/examples\/(base|aria|radix)\//)?.[1]||"base")+"-nova");
            const candidates=[id==="number-flow"&&q.startsWith("@/")?"site/src/"+q.slice(2):target,q.startsWith("@/")&&id!=="shadcn"?q.slice(2):target,target,q.startsWith("@/")?q.slice(2):target,target.replace(/^styles\/bases\/(base|aria|radix)\//,"styles/$1-rhea/"),target.replace(/^components\/ui\//,"styles/"+style+"/ui/"),target.replace(/^hooks\//,"styles/"+style+"/hooks/")];
            for(const prefix of candidates)for(const suffix of suffixes) if(Object.hasOwn(source,prefix+suffix)) return {path:prefix+suffix,namespace:id};
            return {errors:[{text:"Missing "+id+" path "+q+" from "+args.importer}]};
          }
        });
        b.onLoad({filter:/.*/,namespace:id},args=>{
          let contents=source[args.path];
          if(id==="base-ui" && args.path.endsWith(".css") && contents.includes("prefers-color-scheme"))contents=baseUIStyles(contents);
          if(id==="shadcn") {
            contents=adaptIcons(contents);
            contents=contents.replace(/(["'])(\/(?:avatars|images|examples)\/[^"']+\.(?:png|svg|jpg|jpeg|webp))\1/g,(_m,quote,asset)=>quote+"assets"+asset+quote);
          }
          return {contents,loader:args.path.endsWith(".module.css")?"local-css":args.path.endsWith(".css")?"css":args.path.endsWith(".json")?"json":args.path.match(/\.(ts|js|jsx)$/)?.[1]||"tsx",resolveDir:root};
        });
      }
    }};
    const result=await build({entryPoints:inputs,plugins:[numberFlowCompiler(files["number-flow"]),plugin],bundle:true,format:"esm",splitting:true,jsx:"automatic",target:"es2022",platform:"browser",absWorkingDir:root,outdir:bundleDir,entryNames:"[name]",chunkNames:"chunks/[hash]",assetNames:"assets/[hash]",loader:{".wasm":"binary"},treeShaking:true,minify:true,write:false,legalComments:"inline",logLevel:"silent",define:{"process.env.NODE_ENV":'"production"',"__VUE_OPTIONS_API__":"true","__VUE_PROD_DEVTOOLS__":"false","__VUE_PROD_HYDRATION_MISMATCH_DETAILS__":"false"}});
    await mkdir(path.join(bundleDir,"chunks"),{recursive:true});
    for(const file of result.outputFiles) {
      if(file.path.endsWith(".js")){
        const code=transformSync(file.text,{jsc:{target:"es2022"},module:{type:"systemjs"},minify:true,isModule:true}).code;
        await writeFile(file.path,code);
      }else {await mkdir(path.dirname(file.path),{recursive:true});await writeFile(file.path,file.contents);}
    }
    await writeFile(path.join(bundleDir,".outputs.json"),JSON.stringify(result.outputFiles.map(f=>path.relative(bundleDir,f.path))));
    await writeFile(cache,stamp);
  }
  const sheets=new Set((await readdir(bundleDir)).filter(f=>f.endsWith(".css")).map(f=>f.slice(0,-4)));
  for(const id of providerIds)for(const rec of providers[id].records)for(const imp of rec.implementations||[])for(const ex of imp.examples||[])if(sheets.has(ex.module))ex.css=true;
  await copyFile(where("node_modules/systemjs/dist/s.min.js"),path.join(out,"system.js"));
  await writeFile(path.join(out,"preview.js"),boot);
  console.log(entries.size+" distinct imported example modules"+(cached?" (cached)":""));
  return generated;
}
