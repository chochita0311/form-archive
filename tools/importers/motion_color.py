"""Keep every published spinner and both modes of every OKLCH palette."""
import sys
import tarfile
from pathlib import Path
from common import ROOT, read_json, save
e=Path(sys.argv[1])
loaders=read_json(e/"loaders.json")
variants={x["id"]:x for x in read_json(e/"loader-variants.json")["records"]}
roots={x["id"]:x["markup"] for x in read_json(e/"loader-preview-markup.json")["records"]}
files={};rows=[]
with tarfile.open(e/"upstream.tar.gz") as tar:
    for m in tar.getmembers():
        path=m.name.split("/",1)[-1]
        if m.isfile() and path.startswith("src/") and path.endswith((".ts",".tsx")):files[path]=tar.extractfile(m).read().decode()
for item in loaders["records"]:
    id=item["id"];v=variants[id];file=item["sourcePath"]
    rows.append(dict(id=id,title=item["name"],kind="loader",group="Spinners",url=item["detailUrl"],description=item["description"],
        markup=roots[id], options=v["options"],duration=v["durationDefaultMs"],durationRange=v["durationRangeMs"],component=item["component"],
        implementations=[dict(id="react",label="React",url=item["sourceUrl"],files=[file],install=["npm install loading-dev@0.3.8"],
        examples=[dict(id=id,label=item["name"],file=file,renderer="loader")])]))
(ROOT/"vendor/loading/LICENSE").write_text((e/"loading-LICENSE.md").read_text())
(ROOT/"vendor/loading/gallery.css").write_text((e/"loader-preview.css").read_text())
save("loading",dict(title="loading.dev",version=loaders["packageSpec"],url="https://loading.dev/",source=loaders["licenseUrl"].rsplit("/",1)[0],license="MIT",
    coverage={"sitemap":[r["id"] for r in loaders["records"]],"gitHead":loaders["packageGitHead"]}),rows,files)
palettes=read_json(e/"palettes.json");rows=[]
for p in palettes["records"]:
    rows.append(dict(id=p["id"],title=p["name"],kind="palette",group=p["category"],url=p["detailUrl"],light=p["light"],dark=p["dark"],description="OKLCH · "+str(p["perModeCount"])+"단계"))
rows.append({"id":"gamut-visualizer","title":"Gamut Visualizer","kind":"reference","group":"Color tools","alias":"OKLCH 색역 경계 sRGB Display P3 HEX","url":"https://oklch.fyi/gamut","localHref":"#/s/oklch-gamut","localLabel":"실험실에서 색역·코드 살펴보기","specimen":"oklch-gamut","description":"고정 색상각의 색역 평면에서 명도·채도를 선택하는 도구입니다. 원본의 좌표 조작을 재현한 로컬 표본을 제공합니다."})
save("oklch",dict(title="oklch.fyi",version="2026-11-29",url="https://oklch.fyi/color-palettes",source="https://oklch.fyi/sitemap.xml",license="공개 색상값 · 개별 페이지에서 CSS 내보내기 제공",coverage={"sitemap":[r["id"] for r in rows if r["kind"]=="palette"],"tools":["https://oklch.fyi/gamut"]}),rows)
