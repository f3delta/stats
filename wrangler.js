// Q Wrangler: who should Q next. Totals for the date range (workouts, Qs, PAX, VQs, coverage, load),
// the top Qs, the four Q Wrangler lists (Future VQs, Q More!, New Guys, Veteran Qs), and more ways to
// find the next Q: due for a Q, never Q'd their home AO, Q-Source attendees ready for a VQ (F3),
// who's carrying the load and which AOs lean on one Q.
// Uses only the configured workout data columns (date, AO, PAX, post, Q; QSource for the F3 list) and Sites.

const DAY = 864e5, TOP = 10, ACTIVE_DAYS = 30, DUE_POSTS = 15, LEAN_SHARE = 40, LEAN_MIN = 4;
let WORKOUTS = [], SITES = sitesFromCache(), QSOURCE = null, CUR = null;
let STATS = new Map();          // PAX -> all-time numbers
const OPEN = {};                // list id -> showing all

const $ = id => document.getElementById(id);
const esc = escHTML;
const fmt = n => n.toLocaleString("en-US");
const dOf = t => new Date(t * DAY);
const short = t => { const d = dOf(t); return `${MON[d.getUTCMonth()].slice(0,3)} ${d.getUTCDate()}` };
const long = t => `${short(t)}, ${dOf(t).getUTCFullYear()}`;
const W = f => colsUsed("master", f);
const lastT = () => WORKOUTS[WORKOUTS.length - 1].t;
const inR = (a, b) => WORKOUTS.filter(w => w.t >= a && w.t <= b);
const pct = (x, y) => y ? Math.round(x / y * 100) : 0;

// ---- Who's shown in the lists (same choices as the PAX Vault's tables, remembered here)
const FILTERS = [["downrange", "Include downrange", isDownrangeName], ["v2", "Include 2.0s", n => /\(\s*2\.0\s*\)/.test(n)]];
let SHOW = {downrange: false, v2: false};
try { SHOW = {...SHOW, ...(JSON.parse(localStorage.getItem("qw-filters")) || {})} } catch(e) {}
const shown = n => FILTERS.every(([k,, test]) => SHOW[k] || !test(n));
$("filters").innerHTML = FILTERS.map(([k, label]) => `<label class="chk"><input type="checkbox" data-f="${k}"${SHOW[k] ? " checked" : ""}>${label}</label>`).join("");
$("filters").addEventListener("change", e => { const k = e.target.dataset.f; if (!k) return; SHOW[k] = e.target.checked; try { localStorage.setItem("qw-filters", JSON.stringify(SHOW)) } catch(err) {} render() });

// ---- Data
function prep(){
  QSOURCE = WORKOUTS.qsource || null;
  WORKOUTS = WORKOUTS.filter(w => !(SITES.get(w.ao) || {}).qsourceOnly);
  WORKOUTS.forEach(w => w.t = Date.UTC(w.y, w.m - 1, w.d) / DAY);
  WORKOUTS.sort((a, b) => a.t - b.t || a.ao.localeCompare(b.ao));
  STATS = new Map();
  if (!WORKOUTS.length) return;
  const end = lastT();
  for (const w of WORKOUTS) for (const p of w.pax){
    if (!STATS.has(p)) STATS.set(p, {name: p, posts: 0, qs: 0, first: w.t, last: 0, firstQ: null, lastQ: null, lastQAo: "", sinceQ: 0, recent: 0, aos: new Map(), qAos: new Map()});
    const s = STATS.get(p), q = w.qs.includes(p);
    s.posts++; s.last = w.t; s.aos.set(w.ao, (s.aos.get(w.ao) || 0) + 1);
    if (end - w.t < ACTIVE_DAYS) s.recent++;
    if (q){ s.qs++; if (s.firstQ == null) s.firstQ = w.t; s.lastQ = w.t; s.lastQAo = w.ao; s.sinceQ = 0; s.qAos.set(w.ao, (s.qAos.get(w.ao) || 0) + 1) }
    else s.sinceQ++;
  }
  for (const s of STATS.values()){ s.active = s.recent > 0; s.home = [...s.aos].sort((a, b) => b[1] - a[1])[0] }
}
function rangeStats(ws){
  const pax = new Set(), qs = new Set(), byQ = new Map();
  ws.forEach(w => { w.pax.forEach(p => pax.add(p)); w.qs.forEach(q => { qs.add(q); byQ.set(q, (byQ.get(q) || 0) + 1) }) });
  return {workouts: ws.length, pax: pax.size, qs: qs.size, byQ};
}

// ---- Picker
const picker = makeRangePicker({
  compare: true,
  el: $("picker"), storageKey: "qw-range", defaultKey: "this-month",
  first: () => WORKOUTS[0].t, last: () => lastT(),
  hasData: (a, b) => WORKOUTS.some(w => w.t >= a && w.t <= b),
  onChange: r => { CUR = r; render() }
});
const rangeLabel = () => CUR.label === "Custom" ? `${short(CUR.a)} – ${long(CUR.b)}` : /^(This|Last|All)/.test(CUR.label) ? CUR.label.toLowerCase() : CUR.label;

// ---- Render
const vault = n => `<a class="namebtn" href="pax-vault.html#${new URLSearchParams({pax: n, range: "all"})}">${esc(n)}</a>`;
const act = s => s.active ? `<span class="tag-act" title="Posted in the last ${ACTIVE_DAYS} days">active</span>` : "";
const ago = t => `${fmt(lastT() - t)} days ago`;

function kpis(){
  const cur = rangeStats(inR(CUR.a, CUR.b)), prev = CUR.pa != null ? rangeStats(inR(CUR.pa, CUR.pb)) : null;
  const vqs = (a, b) => [...STATS.values()].filter(s => s.firstQ != null && s.firstQ >= a && s.firstQ <= b).length;
  const D = W(["date","ao","pax","post","q"]);
  const cards = [
    ["Total Workouts", cur.workouts, prev && prev.workouts, v => fmt(v), `Each AO + date with at least one post.\nData: ${W(["date","ao","post"])}`],
    ["Unique Q's", cur.qs, prev && prev.qs, v => fmt(v), `Different PAX who led at least one workout in the range.\nData: ${D}`],
    ["Unique PAX", cur.pax, prev && prev.pax, v => fmt(v), `Different PAX who posted in the range.\nData: ${W(["pax","post"])}`],
    ["VQs", vqs(CUR.a, CUR.b), prev && vqs(CUR.pa, CUR.pb), v => fmt(v), `Virgin Qs: PAX whose first Q on record was in the range.\nData: ${D}`],
    ["Q Coverage", pct(cur.qs, cur.pax), prev && pct(prev.qs, prev.pax), v => v + "%", `Share of the PAX who posted in the range that also Q'd in it.\nCalc: Unique Q's ÷ Unique PAX.\nData: ${D}`, true],
    ["Workouts per Q", cur.qs ? cur.workouts / cur.qs : 0, prev && (prev.qs ? prev.workouts / prev.qs : 0), v => v.toFixed(1), `How hard the Q load leans on few PAX: higher = fewer people leading more workouts.\nCalc: Total Workouts ÷ Unique Q's.\nData: ${D}`, false, true]
  ];
  $("kpis").innerHTML = cards.map(([l, v, pv, f, tip, pts, lowerBetter]) => {
    let ch = "&nbsp;";
    if (pv != null && CUR.pa != null){
      const d = pts ? v - pv : pv ? (v - pv) / pv * 100 : null;
      if (d == null) ch = `<span class="flat">${f(pv)} in ${CUR.prior}</span>`;
      else if (Math.abs(d) < 0.05) ch = `<span class="flat">no change</span> vs ${CUR.prior}`;
      else ch = `<span class="${(d > 0) !== !!lowerBetter ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${pts ? Math.abs(Math.round(d)) + " pts" : Math.abs(d).toFixed(1) + "%"}</span> vs ${CUR.prior}`;
    }
    return `<div class="kpi"><span class="lab">${l}${infoTip(tip, l)}</span><b>${f(v)}</b><small>${ch}</small></div>`;
  }).join("");
}

function topQs(){
  const ws = inR(CUR.a, CUR.b), by = new Map();
  ws.forEach(w => w.qs.forEach(q => { if (!shown(q)) return; const x = by.get(q) || {n: 0, aos: new Set()}; x.n++; x.aos.add(w.ao); by.set(q, x) }));
  const rows = [...by].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0])).slice(0, TOP);
  $("topSub").textContent = rows.length ? `Most workouts led in ${rangeLabel()}, with how many different AOs.` : `No Qs in ${rangeLabel()}.`;
  const max = rows.length ? rows[0][1].n : 1;
  $("top").innerHTML = rows.map(([n, x]) => `<div class="hb"><span class="lab">${vault(n)}</span><span class="track"><i style="width:${x.n / max * 100}%"></i></span><span class="val"><b>${x.n}</b> · ${x.aos.size} AO${x.aos.size === 1 ? "" : "s"}</span></div>`).join("") || "";
}

// One list card: title, rule, table (top 10, Show all)
function card(id, title, sub, info, rows, cols, rowClass, noPax){
  const all = OPEN[id], list = all ? rows : rows.slice(0, TOP);
  return `<section class="panel"><h2>${title}${infoTip(info, title)}</h2><p class="sub">${sub}</p>
    <div class="tbl-wrap"><table class="t qt"><thead><tr>${noPax ? "" : `<th class="l">PAX</th>`}${cols.map(([l]) => `<th${/^(Home|Last|First|AO|Top)/.test(l) ? ' class="l"' : ""}>${l}</th>`).join("")}</tr></thead><tbody>${
      list.map(r => `<tr${rowClass && rowClass(r) ? ` class="${rowClass(r)}"` : ""}>${noPax ? "" : `<td class="name">${vault(r.name)}${r.tag || ""}</td>`}${cols.map(([l, f]) => `<td${/^(Home|Last|First|AO|Top)/.test(l) ? ' class="l"' : ""}>${f(r)}</td>`).join("")}</tr>`).join("")
      || `<tr><td class="empty" colspan="${cols.length + (noPax ? 0 : 1)}">Nobody here right now.</td></tr>`}</tbody></table></div>
    ${rows.length > TOP ? `<button class="more" type="button" data-open="${id}">${all ? `Show the top ${TOP}` : `Show all ${fmt(rows.length)}`}</button>` : ""}</section>`;
}

function lists(){
  const S = [...STATS.values()].filter(s => shown(s.name));
  const D = W(["date","ao","pax","post","q"]), byPosts = (a, b) => b.posts - a.posts || a.name.localeCompare(b.name);
  const home = s => s.home ? `${esc(s.home[0])}<small>${s.home[1]} posts there</small>` : "–";
  const out = [];
  // the four Q Wrangler lists
  const fut = S.filter(s => s.posts > 10 && !s.qs).sort((a, b) => b.active - a.active || byPosts(a, b)).map(s => ({...s, tag: act(s)}));
  out.push(card("fut", "Future VQ's", `More than 10 posts and no Q yet: ${fmt(fut.length)} PAX. Active ones first; ask them to VQ.`,
    `PAX with more than 10 posts on record and no Qs. "Active" = posted in the last ${ACTIVE_DAYS} days.\nData: ${D}`,
    fut, [["Posts", s => fmt(s.posts)], ["Home AO", home], ["Last post", s => `${long(s.last)}<small>${ago(s.last)}</small>`]]));
  const more = S.filter(s => s.qs > 0 && s.qs < 10).sort((a, b) => a.qs - b.qs || byPosts(a, b)).map(s => ({...s, tag: act(s)}));
  out.push(card("more", "Q More!", `Have Q'd, but fewer than 10 times: ${fmt(more.length)} PAX. Fewest Qs first, then most posts.`,
    `PAX with 1–9 Qs on record.\nData: ${D}`,
    more, [["Posts", s => fmt(s.posts)], ["Qs", s => s.qs], ["Last Q", s => `${long(s.lastQ)}<small>${esc(s.lastQAo)} · ${ago(s.lastQ)}</small>`]]));
  const fresh = S.filter(s => s.posts < 10 && !s.qs).sort((a, b) => byPosts(a, b) || b.last - a.last).map(s => ({...s, tag: act(s)}));
  out.push(card("new", "New Guys", `Fewer than 10 posts, awaiting their VQ: ${fmt(fresh.length)} PAX. Closest to 10 first.`,
    `PAX with fewer than 10 posts and no Qs. Mentor them toward a VQ.\nData: ${D}`,
    fresh, [["Posts", s => fmt(s.posts)], ["First post", s => long(s.first)], ["Last post", s => `${long(s.last)}<small>${ago(s.last)}</small>`]]));
  const vet = S.filter(s => s.qs >= 10).sort((a, b) => b.qs - a.qs || byPosts(a, b));
  out.push(card("vet", "Veteran Q's", `10 or more Qs: ${fmt(vet.length)} PAX. Ask these guys for help mentoring a VQ.`,
    `PAX with 10+ Qs on record. Q ratio = Qs ÷ posts.\nData: ${D}`,
    vet, [["Posts", s => fmt(s.posts)], ["Qs", s => s.qs], ["Q ratio", s => pct(s.qs, s.posts) + "%"]]));
  // more ways to find the next Q
  const due = S.filter(s => s.active && s.qs > 0 && s.sinceQ >= DUE_POSTS).sort((a, b) => b.sinceQ - a.sinceQ || a.name.localeCompare(b.name));
  out.push(card("due", "Due for a Q", `Active PAX who've Q'd before, with ${DUE_POSTS}+ posts since their last Q: ${fmt(due.length)}. Longest gap first.`,
    `Active PAX (a post in the last ${ACTIVE_DAYS} days) with at least one Q, ranked by how many workouts they've posted at since their last Q.\nData: ${D}`,
    due, [["Posts since Q", s => fmt(s.sinceQ)], ["Last Q", s => `${long(s.lastQ)}<small>${esc(s.lastQAo)}</small>`], ["Qs", s => s.qs]]));
  const homeless = S.filter(s => s.home && s.home[1] >= 10 && !s.qAos.has(s.home[0])).sort((a, b) => b.active - a.active || b.home[1] - a.home[1]).map(s => ({...s, tag: act(s)}));
  out.push(card("home", "Never Q'd their home AO", `Posted 10+ times at their most-visited AO but never led it: ${fmt(homeless.length)}. Good picks for that AO's site Q.`,
    `For each PAX, the AO they've posted at most (10+ posts there), when they've never Q'd it. Qs elsewhere shows whether they'd be a VQ or just new to leading this AO.\nData: ${D}`,
    homeless, [["Home AO", home], ["Qs elsewhere", s => s.qs]]));
  if (SHOW_QSOURCE && QSOURCE){
    const qsDays = new Map(); QSOURCE.forEach(r => { if (r.post){ if (!qsDays.has(r.pax)) qsDays.set(r.pax, new Set()); qsDays.get(r.pax).add(`${r.y}-${r.m}-${r.d}`) } });
    const ready = [...qsDays].map(([p, d]) => ({name: p, qsrc: d.size, s: STATS.get(p)})).filter(r => r.qsrc >= 3 && shown(r.name) && (!r.s || !r.s.qs))
      .sort((a, b) => b.qsrc - a.qsrc || a.name.localeCompare(b.name)).map(r => ({...r, tag: r.s ? act(r.s) : ""}));
    out.push(card("qsrc", "Q-Source, ready for a VQ", `3+ Q-Source sessions and no workout Q yet: ${fmt(ready.length)}. They've done the reading; time to lead.`,
      `PAX at 3 or more Q-Source sessions (${CONFIG.cols.master.qsource} = 1, one per date) who haven't Q'd a workout.\nData: ${W(["date","pax","post","q","qsource"])}`,
      ready, [["Q-Source", r => r.qsrc], ["Posts", r => r.s ? fmt(r.s.posts) : 0]]));
  }
  $("lists").innerHTML = out.join("");
}

function load(){
  const ws = inR(CUR.a, CUR.b), by = new Map(), aos = new Map();
  ws.forEach(w => {
    w.qs.forEach(q => { if (shown(q)) by.set(q, (by.get(q) || 0) + 1) });
    if (isEventAO(w.ao)) return;
    if (!aos.has(w.ao)) aos.set(w.ao, {n: 0, qs: new Map()});
    const a = aos.get(w.ao); a.n++; w.qs.forEach(q => a.qs.set(q, (a.qs.get(q) || 0) + 1));
  });
  $("loadScope").textContent = `· ${rangeLabel()}`;
  const carry = [...by].map(([name, n]) => ({name, n, share: pct(n, ws.length)})).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  const lean = [...aos].filter(([, a]) => a.n >= LEAN_MIN).map(([ao, a]) => { const top = [...a.qs].sort((x, y) => y[1] - x[1])[0] || ["–", 0];
      return {ao, n: a.n, uq: a.qs.size, top: top[0], topN: top[1], share: pct(top[1], a.n)} })
    .sort((a, b) => b.share - a.share || b.n - a.n);
  const D = W(["date","ao","pax","post","q"]);
  $("load").innerHTML = card("carry", "Carrying the load", `Most Qs in ${rangeLabel()}, with their share of all ${fmt(ws.length)} workouts. Give them a break; hand a VQ to someone above.`,
      `Qs per PAX in the date range, and the share of all workouts in the range they led.\nData: ${D}`,
      carry, [["Qs", r => r.n], ["Share", r => r.share + "%"]])
    + card("lean", "AOs leaning on one Q", `AOs with ${LEAN_MIN}+ workouts in ${rangeLabel()}, by how much one PAX Q'd. ${LEAN_SHARE}%+ is highlighted: line up some new Qs there.`,
      `For each AO (special events left out) with ${LEAN_MIN}+ workouts in the range: workouts, different Qs, and the top Q's share of its workouts.\nData: ${D}`,
      lean, [["AO", r => esc(r.ao)], ["Workouts", r => r.n], ["Different Qs", r => r.uq], ["Top Q", r => `${vault(r.top)}<small>${r.topN} of ${r.n}</small>`], ["Share", r => r.share + "%"]],
      r => r.share >= LEAN_SHARE ? "hot" : "", true);
}
document.addEventListener("click", e => { const b = e.target.closest("button[data-open]"); if (!b) return; OPEN[b.dataset.open] = !OPEN[b.dataset.open]; render() });

function render(){
  picker.draw(CUR);
  document.title = pageTitle(`${CUR.label === "Custom" ? "" : CUR.label + " "}Q Wrangler`);
  kpis(); topQs(); lists(); load();
}

const INFO = { top: () => `PAX who led the most workouts in the range (co-Qs each count), with how many different AOs.\nData: ${W(["date","ao","pax","post","q"])}` };
document.querySelectorAll("[data-info]").forEach(el => el.innerHTML = infoTip(INFO[el.dataset.info](), "Top Q's"));

// ---- Start: the copy saved in this browser first, then the live sheet
const src = $("source");
function start(){
  const has = WORKOUTS.length > 0;
  document.querySelectorAll(".needs-data").forEach(el => el.hidden = !has);
  picker.disabled = !has; if (!has) return;
  CUR = picker.pick(CUR); render();
}
WORKOUTS = fromCache(); prep(); start();
if (WORKOUTS.length) setSource(src, "checking"); else src.textContent = "Loading from the Google Sheet…";
Promise.allSettled([fetchCSV(SHEET_CSV_URL), fetchCSV(SITES_CSV_URL)]).then(([m, s]) => {
  if (s.status === "fulfilled") try { const live = sitesFromRows(s.value); if (live.size) SITES = live } catch(e) {}
  let live = null, why = m.status === "rejected" ? "check the link and that it's shared as Anyone with the link" : "";
  if (m.status === "fulfilled") try { const l = fromRows(m.value); if (l.length) live = l; else why = "no workouts found" } catch(e) { why = e.message }
  WORKOUTS = live || fromCache(); prep(); start();
  if (live) setSource(src, "live", lastUpdated(WORKOUTS, QSOURCE));
  else if (WORKOUTS.length) setSource(src, "cached");
  else setSource(src, "error", `Couldn't read the sheet: ${why}. See Settings.`);
});
