#!/usr/bin/env python3
"""Generate palettes.css: colour sets for the Theme colors setting.
Each palette is one hue for the heat ramp (light -> dark in light mode, dim -> bright in
dark mode), an accent for the ideal ring, and a light tint for the page.
Edit PALETTES and run:  python3 scripts/palettes.py"""
import colorsys
# key: (label, ramp hue, ramp saturation, accent hex, accent-ink light, accent-ink dark, emoji)
PALETTES = {
  "green":       ("Green",          145, 0.48, "#e0a227", "#7a5408", "#e8b84a", ""),
  "teal":        ("Teal",           182, 0.55, "#e0a227", "#7a5408", "#e8b84a", ""),
  "purple":      ("Purple",         265, 0.45, "#e0a227", "#7a5408", "#e8b84a", ""),
  "crimson":     ("Crimson",        352, 0.58, "#e0a227", "#7a5408", "#e8b84a", ""),
  "orange":      ("Orange",          24, 0.75, "#2f7fc4", "#1d4f7c", "#7fb6e8", ""),
  "slate":       ("Slate",          215, 0.14, "#e0a227", "#7a5408", "#e8b84a", ""),
  "newyear":     ("New Year",       250, 0.42, "#d4af37", "#7a6210", "#f0d470", "🎉🥂🎆🕛✨"),
  "valentine":   ("Valentine's",    340, 0.66, "#c2185b", "#8a1040", "#f48fb1", "💘❤️🌹💌💝"),
  "stpatrick":   ("St. Patrick's",  128, 0.55, "#e8b923", "#7a5d06", "#f2d264", "☘️🍀🌈💰🎩"),
  "easter":      ("Easter",         272, 0.52, "#f2a7c3", "#a0476a", "#f7c6d9", "🐣🐰🥚🌷🧺"),
  "july4":       ("Fourth of July", 222, 0.62, "#d62839", "#9b1c28", "#ff7d88", "🎆🇺🇸🎇🦅🌭"),
  "halloween":   ("Halloween",       26, 0.92, "#8e44ad", "#5e2a74", "#c79be0", "🎃👻🦇🕷️🍬"),
  "thanksgiving":("Thanksgiving",    30, 0.62, "#9e2a3a", "#7a1f2c", "#e8899a", "🦃🥧🍂🌽🏈"),
  "christmas":   ("Christmas",      142, 0.55, "#d42a35", "#9e1c25", "#ff7b84", "🎄🎅🎁⛄❄️"),
}
def hx(h, s, l):
    r, g, b = colorsys.hls_to_rgb(h/360, l, s)
    return "#%02x%02x%02x" % (round(r*255), round(g*255), round(b*255))
LIGHT_L = [0.95, 0.85, 0.72, 0.44, 0.32, 0.21]
DARK_L  = [0.17, 0.27, 0.38, 0.47, 0.72, 0.88]
def lum(c):
    r, g, b = [int(c[i:i+2], 16)/255 for i in (1, 3, 5)]
    f = lambda v: v/12.92 if v <= .03928 else ((v+.055)/1.055)**2.4
    return .2126*f(r) + .7152*f(g) + .0722*f(b)
def contrast(a, b):
    x, y = sorted([lum(a), lum(b)], reverse=True); return (x+.05)/(y+.05)
def readable(h, s, l, text, need):
    """Nudge lightness until the cell's text reaches the needed contrast (white text: darker; dark text: lighter)."""
    step = -0.01 if text == "#ffffff" else 0.01
    while contrast(hx(h, s, l), text) < need and 0.02 < l < 0.98: l += step
    return hx(h, s, l)
def tokens(h, s, acc, ink, dark):
    if not dark:
        t = ["#172233"]*3 + ["#ffffff"]*3
        ramp = [readable(h, min(1, s*(0.7 if i == 0 else 1)), l, t[i], 4.5 if t[i] != "#ffffff" else 3.6) for i, l in enumerate(LIGHT_L)]
        base = {"--bg": hx(h, min(s, .35), .965), "--surface": "#ffffff", "--line": hx(h, min(s, .25), .87), "--row-hover": hx(h, min(s, .55), .93)}
    else:
        t = ["#e6ecf5"]*2 + ["#ffffff"]*2 + ["#0e1a2e"]*2
        ramp = [readable(h, s*(0.55 if i < 2 else 0.8), l, t[i], 3.6 if t[i] == "#ffffff" else 4.5) for i, l in enumerate(DARK_L)]
        base = {"--bg": hx(h, min(s, .3), .075), "--surface": hx(h, min(s, .25), .115), "--line": hx(h, min(s, .2), .22), "--row-hover": hx(h, min(s, .3), .19)}
    out = dict(base)
    out.update({f"--h{i+1}": c for i, c in enumerate(ramp)})
    out.update({f"--t{i+1}": c for i, c in enumerate(t)})
    out.update({"--ideal": acc, "--ideal-ink": ink})
    return "; ".join(f"{k}:{v}" for k, v in out.items())
# Bar colors: every bar in a chart gets the next colour in its palette's set (--b1..--b8).
# Everyday palettes: neighbouring hues and shades of the theme colour. Holidays: their own festive mix.
HOLIDAY_BARS = {
  "newyear":     ["#d4af37", "#2b3a8c", "#9aa4b1", "#6a4fb3", "#b76e79", "#3b5bdb", "#c9a86a", "#3a3f4b"],
  "valentine":   ["#c2185b", "#f06292", "#880e4f", "#ff8a80", "#d81b60", "#b39ddb", "#e53935", "#f48fb1"],
  "stpatrick":   ["#1b8a3a", "#e8b923", "#7cb342", "#ff8f00", "#00695c", "#43a047", "#c9a227", "#2e7d32"],
  "easter":      ["#e88bb0", "#9f86d6", "#5fbfe8", "#7fc98a", "#f2c933", "#f5a65b", "#ba7fd0", "#4fb3a8"],
  "july4":       ["#d62839", "#1f4e9c", "#9aa9c2", "#e8505f", "#3a6fc4", "#b31b2b", "#14306b", "#6c8bd1"],
  "halloween":   ["#f07c12", "#8e44ad", "#2d2d2d", "#7cb342", "#ffb300", "#c0392b", "#5e35b1", "#e65100"],
  "thanksgiving":["#c0622f", "#9e2a3a", "#d9a441", "#6b8e23", "#7a4a2a", "#e07b39", "#b5651d", "#8c6d3f"],
  "christmas":   ["#d42a35", "#1e7d3a", "#d4af37", "#2e9d57", "#a81f29", "#9aa4b1", "#0f5c2a", "#e85a63"],
}
def hls_of(c):
    r, g, b = [int(c[i:i+2], 16)/255 for i in (1, 3, 5)]
    h, l, s = colorsys.rgb_to_hls(r, g, b); return h*360, l, s
def bars(key, h, s, dark):
    if key in HOLIDAY_BARS:
        out = []
        for c in HOLIDAY_BARS[key]:
            if dark:   # keep every colour visible on the dark page: lift the darkest ones
                hh, l, ss = hls_of(c)
                if l < 0.42: c = hx(hh, ss, 0.42 + (0.42 - l)*0.6 if ss > .1 else 0.62)
            out.append(c)
        return out
    shifts = [0, -26, 22, -12, 38, 12, -40, 50]
    ls = [0.62, 0.70, 0.55, 0.74, 0.60, 0.68] if dark else [0.48, 0.36, 0.58, 0.30, 0.44, 0.52]
    sat = max(s, 0.12) if s < 0.2 else min(0.75, s*1.15)
    return [hx((h + d) % 360, sat, ls[i % len(ls)] if s >= 0.2 else [0.30, 0.45, 0.58, 0.38, 0.52, 0.66][i % 6] - (0 if not dark else -0.12)) for i, d in enumerate(shifts)]
def bar_css(key, h, s, dark):
    return "; ".join(f"--b{i+1}:{c}" for i, c in enumerate(bars(key, h, s, dark)))
css = ["/* Theme colors (generated by scripts/palettes.py; set on <html data-palette> by palette.js) */"]
for key, (label, h, s, acc, ink_l, ink_d, emoji) in PALETTES.items():
    css.append(f':root[data-palette="{key}"]{{{tokens(h, s, acc, ink_l, False)}; {bar_css(key, h, s, False)}}}')
    dk = tokens(h, s, acc, ink_d, True) + "; " + bar_css(key, h, s, True)
    css.append(f'@media (prefers-color-scheme:dark){{:root[data-palette="{key}"]:not([data-theme="light"]){{{dk}}}}}')
    css.append(f':root[data-palette="{key}"][data-theme="dark"]{{{dk}}}')
    if emoji:   # the holiday's main emoji on each side of the region name; palette.js sprinkles the rest through the page
        first = emoji[:2] if len(emoji) > 1 and emoji[1] == "\ufe0f" else emoji[0]
        css.append(f':root[data-palette="{key}"] .eyebrow::before{{content:"{first} "}}:root[data-palette="{key}"] .eyebrow::after{{content:" {first}"}}')
# The default (blue) palette's bar colours; its other colours are in site.css
css.append(f':root{{{bar_css("blue", 214, 0.52, False)}}}')
css.append(f'@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{{bar_css("blue", 214, 0.52, True)}}}}}')
css.append(f':root[data-theme="dark"]{{{bar_css("blue", 214, 0.52, True)}}}')
# Swatch previews for the Settings page (light-mode shades and accent)
sb = lambda cols: "".join(f";--sb{i+1}:{c}" for i, c in enumerate(cols))   # bar colours for the swatch's mini chart
css.append('.sw-blue{--s1:#c6d8ef;--s2:#86aee0;--s3:#4a7fc4;--s4:#0e2f63;--sa:#e0a227' + sb(bars("blue", 214, 0.52, False)) + '}')
for key, (label, h, s, acc, ink_l, ink_d, emoji) in PALETTES.items():
    t = dict(x.split(":") for x in tokens(h, s, acc, ink_l, False).split("; "))
    css.append(f'.sw-{key}{{--s1:{t["--h2"]};--s2:{t["--h3"]};--s3:{t["--h4"]};--s4:{t["--h6"]};--sa:{acc}{sb(bars(key, h, s, False))}}}')
open("palettes.css", "w").write("\n".join(css) + "\n")
print(f"wrote palettes.css ({len(PALETTES)} palettes)")
