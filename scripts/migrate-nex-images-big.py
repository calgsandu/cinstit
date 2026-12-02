#!/usr/bin/env python3
"""Migrate Nex images still on api.nexdistribution.md to Cloudinary.

Din 2026-12 Nex refuza (403) fetch-ul Cloudinary din migrate-nex-images.py, deci
asta e calea folosita de sync-ul de pe server pentru toate pozele Nex noi.
Downloads locally, downscales to <=2000px / re-encodes JPEG, then uploads the
bytes directly (signed multipart) instead of by remote fetch. Same env as
migrate-nex-images.py.
"""
import hashlib, io, json, os, ssl, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse
import pg8000.dbapi
from PIL import Image
try:
    import certifi
    CTX = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    CTX = ssl.create_default_context()

CLOUD = os.environ["CLOUDINARY_CLOUD_NAME"]
API_KEY = os.environ["CLOUDINARY_API_KEY"]
API_SECRET = os.environ["CLOUDINARY_API_SECRET"]
PREFIX = "https://api.nexdistribution.md/"
DB_URLS = [u.strip() for u in os.environ["NEX_DB_URLS"].split(",") if u.strip()]
MAX_DIM = 2000

def connect(db_url):
    u = urlparse(db_url)
    return pg8000.dbapi.connect(host=u.hostname, database=u.path.lstrip("/"),
                                user=u.username, password=u.password, port=u.port or 5432,
                                ssl_context=None if "sslmode=disable" in (u.query or "") else True)

def sign(params):
    to_sign = "&".join(f"{k}={params[k]}" for k in sorted(params))
    return hashlib.sha1((to_sign + API_SECRET).encode()).hexdigest()

def process(src_url):
    public_id = "e-cinstit/products/nex/" + hashlib.sha1(src_url.encode()).hexdigest()[:20]
    try:
        # Nex raspunde 403 la orice User-Agent in afara de curl (si la fetch-ul Cloudinary)
        raw = urllib.request.urlopen(urllib.request.Request(src_url, headers={"User-Agent": "curl/8.7.1"}),
                                     timeout=120, context=CTX).read()
        img = Image.open(io.BytesIO(raw))
        img = img.convert("RGB")
        img.thumbnail((MAX_DIM, MAX_DIM), Image.LANCZOS)
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=85, optimize=True)
        data = buf.getvalue()
    except Exception as e:
        return src_url, None, f"process: {str(e)[:150]}"
    # multipart upload of raw bytes
    ts = int(time.time())
    signed = {"overwrite": "true", "public_id": public_id, "timestamp": ts}
    sig = sign(signed)
    boundary = "----nexbig" + hashlib.sha1(src_url.encode()).hexdigest()[:12]
    parts = []
    for k, v in {**signed, "api_key": API_KEY, "signature": sig}.items():
        parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode())
    parts.append(
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"image.jpg\"\r\n"
        f"Content-Type: image/jpeg\r\n\r\n".encode() + data + b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode())
    body = b"".join(parts)
    req = urllib.request.Request(
        f"https://api.cloudinary.com/v1_1/{CLOUD}/image/upload", data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
    try:
        resp = json.load(urllib.request.urlopen(req, timeout=180, context=CTX))
        if resp.get("secure_url"):
            return src_url, resp["secure_url"], None
        return src_url, None, str(resp.get("error"))[:150]
    except Exception as e:
        return src_url, None, f"upload: {str(e)[:150]}"

# remaining nex urls (all branches share the same rows)
src_conn = connect(DB_URLS[0])
cur = src_conn.cursor()
cur.execute("SELECT DISTINCT url FROM imagini_produse WHERE url LIKE %s", (PREFIX + "%",))
urls = [r[0] for r in cur.fetchall()]
src_conn.close()
print(f"remaining nex urls: {len(urls)}", flush=True)

mapping, failures = {}, []
with ThreadPoolExecutor(max_workers=4) as pool:
    for src, dst, err in pool.map(process, urls):
        if dst:
            mapping[src] = dst
        else:
            failures.append((src, err))
print(f"uploaded ok: {len(mapping)}  failed: {len(failures)}", flush=True)
for f in failures:
    print("  FAIL:", f, flush=True)

for db_url in DB_URLS:
    conn = connect(db_url)
    c = conn.cursor()
    updated = 0
    for src, dst in mapping.items():
        c.execute("UPDATE imagini_produse SET url=%s WHERE url=%s", (dst, src))
        updated += c.rowcount
    conn.commit()
    c.execute("SELECT count(*) FROM imagini_produse WHERE url LIKE %s", (PREFIX + "%",))
    print(f"[{urlparse(db_url).hostname[:24]}] updated: {updated}, nex remaining: {c.fetchone()[0]}", flush=True)
    conn.close()
