"""Import every Astryx registry item and join it to the corresponding docs owner."""
import shutil
import sys
from collections import defaultdict
from pathlib import Path
from common import ROOT, read_json, save, slug

evidence=Path(sys.argv[1]);checkout=Path(sys.argv[2])
index=read_json(evidence/"registry.json")["items"]
site=read_json(evidence/"site-surfaces.json")
gallery={v["id"]:v for v in site["gallery"]}
sidebar={v["id"]:v for v in site["sidebar"]}
byname={item["name"]:item for item in index}
symbols={v["itemName"]:k for k,v in site["registryBySymbol"].items()}
records={};files={};impls={};examples=defaultdict(list);payloads={}
origin="https://astryx.atmeta.com/shadcn/"
def url(item):return origin+item["astryx"]["path"]+".json"
for item in index:
    name=item["name"];info=item["astryx"]
    payload=read_json(evidence/"items"/(name+".json"));sources=[]
    for f in payload["files"]:
        path=f["path"]
        # Registry receipts embed a duplicate of the primary TSX. The original registry is linked.
        if path.endswith("astryx-receipt.json"):continue
        files[path]=f["content"];sources.append(path)
    payloads[name]=sources
    kind=info["kind"];primary=next((s for s in sources if s.endswith((".jsx",".tsx"))),None)
    if kind in ("example","showcase"):
        owner=info["exampleFor"]
        examples[owner].append(dict(id=name,label=item["title"].split(" — ")[-1],section=kind,
            file=primary,entry=primary,exportName="default",url=url(item),description=item.get("description",""),files=sources))
        continue
    recordkind="template" if kind=="page" else kind
    symbol=symbols.get(name,name)
    label=sidebar.get(symbol,{}).get("displayName") or item["title"]
    rid=slug(symbol) if kind in ("component","hook") else name
    if rid in records:raise ValueError("Astryx symbol collision "+rid)
    group=gallery.get(symbol,{}).get("category") or sidebar.get(symbol,{}).get("groupLabel") or ("Hooks" if kind=="hook" else "Templates" if kind=="page" else "Components")
    doc=sidebar.get(symbol,{}).get("url") or url(item)
    impl=dict(id="astryx",label="Astryx",url=doc,registry=url(item),install=["npm install "+" ".join(item["dependencies"])],files=sources,examples=[])
    if kind=="page" and primary:impl["examples"].append(dict(id=name,label=item["title"],file=primary,entry=primary,section="template"))
    records[rid]=dict(id=rid,title=label,kind=recordkind,group=group,description=item["description"],url=doc,
        alias=symbol,implementations=[impl],registry=name)
    impls[symbol]=impl
for owner,variants in examples.items():
    if owner not in impls:raise ValueError("Unknown Astryx example owner "+owner)
    impls[owner]["examples"].extend(sorted(variants,key=lambda v:(v["section"]!="showcase",v["id"])))
inventory=read_json(evidence/"docs-inventory.json")
implementation=read_json(evidence/"implementation-sources.json")
demos=read_json(evidence/"demo-sources.json")
audit=read_json(evidence/"preview-source-audit.json")["extra"]
ready=read_json(evidence/"copy-ready-extra.json");ready.update(read_json(evidence/"compiled-hooks.json"))
def include(source,bank):
    key=source["revision"]+":"+source["path"]
    if key in bank:
        blob=bank[key]
        if "code" not in blob:blob=bank.get(blob.get("sameAs") or blob.get("ref") or "",{})
        if "code" in blob:
            path="upstream/"+source["path"];files[path]=blob["code"];return path
extra_types=read_json(evidence/"variant-type-supplement.json")
for doc in inventory["entries"]:
    symbol=doc["id"];impl=impls[symbol]
    impl["import"]=doc["importStatement"]
    if doc.get("parentDoc") in impls:impl["parent"]=slug(doc["parentDoc"])

    impl["props"]=doc.get("props",[]);impl["documentedVariants"]=doc.get("variants",[])
    if symbol in extra_types:
        definition=extra_types[symbol];values=definition.get("builtInValues",[])
        if values and not any(v["prop"]==definition["prop"] for v in impl["documentedVariants"]):
            impl["documentedVariants"].append(dict(prop=definition["prop"],values=values))
    impl["stories"]=[{k:s[k] for k in ("name","url","title","id") if k in s} for s in doc.get("stories",[])+doc.get("composedStories",[]) if isinstance(s,dict) and s.get("url")]
    impl["reference"]=[loc["url"] for loc in doc["source"]["locators"]]
    for loc in doc["source"]["locators"]:
        local=include(loc,implementation)
        if local and local not in impl["files"]:impl["files"].append(local)
    registry_ids={x["id"]:x for x in impl["examples"]}
    for rel in doc.get("relatedExamples",[]):
        registry_name=rel.get("registryItemName")
        related_file=next((f for f in payloads.get(registry_name,[]) if f.endswith((".jsx",".tsx"))),None)
        if related_file and registry_name not in registry_ids:
            row=dict(id="related-"+registry_name,label=rel["title"]+" · 조합에서 보기",entry=related_file,file=related_file,url=rel.get("docsUrl"),section="composition")
            impl["examples"].append(row);registry_ids[registry_name]=row
    for example in doc["examples"]:
        if not isinstance(example,dict):continue
        registry=example.get("registry") or {}
        if registry.get("itemName") in registry_ids:
            registry_ids[registry["itemName"]]["docsUrl"]=example.get("docsUrl")
            continue
        ref=example.get("source")
        if not ref or not ref.get("revision"):continue
        k=ref["revision"]+":"+ref["path"];local=include(ref,demos)
        if not local:continue
        key="docs-"+example.get("id",example.get("anchor",slug(local)))
        if key in registry_ids:continue
        row=dict(id=key,label=example.get("name") or example.get("authoredName") or key,section=example.get("kind","docs"),file=local,url=example.get("docsUrl") or doc["url"],description=example.get("description",""))
        published=next((f for f in payloads.get(registry.get("itemName"),[]) if f.endswith((".jsx",".tsx"))),None)
        if published:row["entry"]=published
        elif (audit.get(k) or {}).get("eligibleWithCurrentPackages"):row["entry"]=local
        elif (ready.get(k) or {}).get("eligibleWithCurrentPackages"):
            row["entry"]="compiled/"+local;files[row["entry"]]=ready[k]["code"]
        impl["examples"].append(row);registry_ids[key]=row
    for snippet in (e for e in doc["examples"] if isinstance(e,dict) and e.get("kind")=="snippet"):
        if isinstance(snippet.get("code"),str):
            key="snippets/"+symbol+"/"+slug(snippet.get("id","snippet"))+".tsx"
            files[key]=snippet["code"]
            if key not in impl["files"]:impl["files"].append(key)
stories=read_json(evidence/"storybook-deep-links.json")
meta=dict(title="Astryx",version="0.7.17",source="https://github.com/meta/astryx/tree/0b48882df9c0bf8e49c8f7306737b6972c8dcd15",url="https://astryx.atmeta.com/components",license="MIT",
    coverage={"registryItems":[i["name"] for i in index],"gallery":list(gallery),"sidebar":list(sidebar),"deployment":site["deployment"],"storyCount":len(stories)})
from common import write_json
write_json(ROOT/"vendor/astryx/stories.json",[{k:s[k] for k in ("id","name","title","url","managerUrl","iframeUrl","type") if k in s} for s in stories])
shutil.copyfile(checkout/"LICENSE",ROOT/"vendor/astryx/LICENSE")
save("astryx",meta,list(records.values()),files)
