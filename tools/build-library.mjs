import { appendFile,readFile,writeFile,mkdir,readdir,cp,copyFile,stat,rm } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { english } from "./display-english.mjs";
import { createTopicIndex } from "./browse-topics.mjs";
import { buildPreviews } from "./build-previews.mjs";
import { attachDetailSources, shadcnBlockSources } from "./detail-sources.mjs";
import { buildMotionArticles } from "./motion-public-previews.mjs";

const root=fileURLToPath(new URL("../",import.meta.url));
const out=path.join(root,"dist/library");
const base=(...parts)=>path.join(root,...parts);
const read=async name=>JSON.parse(await readFile(base(name),"utf8"));
const save=(name,data)=>writeFile(path.join(out,name),data);
const aliases={breadcrumbs:"breadcrumb",separator:"separator"};
async function writeSources(id,files){
  const shards=[],index={};let size=0;
  for(const [name,body] of Object.entries(files)){
    if(!shards.length || size>155000){shards.push({});size=0;}
    index[name]=shards.length-1;shards.at(-1)[name]=body;size+=body.length;
  }
  await save("src/"+id+".js","FAData("+JSON.stringify("src-"+id)+","+JSON.stringify(index)+");");
  for(const [number,rows] of shards.entries())await save("src/"+id+"-"+number+".js","FAData("+JSON.stringify("src-"+id+"-"+number)+","+JSON.stringify(rows)+");");
}
async function buildGalleryStudies(providers, readings) {
  const folder = base("specimens", "gallery");
  const [frame, frameScript, featureCSS, featureScript] = await Promise.all(
    ["frame.css","frame.js","feature-card.css","feature-card.js"].map(file => readFile(path.join(folder,file),"utf8"))
  );
  await mkdir(path.join(out,"studies"), {recursive:true});
  const documents = {};
  const photoDir=base("specimens","motion","photos");
  const photos=await Promise.all((await readdir(photoDir)).filter(name=>name.endsWith(".jpg")).sort().map(async name=>
    "data:image/jpeg;base64,"+(await readFile(path.join(photoDir,name))).toString("base64")
  ));
  const patterns=new Map();
  for(const [family,slugs] of Object.entries(await read("catalog/motion-patterns.json"))){
    for(const slug of slugs){
      if(patterns.has(slug))throw Error("Duplicate motion study: "+slug);
      patterns.set(slug,family);
    }
  }
  for (const provider of ["motion","magic-ui","mobbin","aceternity-ui"]) {
    for (const row of providers[provider].records) {
      const feature = provider === "magic-ui";
      const pattern=row.id.replace(/^(js|react|vue)-/,"");
      const family=provider==="motion" && patterns.get(pattern);
      if(family==="geometry")row.studyMedium="Canvas geometry";
      if(family==="field" && pattern.includes("watercolour"))row.studyMedium="Watercolour filter";
      const study = feature ? readings.magicSections[row.id]?.study : provider==="motion" ? readings.motionStudies[pattern] || (family && pattern) : row.archivePattern;
      if (!study || row.implementations?.some(impl => impl.examples?.some(example => example.module))) continue;
      const slug = study.replace(/^studio\//,"");
      const file = "studies/" + slug + ".html";
      row.studyFile = file;
      if (Object.hasOwn(documents,file)) continue;
      if (study.startsWith("studio/")) {
        documents[file] = await readFile(base("dist","examples",slug+".html"),"utf8");
      } else {
        let fragment;
        if(family==="primitive"){
          const name=pattern.replace(/^(?:base|radix)-/,"");
          const component=({dropdown:"menu","context-menu":"menu","radio-group":"radio","layout-animation":"switch",toolbar:"toggle-group"})[name] || name;
          const dir=base("specimens","motion","primitives");
          const shared=await readFile(path.join(dir,"base.css"),"utf8");
          fragment=(await readFile(path.join(dir,component+".html"),"utf8")).replace("<style>","<style>\n"+shared+"\n").replaceAll("{{pattern}}",pattern);
        }else{
          fragment=family ? (await readFile(base("specimens","motion",family+".html"),"utf8")).replaceAll("{{pattern}}",pattern) : await readFile(path.join(folder,slug+".html"),"utf8");
        }
        if(family==="pointer")fragment=fragment.replace("getPointerPhotos()",pattern==="cursor-custom-content"?"{{photos}}":"[]");
        if(fragment.includes("{{photos}}")){
          // Keep the interaction readable before the photographs embedded for offline use.
          fragment=fragment.replaceAll("{{photos}}","getStudyPhotos()").replace(/<\/script>\s*$/,()=>
            "\n  function getStudyPhotos(){return "+JSON.stringify(photos)+";}\n</script>\n");
        }
        const [style, body] = fragment.split("</style>");
        if (!style.startsWith("<style>") || !body?.includes("<main")) throw Error("Incomplete gallery study: "+slug);
        const title = row.title.replaceAll("&","&amp;").replaceAll("<","&lt;");
        documents[file] = [
          '<!doctype html>','<html lang="en" id="thumbnail">','<head>','<meta charset="utf-8">',
          '<meta name="viewport" content="width=device-width, initial-scale=1">',
          '<title>'+title+' · Form Archive study</title>', '<style>',frame.trim(),
          feature ? featureCSS.trim() : "", style.slice("<style>".length).trim(), '</style>', '</head>', '<body>',
          body.trim(), '<script>', feature ? featureScript.trim() : "", frameScript.trim(), '</script>', '</body>', '</html>', ''
        ].join("\n");
      }
      await save(file,documents[file]);
    }
  }
  await writeSources("form-archive",documents);
}
function resolveAceternityBlocks(records, studies) {
  const byId = new Map(records.map(row => [row.id, row]));
  for (const [galleryId, study] of Object.entries(studies)) {
    const gallery = byId.get(galleryId);
    const formerId = "registry-" + study.registryId;
    const listing = byId.get(formerId);
    const entries = new Map();
    for (const entry of [...(gallery?.registryEntries || []), ...(listing?.registryEntries || [])]) {
      entries.set(entry.type + "/" + entry.id, entry);
    }
    if (gallery?.kind !== "block" || !entries.has("registry:block/" + study.registryId)) {
      throw new Error("Aceternity block is missing its gallery page or verified registry entry: " + galleryId);
    }
    byId.set(galleryId, {
      ...gallery, description: study.description, archiveStudy: study.study, registryEntries: [...entries.values()],
      ...(listing ? {formerListing: {id: formerId, group: listing.group}} : {})
    });
    byId.delete(formerId);
  }
  return [...byId.values()];
}
async function providerStyles(id) {
  let css;
  if (id==="radix-primitives") {
    const families=["violet","mauve","blackA","green","red","gray","slate","purple","indigo"];
    const imports=families.map(name=>'@import "@radix-ui/colors/'+(name==="blackA"?"black-alpha":name)+'.css";');
    const tokens=families.flatMap(name=>Array.from({length:12},(_,i)=>"--color-"+name+(i+1)+":var(--"+(name==="blackA"?"black-a":name+"-")+(i+1)+");"));
    css=['@import "tailwindcss";',...imports,"@theme inline {"+tokens.join("\n")+"}"].join("\n");
  } else css=["base-ui","vaul","number-flow"].includes(id)?'@import "tailwindcss";':await readFile(base("vendor",id,"original.css"),"utf8");
  if(id==="base-ui")css+='\n@custom-variant dark (&:where([data-appearance="dark"] *));';
  if(id==="number-flow")css+="\n"+await readFile(base("web/collection/number-flow.css"),"utf8");
  const compiler=await compile(css,{base:root,onDependency(){}});
  const files=await read("vendor/"+id+"/files.json");
  const candidates=new Scanner({sources:[]}).scanFiles(Object.entries(files).filter(([k])=>/\.(?:[jt]sx?|svelte|vue|astro)$/.test(k)).map(([file,content])=>({content,extension:file.split(".").pop()})));
  await save((id==="base-ui"?"primitives":id)+".css",compiler.build(candidates));
}
function componentPreview(provider,record,version,renderer,posters) {
  const preferred=provider==="vaul" && record.id==="drawer" ? "default-open"
    : provider==="magic-ui" && record.id==="lens" ? "lens-demo-3-3" : record.defaultExample;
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
  const readings=await read("catalog/reading-sources.json");
  // The personal snapshot is optional. A fresh checkout still links to each public article.
  const publicMotion=await read("vendor/motion/public-source.local.json").catch(error=>{
    if(error.code==="ENOENT")return {};
    throw error;
  });
  const publishedFiles={};
  for(const row of providers.motion.records){
    if(row.motionGallery.access!=="Free")continue;
    row.motionGallery.live=row.url.replace("https://motion.dev/examples/","https://examples.motion.dev/").replace(/\/(js|react|vue|svelte)-/,"/$1/");
    const article=publicMotion[row.id];
    if(!article)continue;
    if(article.url!==row.url || article.live!==row.motionGallery.live || article.files?.length!==1 || !article.files[0]?.trim())throw Error("Check Motion public source: "+row.id);
    const format=article.live.split("/")[3];
    const name={js:"index.html",react:"Example.tsx",vue:"Example.vue",svelte:"Example.svelte"}[format];
    if(!name)throw Error("Unknown Motion example format: "+article.live);
    row.publishedFile=row.id+"/"+name;
    publishedFiles[row.publishedFile]=article.files[0];
  }
  await writeSources("motion-public",publishedFiles);
  const aceternity=providers["aceternity-ui"];
  aceternity.records=resolveAceternityBlocks(aceternity.records,readings.aceternityBlocks);
  const blocks=await shadcnBlockSources(providers.shadcn);
  const localExamples=await buildPreviews(providers,blocks.runtime);
  await buildGalleryStudies(providers,readings);
  await buildMotionArticles(root,out,providers.motion.records,publicMotion);
  const detailSources=await attachDetailSources(providers,readings);
  const flowSheet="archive/number-flow-preview.css";
  detailSources["number-flow"]={...detailSources["number-flow"],[flowSheet]:await readFile(base("web/collection/number-flow.css"),"utf8")};
  for(const row of providers["number-flow"].records){
    row.sourceFiles=[...new Set([...(row.sourceFiles||[]),"site/src/assets/main.css",flowSheet])];
  }
  Object.assign(detailSources.shadcn,blocks.originals);
  await writeSources("7ovr",detailSources["7ovr"]);
  await packageNotices();
  for(const id of ["magic-ui","beautifului","base-ui","radix-primitives","rareui","vaul","number-flow"])if(providers[id])await providerStyles(id);
  const fonts=await read("vendor/uupm/fonts.json"), fontNotices=await read("vendor/uupm/font-notices.json");
  for(const [id,notice] of Object.entries(fontNotices))await save("notices/font-"+id+".txt",notice);
  const groups=new Map(),provenance={},assetAliases={};
  const descriptions=await read("catalog/component-descriptions.json");
  const topicIndex=createTopicIndex((await read("catalog/browse-topics.json")).families);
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
      if (id==="magic-ui" && readings.magicSections[row.id]) {
        const {url,description,recording,poster}=readings.magicSections[row.id];
        row.publicPreview={url,description,recording,poster};
      }
      if (id==="shadcn" && readings.registries[row.id]) row.registryCatalog=readings.registries[row.id];
      if (id==="jakub" && readings.guideNotes[row.id]) row.guidance=readings.guideNotes[row.id];
      if (id==="uupm" && readings.landingPurposes[row.id]) row.description=readings.landingPurposes[row.id];
      const credit=mediaCredits.get(id+"/"+row.id);
      if(credit)row.publicLinks=[...(row.publicLinks||[]),credit];
      if(id==="radix-primitives" && row.id==="context-menu")
        for(const impl of row.implementations || [])for(const example of impl.examples || [])if(example.module)example.skin="contrast";
      const caption=descriptions[id+"/"+row.id];
      if(caption && (!row.description || id==="base-ui"))row.description=caption;
      if(caption)row.caption=caption;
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
      if(r.formerListing){
        const alias=id+"-"+r.formerListing.id;
        if(Object.hasOwn(assetAliases,alias))throw new Error("Duplicate former asset ID: "+alias);
        assetAliases[alias]=key;
        group.terms.push(alias);
      }
      if(!group.providers.includes(id))group.providers.push(id);
      if(r.motionGallery){
        const {platform,access,apis=[],integrations=[]}=r.motionGallery;
        group.motion={platform,access};
        group.terms.push(platform,access,...apis,...integrations);
      }
      group.terms.push(r.sourceAlias||"",r.groupKey||"",r.sourceTitle||"",r.alias||"",r.description?.slice(0,125)||"",r.group||"",r.group && r.kind==="stack"?r.title:"",r.fields?.Keywords?.slice(0,150)||"");
      if (r.registryEntries) group.terms.push(...r.registryEntries.map(entry=>entry.id));
      for (const impl of r.implementations||[]) if (["website","vue","svelte","vanilla","new-york-v4"].includes(impl.id)) group.terms.push(...impl.examples.map(example=>example.label));
      const live=r.implementations?.some(i=>i.examples?.some(e=>e.module||e.renderer==="loader"));
      const local=r.studyFile || r.archiveStudy?"Archive study":r.relatedAsset?"Related example":r.publicPreview?"Publisher demo":r.directory || r.archiveLink || r.registryCatalog || r.guidance?"Local reference":r.publishedFile || r.sourceFiles?.length?"Local source":r.access==="link"?"Source link":live?"Live example":r.kind==="palette"||r.vector||r.localHref||id==="uupm"?"Local reference":r.implementations?.length?"Source and docs":"Source link";
      const exampleCount=r.implementations?.reduce((sum,impl)=>sum+(impl.examples?.length||0),0)||0;
      const ref={p:id,b:Math.floor(i/40),id:r.id,group:r.groupKey||r.group,groupLabel:r.group,local};
      if (r.studyFile) ref.studyFile=r.studyFile;
      if (r.publicPreview?.poster) ref.publisherPoster=r.publicPreview.poster;
      if (id==="magic-ui" && r.studyFile){
        ref.studyLabel=readings.magicSections[r.id].studyLabel;
        group.terms.push(ref.studyLabel);
      }
      if (r.publishedFile) ref.hasSource=true;
      if (r.offlineMotion) ref.local="Motion example";
      if ((id==="motion" || id==="magic-ui") && (r.studyFile || live || r.relatedAsset || r.offlineMotion)) ref.runnable=true;
      if(exampleCount)ref.count=exampleCount;
      if(r.formerListing)ref.formerGroup=[provider.records[i].formerListing.group,r.formerListing.group];
      if(r.kind==="component"){
        let rendererKey=renderer;
        if(id==="number-flow")rendererKey+=await readFile(base("dist/library/number-flow.css"),"utf8");
        if(r.previewAsset){
          const image=await readFile(base("vendor",id,"assets",r.previewAsset));
          rendererKey+=createHash("sha256").update(image).digest("hex");
        }
        ref.preview=componentPreview(id,r,provider.version,rendererKey,posters);
        ref.description=r.caption || r.description || r.implementations?.find(impl=>impl.description)?.description || "";
      }
      group.refs.push(ref);
      group.count+=exampleCount;
      groups.set(key,group);
    }
    for(let i=0;i<records.length;i+=40)await save("data/"+id+"-"+Math.floor(i/40)+".js","FAData("+JSON.stringify(id+"-"+Math.floor(i/40))+","+JSON.stringify(records.slice(i,i+40))+");");
    const source=base("vendor",id,"files.json");
    const hasVendor=await stat(source).then(file=>file.isFile(),error=>{if(error.code==="ENOENT")return false;throw error;});
    if(hasVendor || detailSources[id]){
      await writeSources(id,{...(hasVendor?await read("vendor/"+id+"/files.json"):{}),...localExamples[id],...detailSources[id]});
    }
    const lic=base("vendor",id,"LICENSE");if(await stat(lic).catch(()=>null))await copyFile(lic,path.join(out,"notices",id+".txt"));
  }
  const list=[...groups.values()].sort((a,b)=>familyOrder.indexOf(a.kind)-familyOrder.indexOf(b.kind)||a.title.localeCompare(b.title,"en",{numeric:true}));
  for(const alias of Object.keys(assetAliases))if(groups.has(alias))throw new Error("Former asset ID is still in the catalog: "+alias);
  for(const r of list)r.terms=[...new Set(r.terms.filter(Boolean))].join(" ");
  const stories=await read("vendor/astryx/stories.json");
  await save("stories.js",'FAData("stories",'+JSON.stringify(stories)+');');
  await save("index.js","window.FAIndex="+JSON.stringify({list,assetAliases,topics:{routes:topicIndex.routes,labels:topicIndex.labels},providers:provenance,stories:stories.length,tailwindScales:providers.shadcn.records.filter(r=>r.group==="Tailwind Colors").map(r=>({id:r.id,title:r.title,light:r.light,steps:r.steps,values:r.variants.flatMap(v=>v.light)})),paletteScales:providers.oklch.records.filter(r=>r.kind==="palette"),radixScales:providers["radix-colors"].records.map(r=>({id:r.id,title:r.title,group:"Radix Colors",light:r.light,dark:r.dark,values:[...new Set(r.variants.flatMap(v=>[...v.light,...v.dark]))]}))})+";");
  await save("media.js","window.FAMedia="+JSON.stringify(Object.fromEntries(Object.entries(media).map(([url,r])=>[url,r.file])))+";");
  const transfers=[["vendor/media","media"],["vendor/astryx/theme-fonts","theme-fonts"],["node_modules/@radix-ui/themes/styles.css","radix-themes.css"],
    ["vendor/shadcn/site.css","shadcn.css"],["vendor/loading/gallery.css","loading.css"],["vendor/shadcn/assets","assets"],["vendor/cmdk/assets","assets"],
    ["node_modules/@astryxdesign/core/src/reset.css","astryx-reset.css"],["node_modules/@astryxdesign/core/dist/astryx.css","astryx.css"],
    ["node_modules/@astryxdesign/theme-neutral/dist/theme.css","astryx-theme.css"],["node_modules/@astryxdesign/theme-neutral/fonts.css","astryx-fonts.css"],["node_modules/@astryxdesign/theme-neutral/fonts","fonts"],
    ["node_modules/@phosphor-icons/core/assets","glyphs"],["node_modules/@phosphor-icons/core/LICENSE","notices/phosphor.txt"],
    ["vendor/beautifului/assets","assets"],["vendor/magic-ui/assets","assets"],
    ["web/collection/preview.html","preview.html"],
    ["web/collection/examples.js","examples.js"],["web/collection/topics.js","topics.js"],["web/collection/readings.js","readings.js"],
    ["web/collection/block-studies.js","block-studies.js"],["web/collection/block-studies.css","block-studies.css"],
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
  // The detail layout and its scroll hint do not run in compact card previews.
  const previewStyles=await Promise.all(["preview.css","detail-preview.css"].map(file=>readFile(base("web/collection",file),"utf8")));
  await save("preview.css",previewStyles.join("\n"));
  await appendFile(path.join(out,"preview.js"),"\n"+await readFile(base("web/collection/detail-preview.js"),"utf8"));
  console.log(list.length+" catalog families and records, "+Object.keys(providers).length+" providers");
}
