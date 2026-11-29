"""Shared serialization for the public provider snapshots."""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))

def write_json(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

def slug(value):
    value = re.sub(r"([a-z0-9])([A-Z])", r"\1-\2", value)
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")

def fingerprint(data):
    return hashlib.sha256(data).hexdigest()

def save(provider, metadata, records, files=None):
    ids = [row["id"] for row in records]
    if len(ids) != len(set(ids)):
        raise ValueError(f"Duplicate IDs in {provider}")
    write_json(ROOT / "catalog/providers" / (provider + ".json"), dict(metadata, records=records))
    if files is not None:
        write_json(ROOT / "vendor" / provider / "files.json", files)
    print(f"{provider}: {len(records)} records, {len(files or {})} source files")
