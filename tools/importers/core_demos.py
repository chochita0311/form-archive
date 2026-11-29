"""Join public upstream demo modules and their file dependencies to the official provider directories."""
import sys
import re
import tarfile
from pathlib import Path
from common import ROOT,read_json,save,write_json
directory=Path(sys.argv[1])
packets=[]
for file in sorted(directory.glob("*-sources.json")):
    snapshot=read_json(file)
    packets.extend(snapshot.get("providers",{}).values() if "providers" in snapshot else [snapshot])
for input in packets:
    name=input.get("provider")
    if not isinstance(name,str) or not (ROOT/"catalog/providers"/(name+".json")).exists():continue
    catalog=read_json(ROOT/"catalog/providers"/(name+".json")); records=catalog.pop("records")
    contents=input["files"]
    if name=="radix-themes":
        with tarfile.open(directory/"radix-website.tar.gz") as tar:
            def read_up(suffix):return tar.extractfile(next(k for k in tar.getnames() if k.endswith("/"+suffix))).read().decode()
            asset=read_up("components/themes-docs-assets.tsx")
            body=asset[asset.index("export function DecorativeBox"):].split("\nexport ",1)[0]
            contents["support/DecorativeBox.tsx"]='import React from "react";import {Box} from "@radix-ui/themes";\n'+body
            contents["support/RightClickZone.tsx"]=read_up("components/right-click-zone.tsx")
    live=read_json(directory/"base-ui-live-index.json") if name=="base-ui" else None
    if live:catalog["deployedCoverage"]=live["coverage"]
    by_id={r["id"]:r for r in records}
    for key,item in input["items"].items():
        if key not in by_id:continue
        record=by_id[key];variants=sorted(item.get("variants") or [],key=lambda v:v.get("id")!=item.get("preferredVariantId"))
        examples=[]
        for v in variants:
            entry=v.get("entry")
            if not entry or entry not in contents:continue
            label=v.get("label") or v.get("title") or v["id"].replace("/"," · ")
            row=dict(id=v["id"],label=label,file=entry,url=v.get("sourceUrl") or item.get("sourceUrl"),files=v.get("files",[]))
            if live and v["id"] in live["items"][key]["pinnedSourceOnlyVariants"]:
                row["label"]+=" · 저장소";row["adaptation"]="공식 배포 문서에서 숨긴 예제입니다. 고정한 소스 리비전의 구현을 실행합니다."
            if v.get("defaultExport") and v.get("format") in ("react-module","react-jsx","react-tsx","react-css-module","original-react-module") and not v.get("unresolvedImports"):row["entry"]=entry
            if name in ("sonner","cmdk","vaul") and v["format"] in ("react-program-with-local-component","react-program"):
                binding=v.get("componentBinding") or ("MyComponent" if name=="vaul" else None)
                if binding:
                    row["entry"]="render/"+entry;contents[row["entry"]]='import * as React from "react";\n'+contents[entry]+"\nexport default "+binding+";\n"
            if name=="cmdk" and v["id"]=="use-3" and row.get("entry"):
                launcher='export default function Demo(){return <><button onClick={()=>document.dispatchEvent(new KeyboardEvent("keydown",{key:"k",ctrlKey:true,bubbles:true}))}>Open command menu · ⌘ / Ctrl K</button><CommandMenu/></>}'
                contents[row["entry"]]=contents[row["entry"]].replace("export default CommandMenu;",launcher)
                row["adaptation"]="원본의 ⌘K / Ctrl K 단축키를 실행하는 열기 버튼을 추가했습니다."
            if name=="vaul" and v["format"]=="original-author-test-fixture" and "export default" in contents[entry] and "next/" not in contents[entry]:row["entry"]=entry
            if v["format"]=="react-live-jsx":
                chars=v.get("jsxScopeSymbols",[]);assets=[c for c in chars if c in ["DecorativeBox","RightClickZone"]]
                icons=[c for c in chars if c.endswith("Icon")];symbols=[c for c in chars if c not in assets+icons]
                imports='import * as React from "react";\n'
                if symbols:imports+='import {'+', '.join(symbols)+'} from "@radix-ui/themes";\n'
                if icons:imports+='import {'+', '.join(icons)+'} from "@radix-ui/react-icons";\n'
                for c in assets:imports+='import {'+c+'} from "@/support/'+c+'";\n'
                jsx=contents[entry].strip().rstrip(";")
                if entry=="examples/scroll-area/scrollbars-4.jsx" and jsx.startswith("<Grid ") and jsx.endswith("</Flex>"):
                    jsx=jsx[:-7]+"</Grid>";row["adaptation"]="미리보기에서 원본의 마지막 닫는 태그를 Grid에 맞췄습니다."
                row["entry"]="render/"+entry
                contents[row["entry"]]=imports+('export default '+jsx if jsx.startswith("() =>") else "export default function Preview(){return (<>"+jsx+"</>)}")
            examples.append(row)
        for snippet in item.get("referenceSnippets",[]):
            if snippet.get("entry") in contents:examples.append(dict(id="source-"+snippet["id"],label=snippet.get("title") or snippet["id"],file=snippet["entry"],url=snippet.get("sourceUrl")))
        if not examples and item.get("entry") in contents:
            examples=[dict(id="setup",label="Setup",file=item["entry"],url=item.get("sourceUrl"))]
        if examples:record["implementations"]=[dict(id="original",label="React",url=record["url"],files=[],examples=examples)]
    origin=input.get("source",{});lic=origin.get("license") or {}
    loc=ROOT/"vendor"/name;loc.mkdir(parents=True,exist_ok=True)
    if lic.get("text"):(loc/"LICENSE").write_text(lic["text"])
    catalog["demoCoverage"]=input.get("coverage",{})
    save(name,catalog,records,contents)
