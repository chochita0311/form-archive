"""Materialize the documented preview/source graph and each published registry component."""
import json
import re
import shutil
import sys
from collections import defaultdict
from pathlib import Path, PurePosixPath
from common import ROOT, read_json, save, write_json

evidence=Path(sys.argv[1])
inventory=read_json(evidence/"docs-inventory.json")
upstream=evidence/"upstream"
app=upstream/"apps/v4"
sha=read_json(evidence/"head.json")["sha"]
raw="https://github.com/shadcn-ui/ui/blob/"+sha+"/apps/v4/"
files, registry, public, records = {}, {}, {}, {}
vendor=ROOT/"vendor/shadcn"
(vendor/"assets").mkdir(parents=True,exist_ok=True)
shutil.copyfile(upstream/"LICENSE.md" if (upstream/"LICENSE.md").exists() else upstream/"LICENSE",vendor/"LICENSE")

for path in sorted((evidence/"registry").glob("*/*.json")):
    if path.name=="registry.json": continue
    payload=read_json(path)
    style=path.parent.name
    srcs=[]
    for item in payload.get("files",[]):
        if not isinstance(item.get("content"),str): continue
        key=item["path"].replace("registry/"+style+"/","styles/"+style+"/",1)
        if key in files and files[key]!=item["content"]:
            # Some block aggregates embed a private file under a shared generic path.
            key="items/"+style+"/"+payload["name"]+"/"+key
        files[key]=item["content"];srcs.append(key)
    registry[style,payload["name"]]={"files":srcs,"dependencies":payload.get("dependencies",[]),"registryDependencies":payload.get("registryDependencies",[]),
        "type":payload["type"],"description":payload.get("description",""),"title":payload.get("title")}

def src(path):
    if not path:return None
    k=path.removeprefix("apps/v4/");p=app/k
    if p.is_file():files[k]=p.read_text();return k

def registry_files(st,name):
    obj=registry.get((st,name))
    return obj["files"] if obj else []

def variant(name,label,path,export="default",**attrs):
    return dict(id=name,label=label,file=path,entry=path,export=export or "default",**attrs)

for family in inventory["families"]:
    fid=family["id"]
    rec=dict(id=fid,title=family["label"],kind="component",group="Components",url=family["defaultDocsUrl"],implementations=[])
    for doc in family["variants"]:
        base=doc["base"];st=doc["preferredRegistryStyle"];examples=[];seen=set()
        sources=[]
        for ref in doc["sourceReferences"]:
            sources+=registry_files(ref.get("styleName") or st,ref["name"]) or list(filter(None,[src((ref.get("source") or {}).get("path"))]))
        sources=registry_files(st,fid)+sources
        for p in doc["previews"]:
            k=src(p["path"])
            if not k: raise ValueError("Missing authored example "+p["path"])
            name=p["name"];vid=name
            if vid in seen:vid=name+"-line-"+str(p["line"])
            seen.add(vid);label=p.get("section") or p.get("label") or name
            if label=="Preview":label="기본 예제"
            examples.append(variant(vid,label,k,p["exportName"],style=p["styleName"],direction=p.get("direction","ltr")))
        aggregate=registry.get((st,fid+"-example"))
        if aggregate and aggregate["files"]:
            f=next((f for f in aggregate["files"] if f.endswith(".tsx")),None)
            if f:examples.append(variant("registry-example","레지스트리 전체 예제",f))
        rec["implementations"].append(dict(id=base,label=doc["baseLabel"],url=doc["docsUrl"],description=doc["description"],
            install=doc.get("documentedInstallCommands") or ["npx shadcn@latest add "+s for s in doc["installSlugs"]],
            docs=src(doc["docsPath"]),files=list(dict.fromkeys(sources)),examples=examples))
    rec["description"]=rec["implementations"][0]["description"]
    records[fid]=rec

# Keep registry-only entries (including Form) and blocks with their three implementations.
for (style,name),item in registry.items():
    if not style.endswith("-nova") or item["type"] not in ("registry:ui","registry:component","registry:block"):continue
    if name=="example" and item["type"]=="registry:component":continue
    block=item["type"]=="registry:block";rid=("block-" if block else "")+name
    rec=records.setdefault(rid,dict(id=rid,title=item["title"] or name.replace("-"," ").title(),kind="block" if block else "component",group="Blocks" if block else "Registry",description=item["description"],url="https://ui.shadcn.com/r/styles/"+style+"/"+name+".json",implementations=[]))
    impl=next((i for i in rec["implementations"] if i["id"]==style.split("-")[0]),None)
    if impl: continue
    base=style.split("-")[0]; variantFiles=item["files"]
    main=next((f for f in variantFiles if f.endswith("/page.tsx")),None) if block else None
    aggregate=registry.get((style,name+"-example"),{}).get("files",[])
    if not main:main=next((f for f in aggregate if f.endswith(".tsx")),None)
    examples=[variant("registry-example","레지스트리 예제",main)] if main else []
    rec["implementations"].append(dict(id=base,label={"base":"Base UI","radix":"Radix UI","aria":"React Aria"}[base],
        url="https://ui.shadcn.com/r/styles/"+style+"/"+name+".json",files=variantFiles,examples=examples,install=["npx shadcn@latest add "+name]))

# Keep the referenced app-side modules and bundled local demo assets at their upstream paths.
imports=re.compile(r"""(?:from\s+|import\s*\(?\s*)["']((?:@/|\./|\.\./)[^"']+)["']""")
todo=list(files.keys());visited=set()
while todo:
    k=todo.pop()
    if k in visited or not k.endswith((".ts",".tsx",".jsx",".js")):continue
    visited.add(k);text=files[k]
    for request in imports.findall(text):
        if request.startswith("@/"):target=request[2:]
        else:
            import posixpath
            target=posixpath.normpath(str(PurePosixPath(k).parent/request))
        if ".." in PurePosixPath(target).parts:continue
        for cand in [target,target+".tsx",target+".ts",target+"/index.tsx",target+"/index.ts",target+".json"]:
            if cand in files:break
            p=app/cand
            if p.is_file():
                files[cand]=p.read_text();todo.append(cand);break
    for asset in re.findall(r"""["'](/(?:avatars|images|examples)/[^"'?#\s]+\.(?:svg|png|webp|jpg|jpeg))["']""",text):
        original=app/"public"/asset[1:]
        if original.is_file() and asset not in public:
            dest=vendor/"assets"/asset[1:];dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(original,dest);public[asset]=asset[1:]
meta=dict(title="shadcn/ui",url="https://ui.shadcn.com/docs/components",source=raw,version=sha,license="MIT",coverage=inventory["coverage"],publicAssets=public,
          registryTotal=len(registry))
save("shadcn",meta,list(records.values()),files)
