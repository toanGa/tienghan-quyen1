from pathlib import Path
import hashlib, json, struct, zlib
root = Path("site")
# Generate PNG icons without additional dependencies.
def icon(n):
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t+d)&0xffffffff)
    rows=[]
    for y in range(n):
        row=bytearray([0])
        for x in range(n):
            u,v=x/n,y/n
            white=(.24<u<.76 and (.25<v<.34 or .66<v<.75)) or (.45<u<.55 and .30<v<.70)
            row.extend((255,255,255) if white else (0,121,107))
        rows.append(row)
    return b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",n,n,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(b"".join(rows)))+chunk(b"IEND",b"")
for n in (192,512):
    (root/f"icon-{n}.png").write_bytes(icon(n))
manifest={"name":"Tiếng Hàn Tổng Hợp – Sơ cấp 1","short_name":"Tiếng Hàn 1","start_url":"./","scope":"./","display":"standalone","background_color":"#ffffff","theme_color":"#00796b","icons":[{"src":f"icon-{n}.png","sizes":f"{n}x{n}","type":"image/png"} for n in (192,512)]}
(root/"manifest.webmanifest").write_text(json.dumps(manifest,ensure_ascii=False),encoding="utf-8")
# Link manifest in every page using relative paths.
import os
for p in root.rglob("*.html"):
    rel=os.path.relpath(root,p.parent).replace(os.sep,"/")
    s=p.read_text(encoding="utf-8")
    s=s.replace("</head>",f'<link rel="manifest" href="{rel}/manifest.webmanifest"><link rel="apple-touch-icon" href="{rel}/icon-192.png"></head>',1)
    p.write_text(s,encoding="utf-8")
files=[]
for p in sorted(root.rglob("*")):
    if not p.is_file() or p.name in ("CNAME",".nojekyll","offline-manifest.json","404.html"): continue
    if p.suffix.lower() not in (".html",".js",".css",".json",".mp3",".png",".svg",".webp",".jpg",".jpeg",".woff",".woff2",".ico",".webmanifest",".map",".xml",".gz"): continue
    b=p.read_bytes()
    files.append({"path":p.relative_to(root).as_posix(),"size":len(b),"sha":hashlib.sha256(b).hexdigest()})
assert sum(f["path"].endswith(".mp3") for f in files)==153
version=hashlib.sha256(json.dumps(files,sort_keys=True).encode()).hexdigest()[:20]
(root/"offline-manifest.json").write_text(json.dumps({"version":version,"files":[{"path":f["path"],"size":f["size"]} for f in files if f["path"]!="sw.js"]}),encoding="utf-8")
