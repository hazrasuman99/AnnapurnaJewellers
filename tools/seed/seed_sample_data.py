"""
Sample data for local development: rates, categories, 15 products with real photos,
and test customers with addresses.

Safe to re-run: anything that already exists (by name / email) is skipped.

Usage (all services + gateway running, Postgres on localhost):
    python -I tools/seed/seed_sample_data.py --images-dir <empty scratch folder>

Products and rates go through the app's own APIs (so prices come from the real
price engine and images through the real upload path). Two things have no API
and are written with SQL: diamonds on a variant, and the test users (creating
users via /api/auth/register would email real verification links).

Photos: Unsplash, free to use under the Unsplash License (https://unsplash.com/license).
"""

import argparse
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
import uuid

GATEWAY = "http://localhost:5000/api"
PSQL = r"C:\Program Files\PostgreSQL\18\bin\psql.exe"
DB = dict(host="localhost", user="postgres", password="admin", dbname="AnnapurnaJewellers")
ADMIN = ("admin@annapurna.com", "Admin@123")  # from UserService/Data/UserSeeder.cs
HERE = os.path.dirname(os.path.abspath(__file__))

# ── Rates ───────────────────────────────────────────────────────────────────
SILVER_PURITIES = [("999", 0.999, 105.0), ("925", 0.925, 98.0)]  # name, factor, ₹/g
DIAMOND_RATES = [  # cut, colour, clarity, ₹ per carat
    ("Excellent", "E", "VVS1", 185000), ("Excellent", "F", "VS1", 145000),
    ("Very Good", "G", "VS2", 98000), ("Very Good", "H", "SI1", 72000),
    ("Good", "H", "SI1", 58000),
]
GEMSTONE_RATES = [  # type, quality, rate, unit
    ("Ruby", "AAA", 9500, "Ratti"), ("Ruby", "AA", 5200, "Ratti"),
    ("Emerald", "AAA", 8800, "Ratti"), ("Emerald", "AA", 4600, "Ratti"),
]

CATEGORIES = ["Rings", "Necklaces", "Earrings", "Bangles & Bracelets", "Chains", "Pendants", "Anklets", "Sets"]

U = "https://images.unsplash.com/"


def img(pid):
    return f"{U}{pid}?w=1400&q=80&fm=jpg&fit=max"


# ── Products ────────────────────────────────────────────────────────────────
# variants: (metal, purity, grams, making ₹/g, wastage %)
# stones per variant index: diamonds [(carat, cut, colour, clarity)], gems [(type, quality, ratti, qty)]
PRODUCTS = [
    dict(name="Classic Twin Wedding Bands", category="Rings", status="AVAILABLE",
         desc="A matched pair of polished 22K gold bands with a comfort-fit inner edge, made for everyday wear after the wedding day.",
         variants=[("Gold", "22K", 6.2, 1250, 4), ("Gold", "18K", 5.8, 1350, 4)],
         images=["photo-1622398925373-3f91b1e275f5", "photo-1598560917807-1bae44bd2be8", "photo-1617038260897-41a1f14a8ca0"]),
    dict(name="Solitaire Diamond Engagement Ring", category="Rings", status="AVAILABLE",
         desc="A single brilliant-cut diamond held in a slim four-prong 18K gold setting.",
         variants=[("Gold", "18K", 3.4, 1600, 5)],
         diamonds={0: [(0.50, "Excellent", "F", "VS1")]},
         images=["photo-1605100804763-247f67b3557e", "photo-1786228578869-71ecde3dc43e", "photo-1780250784120-c83d1bbbebe8"]),
    dict(name="Stackable Gold Ring Trio", category="Rings", status="AVAILABLE",
         desc="Three slim 22K gold rings to wear together or apart, each with a hand-finished texture.",
         variants=[("Gold", "22K", 7.5, 1150, 4)],
         images=["photo-1631982690223-8aa4be0a2497", "photo-1543294001-f7cd5d7fb516", "photo-1689367436629-1d288f1e23b6"]),
    dict(name="Ruby Halo Cocktail Ring", category="Rings", status="AVAILABLE",
         desc="A deep-red ruby framed by a halo of small diamonds in 18K gold.",
         variants=[("Gold", "18K", 4.8, 1700, 5)],
         diamonds={0: [(0.24, "Very Good", "G", "VS2")]},
         gems={0: [("Ruby", "AAA", 2.5, 1)]},
         images=["photo-1761754642919-207d8dd8d1e2", "photo-1617117811969-97f441511dee", "photo-1775651958524-e128964602cf"]),
    dict(name="Emerald Stone Gold Ring", category="Rings", status="AVAILABLE",
         desc="A rich green emerald in a traditional 22K gold setting with filigree shoulders.",
         variants=[("Gold", "22K", 5.5, 1300, 5)],
         gems={0: [("Emerald", "AA", 3.0, 1)]},
         images=["photo-1623449567043-e0cad8ee793a", "photo-1777126413571-8ec9bf884245", "photo-1777126413461-26387cfe5ce5"]),
    dict(name="Classic Rope Gold Chain", category="Chains", status="AVAILABLE",
         desc="A timeless 22K gold rope chain, 20 inches, with a secure lobster clasp.",
         variants=[("Gold", "22K", 12.0, 950, 3), ("Gold", "22K", 18.0, 950, 3)],
         images=["photo-1611107683227-e9060eccd846", "photo-1771734065116-61e16b353ded", "photo-1721807550979-6e662d370e92", "photo-1585711715631-1e6bf224f092"]),
    dict(name="Oval Locket Pendant Necklace", category="Necklaces", status="AVAILABLE",
         desc="An engraved oval locket on a fine 22K gold chain.",
         variants=[("Gold", "22K", 9.5, 1100, 4)],
         images=["photo-1783541507490-edb026e2a961", "photo-1569397288884-4d43d6738fbd", "photo-1705326454924-f6777522b030"]),
    dict(name="Temple Bridal Necklace", category="Necklaces", status="MADE_TO_ORDER", intent=1,
         desc="A heavy 22K gold temple-style bridal necklace with intricate bead work. Made to order in 3–4 weeks.",
         variants=[("Gold", "22K", 48.0, 1450, 6)],
         images=["photo-1722410180687-b05b50922362", "photo-1758995115518-26f90aa61b97", "photo-1721103418312-b0057a8c31c2", "photo-1600685890506-593fdf55949b"]),
    dict(name="Ornate Gold Bangles (Pair)", category="Bangles & Bracelets", status="AVAILABLE",
         desc="A pair of hand-carved 22K gold bangles with a traditional Bengal motif.",
         variants=[("Gold", "22K", 24.0, 1200, 5)],
         images=["photo-1758995116383-f51775896add", "photo-1728381031272-ba3f537feadd", "photo-1690175867343-2af70ea57537"]),
    dict(name="Diamond Line Bracelet", category="Bangles & Bracelets", status="AVAILABLE",
         desc="A slim 18K gold bracelet set with a line of brilliant-cut diamonds.",
         variants=[("Gold", "18K", 8.0, 1650, 5)],
         diamonds={0: [(0.60, "Very Good", "H", "SI1")]},
         images=["photo-1611598935678-c88dca238fce", "photo-1602173574767-37ac01994b2a", "photo-1777999802051-f6f0296e76af"]),
    dict(name="Traditional Gold Jhumkas", category="Earrings", status="AVAILABLE",
         desc="Bell-shaped 22K gold jhumka earrings with fine granulation work.",
         variants=[("Gold", "22K", 8.5, 1350, 5)],
         images=["photo-1762686130435-897de4b26aac", "photo-1714733831162-0a6e849141be", "photo-1763578590148-fbac0711f3b2"]),
    dict(name="Emerald Bridal Set", category="Sets", status="AVAILABLE",
         desc="Necklace and earring set in 22K gold with emerald accents.",
         variants=[("Gold", "22K", 32.0, 1400, 6)],
         gems={0: [("Emerald", "AAA", 1.5, 6)]},
         images=["photo-1744822220368-c380740bfc7f", "photo-1583937443351-f2f669fbe2cf", "photo-1632325707710-2bce161b7642"]),
    # Light pieces: under ₹75,000 and 10 g, so they can be paid for online without design confirmation
    dict(name="Petite Gold Stud Earrings", category="Earrings", status="AVAILABLE",
         desc="Lightweight 22K gold studs with a polished dome finish, comfortable for all-day wear.",
         variants=[("Gold", "22K", 2.2, 900, 3)],
         images=["photo-1671644730555-916aa8d8157f", "photo-1608508644127-ba99d7732fee"]),
    dict(name="Slim Gold Everyday Band", category="Rings", status="AVAILABLE",
         desc="A slim 18K gold band, light enough to stack or wear alone.",
         variants=[("Gold", "18K", 1.8, 950, 3)],
         images=["photo-1615655114865-4cc1bda5901e", "photo-1723802205505-2f88b2227718"]),
    dict(name="Sterling Silver Heart Pendant", category="Pendants", status="AVAILABLE",
         desc="A polished 925 sterling silver heart on a fine silver chain.",
         variants=[("Silver", "925", 6.0, 25, 2)],
         images=["photo-1588444968576-f8fe92ce56fd", "photo-1676485261309-784d67817972"]),
    dict(name="Silver Link Bracelet", category="Bangles & Bracelets", status="AVAILABLE",
         desc="A sterling silver link bracelet with a heart charm.",
         variants=[("Silver", "925", 14.0, 22, 2)],
         images=["photo-1605884878538-6468614df578", "photo-1676301086269-e29839fbd6f6"]),
    dict(name="Silver Payel Anklets (Pair)", category="Anklets", status="AVAILABLE",
         desc="A pair of 925 silver payel anklets with soft ghungroo bells.",
         variants=[("Silver", "925", 38.0, 18, 3), ("Silver", "999", 38.0, 18, 3)],
         images=["photo-1651395835317-d2868e8ebcac", "photo-1757331631646-0e1bca72b725", "photo-1676303679145-8679f5ceeb16"]),
]

# ── Test customers ──────────────────────────────────────────────────────────
CUSTOMERS = [
    dict(name="Priya Sharma", email="priya.test@annapurna.local", phone="9830011111", password="Priya@Test123",
         address=("Home", "12 Lake Road", "Ballygunge", "Kolkata", "West Bengal", "700019")),
    dict(name="Rahul Das", email="rahul.test@annapurna.local", phone="9830022222", password="Rahul@Test123",
         address=("Home", "45 Station Road", "Domjur", "Howrah", "West Bengal", "711405")),
    dict(name="Ananya Iyer", email="ananya.test@annapurna.local", phone="9845033333", password="Ananya@Test123",
         address=("Office", "7th Floor, MG Road", "Ashok Nagar", "Bengaluru", "Karnataka", "560001")),
]


# ── Helpers ─────────────────────────────────────────────────────────────────
def call(method, path, token=None, body=None, raw=None, ctype=None):
    url = path if path.startswith("http") else GATEWAY + path
    data, headers = None, {}
    if body is not None:
        data, headers["Content-Type"] = json.dumps(body).encode(), "application/json"
    if raw is not None:
        data, headers["Content-Type"] = raw, ctype
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            text = r.read().decode()
            return r.status, (json.loads(text) if text[:1] and text[:1] in "[{" else text)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


def must(result, what):
    code, body = result
    if code >= 300:
        sys.exit(f"FAILED {what}: HTTP {code} {str(body)[:300]}")
    return body


def sql(statement):
    env = dict(os.environ, PGPASSWORD=DB["password"])
    out = subprocess.run([PSQL, "-h", DB["host"], "-U", DB["user"], "-d", DB["dbname"], "-v", "ON_ERROR_STOP=1",
                          "-tAc", statement], capture_output=True, text=True, env=env)
    if out.returncode:
        sys.exit(f"SQL failed: {out.stderr.strip()}\n{statement[:300]}")
    return out.stdout.strip()


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def login(email, password):
    body = must(call("POST", "/auth/login", body={"email": email, "password": password}), f"login {email}")
    return body["token"]


def multipart(fields, files):
    boundary = uuid.uuid4().hex
    parts = []
    for k, v in fields:
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    for k, path in files:
        name = os.path.basename(path)
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"; filename="{name}"\r\n'
                     f"Content-Type: image/jpeg\r\n\r\n".encode() + open(path, "rb").read() + b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode())
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def download(pid, folder):
    path = os.path.join(folder, pid + ".jpg")
    if not os.path.exists(path):
        req = urllib.request.Request(img(pid), headers={"User-Agent": "sample-data-seeder"})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
        if not data.startswith(b"\xff\xd8"):
            sys.exit(f"{pid} did not download as a JPEG")
        open(path, "wb").write(data)
    return path


# ── Steps ───────────────────────────────────────────────────────────────────
def seed_rates(token):
    metals = {m["name"]: m["id"] for m in must(call("GET", "/master/metals"), "metals")}
    existing = {p["name"] for p in must(call("GET", f"/master/metals/{metals['Silver']}/purities"), "purities")}
    for name, factor, _ in SILVER_PURITIES:
        if name not in existing:
            must(call("POST", f"/admin/metals/{metals['Silver']}/purities", token, {"name": name, "purityFactor": factor}),
                 f"add silver {name}")
    rates = must(call("GET", "/admin/rates?historyDays=0", token), "rates")
    for name, _, rate in SILVER_PURITIES:
        r = next(x for x in rates if x["metalName"] == "Silver" and x["purityName"] == name)
        if r["currentRate"] is None:
            must(call("POST", "/admin/market-rates", token, {"metalPurityId": r["metalPurityId"], "pricePerGram": rate}),
                 f"silver {name} rate")
    for cut, col, cla, rate in DIAMOND_RATES:
        must(call("POST", "/admin/diamond-rates", token, {"cut": cut, "color": col, "clarity": cla, "ratePerCarat": rate}),
             "diamond rate")
    for t, qual, rate, unit in GEMSTONE_RATES:
        must(call("POST", "/admin/gemstone-rates", token,
                  {"gemstoneType": t, "quality": qual, "ratePerUnit": rate, "rateUnit": unit}), "gem rate")
    print("rates: silver 925/999, 5 diamond grades, 4 gemstone grades")


def seed_categories(token):
    have = {c["name"]: c["id"] for c in must(call("GET", "/master/categories"), "categories")}
    for c in CATEGORIES:
        if c not in have:
            must(call("POST", "/admin/categories", token, {"name": c}), f"category {c}")
    return {c["name"]: c["id"] for c in must(call("GET", "/master/categories"), "categories")}


def purity_ids():
    metals = {m["name"]: m["id"] for m in must(call("GET", "/master/metals"), "metals")}
    out = {}
    for mname, mid in metals.items():
        for p in must(call("GET", f"/master/metals/{mid}/purities"), "purities"):
            out[(mname, p["name"])] = (mid, p["id"])
    return out


def seed_products(token, cats, images_dir):
    purities = purity_ids()
    existing = set(sql('select "Name" from "Products"').splitlines())
    created = 0
    for p in PRODUCTS:
        if p["name"] in existing:
            print(f"  skip (exists): {p['name']}")
            continue
        files = [download(pid, images_dir) for pid in p["images"]]
        variants = []
        for metal, purity, grams, making, wastage in p["variants"]:
            mid, pid_ = purities[(metal, purity)]
            variants.append({"metalId": mid, "purityId": pid_, "weightInGrams": grams, "makingChargePerGram": making,
                             "wastagePercentage": wastage, "purchaseIntent": p.get("intent", 0)})
        fields = [("product", json.dumps({"name": p["name"], "description": p["desc"], "categoryId": cats[p["category"]]})),
                  ("variants", json.dumps(variants))]
        fields += [("isPrimary", "true" if i == 0 else "false") for i in range(len(files))]
        body, ctype = multipart(fields, [("images", f) for f in files])
        product_id = must(call("POST", "/admin/products", token, raw=body, ctype=ctype), p["name"])["productId"]

        vids = sql(f'select "Id" from "ProductVariants" where "ProductId"={q(product_id)} order by "WeightInGrams", "MetalPurityId"').splitlines()
        # Map back in the order variants were declared (same weight → keep insertion order by purity lookup)
        vid_by_purity = {}
        for vid in vids:
            vid_by_purity.setdefault(sql(f'select "MetalPurityId"::text||\'|\'||"WeightInGrams"::text from "ProductVariants" where "Id"={q(vid)}'), vid)
        ordered = []
        for metal, purity, grams, *_ in p["variants"]:
            key_prefix = purities[(metal, purity)][1] + "|"
            vid = next(v for k, v in vid_by_purity.items() if k.startswith(key_prefix) and float(k.split("|")[1]) == grams)
            ordered.append(vid)

        for idx, stones in p.get("diamonds", {}).items():
            for carat, cut, col, cla in stones:
                sql('insert into "VariantDiamonds" ("Id","ProductVariantId","Carat","Cut","Color","Clarity") values '
                    f"({q(uuid.uuid4())},{q(ordered[idx])},{carat},{q(cut)},{q(col)},{q(cla)})")
        for idx, gems in p.get("gems", {}).items():
            for t, qual, ratti, qty in gems:
                must(call("POST", f"/admin/variants/{ordered[idx]}/gemstones", token,
                          {"gemstoneType": t, "quality": qual, "weightInRatti": ratti, "quantity": qty}), "gemstone")
        for vid in ordered:
            mto = p["status"] == "MADE_TO_ORDER"
            must(call("PUT", f"/admin/variants/{vid}/stock", token,
                      {"stockQuantity": 0 if mto else 10, "lowStockThreshold": 2, "isMadeToOrder": mto,
                       "note": "Sample data"}), "stock")
        must(call("PATCH", f"/admin/products/{product_id}/status", token, {"status": p["status"]}), "status")
        created += 1
        print(f"  + {p['name']} ({len(files)} photos)")

    # Diamonds were added by SQL: re-save one diamond rate so the server re-prices every diamond variant.
    cut, col, cla, rate = DIAMOND_RATES[0]
    must(call("POST", "/admin/diamond-rates", token, {"cut": cut, "color": col, "clarity": cla, "ratePerCarat": rate}),
         "diamond refresh")
    print(f"products: {created} created")


def seed_customers():
    todo = [c for c in CUSTOMERS if sql(f'select count(*) from "Users" where "Email"={q(c["email"])}') == "0"]
    if todo:
        out = subprocess.run(["dotnet", "fsi", os.path.join(HERE, "bcrypt_hash.fsx")] + [c["password"] for c in todo],
                             capture_output=True, text=True)
        hashes = [l for l in out.stdout.splitlines() if l.startswith("$2")]
        if len(hashes) != len(todo):
            sys.exit("password hashing failed: " + out.stderr[-400:])
        for c, h in zip(todo, hashes):
            sql('insert into "Users" ("Id","Username","FullName","Email","PhoneNumber","Password","AuthProvider",'
                '"EmailVerifiedAt","Role","IsEmailVerified","IsPhoneNumberVerified","CreatedAt","IsMobileVerified") values '
                f"({q(uuid.uuid4())},{q(c['email'])},{q(c['name'])},{q(c['email'])},{q(c['phone'])},{q(h)},'Local',"
                "now(),'Customer',true,true,now(),true)")
    for c in CUSTOMERS:
        token = login(c["email"], c["password"])
        if must(call("GET", "/account/addresses", token), "addresses"):
            continue
        label, l1, l2, city, state, pin = c["address"]
        must(call("POST", "/account/addresses", token, {
            "label": label, "recipientName": c["name"], "recipientPhone": c["phone"], "addressLine1": l1,
            "addressLine2": l2, "city": city, "state": state, "postalCode": pin, "country": "India",
            "isDefaultShipping": True, "isDefaultBilling": True}), f"address {c['email']}")
    print(f"customers: {len(todo)} created, all have a default address")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--images-dir", required=True, help="folder to cache downloaded photos in")
    args = ap.parse_args()
    os.makedirs(args.images_dir, exist_ok=True)

    token = login(*ADMIN)
    seed_rates(token)
    cats = seed_categories(token)
    seed_products(token, cats, args.images_dir)
    seed_customers()
    print("done")


if __name__ == "__main__":
    main()
