"""Keep official directories and MIT component source under the original provider identity."""
from pathlib import Path
from collections import Counter,defaultdict
import re,shutil,sys
from common import ROOT,read_json,save,slug
e=Path(sys.argv[1])
core=read_json(e/"additional-core.json")
for p in core["providers"]:
    rows=[]
    for r in p["items"]:
        kind=r["kind"]; row=dict(id=r["id"],title=r["title"],kind=kind if kind in ["component","hook","layout"] else "reference",
            group=r["group"],description=r["description"],url=r["url"],access="원본 문서",external=r.get("previewUrl") or r.get("sourceCodeUrl"),
            fields={k:v for k,v in {"원본 분류":kind,"원본 코드":r.get("sourceCodeUrl"),"공식 미리보기":r.get("previewUrl"),"문서 내 예제":r.get("previewCount")}.items() if v})
        rows.append(row)
    save(p["id"],dict(title=p["title"],url=p["indexUrl"],version=p.get("latestVersionObserved") or "2026-11-29",license=p.get("license"),source=p.get("repositoryUrl") or p["indexUrl"],coverage=p["coverage"]),rows)
catalog=read_json(e/"additional-design.json"); sources=read_json(e/"additional-design/import-sources.json")["providers"]
for pid,meta in catalog["providers"].items():
    rows=[]; files={}; owned=sources.get(pid,{}); support=owned.get("items",{})
    prefixes={"magic-ui":"additional-design/sources/magic/apps/www/","beautifului":"additional-design/sources/beautifului/"}
    def addFile(ref):
        if not isinstance(ref,dict) or not ref.get("path") or not (e/ref["path"]).is_file():return None
        key=ref["path"].removeprefix(prefixes[pid])
        if (e/ref["path"]).suffix in (".ts",".tsx",".js",".jsx",".css",".mdx",".md"):files[key]=(e/ref["path"]).read_text();return key
    payloadFiles={}
    if pid in prefixes:
        lic=e/("additional-design/sources/magic/LICENSE.md" if pid=="magic-ui" else "additional-design/sources/beautifului/LICENSE")
        loc=ROOT/"vendor"/pid;loc.mkdir(parents=True,exist_ok=True);shutil.copyfile(lic,loc/"LICENSE")
        for id,info in support.items():
            paths=[]
            if info.get("payload"):
                payload=read_json(e/info["payload"]["path"])
                for f in payload.get("files",[]):
                    key=f["path"]
                    if isinstance(f.get("content"),str):files[key]=f["content"];paths.append(key)
            for ref in [info.get("document"),(info.get("gallery") or {}).get("source")]:
                k=addFile(ref)
                if k:paths.append(k)
            payloadFiles[id]=list(dict.fromkeys(paths))
        for folder in (["registry","lib","components/ui"] if pid=="magic-ui" else ["components","lib"]):
            for f in (e/prefixes[pid]/folder).rglob("*"):
                if f.suffix in (".ts",".tsx",".css",".js",".jsx"):addFile({"path":str(f.relative_to(e))})
        for ref in owned.get("stylesheets",[]):
            origin=e/ref["path"];shutil.copyfile(origin,loc/"original.css")
    for item in [r for r in catalog["items"] if r["provider"]==pid]:
        id=item["id"];original=item["kind"];kind=original if original in ("component","block","template","hook") else "reference"
        rec=dict(id=id,title=item["title"],kind=kind,group=item["group"] or original,description=item.get("description") or "",url=item["url"],access=item.get("access"),fields={"원본 분류":original,"이용 범위":item.get("access","")})
        if item.get("previewUrl") and item["previewUrl"]!=item["url"]:rec["external"]=item["previewUrl"]
        registry=item.get("registry") or {}
        if registry.get("url"):rec["fields"]["레지스트리"]=registry["url"]
        info=support.get(id,{})
        if pid in prefixes and info:
            examples=[];docs=addFile(info.get("document"));paths=payloadFiles.get(id,[])
            for j,v in enumerate(info.get("previews") or []):
                ex=v["id"];entry=next((p for p in payloadFiles.get(ex,[]) if p.endswith(".tsx")),None)
                if entry:examples.append(dict(id=ex+"-"+str(j+1),file=entry,label=v.get("label") or ex,**({"entry":entry} if "tweet-card" not in ex else {})))
            gallery=info.get("gallery") or {}
            if gallery.get("source"):
                f=addFile(gallery["source"])
                if f:examples.append(dict(id="gallery",label="Gallery",file=f,**({"entry":f} if id!="sidebar-nav" else {})))
                if gallery.get("variants"):rec["fields"]["변형"]=" · ".join(gallery["variants"])
            if id=="marquee" and "marquee-logos" in payloadFiles:
                examples.append(dict(id="marquee-logos",label="Marquee logos",file=payloadFiles["marquee-logos"][0],entry=payloadFiles["marquee-logos"][0]))
            imp=dict(id="original",label="React",files=paths,examples=examples,url=item["url"],install=["npx shadcn@latest add "+registry["url"]] if registry.get("url") else [])
            if docs:imp["docs"]=docs
            rec["implementations"]=[imp]
        if any(r["id"]==rec["id"] for r in rows):rec["id"]=slug(original)+"-"+id
        rows.append(rec)
    if not rows and pid=="21st-dev":
        rows=[dict(id="community-directory",title="Community Components",kind="reference",group="Marketplace",description="커뮤니티 원본에서 탐색하는 디렉터리입니다. 개별 상품의 이용 조건은 제작자 페이지에 표시됩니다.",url=meta["catalogUrl"],fields={"이용 조건":"https://21st.dev/terms"})]
    save(pid,dict(title=meta["title"],url=meta["catalogUrl"],source=meta["catalogUrl"],license=meta["license"],version=meta.get("sourceTreeSha","2026-11-29"),coverage=meta["coverage"]),rows,files if files else None)
