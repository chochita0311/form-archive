"""Freeze independently enumerated upstream identities for subsequent catalog coverage checks."""
import csv,sys
from pathlib import Path
from common import ROOT,read_json,write_json,fingerprint
s=Path(sys.argv[1]);uupm=Path(sys.argv[2])/"src/ui-ux-pro-max/data"
shad=read_json(s/"shadcn/docs-inventory.json")["families"]
docs={f["id"]+"/"+d["base"]:[[p["path"].removeprefix("apps/v4/"),p.get("exportName") or "default"] for p in d["previews"]] for f in shad for d in f["variants"]}
source=read_json(s/"astryx/registry.json")["items"]
tables={}
for file in uupm.rglob("*.csv"):
    with file.open(encoding="utf-8-sig",newline="") as f:rows=sum(1 for _ in csv.DictReader(f))
    tables[file.relative_to(uupm).as_posix()]={"count":rows,"sha256":fingerprint(file.read_bytes())}
motion=s/"motion-color"
write_json(ROOT/"catalog/upstream-index.json",dict(shadcn={"url":"https://ui.shadcn.com/docs/components","index":[f["id"] for f in shad if f["inDefaultIndex"]],"docs":docs},
    astryx={"url":"https://astryx.atmeta.com/shadcn/registry.json","items":{item["name"]:item["astryx"]["kind"] for item in source}},
    loading={"url":"https://loading.dev/sitemap.xml","ids":[i["id"] for i in read_json(motion/"loaders.json")["records"]]},
    oklch={"url":"https://oklch.fyi/sitemap.xml","ids":[i["id"] for i in read_json(motion/"palettes.json")["records"]]},
    uupm={"url":"https://github.com/nextlevelbuilder/ui-ux-pro-max-skill","tables":tables}))
