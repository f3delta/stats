#!/usr/bin/env python3
"""Build the site for GitHub Pages from repository variables.

Copies the site into _site/, then applies the region's settings so nothing in
the code has to change for a different region:

  SHEET      Google Sheet link or ID (shared as "Anyone with the link")
  ORG        F3 or FiA
  REGION     region name without F3 / FiA, e.g. SacTown
  LOGO_URL   logo image: a full https:// link or a file in this repo (e.g. icons/my-logo.png)
  WEBSITE    where the logo links to (optional)
  APP_NAME   name on the home screen (optional, default "Stats")
  TABS       JSON, only the tab names that differ, e.g. {"master": "Workouts"}
  COLUMNS    JSON, only the column headers that differ, e.g. {"master": {"pax": "PAX"}}
  CHALLENGE  JSON, the yearly challenge's name and goals that differ, e.g. {"name": "Tower Challenge", "year": 2027, "posts": 175}

Any variable left empty keeps the value in site-config.js. TABS and COLUMNS can only
rename the fields the site already reads (see CLAUDE.md); unknown keys stop the build.

  python3 scripts/build.py            # reads the variables from the environment
"""
import io, json, os, re, shutil, subprocess, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"
SKIP = {".git", ".github", "scripts", "_site", "CLAUDE.md", "CHANGELOG.md", "README.md", "BUILD", "VERSION", "CNAME", "m.png", "__pycache__"}


def fail(msg):
    print(f"::error::{msg}")
    sys.exit(1)


def env(name):
    return (os.environ.get(name) or "").strip()


def env_json(name):
    raw = env(name)
    if not raw:
        return {}
    try:
        v = json.loads(raw)
    except json.JSONDecodeError as e:
        fail(f"{name} isn't valid JSON ({e.msg} at character {e.pos}). Example: {{\"master\": \"Workouts\"}}")
    if not isinstance(v, dict):
        fail(f"{name} must be a JSON object, e.g. {{\"master\": \"Workouts\"}}")
    return v


def defaults():
    """DEFAULT_CONFIG from site-config.js, read with Node so the file stays plain JavaScript."""
    js = (ROOT / "site-config.js").read_text()
    try:
        out = subprocess.run(["node", "-e", js + "\nprocess.stdout.write(JSON.stringify(DEFAULT_CONFIG))"],
                             check=True, capture_output=True, text=True).stdout
    except (OSError, subprocess.CalledProcessError) as e:
        fail(f"couldn't read site-config.js with node: {e}")
    return json.loads(out)


def config():
    cfg = defaults()
    if env("SHEET"):
        cfg["sheet"] = env("SHEET")
    if env("ORG"):
        org = {"f3": "F3", "fia": "FiA"}.get(env("ORG").lower())
        if not org:
            fail(f'ORG must be F3 or FiA, not "{env("ORG")}"')
        cfg["org"] = org
    if env("REGION"):
        cfg["region"] = env("REGION")
    if env("WEBSITE"):
        cfg["website"] = env("WEBSITE")
    tabs = env_json("TABS")
    for k, v in tabs.items():
        if k not in cfg["tabs"]:
            fail(f'TABS: unknown tab "{k}". Use: {", ".join(cfg["tabs"])}')
        cfg["tabs"][k] = str(v)
    cols = env_json("COLUMNS")
    for tab, fields in cols.items():
        if tab not in cfg["cols"] or not isinstance(fields, dict):
            fail(f'COLUMNS: unknown tab "{tab}". Use: {", ".join(cfg["cols"])}, each with {{"field": "Header"}}')
        for f, header in fields.items():
            if f not in cfg["cols"][tab]:
                fail(f'COLUMNS: "{tab}" has no field "{f}". Use: {", ".join(cfg["cols"][tab])}')
            cfg["cols"][tab][f] = str(header)
    for k, v in env_json("CHALLENGE").items():
        if k == "name":
            if not isinstance(v, str) or not v.strip():
                fail('CHALLENGE: "name" must be text, e.g. "Tower Challenge"')
            cfg["tower"]["name"] = v.strip()
        elif k not in cfg["tower"] or isinstance(v, bool) or not isinstance(v, (int, float)) or v < 0:
            fail(f'CHALLENGE: "{k}" must be "name" (text) or one of {", ".join(x for x in cfg["tower"] if x != "name")} with a number 0 or more')
        else:
            cfg["tower"][k] = int(v)
    if not re.search(r"[A-Za-z0-9_-]{20,}", cfg["sheet"]):
        fail("SHEET doesn't look like a Google Sheet link or ID")
    return cfg


def copy_site():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    for p in ROOT.iterdir():
        if p.name in SKIP or p.name.startswith("."):
            continue
        (shutil.copytree if p.is_dir() else shutil.copy2)(p, OUT / p.name)
    (OUT / ".nojekyll").write_text("")


# ---- Icons from the logo ------------------------------------------------------
def fetch_logo(src):
    if re.match(r"https?://", src):
        req = urllib.request.Request(src, headers={"User-Agent": "stats-site-build"})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except Exception as e:
            fail(f"couldn't download LOGO_URL {src}: {e}")
    p = (ROOT / src).resolve()
    if ROOT not in p.parents or not p.is_file():
        fail(f"LOGO_URL: no file {src} in the repo (use a full https:// link or a path like icons/logo.png)")
    return p.read_bytes()


def make_icons(data):
    from PIL import Image
    try:
        logo = Image.open(io.BytesIO(data)).convert("RGBA")
    except Exception as e:
        fail(f"LOGO_URL isn't an image Pillow can read: {e}")
    # Same rule as the launch animation (site.js): dark artwork on a see-through background gets a white backing
    small = logo.resize((48, 48))
    raw = small.tobytes()
    px = [tuple(raw[i:i + 4]) for i in range(0, len(raw), 4)]
    clear = all(small.getpixel(xy)[3] < 40 for xy in [(1, 1), (46, 1), (1, 46), (46, 46)])
    solid = [p for p in px if p[3] > 128]
    light = sum(1 for r, g, b, a in solid if (.2126 * r + .7152 * g + .0722 * b) / 255 > .45)
    if not clear:                                     # solid background: carry its colour to the icon's edges
        cs = [small.getpixel(xy) for xy in [(1, 1), (46, 1), (1, 46), (46, 46)]]
        bg = tuple(round(sum(c[i] for c in cs) / 4) for i in range(3)) + (255,)
    else:
        bg = (255, 255, 255, 255) if solid and light / len(solid) < .08 else (0, 0, 0, 255)
    bbox = logo.getchannel("A").getbbox()            # then trim see-through margins
    if bbox:
        logo = logo.crop(bbox)

    def fit(size, share, background):
        canvas = Image.new("RGBA", (size, size), background)
        box = round(size * share)
        im = logo.copy()
        im.thumbnail((box, box), Image.LANCZOS)
        canvas.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
        return canvas

    icons = OUT / "icons"
    icons.mkdir(exist_ok=True)
    fit(192, 1, (0, 0, 0, 0)).save(icons / "icon-192.png")                 # page header: logo as is
    fit(512, 1, (0, 0, 0, 0)).save(icons / "icon-512.png")
    fit(32, 1, (0, 0, 0, 0)).save(icons / "favicon-32.png")
    fit(48, 1, (0, 0, 0, 0)).save(OUT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    for n in (192, 512):                                                    # home screen: solid, full-bleed
        fit(n, 1 if not clear else .94 if bg[0] == 0 else .86, bg).convert("RGB").save(icons / f"app-{n}.png")
        fit(n, .8, bg).convert("RGB").save(icons / f"app-maskable-{n}.png")    # maskable: inside the central 80%
    fit(180, .9, bg).convert("RGB").save(icons / "apple-touch-icon.png")
    return "icons/icon-192.png"


# ---- Write it all out -----------------------------------------------------------
def main():
    cfg = config()                                    # check the variables before touching _site
    copy_site()
    if env("LOGO_URL"):
        cfg["logo"] = make_icons(fetch_logo(env("LOGO_URL")))
    brand = f'{cfg["org"]} {cfg["region"]}'
    app = env("APP_NAME") or "Stats"

    (OUT / "site-config.js").write_text(
        "// Generated by scripts/build.py from the repository's variables (Settings > Secrets and variables > Actions).\n"
        "// Change those, not this file. The Settings page can still override the region details on one device.\n"
        f"const DEFAULT_CONFIG = {json.dumps(cfg, indent=2, ensure_ascii=False)};\n")

    # Region name and links in the pages (site.js also sets these when the page loads)
    old = defaults()
    old_brand, old_site = f'{old["org"]} {old["region"]}', old["website"]
    for page in OUT.glob("*.html"):
        s = page.read_text()
        s = s.replace(old_brand, brand).replace(f'href="{old_site}"', f'href="{cfg["website"] or "#"}"')
        s = re.sub(r'(<meta name="(?:apple-mobile-web-app-title|application-name)" content=")[^"]*"', rf'\g<1>{app}"', s)
        page.write_text(s)
    m = json.loads((OUT / "manifest.webmanifest").read_text())
    m["name"] = m["short_name"] = app
    m["description"] = f"{brand} workout attendance, PAX records and Q stats."
    (OUT / "manifest.webmanifest").write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n")

    print(f"Built _site for {brand} ({app}); sheet {cfg['sheet']}; logo {cfg['logo']}")


if __name__ == "__main__":
    main()
