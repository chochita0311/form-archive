import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url));
const read=file=>readFile(path.join(root,file),"utf8");
const json=async file=>JSON.parse(await read(file));

// The published Nova registries include these block entry points but omit their cards.
// Keep the upstream source readable and resolve its UI imports to the corresponding Nova style for playback.
export async function shadcnBlockSources(provider) {
  const originals=await json("vendor/shadcn/preview-blocks.json");
  const runtime={};
  const nova=key=>key.replace(/^registry\/bases\/(aria|base|radix)\//,"styles/$1-nova/");
  for(const [key,body] of Object.entries(originals)){
    runtime[nova(key)]=body.replaceAll(/@\/registry\/bases\/(aria|base|radix)\//g,"@/registry/$1-nova/");
  }
  for(const id of ["preview","preview-02","preview-03"]){
    const row=provider.records.find(row=>row.id==="block-"+id);
    for(const impl of row.implementations){
      const dir="registry/bases/"+impl.id+"/blocks/"+id+"/";
      const entry=dir+"index.tsx";
      const companions=Object.keys(originals).filter(key=>key.startsWith(dir)&&key!==entry);
      impl.files.push(...companions);
      if(!companions.length){
        impl.description="The publisher’s "+impl.label+" entry contains a placeholder. The Radix UI version includes the chat examples.";
        continue;
      }
      impl.examples.push({id:"block-"+id, label:"Preview", entry:nova(entry), file:impl.files[0], style:impl.id+"-nova",
        url:"https://github.com/shadcn-ui/ui/tree/"+provider.version+"/apps/v4/"+dir.slice(0,-1)});
    }
  }
  return {originals,runtime};
}

function loaderFiles(entry, bank) {
  const found=new Set([entry]);
  for(const file of found){
    for(const [,request] of bank[file].matchAll(/(?:from\s+|import\s*)["'](\.\.?\/[^"']+)["']/g)){
      const prefix=path.posix.join(path.posix.dirname(file),request).replace(/\.js$/,"");
      const dependency=["",".ts",".tsx","/index.ts"].map(ext=>prefix+ext).find(key=>Object.hasOwn(bank,key));
      if(!dependency)throw Error("Missing loader import "+request+" in "+file);
      found.add(dependency);
    }
  }
  return [...found];
}

// These are readable source files, independent of the bundler's executable entry points.
export async function attachDetailSources(providers, readings) {
  const banks={};
  const registry=await json("vendor/7ovr/registry.json");
  const entries=readings.registries["directory-7ovr"].items;
  if(Object.keys(registry).length!==entries.length)throw Error("7Ovr source inventory changed");
  banks["7ovr"]={};
  for(const entry of entries){
    const item=registry[entry.id];
    if(item?.name!==entry.id || item.meta?.tier!=="free")throw Error("Missing free registry entry "+entry.id);
    entry.sourceFiles=item.files.map(file=>{
      if(typeof file.content!=="string" || !file.content.trim())throw Error("Missing 7Ovr file "+file.path);
      const key=entry.id+"/"+file.path;
      banks["7ovr"][key]=file.content;return key;
    });
    if(!entry.sourceFiles.length){
      if(!item.cssVars)throw Error("Empty 7Ovr item "+entry.id);
      const key=entry.id+"/index.json";
      banks["7ovr"][key]=JSON.stringify(item,null,2)+"\n";entry.sourceFiles=[key];
    }
  }
  const guides=await json("vendor/jakub/guides.json");
  banks.jakub=guides.files;
  for(const row of providers.jakub.records){
    const guide=guides.records[row.id];
    if(!guide)continue;
    row.sourceFiles=guide.files;
    readings.guideNotes[row.id].sourceUrl=guide.url;
    if(row.id==="outtrue-single-export-default")readings.guideNotes[row.id].historical=true;
  }
  const form=providers.shadcn.records.find(row=>row.id==="form");
  const file="new-york-v4/ui/form.tsx";
  banks.shadcn={[file]:await read("vendor/shadcn/"+file)};
  for(const impl of form.implementations){
    impl.description="The "+impl.label+" Nova registry lists Form without implementation files. Choose New York v4 to read the React Hook Form component.";
  }
  form.implementations.unshift({id:"new-york-v4",label:"New York v4",files:[file],examples:[],
    url:"https://github.com/shadcn-ui/ui/blob/"+providers.shadcn.version+"/apps/v4/registry/"+file,
    description:"Form context and accessible field labels for React Hook Form in the New York v4 registry."});
  const loaders=await json("vendor/loading/files.json");
  for(const row of providers.loading.records){
    const impl=row.implementations[0];impl.files=loaderFiles(impl.files[0],loaders);
  }
  for(const row of providers.astryx.records.filter(row=>row.group==="Themes")){
    const prefix="presets/"+row.id.replace(/^theme-/,"")+"/";
    row.implementations[0].files.push(prefix+"fonts.css",prefix+"package.json");
  }
  const csp=providers["base-ui"].records.find(row=>row.id==="csp-provider");
  csp.sourceFiles=["csp-provider/CSPProvider.mjs","csp-provider/CSPProvider.d.ts","docs/react/utils/csp-provider.md"];
  banks["base-ui"]={};
  for(const key of csp.sourceFiles)banks["base-ui"][key]=await read("node_modules/base-ui-current/"+key);
  banks["radix-themes"]={};
  for(const row of providers["radix-themes"].records.filter(row=>row.group==="Utilities" && !row.implementations?.length)){
    const key="src/components/"+row.id+".tsx";
    banks["radix-themes"][key]=await read("node_modules/@radix-ui/themes/"+key);
    row.sourceFiles=[key];
    const pkg="@radix-ui/react-"+row.id;
    const map=await json("node_modules/"+pkg+"/dist/index.mjs.map");
    for(const [i,source] of map.sources.entries()){
      const file=path.posix.join(pkg,"dist",source);
      banks["radix-themes"][file]=map.sourcesContent[i];
      row.sourceFiles.push(file);
    }
  }
  banks.uupm={};
  for(const row of providers.uupm.records.filter(row=>row.glyph)){
    row.sourceFiles=[];
    for(const weight of row.weights){
      const file=weight+"/"+row.glyph+(weight==="regular"?"":"-"+weight)+".svg";
      banks.uupm[file]=await read("node_modules/@phosphor-icons/core/assets/"+file);
      row.sourceFiles.push(file);
    }
  }
  return banks;
}
