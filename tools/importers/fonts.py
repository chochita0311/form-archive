"""Package licensed type specimens, source fingerprints and copyright notices for offline display."""
import base64
import hashlib
import sys
from pathlib import Path
from common import ROOT, read_json, write_json
source=Path(sys.argv[1])
samples={};notices={}
for name,info in read_json(source/"font-results.json").items():
    if "error" in info:continue
    ident=info["id"]
    data=(source/"fonts"/(ident+".font")).read_bytes()
    if hashlib.sha256(data).hexdigest()!=info["sha256"]:raise ValueError(name)
    license=(source/"fonts"/(ident+".license")).read_text()
    lid=hashlib.sha256(license.encode()).hexdigest()[:16];notices[lid]=license
    mime={b"wOF2":"font/woff2",b"wOFF":"font/woff",b"OTTO":"font/otf"}.get(data[:4],"font/ttf")
    samples[name]=dict(sample=info["sample"],source=info["source"],sha256=info["sha256"],license=lid,
        licenseUrl=info["licenseUrl"],data="data:"+mime+";base64,"+base64.b64encode(data).decode())
write_json(ROOT/"vendor/uupm/fonts.json",samples)
write_json(ROOT/"vendor/uupm/font-notices.json",notices)
print(len(samples),"licensed fonts")
