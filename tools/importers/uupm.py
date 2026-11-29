"""Import the complete UUPM design dataset from an explicit Git checkout."""
import csv
import subprocess
import sys
from collections import defaultdict
from pathlib import Path
from common import ROOT, fingerprint, read_json, save, slug

checkout = Path(sys.argv[1]).resolve()
revision = subprocess.check_output(["git","-C",str(checkout),"rev-parse","HEAD"],text=True).strip()
repo = "https://github.com/nextlevelbuilder/ui-ux-pro-max-skill"
prefix = "src/ui-ux-pro-max/data/"
data = checkout / prefix
base = repo + "/blob/" + revision + "/" + prefix
records, inventory = [], {}
tables = {}
for file in sorted(data.rglob("*.csv")):
    name = file.relative_to(data).as_posix()
    with file.open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream))
    inventory[name] = {"count":len(rows),"sha256":fingerprint(file.read_bytes())}
    tables[name] = rows

def add(table, ident, name, kind, group, description, fields, **attrs):
    record = dict(id=ident, title=name, kind=kind, group=group, description=description, fields=fields, url=base+table)
    record.update(attrs)
    records.append(record)
    return record

def fields(row):
    return {k:v for k,v in row.items() if k not in ("No",) and v}

# The three tables describe the same product identity. Preserve the distinct fields and the palette link.
products = {r["No"]:r for r in tables.pop("products.csv")}
reasoning = {r["No"]:r for r in tables.pop("ui-reasoning.csv")}
colors = {r["No"]:r for r in tables.pop("colors.csv")}
role_sets = {p["id"]:p for p in read_json(ROOT/"catalog/palettes.json")["sets"]}
names = read_json(ROOT/"catalog/palette-names.json")
if products.keys()!=colors.keys() or products.keys()!=reasoning.keys(): raise ValueError("UUPM product IDs changed")
for n,r in products.items():
    key = "uupm-"+n
    if r["Product Type"]!=colors[n]["Product Type"] or role_sets[key]["name"]!=colors[n]["Product Type"]:
        raise ValueError("Unmatched product or palette "+n)
    combined = dict(fields(r), **{"Palette notes":colors[n]["Notes"]})
    combined.update({"Reasoning · "+k:v for k,v in fields(reasoning[n]).items()})
    add("products.csv",key,names.get(key,r["Product Type"]),"product","제품 · 역할 팔레트",r["Key Considerations"],combined,
        palette=key,alias=r["Product Type"])

# Curated icons add usage rules to the actual upstream glyph. Multiple usage rows may name one glyph.
upstream = read_json(data/"phosphor-icons-upstream.json")
glyphs = {i["name"]:i for i in upstream["icons"]}
uses = defaultdict(list)
for i in tables.pop("icons.csv"): uses[i["Icon Name"]].append(i)
for key in sorted(set(glyphs)|set(uses)):
    icon=glyphs.get(key)
    sections = [dict(fields(r)) for r in uses[key]]
    title = icon["component"] if icon else key
    idx = {"Glyph":key, "Categories":", ".join(icon["categories"]), "Tags":", ".join(icon["tags"]),
           "React":icon.get("clientImport",""),"SSR":icon.get("ssrImport","")} if icon else {}
    for i,section in enumerate(sections):
        idx.update({("Usage "+str(i+1)+" · "+k):v for k,v in section.items()})
    add("phosphor-icons-upstream.json" if icon else "icons.csv","icon-"+slug(key),title,"icon","아이콘",
        sections[0].get("Best For","") if sections else ", ".join(icon["categories"]),idx,glyph=key if icon else "", weights=upstream["weights"] if icon else [],alias=key)
font_license_data=read_json(data/"google-font-licenses.json")
licenses = {f["name"]:f for f in font_license_data["families"]}
for row in tables.pop("google-fonts.csv"):
    # Some names differ only by punctuation. The original family name is the stable identity.
    family=row["Family"]
    rec=add("google-fonts.csv","font-"+slug(family)+"-"+fingerprint(family.encode())[:6],family,"font",row["Category"],row["Classifications"],fields(row),
        font=family,external=row["Google Fonts URL"])
    if family in licenses: rec["fields"].update({"License · "+k:str(v) for k,v in licenses[family].items() if k in ("license","licenseFile","license_file","directory","metadataPath","licensePath")})
types={
 "styles.csv":("style","Style Category","Type","Effects & Animation"),
 "typography.csv":("pairing","Font Pairing Name","Category","Mood/Style Keywords"),
 "charts.csv":("chart","Best Chart Type","Data Type","When to Use"),
 "landing.csv":("layout","Pattern Name",None,"Section Order"),
 "motion.csv":("motion","Category","Intensity Tier","Duration"),
 "ux-guidelines.csv":("guide","Issue","Category","Description"),
 "app-interface.csv":("guide","Issue","Category","Description"),
 "react-performance.csv":("guide","Issue","Category","Description")
}
for table,rows in tables.items():
    if table in types: kind,column,group,desc=types[table]
    elif table.startswith("stacks/"):kind,column,group,desc="stack","Guideline","Category","Description"
    else: raise ValueError("Classify new UUPM table: "+table)
    for row in rows:
        n=row["No"];title=row[column]
        if kind=="motion": title += " · "+row["Intensity Tier"]
        groupName = table.split("/")[-1].split(".")[0] if kind=="stack" else row.get(group,"") if group else "랜딩 패턴"
        add(table,slug(table[:-4])+"-"+n,title,kind,groupName,row.get(desc,""),fields(row))
meta={"title":"UI UX Pro Max","url":"https://www.uupm.cc/","version":revision,"license":"MIT","inventory":inventory,
      "upstreamGlyphs":len(upstream["icons"]),"source":repo+"/tree/"+revision,"fontLicenseSource":font_license_data["source"]}
(ROOT/"vendor/uupm/LICENSE").write_text((checkout/"LICENSE").read_text())
save("uupm",meta,records)
