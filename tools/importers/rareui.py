"""Build local ShitUI examples from the MIT repository's own demo components and MDX."""
import re,shutil,sys
from pathlib import Path
from common import ROOT,read_json,save
stage=Path(sys.argv[1]);src=stage/"additional-design/sources/shitui"
info=read_json(stage/"additional-design/import-sources.json")["providers"]["rareui"]["items"]
provider=read_json(ROOT/"catalog/providers/rareui.json");rows=provider.pop("records")
files={}
for directory in ["components/shitui","components/demos","lib"]:
    for f in (src/directory).rglob("*"):
        if f.suffix in [".ts",".tsx",".css",".js",".jsx"]:files[f.relative_to(src).as_posix()]=f.read_text()
for r in rows:
    i=info[r["id"]];doc=(stage/i["document"]["path"]).read_text();docs="docs/"+r["id"]+".mdx";files[docs]=doc
    body=re.sub(r"^<Preview\b[^>]*>","",i["preview"]["jsx"]).rsplit("</Preview>",1)[0].strip()
    imports=[line for line in re.findall(r"""^import\s+[^\n;]*\s+from\s+['"]@/(?:components/shitui|components/demos)/[^'"]+['"];?""",doc,re.M)]
    entry="demos/"+r["id"]+".tsx"
    files[entry]="import * as React from 'react';\n"+"\n".join(imports)+"\nexport default function Example(){return (<>"+body+"</>)}\n"
    code=[]
    for statement in imports:
        target=re.search(r"""@/([^'"]+)""",statement)[1]
        for f in [target+".tsx",target+"/index.tsx",target+"/index.ts"]:
            if f in files:code.append(f); break
        prefix=target+"/";code.extend(k for k in files if k.startswith(prefix))
    examples=[dict(id="demo",label="공식 예제",file=entry,entry=entry,files=list(dict.fromkeys(code)))]
    if r["id"]=="liquid-wave":
        code.extend(f for f in files if f.startswith("components/shitui/LiquidWave/"))
        lazy="components/shitui/LiquidWaveLazy/LiquidWaveLazy.tsx"
        examples.append(dict(id="lazy",label="Liquid Wave Lazy",file=lazy,entry=lazy))
    r["implementations"]=[dict(id="original",label="React",url=r["url"],files=list(dict.fromkeys(code)),docs=docs,examples=examples,install=["npx shadcn@latest add @shitui/"+r["id"]])]
loc=ROOT/"vendor/rareui";loc.mkdir(parents=True,exist_ok=True);shutil.copyfile(src/"LICENSE",loc/"LICENSE")
# Fumadocs imports style the upstream documentation shell.
css=re.sub(r"@import\s+['\"]fumadocs-ui/[^;]+;","",(src/"app/globals.css").read_text());(loc/"original.css").write_text(css)
save("rareui",provider,rows,files)
