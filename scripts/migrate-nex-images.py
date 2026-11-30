#!/usr/bin/env python3
"""Migrate Nex product images to Cloudinary and repoint imagini_produse.url.

Nex hotlinks its own slow origin (api.nexdistribution.md), so imported product
images load poorly and cannot be resized. This copies each into Cloudinary
(deterministic public_id = sha1 of the source URL, so re-runs overwrite instead
of duplicating) and rewrites the DB rows to the Cloudinary URL, which the
existing catalog-image pipeline then resizes via f_auto/q_auto.

Cloudinary refuses remote-fetch of files >10MB; run migrate-nex-images-big.py
afterwards for any leftover rows (downloads + downscales locally).

Env: NEX_DB_URLS (comma-separated postgres URLs, all branches to update),
     CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.
"""
import hashlib, json, os, ssl, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse
import pg8000.dbapi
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

def connect(db_url):
    u = urlparse(db_url)
    return pg8000.dbapi.connect(host=u.hostname, database=u.path.lstrip("/"),
                                user=u.username, password=u.password, port=u.port or 5432,
                                ssl_context=None if "sslmode=disable" in (u.query or "") else True)

def sign(params):
    to_sign = "&".join(f"{k}={params[k]}" for k in sorted(params))
    return hashlib.sha1((to_sign + API_SECRET).encode()).hexdigest()

def upload(src_url):
    public_id = "e-cinstit/products/nex/" + hashlib.sha1(src_url.encode()).hexdigest()[:20]
    ts = int(time.time())
    signed = {"overwrite": "true", "public_id": public_id, "timestamp": ts}
    body = urllib.parse.urlencode({
        **signed, "api_key": API_KEY, "file": src_url, "signature": sign(signed),
    }).encode()
    for attempt in range(3):
        try:
            resp = json.load(urllib.request.urlopen(
                f"https://api.cloudinary.com/v1_1/{CLOUD}/image/upload",
                data=body, timeout=120, context=CTX))
            if resp.get("secure_url"):
                return src_url, resp["secure_url"], None
            return src_url, None, resp.get("error", {}).get("message", "no secure_url")
        except Exception as e:
            if attempt == 2:
                return src_url, None, str(e)[:200]
            time.sleep(2 * (attempt + 1))

# 1. collect source urls from the first DB (all branches share the same rows)
src_conn = connect(DB_URLS[0])
cur = src_conn.cursor()
cur.execute("SELECT DISTINCT url FROM imagini_produse WHERE url LIKE %s", (PREFIX + "%",))
urls = [r[0] for r in cur.fetchall()]
src_conn.close()
print(f"unique nex urls: {len(urls)}", flush=True)

# 2. upload with concurrency
mapping, failures = {}, []
done = 0
with ThreadPoolExecutor(max_workers=6) as pool:
    for src, dst, err in pool.map(upload, urls):
        done += 1
        if dst:
            mapping[src] = dst
        else:
            failures.append((src, err))
        if done % 200 == 0:
            print(f"  uploaded {done}/{len(urls)} (failures: {len(failures)})", flush=True)
print(f"uploaded ok: {len(mapping)}  failed: {len(failures)}", flush=True)
for f in failures[:10]:
    print("  FAIL:", f, flush=True)

# 3. repoint DB rows on every configured branch
for db_url in DB_URLS:
    conn = connect(db_url)
    c = conn.cursor()
    updated = 0
    for src, dst in mapping.items():
        c.execute("UPDATE imagini_produse SET url=%s WHERE url=%s", (dst, src))
        updated += c.rowcount
    conn.commit()
    c.execute("SELECT count(*) FROM imagini_produse WHERE url LIKE %s", (PREFIX + "%",))
    remaining = c.fetchone()[0]
    print(f"[{urlparse(db_url).hostname[:24]}] rows updated: {updated}, nex urls remaining: {remaining}", flush=True)
    conn.close()
