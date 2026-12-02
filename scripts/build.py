#!/usr/bin/env python3
"""Build the site for GitHub Pages from repository variables.

Copies the site into _site/ and writes the region's settings into site-config.js.
There are no defaults: everything comes from these variables.

  Required
  SHEET      Google Sheet link or ID (shared as "Anyone with the link")
  ORG        F3 or FiA
  REGION     region name without F3 / FiA, e.g. SacTown
  LOGO_URL   logo image: a full https:// link or an image file in this repo (e.g. logos/my-logo.png)
  WEBSITE    where the logo links to
  APP_NAME   name under the home-screen icon, e.g. Stats
  TABS       JSON: every tab name, e.g. {"master": "Master Data", "sites": "Sites", "roster": "Roster"}
             (plus "tower" when CHALLENGE is set)
  COLUMNS    JSON: every column header by tab, e.g. {"master": {"date": "Post Date", ...}, ...}

  Optional
  CHALLENGE  JSON: the yearly challenge's name and every goal, e.g. {"name": "Tower Challenge", "year": 2026,
             "posts": 150, "siteVisits": 3, "qs": 15, "qsourceQs": 1, "qsource": 20, "events": 1}.
             Without it, the challenge sections are hidden.

A missing or wrong variable never stops the build: the site is published anyway and every
page explains what to fix (config.js decides what's required, the same check the pages run).
TABS and COLUMNS can only name the fields the site already reads (see CLAUDE.md).

  python3 scripts/build.py            # reads the variables from the environment
"""
import io, json, os, re, shutil, subprocess, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"
SKIP = {".git", ".github", "scripts", "_site", "CLAUDE.md", "CHANGELOG.md", "README.md", "BUILD", "VERSION", "CNAME", "m.png", "__pycache__"}
PROBLEMS = []          # [{name, why}] passed to the pages, which show them with what to set


def problem(name, why):
    PROBLEMS.append({"name": name, "why": why})


def env(name):
    return (os.environ.get(name) or "").strip()


def env_json(name):
    raw = env(name)
    if not raw:
        return None
    try:
        v = json.loads(raw)
    except json.JSONDecodeError as e:
        return problem(name, f"isn't valid JSON ({e.msg} at character {e.pos})")
    if not isinstance(v, dict):
        return problem(name, "must be a JSON object, like {...}")
    return v


def run_config_js(cfg):
    """Run config.js (the pages' own check) with these settings: its field list and what's missing."""
    js = (f"const DEFAULT_CONFIG = {json.dumps(cfg)};\n" + (ROOT / "config.js").read_text() +
          "\nprocess.stdout.write(JSON.stringify({fields: FIELD_INFO, challenge: CHALLENGE_KEYS, setup: SETUP}))")
    try:
        return json.loads(subprocess.run(["node", "-e", js], check=True, capture_output=True, text=True).stdout)
    except (OSError, subprocess.CalledProcessError, json.JSONDecodeError) as e:
        print(f"::error::couldn't run config.js with node: {e}")
        sys.exit(1)


def config():
    schema = run_config_js({})
    cfg = {"org": "", "region": env("REGION"), "website": env("WEBSITE"), "logo": "", "sheet": env("SHEET"), "app": env("APP_NAME"),
           "tabs": {}, "cols": {}}
    if env("ORG"):
        cfg["org"] = {"f3": "F3", "fia": "FiA"}.get(env("ORG").lower(), env("ORG"))
    tabs = env_json("TABS") or {}
    for k, v in tabs.items():
        if k not in schema["fields"]:
            problem("TABS", f'has an unknown tab "{k}" (use {", ".join(schema["fields"])})')
        elif isinstance(v, str):
            cfg["tabs"][k] = v
    for tab, fields in (env_json("COLUMNS") or {}).items():
        if tab not in schema["fields"] or not isinstance(fields, dict):
            problem("COLUMNS", f'has an unknown tab "{tab}" (use {", ".join(schema["fields"])}, each with {{"field": "Header"}})')
            continue
        cfg["cols"][tab] = {}
        for f, header in fields.items():
            if f not in schema["fields"][tab]["fields"]:
                problem("COLUMNS", f'"{tab}" has no field "{f}" (use {", ".join(schema["fields"][tab]["fields"])})')
            elif isinstance(header, str):
                cfg["cols"][tab][f] = header
    ch = env_json("CHALLENGE")
    if ch is not None:
        cfg["tower"] = {}
        for k, v in ch.items():
            if k not in schema["challenge"]:
                problem("CHALLENGE", f'has an unknown key "{k}" (use {", ".join(schema["challenge"])})')
            elif k == "name":
                cfg["tower"]["name"] = v if isinstance(v, str) else ""
            elif isinstance(v, bool) or not isinstance(v, (int, float)) or v < 0:
                problem("CHALLENGE", f'"{k}" must be a number 0 or more')
            else:
                cfg["tower"][k] = int(v)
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
            return problem("LOGO_URL", f"couldn't be downloaded ({e})")
    p = (ROOT / src).resolve()
    if ROOT not in p.parents or not p.is_file():
        return problem("LOGO_URL", f"no file {src} in the repository (use a full https:// link or a path like logos/my-logo.png)")
    return p.read_bytes()


def make_icons(data):
    from PIL import Image
    try:
        logo = Image.open(io.BytesIO(data)).convert("RGBA")
    except Exception as e:
        return problem("LOGO_URL", f"isn't an image that can be read ({e})")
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


def logo_version():
    """A short fingerprint of the icons, added to their links (?v=...) so browsers and caches
    such as Cloudflare fetch the new images as soon as the logo changes."""
    import hashlib
    h = hashlib.sha1()
    for f in sorted((OUT / "icons").glob("*.png")) + [OUT / "favicon.ico"]:
        if f.exists():
            h.update(f.read_bytes())
    return h.hexdigest()[:10]


# ---- Write it all out -----------------------------------------------------------
def main():
    cfg = config()
    copy_site()
    if env("LOGO_URL"):
        data = fetch_logo(env("LOGO_URL"))
        cfg["logo"] = (make_icons(data) if data else None) or ""
    cfg["logoSource"] = env("LOGO_URL")               # as set, shown on the Settings page
    ver = logo_version()
    if cfg["logo"]:
        cfg["logo"] += f"?v={ver}"
    cfg["problems"] = PROBLEMS
    setup = run_config_js(cfg)["setup"]                # the same check the pages run
    brand = f'{cfg["org"]} {cfg["region"]}'.strip()

    (OUT / "site-config.js").write_text(
        "// Generated by scripts/build.py from the repository's variables (Settings > Secrets and variables > Actions).\n"
        "// Change those, not this file. The Settings page can still override the region details on one device.\n"
        f"const DEFAULT_CONFIG = {json.dumps(cfg, indent=2, ensure_ascii=False)};\n")

    # Region name, link and app name in the pages (site.js also sets these when the page loads)
    for page in OUT.glob("*.html"):
        s = page.read_text()
        if brand:
            s = (s.replace("<span data-brand></span>", f"<span data-brand>{brand}</span>")
                  .replace('aria-label="Home"', f'aria-label="{brand} home"').replace('alt="Region logo"', f'alt="{brand} logo"'))
        if cfg["website"]:
            s = s.replace('<a class="brand" href="#"', f'<a class="brand" href="{cfg["website"]}"')
        if cfg["app"]:
            s = re.sub(r'(<meta name="(?:apple-mobile-web-app-title|application-name)" content=")[^"]*"', rf'\g<1>{cfg["app"]}"', s)
            s = s.replace("<title>Stats</title>", f"<title>{brand} {cfg['app']}</title>" if brand else f"<title>{cfg['app']}</title>")
        # icon links carry the icons' fingerprint, so a new logo shows up straight away
        s = re.sub(r'((?:href|src)="/?(?:icons/[\w-]+\.png|favicon\.ico))"', rf'\1?v={ver}"', s)
        page.write_text(s)
    m = json.loads((OUT / "manifest.webmanifest").read_text())
    for ic in m.get("icons", []):
        ic["src"] = ic["src"].split("?")[0] + f"?v={ver}"
    if cfg["app"]:
        m["name"] = m["short_name"] = cfg["app"]
    if brand:
        m["description"] = f"{brand} workout attendance, PAX records and Q stats."
    (OUT / "manifest.webmanifest").write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n")

    if setup:
        for p in setup:
            print(f"::warning::{p['name']} {p['why']}")
        print(f"Built _site, but the site isn't set up yet ({len(setup)} to fix); every page explains what to set.")
    else:
        print(f"Built _site for {brand} ({cfg['app']}){'' if 'tower' in cfg else ', no challenge'}; sheet {cfg['sheet']}; logo {cfg['logo']}")


if __name__ == "__main__":
    main()
