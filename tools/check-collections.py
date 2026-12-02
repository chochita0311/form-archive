"""Compare the saved collection with its enumerable public indexes. Read-only."""
import csv
import json
import re
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from io import StringIO
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]


def saved(path):
    return json.loads((ROOT / path).read_text())


def provider(name):
    return saved(f"catalog/providers/{name}.json")["records"]


def sitemap(prefix, body):
    xml = ElementTree.fromstring(body)
    pattern = re.compile(re.escape(prefix) + r"/([^/]+)/?$")
    return [match[1] for entry in xml.findall(".//{*}url/{*}loc")
            if (match := pattern.fullmatch(urlsplit(entry.text).path))]


def directory_key(name, home, route):
    return "\t".join((name, home, route))


def sources():
    index = saved("catalog/upstream-index.json")
    yield ("Motion gallery", "https://motion.dev/sitemap.xml",
           [row["id"] for row in provider("motion")],
           lambda body: sitemap("/examples", body))
    yield ("shadcn Registry Directory", index["shadcn"]["directory"]["url"],
           [directory_key(r["title"], r["url"], r["fields"]["설치 URL 형식"])
            for r in provider("shadcn") if r["group"] == "Registry Directory"],
           lambda body: [directory_key(r["name"], r["homepage"], r["url"]) for r in json.loads(body)])
    yield ("Astryx registry", index["astryx"]["url"], list(index["astryx"]["items"]),
           lambda body: [r["name"] for r in json.loads(body)["items"]])
    yield ("Astryx Storybook", index["astryx"]["storyIndex"]["url"],
           [r["id"] for r in saved("vendor/astryx/stories.json")],
           lambda body: list(json.loads(body)["entries"]))
    for name, prefix in [("loading", "/spinners"), ("oklch", "/color-palettes")]:
        yield (name, index[name]["url"], index[name]["ids"],
               lambda body, prefix=prefix: sitemap(prefix, body))
    yield ("Aceternity registry", index["aceternity"]["url"],
           [entry["type"] + "\t" + entry["id"] for row in provider("aceternity-ui")
            for entry in row.get("registryEntries", [])],
           lambda body: [r["type"] + "\t" + r["name"] for r in json.loads(body)["items"]])
    uupm = saved("catalog/providers/uupm.json")
    yield ("UI UX Pro Max gallery", uupm["siteGallery"]["sourceCsv"],
           [r["fields"]["사이트 CSV ID"] + "\t" + (r["url"] if r["group"] == "사이트 데모" else "미구현")
            for r in uupm["records"] if r["group"] in {"사이트 데모", "갤러리 데이터 · 미구현"}],
           lambda body: [row["id"] + "\t" + (urljoin(uupm["url"], row["url"]) if row["implemented"] == "true" else "미구현")
                         for row in csv.DictReader(StringIO(body))])


def check(source):
    name, url, local, extract = source
    try:
        request = Request(url, headers={"User-Agent": "FormArchive/0.1 public-index-check"})
        with urlopen(request, timeout=20) as response:
            official = Counter(extract(response.read().decode("utf-8-sig")))
    except (OSError, ValueError, KeyError, ElementTree.ParseError, csv.Error) as error:
        return 2, f"{name} · 확인 불가 · {error} · {url}"
    archive = Counter(local)
    if archive == official:
        return 0, f"{name} · 일치 {sum(official.values()):,} · {url}"
    missing = list((official - archive).elements())
    retired = list((archive - official).elements())
    return 1, (f"{name} · 원본 {sum(official.values()):,} / 로컬 {sum(archive.values()):,}\n"
               f"  로컬에 없음 {len(missing)} · {', '.join(missing)}\n"
               f"  원본에 없음 {len(retired)} · {', '.join(retired)}")


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(check, sources()))
    for _, message in results:
        print(message)
    raise SystemExit(max(status for status, _ in results))
