// Settings page: theme colors (per device, applied instantly) and the region's
// name, logo and link. Region settings save to this browser (applies straight
// away) or download as site-config.js to change the site for everyone. The sheet,
// tab, column and Tower Challenge settings stay as they are in site-config.js.
const $ = id => document.getElementById(id);

// ---- Theme colors
function drawSwatches(){
  const c = paletteChoice(), active = activePalette(c);
  for (const [group, el] of [["Everyday", $("swEveryday")], ["Holiday", $("swHoliday")]]){
    el.innerHTML = PALETTES.filter(p => p.group === group).map(p =>
      `<button type="button" class="sw sw-${p.k}" role="radio" data-k="${p.k}" aria-checked="${p.k === c.palette}">
        <span class="ramp4" aria-hidden="true" title="Heatmap shades and the ideal-range ring"><i></i><i></i><i></i><i></i><b></b></span>
        <span class="mini" aria-hidden="true" title="Chart bar colors">${[5,8,6,9,4,7,10,6].map(h => `<i style="height:${h*10}%"></i>`).join("")}</span>
        <span class="nm">${escHTML(p.label)}</span>${p.emoji ? `<span class="em" aria-hidden="true">${p.emoji}</span>` : ""}${p.when ? `<span class="wh">${escHTML(p.when)}</span>` : ""}
      </button>`).join("");
  }
  $("autoHoliday").checked = c.auto;
  const cur = PALETTES.find(p => p.k === active);
  $("palMsg").textContent = c.auto && active !== c.palette ? `${cur.emoji || ""} ${cur.label} colors are on for the holiday; ${PALETTES.find(p => p.k === c.palette).label} comes back afterwards.` : "";
}
function savePalette(c){
  try { localStorage.setItem("hm-palette", JSON.stringify(c)) } catch(e) {}
  applyPalette(); drawSwatches();
}
document.addEventListener("click", e => { const b = e.target.closest(".sw[data-k]"); if (b) savePalette({...paletteChoice(), palette: b.dataset.k}) });
$("themeColors").addEventListener("keydown", e => {
  const b = e.target.closest(".sw[data-k]"); if (!b || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) return;
  const all = [...document.querySelectorAll(".sw[data-k]")], i = all.indexOf(b), n = all[(i + (/Right|Down/.test(e.key) ? 1 : all.length - 1)) % all.length];
  n.click(); document.querySelector(`.sw[data-k="${n.dataset.k}"]`).focus(); e.preventDefault();
});
$("autoHoliday").addEventListener("change", () => savePalette({...paletteChoice(), auto: $("autoHoliday").checked}));
drawSwatches();

// ---- Region (org, name, website, logo)
function fill(cfg){
  document.querySelectorAll('input[name="org"]').forEach(r => r.checked = r.value === cfg.org);
  for (const k of ["region","website","logo"]) $(k).value = cfg[k];
  preview();
}
function read(){   // the region fields from the form; everything else as currently configured
  const cfg = JSON.parse(JSON.stringify(CONFIG));
  cfg.org = (document.querySelector('input[name="org"]:checked') || {}).value || "F3";
  for (const k of ["region","website","logo"]) cfg[k] = $(k).value.trim();
  return cfg;
}
function preview(){
  const c = read();
  $("brandPrev").textContent = `${c.org} ${c.region || "Region"}`;
  $("logoPrev").src = c.logo || DEFAULT_CONFIG.logo;
}
$("logoPrev").onerror = () => { if (!$("logoPrev").src.endsWith(DEFAULT_CONFIG.logo)) $("logoPrev").src = DEFAULT_CONFIG.logo };
$("form").addEventListener("input", preview);
$("form").addEventListener("change", preview);

// ---- Save / download / reset
function say(text, ok){ $("saveMsg").textContent = text; $("saveMsg").className = "msg " + (ok ? "ok" : "no") }
$("form").addEventListener("submit", e => {
  e.preventDefault();
  const c = read();
  if (!c.region) return say("Enter a region name.", false);
  try { localStorage.setItem(CONFIG_KEY, JSON.stringify(mergeConfig(DEFAULT_CONFIG, c))) } catch(err) { return say("This browser won't save settings (private mode?).", false) }
  document.querySelectorAll("[data-brand]").forEach(el => el.textContent = `${c.org} ${c.region}`);
  $("banner").hidden = false;
  say("Saved on this device. Every page now uses these settings here.", true);
});
$("download").addEventListener("click", () => {
  const c = read();
  if (!c.region) return say("Enter a region name.", false);
  const cfg = mergeConfig(DEFAULT_CONFIG, c);
  const text = `// Site-wide settings: region, branding, which Google Sheet, tabs and columns to read.
// Everyone sees these. The Settings page can override the region details on one device,
// and its "Download site-config.js" button produces a replacement for this file.
const DEFAULT_CONFIG = ${JSON.stringify(cfg, null, 2)};
`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], {type:"text/javascript"}));
  a.download = "site-config.js"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  say("Downloaded site-config.js. Replace the file in the GitHub repo to apply it for everyone.", true);
});
function useSite(){
  try { localStorage.removeItem(CONFIG_KEY) } catch(e) {}
  fill(DEFAULT_CONFIG); $("banner").hidden = true;
  document.querySelectorAll("[data-brand]").forEach(el => el.textContent = `${DEFAULT_CONFIG.org} ${DEFAULT_CONFIG.region}`);
  say("Back to the site's settings.", true);
}
$("reset").addEventListener("click", useSite);
$("useSite").addEventListener("click", useSite);

$("banner").hidden = !savedConfig();
fill(CONFIG);
