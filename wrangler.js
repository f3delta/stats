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

// every card's number for a..b
function cardVals(a, b){
  const r = rangeStats(inR(a, b)), vqs = [...STATS.values()].filter(s => s.firstQ != null && s.firstQ >= a && s.firstQ <= b).length;
  return {workouts: r.workouts, uniqueQ: r.qs, unique: r.pax, vqs, coverage: pct(r.qs, r.pax), perQ: r.qs ? r.workouts / r.qs : 0};
}
const CARDS = [
  {k:"workouts", label:"Total Workouts", f:v => fmt(v), tip:() => `Each AO + date with at least one post.\nData: ${W(["date","ao","post"])}`},
  {k:"uniqueQ", label:"Unique Q's", f:v => fmt(v), tip:() => `Different PAX who led at least one workout in the range.\nData: ${W(["date","ao","pax","post","q"])}`},
  {k:"unique", label:"Unique PAX", f:v => fmt(v), tip:() => `Different PAX who posted in the range.\nData: ${W(["pax","post"])}`},
  {k:"vqs", label:"VQs", f:v => fmt(v), tip:() => `Virgin Qs: PAX whose first Q on record was in the range.\nData: ${W(["date","ao","pax","post","q"])}`},
  {k:"coverage", label:"Q Coverage", f:v => v + "%", pts:true, tip:() => `Share of the PAX who posted in the range that also Q'd in it.\nCalc: Unique Q's ÷ Unique PAX.\nData: ${W(["date","ao","pax","post","q"])}`},
  {k:"perQ", label:"Workouts per Q", f:v => v.toFixed(1), lowerBetter:true, tip:() => `How hard the Q load leans on few PAX: higher = fewer people leading more workouts.\nCalc: Total Workouts ÷ Unique Q's.\nData: ${W(["date","ao","pax","post","q"])}`}
];
function kpis(){
  const cur = cardVals(CUR.a, CUR.b), prev = CUR.pa != null ? cardVals(CUR.pa, CUR.pb) : null;
  $("kpis").innerHTML = CARDS.map(({k, label: l, f, tip, pts, lowerBetter}) => {
    const v = cur[k], pv = prev && prev[k];
    let ch = "&nbsp;";
    if (pv != null && CUR.pa != null){
      const d = pts ? v - pv : pv ? (v - pv) / pv * 100 : null;
      if (d == null) ch = `<span class="flat">${f(pv)} in ${CUR.prior}</span>`;
      else if (Math.abs(d) < 0.05) ch = `<span class="flat">no change</span> vs ${CUR.prior}`;
      else ch = `<span class="${(d > 0) !== !!lowerBetter ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${pts ? Math.abs(Math.round(d)) + " pts" : Math.abs(d).toFixed(1) + "%"}</span> vs ${CUR.prior}`;
    }
    return `<div class="kpi"${kdCard(k, l, f(v))}><span class="lab">${l}${infoTip(tip() + "\nTap the card for details.", l)}</span><b>${f(v)}</b><small>${ch}</small></div>`;
  }).join("");
}

// ---- Card details
const paxRange = n => `<a class="namebtn" href="pax-vault.html#${new URLSearchParams({pax: n, range: picker.keyOf(CUR)})}">${esc(n)}</a>`;
function aoRows(ws){
  const m = new Map();
  ws.forEach(w => { if (!m.has(w.ao)) m.set(w.ao, {ao: w.ao, workouts: 0, posts: 0, pax: new Set(), qs: new Map()}); const a = m.get(w.ao);
    a.workouts++; a.posts += w.n; w.pax.forEach(p => a.pax.add(p)); w.qs.forEach(q => a.qs.set(q, (a.qs.get(q) || 0) + 1)) });
  return [...m.values()].map(a => ({...a, unique: a.pax.size, uq: a.qs.size, top: [...a.qs].sort((x, y) => y[1] - x[1])[0]}));
}
function paxRows(ws){
  const m = new Map();
  ws.forEach(w => { w.pax.forEach(p => { if (!m.has(p)) m.set(p, {name: p, posts: 0, qs: 0, aos: new Set()}); m.get(p).posts++ }); w.qs.forEach(q => { if (!m.has(q)) m.set(q, {name: q, posts: 0, qs: 0, aos: new Set()}); const x = m.get(q); x.qs++; x.aos.add(w.ao) }) });
  return [...m.values()];
}
const DESC = {
  workouts: "Every workout in the range: each AO on each date counts once. Every one of them needed a Q.",
  uniqueQ: "How many different men led at least one workout. The more names here, the more the leadership is shared around.",
  unique: "How many different PAX posted at least once. Every one of them is a possible Q.",
  vqs: "Virgin Qs: men who led a workout for the first time. Each one is a new leader stepping up.",
  coverage: "Out of everyone who posted, the share who also led a workout. Higher means more men are taking a turn at the front.",
  perQ: "How many workouts each Q led, on average. High means a few men are carrying the load; lower means it's spread out."
};
const DETAILS = {
  workouts: ws => kdSec("By AO", "Workouts, different Qs and average PAX.", kdTable([["AO", r => esc(r.ao), "l"], ["Workouts", r => r.workouts], ["Qs", r => r.uq], ["Avg PAX", r => (r.posts / r.workouts).toFixed(1)]], aoRows(ws).sort((a, b) => b.workouts - a.workouts || a.ao.localeCompare(b.ao))))
    + kdSec("No Q recorded", "Workouts with nobody marked as Q.", kdTable([["Date", w => long(w.t), "l"], ["AO", w => esc(w.ao), "l"], ["PAX", w => w.n]], ws.filter(w => !w.qs.length).reverse(), "Every workout has a Q.")),
  uniqueQ: ws => kdSec("Every Q", "Workouts led in the range (co-Qs each count) and how many AOs.", kdTable([["PAX", r => paxRange(r.name), "l"], ["Qs", r => r.qs], ["AOs", r => r.aos.size], ["Posts", r => r.posts]], paxRows(ws).filter(r => r.qs).sort((a, b) => b.qs - a.qs || a.name.localeCompare(b.name))))
    + kdSec("By AO", "Different Qs at each AO, and who led there most.", kdTable([["AO", r => esc(r.ao), "l"], ["Qs", r => r.uq], ["Top Q", r => r.top ? `${esc(r.top[0])} <small>${r.top[1]}</small>` : "–", "l"]], aoRows(ws).sort((a, b) => b.uq - a.uq || a.ao.localeCompare(b.ao)))),
  unique: ws => { const rows = paxRows(ws).filter(r => r.posts);
    return kdSec("Posted but didn't Q", "Most posts first: the best people to ask to lead.", kdTable([["PAX", r => paxRange(r.name), "l"], ["Posts", r => r.posts], ["Qs ever", r => (STATS.get(r.name) || {}).qs || 0]], rows.filter(r => !r.qs).sort((a, b) => b.posts - a.posts || a.name.localeCompare(b.name))))
      + kdSec("Every PAX", "Most posts first, with Qs in the range.", kdTable([["PAX", r => paxRange(r.name), "l"], ["Posts", r => r.posts], ["Qs", r => r.qs]], rows.sort((a, b) => b.posts - a.posts || a.name.localeCompare(b.name)))) },
  vqs: () => { const list = [...STATS.values()].filter(s => s.firstQ != null && s.firstQ >= CUR.a && s.firstQ <= CUR.b);
    const firstAo = new Map(), before = new Map();
    for (const w of WORKOUTS) for (const p of w.pax){ const s = STATS.get(p); if (!s || s.firstQ == null) continue;
      if (w.t < s.firstQ) before.set(p, (before.get(p) || 0) + 1); else if (w.t === s.firstQ && w.qs.includes(p) && !firstAo.has(p)) firstAo.set(p, w.ao) }
    return kdSec("Every VQ", "Newest first, with the posts it took to get there.", kdTable([["PAX", s => paxRange(s.name), "l"], ["AO", s => esc(firstAo.get(s.name) || ""), "l"], ["Date", s => long(s.firstQ), "l"], ["Posts before", s => before.get(s.name) || 0], ["Qs since", s => s.qs - 1]], list.sort((a, b) => b.firstQ - a.firstQ), "No first-time Qs in this range.")) },
  coverage: ws => kdSec("By AO", "PAX who posted there, how many of them Q'd there, and the share.", kdTable([["AO", r => esc(r.ao), "l"], ["PAX", r => r.unique], ["Qs", r => r.uq], ["Coverage", r => kdPct(r.uq, r.unique)]], aoRows(ws).sort((a, b) => b.uq / b.unique - a.uq / a.unique || b.unique - a.unique)))
    + kdSec("Most posts, no Q", "Posted the most in the range without leading.", kdTable([["PAX", r => paxRange(r.name), "l"], ["Posts", r => r.posts]], paxRows(ws).filter(r => r.posts && !r.qs).sort((a, b) => b.posts - a.posts || a.name.localeCompare(b.name)).slice(0, 25))),
  perQ: ws => { const all = ws.length;
    return kdSec("Who's carrying the load", "Workouts each Q led and their share of all workouts.", kdTable([["PAX", r => paxRange(r.name), "l"], ["Qs", r => r.qs], ["Share", r => kdPct(r.qs, all)]], paxRows(ws).filter(r => r.qs).sort((a, b) => b.qs - a.qs || a.name.localeCompare(b.name))))
      + kdSec("By AO", "Workouts per Q at each AO.", kdTable([["AO", r => esc(r.ao), "l"], ["Workouts", r => r.workouts], ["Qs", r => r.uq], ["Per Q", r => r.uq ? (r.workouts / r.uq).toFixed(1) : "–"]], aoRows(ws).sort((a, b) => (b.uq ? b.workouts / b.uq : 0) - (a.uq ? a.workouts / a.uq : 0)))) }
};
function openDetail(k){
  const c = CARDS.find(x => x.k === k); if (!c || !CUR) return;
  const v = cardVals(CUR.a, CUR.b)[k], p = CUR.pa != null ? cardVals(CUR.pa, CUR.pb)[k] : null, B = kdBuckets(CUR.a, CUR.b);
  kdOpen({title: c.label, desc: DESC[k], value: c.f(v),
    range: kdRange(CUR),
    change: p != null ? `${c.f(p)} in ${esc(CUR.prior)}` : "",
    bars: {f: c.f, rows: B.rows.map(r => ({...r, v: cardVals(r.a, r.b)[k]}))},
    secs: DETAILS[k](inR(CUR.a, CUR.b))});
}
kdBind($("kpis"), openDetail);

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
  title = forOrg(title); sub = forOrg(sub); info = forOrg(info);   // FiA: women, not men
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
