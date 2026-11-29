"""Refresh the local role palettes from the checkout recorded in catalog/sources.json."""
import csv
import hashlib
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
checkout = Path(sys.argv[1]).expanduser()
sources = json.loads((root / "catalog/sources.json").read_text())
source = next(s for s in sources if s["id"] == "uupm-colors")
csv_file = checkout / source["file"]
if hashlib.sha256(csv_file.read_bytes()).hexdigest() != source["fileSha256"]:
    sys.exit("colors.csv differs from the recorded revision. Update its source note and fingerprint first.")
with csv_file.open(encoding="utf-8-sig", newline="") as stream:
    reader = csv.DictReader(stream)
    roles = [key for key in reader.fieldnames if key not in ("No", "Product Type", "Notes")]
    palettes = [
        {"id": "uupm-" + row["No"], "name": row["Product Type"], "values": [row[role] for role in roles]}
        for row in reader
    ]
data = {
    "source": source["id"],
    "roles": [role.lower().replace(" ", "-") for role in roles],
    "license": (checkout / "LICENSE").read_text().strip(),
    "sets": palettes,
}
target = root / "catalog/palettes.json"
target.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
print(f"{len(palettes)} palettes, {len(roles)} roles → {target.name}")
