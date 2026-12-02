"""Refresh the private offline reader from the publisher's Free example pages."""
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[2]


class Article(HTMLParser):
    def __init__(self):
        super().__init__()
        self.blocks = []
        self.inside_source = False
        self.live = None

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "pre" and "example-source" in attrs.get("class", "").split():
            self.blocks.append([])
            self.inside_source = True
        if tag == "iframe" and attrs.get("src", "").startswith("https://examples.motion.dev/"):
            self.live = attrs["src"]

    def handle_endtag(self, tag):
        if tag == "pre":
            self.inside_source = False

    def handle_data(self, data):
        if self.inside_source:
            self.blocks[-1].append(data)


def public_source(row):
    url = row["url"]
    if not re.fullmatch(r"https://motion\.dev/examples/(?:js|react|vue|svelte)-[a-z0-9-]+", url):
        raise ValueError(url)
    with urlopen(Request(url, headers={"User-Agent": "FormArchive/1.0"}), timeout=30) as response:
        page = Article()
        page.feed(response.read().decode())
    sources = ["".join(block).strip() + "\n" for block in page.blocks]
    if not page.live or len(sources) != 1 or not sources[0].strip():
        raise ValueError("Check the public source on " + url)
    return row["id"], {"url": url, "live": page.live, "files": sources}


if __name__ == "__main__":
    catalog = json.loads((ROOT / "catalog/providers/motion.json").read_text())
    free = [row for row in catalog["records"] if row["motionGallery"]["access"] == "Free"]
    with ThreadPoolExecutor(max_workers=5) as pool:
        records = dict(pool.map(public_source, free))
    target = ROOT / "vendor/motion/public-source.local.json"
    from tempfile import NamedTemporaryFile
    with NamedTemporaryFile("w", dir=target.parent, delete=False) as pending:
        json.dump(records, pending, ensure_ascii=False)
    Path(pending.name).replace(target)
    print(f"{len(records)} public Motion sources ready for the next build.")
