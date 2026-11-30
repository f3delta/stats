// Shared by every page: version number, page tabs, branding from config.js,
// footer with the Light / Dark / System switch, and hover / tap tooltips.
const APP_VERSION = "1.23.3";
const APP_BUILD = 40;

const escHTML = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const pageTitle = s => `${s} · ${BRAND}`;

// ⓘ button whose tooltip explains a card or chart (lines separated by \n)
function infoTip(text, what){
  return `<button type="button" class="info" data-tip="${escHTML(text)}" aria-label="${escHTML((what ? what + ": " : "") + text.replace(/\n/g, ". "))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5"/></svg></button>`;
}
// "Workout data (Master Data): Post Date, AO Name" from config field keys
function colsUsed(tab, fields){ return `${CONFIG.tabs[tab]} tab · ${fields.map(f => CONFIG.cols[tab][f]).join(", ")}` }

// ---- Launch animation: plays when the app is opened from its home-screen icon (installed app or
// shortcut; the head script decides) and again when it comes back after 10+ minutes away. Not when
// moving between pages inside the app. Add ?splash to any page to preview it.
// The logo springs in on black, a gold ring draws around it, the name rises, then it zooms into the app.
(function(){
  const root = document.documentElement, AWAY = 10 * 60 * 1000;
  const appMode = ["standalone", "fullscreen", "minimal-ui"].some(m => matchMedia(`(display-mode: ${m})`).matches) || navigator.standalone || /[?&]app\b/.test(location.search);
  function play(){
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = document.createElement("div");
    el.className = "splash" + (calm ? " calm" : ""); el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<div class="sp-stage"><div class="sp-glow"></div><svg class="sp-ring" viewBox="0 0 200 200"><circle cx="100" cy="100" r="96"/></svg><img class="sp-logo" alt="" src="${escHTML(CONFIG.logo || DEFAULT_CONFIG.logo)}"></div><div class="sp-title">${escHTML(BRAND)}<span>Stats</span></div>`;
    el.querySelector("img").onerror = e => { e.target.src = DEFAULT_CONFIG.logo };
    document.body.appendChild(el);
    root.classList.remove("splashing");
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), calm ? 300 : 650) }, calm ? 700 : 2200);
  }
  if (root.classList.contains("splashing")) play();
  if (/[?&]app\b/.test(location.search)){            // tidy the launch marker out of the address
    const u = new URL(location.href); u.searchParams.delete("app");
    history.replaceState(null, "", u.pathname + (u.searchParams.toString() ? "?" + u.searchParams : "") + u.hash);
  }
  if (!appMode) return;
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt >= AWAY && !document.querySelector(".splash")) play();
  });
})();

(function(){
  // ---- Page tabs
  const nav = document.getElementById("tabs");
  if (nav){
    const page = document.body.dataset.page;
    const TABS = [   // left to right
      ["insights", "gloom-report.html", "Gloom Report", '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
      ["vault", "pax-vault.html", "PAX Vault", '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5v1M12 14.5v1M8.5 12h1M14.5 12h1M3 9h-1M3 15h-1"/>'],
      ["aoquery", "site-query.html", "Site Query", '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'],
      ["heatmap", "heatmap.html", "Heatmap", '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'],
      ["qsource", "q-source.html", "Q-Source", '<path d="M4 5h11a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3z"/><path d="M8 9h6M8 13h6"/><path d="M18 8h2v12H8"/>'],
      ["settings", "settings.html", "Settings", '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>']
    ];
    nav.innerHTML = TABS.map(([k,href,label,icon]) => `<a href="${href}"${k===page ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>${label}</a>`).join("");
    const curTab = nav.querySelector('[aria-current="page"]');   // on narrow screens the tabs scroll sideways: show the current one
    if (curTab && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = curTab.offsetLeft - (nav.clientWidth - curTab.offsetWidth) / 2;
  }

  // ---- Branding: org + region name, logo, website
  document.querySelectorAll("[data-brand]").forEach(el => el.textContent = BRAND);
  document.querySelectorAll(".brand").forEach(a => {
    a.href = CONFIG.website || "#"; a.setAttribute("aria-label", `${BRAND} home`);
    const img = a.querySelector("img"); if (!img) return;
    img.alt = `${BRAND} logo`;
    img.onerror = () => { if (!img.src.endsWith(DEFAULT_CONFIG.logo)) img.src = DEFAULT_CONFIG.logo };
    img.src = CONFIG.logo || DEFAULT_CONFIG.logo;
  });
  if (document.body.dataset.title) document.title = pageTitle(document.body.dataset.title);

  // ---- Footer: theme switch + version
  const foot = document.getElementById("foot"); if (!foot) return;
  const ICON = {
    light:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    dark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
    system:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'};
  const opts = [["light","Light"],["dark","Dark"],["system","System"]];
  foot.innerHTML = `<div class="theme" id="theme" role="radiogroup" aria-label="Color theme">${opts.map(([k,l]) => `<button type="button" role="radio" data-theme="${k}" aria-checked="false">${ICON[k]}${l}</button>`).join("")}</div><p class="notes version">v${APP_VERSION} · build ${APP_BUILD}</p>`;
  const themeEl = document.getElementById("theme"), root = document.documentElement;
  function show(){ const cur = root.dataset.theme || "system"; themeEl.querySelectorAll("button").forEach(b => b.setAttribute("aria-checked", b.dataset.theme === cur)) }
  themeEl.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const t = b.dataset.theme;
    if (t === "system") delete root.dataset.theme; else root.dataset.theme = t;
    try { t === "system" ? localStorage.removeItem("hm-theme") : localStorage.setItem("hm-theme", t) } catch(e) {}
    show(); document.dispatchEvent(new CustomEvent("themechange")) });
  themeEl.addEventListener("keydown", e => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; const bs = [...themeEl.querySelectorAll("button")], i = bs.findIndex(b => b.getAttribute("aria-checked") === "true"), n = bs[(i + (e.key === "ArrowRight" ? 1 : 2)) % 3]; n.click(); n.focus(); e.preventDefault() });
  show();
})();

// ---- Tooltips: any element with data-tip. Hover on desktop, tap on phones, focus for keyboards.
(function(){
  const tip = document.createElement("div"); tip.id = "tip"; tip.setAttribute("role", "tooltip"); document.body.appendChild(tip);
  let pinned = null;
  function place(x, y){
    const r = tip.getBoundingClientRect();
    let left = x + 12, top = y - r.height - 10;
    if (left + r.width > innerWidth - 8) left = Math.max(8, x - r.width - 12);
    if (top < 8) top = y + 18;
    tip.style.left = Math.max(8, Math.min(left, innerWidth - r.width - 8)) + "px"; tip.style.top = top + "px";
  }
  function show(el, x, y){
    document.querySelectorAll(".bar.on").forEach(b => b !== el && b.classList.remove("on"));
    el.classList.add("on"); tip.textContent = el.dataset.tip; tip.classList.add("on"); place(x, y);
  }
  function hide(){ tip.classList.remove("on"); pinned = null; document.querySelectorAll(".bar.on").forEach(b => b.classList.remove("on")) }
  const target = e => e.target.closest && e.target.closest("[data-tip]");
  document.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const el = target(e); if (el) show(el, e.clientX, e.clientY); else if (!pinned) hide() });
  document.addEventListener("pointerdown", e => { const el = target(e); if (el){ pinned = el; show(el, e.clientX, e.clientY) } else hide() });
  document.addEventListener("focusin", e => { const el = target(e); if (el && el.matches(".info")){ const r = el.getBoundingClientRect(); pinned = el; show(el, r.right, r.top) } });
  document.addEventListener("focusout", e => { if (target(e) === pinned) hide() });
  document.addEventListener("keydown", e => { if (e.key === "Escape") hide() });
  addEventListener("scroll", hide, {passive:true});
})();

// ---- Download a picture of a section: a ⤓ button at the top right of every
// panel, the summary cards and the heatmap grid saves a PNG of what's on screen
// (scrolling tables shown in full), with a caption naming the page and range.
(function(){
  if (document.body.dataset.page === "settings") return;
  const SEL = ".panel, .kpis, .heat-sec";
  const LIB = "https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js";
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
  let lib = null;
  const loadLib = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement("script"); s.src = LIB; s.onload = () => ok(window.htmlToImage); s.onerror = () => { lib = null; no(new Error("Couldn't load the image tool")) }; document.head.appendChild(s) }));
  // The site's Google fonts, embedded as data so the picture uses them (Latin characters only, to keep it light)
  let fontCSS = null;
  const toData = url => fetch(url).then(r => r.blob()).then(b => new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b) }));
  function fonts(){
    if (fontCSS) return fontCSS;
    const link = document.querySelector('link[href*="fonts.googleapis.com/css"]');
    return fontCSS = (link ? fetch(link.href).then(r => r.text()) : Promise.resolve("")).then(async css => {
      const blocks = css.split(/(?=\/\* [\w-]+ \*\/)/).filter(b => /^\/\* latin \*\//.test(b));
      return (await Promise.all(blocks.map(async b => { const m = /url\(([^)]+)\)/.exec(b); return m ? b.replace(m[1], await toData(m[1].replace(/["']/g, ""))) : b }))).join("\n");
    }).catch(() => "");
  }
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const titleOf = el => { const h = el.querySelector("h2"); return h ? h.textContent.trim() : el.classList.contains("kpis") ? "Summary" : el.classList.contains("heat-sec") ? "Heatmap" : "Section" };
  function add(){
    document.querySelectorAll(SEL).forEach(el => {
      if (el.querySelector(":scope > .snap") || el.closest(".snapping")) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "snap"; b.innerHTML = ICON;
      b.setAttribute("aria-label", `Download a picture of ${titleOf(el)}`); b.title = "Download a picture of this section";
      el.classList.add("has-snap"); el.appendChild(b);
    });
  }
  async function snap(el, btn){
    btn.disabled = true; btn.classList.add("busy");
    const cap = document.createElement("div"); cap.className = "snap-cap";
    const txt = s => (document.querySelector(s) || {}).textContent || "";
    const subjEl = [document.getElementById("paxName"), document.getElementById("aoName")].find(e => e && e.firstChild && !e.closest("[hidden]"));
    const subject = subjEl ? subjEl.firstChild.textContent : "", label = txt(".pick-label").trim(), span = txt(".pick-btn .range").trim();
    const [dates, vs] = span.split(" · ").map(x => x.trim());        // "Oct 1 – Oct 31, 2026" · "vs the month before"
    cap.textContent = [BRAND, document.body.dataset.title, subject.trim(), label && (dates ? `${label} (${dates})` : label), vs].filter(Boolean).join(" · ");
    const old = el.getAttribute("style") || "";
    try {
      const [h2i, fontEmbedCSS] = await Promise.all([loadLib(), fonts()]);
      el.classList.add("snapping"); el.appendChild(cap);
      // let scrolling tables and lists show in full
      const inner = [...el.querySelectorAll(".tbl-wrap, .cal-wrap, .list, .grid-wrap")];
      const wide = Math.max(el.scrollWidth, ...inner.map(i => i.scrollWidth + el.clientWidth - i.clientWidth));
      el.style.width = wide + "px"; el.style.maxWidth = "none";
      const bg = getComputedStyle(el).backgroundColor, page = getComputedStyle(document.body).backgroundColor;
      const opts = {pixelRatio: 2, fontEmbedCSS, backgroundColor: bg && bg !== "rgba(0, 0, 0, 0)" ? bg : page, width: el.scrollWidth, height: el.scrollHeight,
        filter: n => !(n.classList && (n.classList.contains("snap") || n.classList.contains("info")))};
      let url;
      try { url = await h2i.toPng(el, opts) } catch(e) { url = await h2i.toPng(el, {...opts, skipFonts: true}) }
      const a = document.createElement("a"), d = new Date();
      a.href = url; a.download = `${slug(document.body.dataset.title || "stats")}-${slug(titleOf(el))}-${d.toISOString().slice(0,10)}.png`;
      document.body.appendChild(a); a.click(); a.remove();
    } catch(e) {
      alert("Sorry, the picture couldn't be made: " + e.message);
    } finally {
      cap.remove(); el.classList.remove("snapping"); el.setAttribute("style", old); if (!old) el.removeAttribute("style");
      btn.disabled = false; btn.classList.remove("busy");
    }
  }
  document.addEventListener("click", e => { const b = e.target.closest("button.snap"); if (b) snap(b.parentElement, b) });
  add();
  new MutationObserver(add).observe(document.body, {childList: true, subtree: true});
})();

// ---- Installable app: service worker, app icon/name from the region settings, and an "Install app" button
(function(){
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1"))
    navigator.serviceWorker.register("sw.js").catch(() => {});

  // The static manifest.webmanifest uses the built-in SacTown icons. When Settings name a
  // different region or logo, build the app's name and icons from them instead.
  const custom = CONFIG.logo !== DEFAULT_CONFIG.logo || BRAND !== `${DEFAULT_CONFIG.org} ${DEFAULT_CONFIG.region}`;
  const abs = u => new URL(u, location.href).href;
  function iconsFrom(src){
    return new Promise(ok => {
      const img = new Image(); img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const make = n => { const c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d");
            const s = Math.min(n / img.naturalWidth, n / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
            x.drawImage(img, (n - w) / 2, (n - h) / 2, w, h); return c.toDataURL("image/png") };
          // full-bleed ("maskable") versions for Android: the logo at 80% on its own edge colour
          const sample = (() => { const n = 64, c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"); x.drawImage(img, 0, 0, n, n);
            const d = x.getImageData(0, 0, n, n).data; let r = 0, g = 0, b = 0, k = 0;
            for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++){ const edge = Math.min(xx, y, n-1-xx, n-1-y) < n*0.12, i = (y*n + xx)*4;
              if (edge && d[i+3] > 200){ r += d[i]; g += d[i+1]; b += d[i+2]; k++ } }
            return k ? `rgb(${Math.round(r/k)},${Math.round(g/k)},${Math.round(b/k)})` : "#ffffff" })();
          const full = (n, frac) => { const c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d");
            x.fillStyle = sample; x.fillRect(0, 0, n, n); const s = Math.min(n*frac / img.naturalWidth, n*frac / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
            x.drawImage(img, (n - w) / 2, (n - h) / 2, w, h); return c.toDataURL("image/png") };
          ok({i192: full(192, 0.88), i512: full(512, 0.88), i180: full(180, 0.88), m192: full(192, 0.8), m512: full(512, 0.8), bg: sample});   // all solid, no transparency
        } catch(e) { ok(null) }                       // image host doesn't allow it: use the logo link as is
      };
      img.onerror = () => ok(null);
      img.src = abs(src);
    });
  }
  if (custom){
    iconsFrom(CONFIG.logo).then(ic => {
      const icons = ic ? [{src: ic.i192, sizes: "192x192", type: "image/png", purpose: "any"}, {src: ic.i512, sizes: "512x512", type: "image/png", purpose: "any"},
                          {src: ic.m192, sizes: "192x192", type: "image/png", purpose: "maskable"}, {src: ic.m512, sizes: "512x512", type: "image/png", purpose: "maskable"}]
                       : CONFIG.logo === DEFAULT_CONFIG.logo ? [{src: abs("icons/app-192.png"), sizes: "192x192", type: "image/png", purpose: "any"}, {src: abs("icons/app-512.png"), sizes: "512x512", type: "image/png", purpose: "any"}, {src: abs("icons/app-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable"}]
                       : [{src: abs(CONFIG.logo), sizes: "any"}];
      const m = {name: "Stats", short_name: "Stats", description: `${BRAND} workout attendance, PAX records and Q stats.`,
        id: abs("./"), start_url: abs("gloom-report.html"), scope: abs("./"), display: "standalone", background_color: ic ? ic.bg : "#000000", theme_color: ic ? ic.bg : "#000000", icons};
      const link = document.querySelector('link[rel="manifest"]');
      if (link) link.href = "data:application/manifest+json," + encodeURIComponent(JSON.stringify(m));
      const touch = document.querySelector('link[rel="apple-touch-icon"]');
      if (touch) touch.href = ic ? ic.i180 : abs(CONFIG.logo);
    });
  }

  // "Install app" button in the footer, always shown outside the installed app. When Chrome/Edge has
  // its install prompt ready, tapping opens it; otherwise a short how-to for this device.
  const foot = document.getElementById("foot");
  if (!foot || matchMedia("(display-mode: standalone)").matches) return;
  let ask = null;
  const b = document.createElement("button");
  b.type = "button"; b.className = "install";
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 7v7M9 11l3 3 3-3"/></svg>Install app';
  foot.insertBefore(b, foot.querySelector(".version"));
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e });
  addEventListener("appinstalled", () => { b.hidden = true; ask = null });
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua), samsung = /SamsungBrowser/.test(ua), firefox = /Firefox|FxiOS/.test(ua), edge = /Edg\//.test(ua);
  function steps(){
    if (ios) return /CriOS|FxiOS|EdgiOS/.test(ua)
      ? ["Tap the <b>Share</b> button (the square with an arrow).", "Choose <b>Add to Home Screen</b>, then <b>Add</b>.", "If you don't see it, open this page in <b>Safari</b> and do the same."]
      : ["Tap the <b>Share</b> button (the square with an arrow) at the bottom of Safari.", "Scroll down and choose <b>Add to Home Screen</b>.", "Tap <b>Add</b>. The app opens from your home screen."];
    if (samsung) return ["Tap the <b>menu</b> (☰) at the bottom right.", "Choose <b>Add page to</b> → <b>Home screen</b>."];
    if (android && firefox) return ["Tap the <b>⋮ menu</b>.", "Choose <b>Add app to Home screen</b> (or <b>Install</b>)."];
    if (android) return ["Tap Chrome's <b>⋮ menu</b> (top right).", "Choose <b>Install and create shortcut</b> (on some phones <b>Install app</b> or <b>Add to Home screen</b>), then pick <b>Install</b>, not <b>Create shortcut</b>. A shortcut gets a small icon and opens in Chrome.", "<b>Stats</b> appears in your app drawer and on your home screen. If Chrome says it's <b>already installed</b>, open it from the app drawer."];
    if (edge) return ["Click the <b>App available</b> icon in the address bar, or open the <b>… menu</b> → <b>Apps</b> → <b>Install this site as an app</b>."];
    return ["Click the <b>install</b> icon at the right end of the address bar, or open Chrome's <b>⋮ menu</b> → <b>Cast, save and share</b> → <b>Install page as app</b>.", "Safari on a Mac: <b>File</b> → <b>Add to Dock</b>."];
  }
  let dlg = null;
  function howTo(){
    if (!dlg){
      dlg = document.createElement("dialog"); dlg.className = "install-help"; dlg.setAttribute("aria-labelledby", "installTitle");
      document.body.appendChild(dlg);
      dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close() });
    }
    dlg.innerHTML = `<div class="ih-in"><h2 id="installTitle">Install Stats</h2><ol>${steps().map(s => `<li>${s}</li>`).join("")}</ol><p class="ih-note">It opens full-screen like an app, with the region logo as its icon, and works offline with the last data it loaded.</p><div class="ih-act"><button type="button" class="install" data-close>Got it</button></div></div>`;
    dlg.showModal();
  }
  b.addEventListener("click", async () => {
    if (ask){ ask.prompt(); const r = await ask.userChoice.catch(() => null); ask = null; if (r && r.outcome === "accepted") b.hidden = true; return }
    howTo();
  });
})();
