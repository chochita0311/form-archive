import { readFile, writeFile } from "node:fs/promises";
import { transformDirection } from "@shadcn/registry/internal/transformers/transform-rtl";
const file=new URL("../../vendor/shadcn/files.json",import.meta.url),catalog=new URL("../../catalog/providers/shadcn.json",import.meta.url);
const source=JSON.parse(await readFile(file,"utf8")),data=JSON.parse(await readFile(catalog,"utf8"));
for(const [name,code] of Object.entries(source)){
  const match=name.match(/^styles\/([^/]+)\/ui\/.+\.tsx?$/);
  if(!match)continue;
  const built=await transformDirection(code,true);
  source[name.replace("/ui/","/ui-rtl/")]=built.replaceAll("@/registry/"+match[1]+"/ui/","@/styles/"+match[1]+"/ui-rtl/").replaceAll("@/styles/"+match[1]+"/ui/","@/styles/"+match[1]+"/ui-rtl/");
}
for(const r of data.records)for(const i of r.implementations)for(const e of i.examples)if(e.direction==="rtl")e.files=i.files.map(f=>f.replace("/ui/","/ui-rtl/")).filter(f=>Object.hasOwn(source,f));
await writeFile(file,JSON.stringify(source)+"\n");await writeFile(catalog,JSON.stringify(data)+"\n");
