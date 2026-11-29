import { readFile,writeFile,mkdir,readdir,cp,copyFile,stat,rm } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { english } from "./display-english.mjs";
import { createTopicIndex } from "./browse-topics.mjs";
import { buildPreviews } from "./build-previews.mjs";

const root=fileURLToPath(new URL("../",import.meta.url));
const out=path.join(root,"dist/library");
const base=(...parts)=>path.join(root,...parts);
const read=async name=>JSON.parse(await readFile(base(name),"utf8"));
const save=(name,data)=>writeFile(path.join(out,name),data);
const aliases={breadcrumbs:"breadcrumb",separator:"separator"};
async function providerStyles(id) {
  let css;
  if (id==="radix-primitives") {
    const families=["violet","mauve","blackA","green","red","gray","slate","purple","indigo"];
    const imports=families.map(name=>'@import "@radix-ui/colors/'+(name==="blackA"?"black-alpha":name)+'.css";');
    const tokens=families.flatMap(name=>Array.from({length:12},(_,i)=>"--color-"+name+(i+1)+":var(--"+(name==="blackA"?"black-a":name+"-")+(i+1)+");"));
    css=['@import "tailwindcss";',...imports,"@theme inline {"+tokens.join("\n")+"}"].join("\n");
  } else css=["base-ui","vaul"].includes(id)?'@import "tailwindcss";':await readFile(base("vendor",id,"original.css"),"utf8");
  const compiler=await compile(css,{base:root,onDependency(){}});
  const files=await read("vendor/"+id+"/files.json");
  const candidates=new Scanner({sources:[]}).scanFiles(Object.entries(files).filter(([k])=>/\.[jt]sx?$/.test(k)).map(([,content])=>({content,extension:"tsx"})));
  await save((id==="base-ui"?"primitives":id)+".css",compiler.build(candidates));
}
function componentPreview(provider,record,version,renderer,posters) {
  const preferred=provider==="vaul" && record.id==="drawer" ? "default-open"
    : provider==="magic-ui" && record.id==="lens" ? "lens-demo-3-3" : null;
  for(const impl of record.implementations || []) {
    const examples=impl.examples || [];
    const demo=examples.find(e=>preferred && e.id===preferred && e.module) || examples.find(e=>e.module);
    if(!demo) continue;
    const preview={impl:impl.id,id:demo.id,module:demo.module};
    for(const field of ["export","exportName","css","style","preset","direction","skin"])
      if(demo[field])preview[field]=demo[field];
    preview.signature=createHash("sha256").update(JSON.stringify([version,renderer,preview])).digest("hex").slice(0,16);
    const poster=posters[provider+"/"+record.id];
    if(poster?.signature===preview.signature)preview.poster=poster.images;
    return preview;
  }
}
const familyOrder=["component","loader","palette","style","font","pairing","icon","product","block","template","hook","layout","chart","motion","guide","stack","reference"];
async function packageNotices() {
  const lock=await read("package-lock.json"),groups=[];
  for(const location of Object.keys(lock.packages)){
    if(!location.includes("node_modules/"))continue;
    const folder=base(location);const entries=await readdir(folder).catch(()=>[]);
    const notices=entries.filter(n=>/^(license|licence|copying|notice)([.-].*)?$/i.test(n)).sort();
    if(!notices.length)continue;
    const info=lock.packages[location];
    const parts=await Promise.all(notices.map(n=>readFile(path.join(folder,n),"utf8").catch(()=>"")));
    groups.push(location+" ("+info.version+")\n"+parts.filter(Boolean).join("\n"));
  }
  await save("notices/dependencies.txt",groups.join("\n\n"));
}
export async function buildLibrary() {
  await mkdir(out,{recursive:true});
  for(const name of ["data","src","notices"])await mkdir(path.join(out,name),{recursive:true});
  const providers={};
  for(const file of (await readdir(base("catalog/providers"))).filter(n=>n.endsWith(".json")).sort())providers[file.slice(0,-5)]=await read("catalog/providers/"+file);
  const localExamples=await buildPreviews(providers);
  await packageNotices();
  for(const id of ["magic-ui","beautifului","base-ui","radix-primitives","rareui","vaul"])if(providers[id])await providerStyles(id);
  const fonts=await read("vendor/uupm/fonts.json"), fontNotices=await read("vendor/uupm/font-notices.json");
  for(const [id,notice] of Object.entries(fontNotices))await save("notices/font-"+id+".txt",notice);
  const groups=new Map(),provenance={};
  const descriptions=await read("catalog/component-descriptions.json");
  const topicIndex=createTopicIndex((await read("catalog/browse-topics.json")).families);
  const readings=await read("catalog/reading-sources.json");
  const media=await read("vendor/media/index.json");
  const mediaCredits=new Map(Object.values(media).filter(entry=>entry.component).map(entry=>[entry.component,{url:entry.source,label:entry.label}]));
  const rendererHash=createHash("sha256");
  for(const file of ["web/collection/preview.js","web/collection/preview.css","web/collection/preview.html","tools/capture-component-previews.mjs","dist/library/js/.build-id","vendor/media/index.json"])
    rendererHash.update(await readFile(base(file)));
  const renderer=rendererHash.digest("hex");
  const posters=await read("vendor/component-previews/index.json").catch(error=>{
    if(error.code!=="ENOENT")throw error;
    return {};
  });
  for(const [id,provider] of Object.entries(providers)) {
    const hasNotice=await stat(base("vendor",id,"LICENSE")).then(file=>file.isFile()).catch(()=>false);
    provenance[id]={hasNotice,title:provider.title,url:provider.url,version:provider.version,license:english(provider.license),count:provider.records.length,source:english(provider.source)};
    const records=provider.records.map(raw => {
      const row = english(raw);
      if (id==="magic-ui" && readings.magicSections[row.id]) row.publicPreview=readings.magicSections[row.id];
      if (id==="shadcn" && readings.registries[row.id]) row.registryCatalog=readings.registries[row.id];
      if (id==="jakub" && readings.guideNotes[row.id]) row.guidance=readings.guideNotes[row.id];
      if (id==="uupm" && readings.landingPurposes[row.id]) row.description=readings.landingPurposes[row.id];
      const credit=mediaCredits.get(id+"/"+row.id);
      if(credit)row.publicLinks=[...(row.publicLinks||[]),credit];
      if(id==="radix-primitives" && row.id==="context-menu")
        for(const impl of row.implementations || [])for(const example of impl.examples || [])if(example.module)example.skin="contrast";
      if(!row.description && descriptions[id+"/"+row.id])row.description=descriptions[id+"/"+row.id];
      if (row.group !== raw.group) row.groupKey = raw.group;
      if (row.title !== raw.title) row.sourceTitle = raw.title;
      if (row.alias !== raw.alias) row.sourceAlias = raw.alias;
      return row;
    });
    if (id==="radix-icons") {
      const vectors=await read("vendor/radix-icons/files.json");
      await mkdir(path.join(out,"radix-icons"),{recursive:true});
      for(const r of records) await save("radix-icons/"+r.id+".svg",vectors[r.vector]);
    }
    for(const [i,r] of records.entries()) {
      if(r.font && fonts[r.font])r.sample=fonts[r.font];
      if(r.kind==="pairing")r.samples=[r.fields["Heading Font"],r.fields["Body Font"]].map(f=>fonts[f]?{font:f,sample:fonts[f].sample,data:fonts[f].data}:null);
      const slug=aliases[r.id] || r.id;
      const key=r.kind==="component" && ["shadcn","astryx","base-ui","radix-primitives","radix-themes"].includes(id) ? "component-"+slug : id+"-"+r.id;
      const group=groups.get(key)||{id:key,title:r.title,kind:r.kind,providers:[],refs:[],terms:[],count:0,...topicIndex.describe(key,id,r)};
      if(!group.providers.includes(id))group.providers.push(id);
      group.terms.push(r.sourceAlias||"",r.groupKey||"",r.sourceTitle||"",r.alias||"",r.description?.slice(0,125)||"",r.group||"",r.group && r.kind==="stack"?r.title:"",r.fields?.Keywords?.slice(0,150)||"");
      if (r.registryEntries) group.terms.push(...r.registryEntries.map(entry=>entry.id));
      for (const impl of r.implementations||[]) if (["website","vue","svelte","vanilla","new-york-v4"].includes(impl.id)) group.terms.push(...impl.examples.map(example=>example.label));
      const live=r.implementations?.some(i=>i.examples?.some(e=>e.module||e.renderer==="loader"));
      const local=r.publicPreview?"Recorded preview":r.registryCatalog || r.guidance?"Local reference":r.access==="link"?"Source link":live?"Live example":r.kind==="palette"||r.vector||r.localHref||id==="uupm"?"Local reference":r.implementations?.length?"Source and docs":"Source link";
      const ref={p:id,b:Math.floor(i/40),id:r.id,group:r.groupKey||r.group,groupLabel:r.group,local};
      if(r.kind==="component"){
        ref.preview=componentPreview(id,r,provider.version,renderer,posters);
        ref.description=r.description || r.implementations?.find(impl=>impl.description)?.description || "";
      }
      group.refs.push(ref);
      group.count+=r.implementations?.reduce((sum,v)=>sum+(v.examples?.length||0),0)||0;
      groups.set(key,group);
    }
    for(let i=0;i<records.length;i+=40)await save("data/"+id+"-"+Math.floor(i/40)+".js","FAData("+JSON.stringify(id+"-"+Math.floor(i/40))+","+JSON.stringify(records.slice(i,i+40))+");");
    const source=base("vendor",id,"files.json");
    if(await stat(source).catch(()=>null)){
      const files={...await read("vendor/"+id+"/files.json"),...localExamples[id]};
      const shards={},idx={};let seq=0,size=0;
      for(const [name,body] of Object.entries(files)) {
        if(size>155000){seq++;size=0;}
        idx[name]=seq;(shards[seq]??={})[name]=body;size+=body.length;
      }
      await save("src/"+id+".js","FAData("+JSON.stringify("src-"+id)+","+JSON.stringify(idx)+");");
      for(const [key,rows] of Object.entries(shards))await save("src/"+id+"-"+key+".js","FAData("+JSON.stringify("src-"+id+"-"+key)+","+JSON.stringify(rows)+");");
    }
    const lic=base("vendor",id,"LICENSE");if(await stat(lic).catch(()=>null))await copyFile(lic,path.join(out,"notices",id+".txt"));
  }
  const list=[...groups.values()].sort((a,b)=>familyOrder.indexOf(a.kind)-familyOrder.indexOf(b.kind)||a.title.localeCompare(b.title,"en",{numeric:true}));
  for(const r of list)r.terms=[...new Set(r.terms.filter(Boolean))].join(" ");
  const stories=await read("vendor/astryx/stories.json");
  await save("stories.js",'FAData("stories",'+JSON.stringify(stories)+');');
  await save("index.js","window.FAIndex="+JSON.stringify({list,topics:{routes:topicIndex.routes,labels:topicIndex.labels},providers:provenance,stories:stories.length,tailwindScales:providers.shadcn.records.filter(r=>r.group==="Tailwind Colors").map(r=>({id:r.id,title:r.title,light:r.light,steps:r.steps,values:r.variants.flatMap(v=>v.light)})),paletteScales:providers.oklch.records.filter(r=>r.kind==="palette"),radixScales:providers["radix-colors"].records.map(r=>({id:r.id,title:r.title,group:"Radix Colors",light:r.light,dark:r.dark,values:[...new Set(r.variants.flatMap(v=>[...v.light,...v.dark]))]}))})+";");
  await save("media.js","window.FAMedia="+JSON.stringify(Object.fromEntries(Object.entries(media).map(([url,r])=>[url,r.file])))+";");
  const transfers=[["vendor/media","media"],["vendor/astryx/theme-fonts","theme-fonts"],["node_modules/@radix-ui/themes/styles.css","radix-themes.css"],
    ["vendor/shadcn/site.css","shadcn.css"],["vendor/loading/gallery.css","loading.css"],["vendor/shadcn/assets","assets"],["vendor/cmdk/assets","assets"],
    ["node_modules/@astryxdesign/core/src/reset.css","astryx-reset.css"],["node_modules/@astryxdesign/core/dist/astryx.css","astryx.css"],
    ["node_modules/@astryxdesign/theme-neutral/dist/theme.css","astryx-theme.css"],["node_modules/@astryxdesign/theme-neutral/fonts.css","astryx-fonts.css"],["node_modules/@astryxdesign/theme-neutral/fonts","fonts"],
    ["node_modules/@phosphor-icons/core/assets","glyphs"],["node_modules/@phosphor-icons/core/LICENSE","notices/phosphor.txt"],
    ["web/collection/preview.html","preview.html"],["web/collection/preview.css","preview.css"],
    ["web/collection/topics.js","topics.js"],["web/collection/readings.js","readings.js"],
    ["web/collection/reading.css","reading.css"],["vendor/reading-media","reading-media"],
    ["web/collection/studies.js","studies.js"],["web/collection/gallery.js","gallery.js"],["web/collection/catalog.js","catalog.js"],["web/collection/catalog.css","catalog.css"]
  ];
  if(Object.keys(posters).length){
    const folder=path.join(out,"component-previews");
    const here=await readdir(folder).catch(error=>{if(error.code!=="ENOENT")throw error;return [];});
    const used=new Set(Object.values(posters).flatMap(row=>Object.values(row.images)));
    await mkdir(folder,{recursive:true});
    for(const name of used)await copyFile(base("vendor/component-previews",name),path.join(folder,name));
    await copyFile(base("vendor/component-previews/index.json"),path.join(folder,"index.json"));
    for(const name of here)if(/^[a-z0-9-]+\.jpg$/.test(name) && !used.has(name))await rm(path.join(folder,name));
  }
  for(const [src,dest] of transfers)await cp(base(src),path.join(out,dest),{recursive:true,force:true});
  console.log(list.length+" catalog families and records, "+Object.keys(providers).length+" providers");
}
