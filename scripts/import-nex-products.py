#!/usr/bin/env python3
"""Import NexDistribution B2B products into e-cinstit Neon DB.

Usage:
  NEX_API_TOKEN=... DATABASE_URL=postgresql://... python3 scripts/import-nex-products.py [--dry]

Fetches the full catalog from api.nexdistribution.md, dedupes against existing
products (sku = Nex code, exact name match), assigns categories per CATMAP,
creates missing subcategories, inserts produse/variante/preturi(rrp MDL)/
imagini/administrare_stock(motiv=import). Safe to re-run: already-imported
products are skipped.
"""
import json, os, re, ssl, sys, tempfile, unicodedata
import urllib.request
from html.parser import HTMLParser
import pg8000.dbapi
from urllib.parse import urlparse

try:
    import certifi
    _SSL_CTX = ssl.create_default_context(cafile=certifi.where())
except ImportError:  # macOS framework Python ships without CA certs
    _SSL_CTX = ssl.create_default_context()

_u = urlparse(os.environ["DATABASE_URL"])
DSN = dict(
    host=_u.hostname, database=_u.path.lstrip("/"),
    user=_u.username, password=_u.password, port=_u.port or 5432,
    # Postgres-ul din Contabo prin tunel SSH n-are TLS: ?sslmode=disable
    ssl_context=None if "sslmode=disable" in (_u.query or "") else True,
)
NEX_TOKEN = os.environ["NEX_API_TOKEN"]
S = tempfile.gettempdir()
DRY = "--dry" in sys.argv

def fetch_all_nex():
    prods, page = {}, 1
    while True:
        req = urllib.request.Request(
            f"https://api.nexdistribution.md/api/products?limit=60&page={page}",
            # fara User-Agent de curl Nex raspunde 403 (urllib e blocat)
            headers={"api-token": NEX_TOKEN, "User-Agent": "curl/8.7.1"})
        d = json.load(urllib.request.urlopen(req, timeout=60, context=_SSL_CTX))
        for p in d["data"]:
            prods[p["code"]] = p
        if page >= d["pagination"]["last_page"]:
            return list(prods.values())
        page += 1

# lucide icon names, kebab-case (convention: categorii.icon = lucide name)
NEWCATS = {
    "mobilier": ("Mobilier", "armchair"),
    "casa": ("Casă și Grădină", "trees"),
    "animale": ("Animale de companie", "paw-print"),
}

# nex category code -> (target cat: int id or NEWCATS key, subcategory name)
CATMAP = {
    "NX-00001969": (24, "Sonerii velo"),
    "NX-00000077": ("mobilier", "Rafturi pentru depozitare"),
    "NX-00001972": (24, "Lanterne spate velo"),
    "NX-00001967": (24, "Ochelari velo"),
    "НФ-00001581": (24, "Benzi de alergat"),
    "NX-00001775": ("mobilier", "Rafturi Loft"),
    "NX-00001964": (24, "Lanterne față velo"),
    "NX-00001970": (24, "Mănuși velo"),
    "НФ-00001690": ("mobilier", "Cuburi transformer"),
    "NX-00001780": ("mobilier", "Dulapuri cu balamale"),
    "NX-00002249": (2, "Ventilatoare"),
    "NX-00001971": (24, "Măști de față velo"),
    "НФ-00001796": ("mobilier", "Mobilier sufragerie"),
    "НФ-00001640": (24, "Bănci pentru antrenament"),
    "NX-00000019": ("casa", "Mobilier de grădină"),
    "НФ-00001657": (24, "Discuri pentru haltere"),
    "NX-00001727": ("mobilier", "Dulapuri cupe"),
    "НФ-00001651": (24, "Gantere"),
    "NX-00001968": (24, "Pompe velo"),
    "NX-00002212": (2, "Dezumidificatoare de aer"),
    "НФ-00001807": (24, "Biciclete fitness"),
    "НФ-00001810": (24, "Biciclete eliptice"),
    "NX-00000016": ("animale", "Hrănitoare pentru animale"),
    "NX-00000018": (24, "Valize și Genți"),
    "NX-00000097": ("casa", "Scări și turnuri"),
    "NX-00002204": (2, "Purificatoare şi Umidificatoare de aer"),
    "NX-00002222": (2, "Purificatoare şi Umidificatoare de aer"),
    "NX-00001778": ("mobilier", "Mese de toaletă"),
    "NX-00000037": (24, "SUP-Board"),
    "NX-00000131": (2, "Plafoniere"),
    "НФ-00001553": (24, "Trambuline"),
    "НФ-00001645": (24, "Bare de antrenament"),
    "NX-00000069": (2, "Ventilatoare"),
    "НФ-00001794": ("mobilier", "Mobilier birou"),
    "НФ-00001671": (24, "Bare olimpice"),
    "NX-00000052": (24, "Saltele fitness"),
    "NX-00001779": ("mobilier", "Comode"),
    "НФ-00001797": ("mobilier", "Mobilier antreu"),
    "NX-00001851": ("casa", "Difuzoare aromatice"),
    "NX-00000015": ("animale", "Culcușuri pentru animale"),
    "НФ-00001614": (17, "Aparate Foto"),
    "NX-00001856": (24, "Aparate de canotaj"),
    "NX-00000017": ("mobilier", "Scaune de birou"),
    "NX-00001777": ("mobilier", "Scaune living"),
    "НФ-00000040": (17, "Căști"),
    "NX-00000047": ("casa", "Panouri solare"),
    "NX-00000244": ("mobilier", "Panouri perforate"),
    "НФ-00001798": ("mobilier", "Mobilier de baie"),
    "NX-00000075": (24, "Camping"),
    "NX-00001974": (24, "Corectori de postură"),
    "НФ-00001582": (24, "Mese de tenis"),
    "NX-00001774": ("mobilier", "Biblioteci și etajere"),
    "NX-00001890": (2, "Încălzitoare"),
    "NX-00002289": (2, "Ventilatoare"),
    "NX-00002306": (2, "Aspiratoare"),
}

# cyrillic lookalikes in titles („Аnthracite", „В029L", „А010L")
CYR = str.maketrans("еаосрхЕАОСРХВНКМТ", "eaocpxEAOCPXBHKMT")

# Nex scrie titlurile fara diacritice. Doar cuvinte fara dubiu de sens.
RO_WORDS = dict(w.split("=") for w in '''
aeroterma=aerotermă alama=alamă albastra=albastră ambientala=ambientală antresola=antresolă
aplicatie=aplicație banca=bancă bancheta=banchetă banda=bandă bara=bară bicicleta=bicicletă
borseta=borsetă bucatarie=bucătărie caciula=căciulă caine=câine carti=cărți casca=cască
ceramica=ceramică clasica=clasică comoda=comodă completa=completă covoras=covoraș culcus=culcuș
dama=damă doua=două electrica=electrică electronica=electronică eliptica=eliptică etajera=etajeră
externa=externă extinsa=extinsă fara=fără fata=față fitnes=fitness forta=forță frana=frână
franare=frânare frigorifica=frigorifică frontala=frontală functionare=funcționare gantera=ganteră
gaura=gaură geanta=geantă gradina=grădină iarna=iarnă inaltime=înălțime inchis=închis
inclusa=inclusă inmatriculare=înmatriculare jumatate=jumătate lampa=lampă lanterna=lanternă
leagan=leagăn lumina=lumină manusi=mănuși marime=mărime marimea=mărimea masa=masă masca=mască
moderna=modernă multifunctionala=multifuncțională numar=număr noptiera=noptieră olimpica=olimpică
otel=oțel paianjen=păianjen perna=pernă pisica=pisică pliabila=pliabilă pompa=pompă
porcusor=porcușor protectie=protecție reglabila=reglabilă rosie=roșie rosu=roșu rotunda=rotundă
scara=scară sectiune=secțiune sectiuni=secțiuni sarcina=sarcină silentios=silențios
singura=singură suruburi=șuruburi suspendata=suspendată tactill=tactil telecomanda=telecomandă
temperatura=temperatură terasa=terasă toaleta=toaletă toamna=toamnă trambulina=trambulină
usi=uși vara=vară polarizati=polarizați mustar=muștar rezorvor=rezervor
oglinda=oglindă dreapta=dreaptă
'''.split())

def fix_ro(s):
    def sub(m):
        w = m.group(0)
        r = RO_WORDS.get(w.lower())
        if not r:
            return w
        return r[0].upper() + r[1:] if w[0].isupper() else r
    return re.sub(r"[A-Za-z]+", sub, s)

def clean(s):
    s = re.sub(r"\s+", " ", (s or "").translate(CYR)).strip()
    s = re.sub(r",(?=[A-Za-zĂÂÎȘȚăâîșț])", ", ", s)  # „talie,borseta" (nu 13,75)
    s = re.sub(r",?\s*(NX|НФ|CT)-\d{5,}$", "", s)  # codul intern lipit la final
    return fix_ro(s)

def slugify(s):
    s = clean(s).lower()
    s = s.replace("ș", "s").replace("ş", "s").replace("ț", "t").replace("ţ", "t")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s[:190]

class _HtmlToText(HTMLParser):
    """Nex descriptions arrive as HTML; produse.descriere is plain text (Ultra format)."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.in_li = [], False
    def handle_starttag(self, tag, attrs):
        if tag == "li":
            self.in_li = True
            self.out.append("\n• ")
        elif tag in ("h1", "h2", "h3", "h4"):
            self.out.append("\n\n")
        elif tag == "p" and not self.in_li:
            self.out.append("\n\n")
        elif tag in ("br", "hr"):
            self.out.append("\n")
    def handle_endtag(self, tag):
        if tag == "li":
            self.in_li = False
        elif tag in ("h1", "h2", "h3", "h4"):
            self.out.append("\n")
    def handle_data(self, data):
        self.out.append(data)

def html_to_text(html):
    p = _HtmlToText()
    p.feed(html)
    t = "".join(p.out)
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" ?\n ?", "\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    return t.strip()

def build_descr(p):
    d = html_to_text((p.get("description") or {}).get("ro") or "")
    rows = []
    for a in p.get("attributes") or []:
        t = (a.get("title") or {}).get("ro") or ""
        v = a.get("value")
        if isinstance(v, dict):
            v = v.get("ro") or ""
        t = re.sub(r"\s*\([^)]*\)\s*$", "", t).strip()  # drop "(Bicicletă fitnes)" suffixes
        if t and v:
            rows.append(f"• {t}: {v}")
    if rows:
        d += "\n\nSpecificații:\n" + "\n".join(rows)
    return d.strip() or None

prods = fetch_all_nex()

conn = pg8000.dbapi.connect(**DSN)
cur = conn.cursor()

def q(sql, *args):
    cur.execute(sql, args)
    return cur.fetchall() if cur.description else None

# --- existing data for dedupe ---
existing_names = {r[0].strip().lower() for r in q("SELECT nume FROM produse WHERE deleted_at IS NULL")}
existing_pslugs = {r[0] for r in q("SELECT slug FROM produse WHERE deleted_at IS NULL")}
existing_vslugs = {r[0] for r in q("SELECT slug FROM variante_produse WHERE deleted_at IS NULL")}
existing_skus = {r[0] for r in q("SELECT sku FROM variante_produse WHERE sku IS NOT NULL AND deleted_at IS NULL")}
cats = {r[1].strip().lower(): r[0] for r in q("SELECT id, nume FROM categorii WHERE deleted_at IS NULL")}
cat_slugs = {r[0] for r in q("SELECT slug FROM categorii WHERE deleted_at IS NULL")}
subs = {(r[1], r[2].strip().lower()): r[0] for r in q("SELECT id, categorie_id, nume FROM subcategorii WHERE deleted_at IS NULL")}
sub_slugs = {(r[0], r[1]) for r in q("SELECT categorie_id, slug FROM subcategorii WHERE deleted_at IS NULL")}

created_cats, created_subs = [], []

def get_cat(key):
    if isinstance(key, int):
        return key
    name, icon = NEWCATS[key]
    cid = cats.get(name.lower())
    if cid:
        return cid
    slug = slugify(name)
    assert slug not in cat_slugs, f"cat slug conflict: {slug}"
    cur.execute(
        "INSERT INTO categorii (nume, slug, icon, sort_order) VALUES (%s,%s,%s,99) RETURNING id",
        (name, slug, icon))
    cid = cur.fetchone()[0]
    cats[name.lower()] = cid
    cat_slugs.add(slug)
    created_cats.append((cid, name))
    return cid

def get_sub(cat_id, name):
    sid = subs.get((cat_id, name.lower()))
    if sid:
        return sid
    slug = slugify(name)
    n = 2
    while (cat_id, slug) in sub_slugs:
        slug = f"{slugify(name)}-{n}"; n += 1
    cur.execute(
        "INSERT INTO subcategorii (categorie_id, nume, slug, sort_order) VALUES (%s,%s,%s,0) RETURNING id",
        (cat_id, name, slug))
    sid = cur.fetchone()[0]
    subs[(cat_id, name.lower())] = sid
    sub_slugs.add((cat_id, slug))
    created_subs.append((sid, cat_id, name))
    return sid

def uniq_slug(base, code):
    s = base
    if s in existing_pslugs or s in existing_vslugs:
        s = f"{base}-{slugify(code)}"[:190]
    n = 2
    while s in existing_pslugs or s in existing_vslugs:
        s = f"{base}-{slugify(code)}-{n}"[:190]; n += 1
    existing_pslugs.add(s); existing_vslugs.add(s)
    return s

inserted, skipped = [], []
seen_feed_names = set()

for p in prods:
    code = p["code"]
    name = clean((p.get("title") or {}).get("ro") or "")
    if not name:
        skipped.append((code, "no title")); continue
    if code in existing_skus:
        skipped.append((code, "sku exists")); continue
    if name.lower() in existing_names:
        skipped.append((code, f"name exists: {name}")); continue
    if name.lower() in seen_feed_names:
        skipped.append((code, f"duplicate in feed: {name}")); continue
    seen_feed_names.add(name.lower())

    tgt = CATMAP.get(p["category"]["code"])
    if not tgt:
        skipped.append((code, f"unmapped category {p['category']['code']} {p['category']['title']['ro']}")); continue
    cat_id = get_cat(tgt[0])
    sub_id = get_sub(cat_id, tgt[1])

    rrp = (p.get("prices") or {}).get("rrp") or 0
    if rrp <= 0:
        skipped.append((code, "no rrp price")); continue

    slug = uniq_slug(slugify(name), code)
    descr = build_descr(p)
    qty = int(p.get("quantity") or 0)
    is_new = bool(p.get("is_new"))

    imgs = []
    if p.get("main_image"):
        imgs.append(p["main_image"])
    imgs += [u for u in (p.get("additional_images") or []) if u and u not in imgs]

    cur.execute(
        "INSERT INTO produse (nume, descriere, slug, categorie_id, subcategorie_id) VALUES (%s,%s,%s,%s,%s) RETURNING id",
        (name, descr, slug, cat_id, sub_id))
    pid = cur.fetchone()[0]
    cur.execute(
        # fara imagine produsul ar aparea cu placeholder: intra inactiv (ca la Ultra)
        "INSERT INTO variante_produse (produs_id, nume, slug, sku, este_activa, este_nou) VALUES (%s,%s,%s,%s,%s,%s) RETURNING id",
        (pid, name, slug, code, bool(imgs), is_new))
    vid = cur.fetchone()[0]
    cur.execute(
        "INSERT INTO preturi (varianta_produs_id, valoare, valuta, tip) VALUES (%s,%s,'MDL','standard')",
        (vid, rrp))
    for i, u in enumerate(imgs):
        cur.execute(
            "INSERT INTO imagini_produse (varianta_produs_id, url, alt, este_principala) VALUES (%s,%s,%s,%s)",
            (vid, u, name[:250], i == 0))
    if qty > 0:
        cur.execute(
            "INSERT INTO administrare_stock (varianta_produs_id, delta, motiv, stoc_actual, nota) VALUES (%s,%s,'import',%s,'Import NexDistribution')",
            (vid, qty, qty))
    existing_names.add(name.lower())
    existing_skus.add(code)
    inserted.append((pid, code, name, cat_id, sub_id))

if DRY:
    conn.rollback()
    print("DRY RUN — rolled back")
else:
    conn.commit()

print(f"inserted: {len(inserted)}  skipped: {len(skipped)}")
print(f"new categories: {created_cats}")
print(f"new subcategories: {len(created_subs)}")
for s in created_subs:
    print("  sub:", s)
print("--- skipped ---")
for s in skipped:
    print("  ", s)
json.dump({"inserted": inserted, "skipped": skipped}, open(f"{S}/import_result.json", "w"), ensure_ascii=False)
