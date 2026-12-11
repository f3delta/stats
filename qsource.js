// Q-Source Matrix: Q-Source studies (QSource / Q QSource columns of the workout
// data), with summary cards, study attendance, day of week, AOs, milestones, top
// posters and Qs, regulars, ready-to-lead, Q-Source Kotter, a study log, and how
// Q-Source PAX compare with everyone else at regular workouts.

const DAY = 864e5;
const DOW_ORDER = [1,2,3,4,5,6,0];
const DOW_FULL = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const MILESTONES = [1,10,25,50,75,100,150,200,300];
const TOP_ROWS = 10, LOG_ROWS = 25, READY_MIN = 10, KOTTER_MIN = 5, KOTTER_FROM = 30, KOTTER_TO = 364;

let WORKOUTS = [], QS = [], STUDIES = [], CUR = null, logAll = false;
const $ = id => document.getElementById(id);
const esc = escHTML;
const fmt = n => n.toLocaleString("en-US");
const dOf = t => new Date(t*DAY);
const short = t => { const d = dOf(t); return `${MON[d.getUTCMonth()].slice(0,3)} ${d.getUTCDate()}` };
const long = t => `${short(t)}, ${dOf(t).getUTCFullYear()}`;
const ymd = (y,m,d) => Date.UTC(y,m,d)/DAY;
const todayT = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())/DAY };
const W = f => colsUsed("master", f);
const QCOLS = () => W(["date","ao","pax","qsource","qqsource"]);
const nameBtn = n => `<a class="namebtn" href="pax-vault.html#pax=${encodeURIComponent(n)}">${esc(n)}</a>`;

// ---- Data ------------------------------------------------------------------
function prep(rows, workouts){
  WORKOUTS = workouts.map(w => ({...w, t: Date.UTC(w.y, w.m-1, w.d)/DAY}));
  QS = (rows || []).map(r => ({...r, t: Date.UTC(r.y, r.m-1, r.d)/DAY})).sort((a,b) => a.t - b.t);
  QS.forEach(r => r.dow = dOf(r.t).getUTCDay());
  const m = new Map();
  for (const r of QS){ const k = r.ao + "|" + r.t; if (!m.has(k)) m.set(k, {ao:r.ao, t:r.t, dow:r.dow, pax:new Set(), qs:new Set()}); const s = m.get(k); if (r.post) s.pax.add(r.pax); if (r.q) s.qs.add(r.pax) }
  STUDIES = [...m.values()].sort((a,b) => a.t - b.t || a.ao.localeCompare(b.ao));
}
const qsIn = (a,b) => QS.filter(r => r.t >= a && r.t <= b);
const studiesIn = (a,b) => STUDIES.filter(s => s.t >= a && s.t <= b);
const firstT = () => Math.min(QS.length ? QS[0].t : Infinity, WORKOUTS.length ? Math.min(...WORKOUTS.map(w => w.t)) : Infinity);
const lastT = () => Math.max(QS.length ? QS[QS.length-1].t : 0, ...WORKOUTS.map(w => w.t));

// Every summary number for a..b
function metrics(a, b){
  const rows = qsIn(a, b), posts = rows.filter(r => r.post), pax = new Set(posts.map(r => r.pax)), qs = new Set(rows.filter(r => r.q).map(r => r.pax));
  const studies = studiesIn(a, b), aos = new Set(studies.map(s => s.ao));
  const ws = WORKOUTS.filter(w => w.t >= a && w.t <= b), region = new Set([...ws.flatMap(w => w.pax), ...rows.map(r => r.pax)]);
  const firstEver = new Map(); for (const r of QS) if (r.post && !firstEver.has(r.pax)) firstEver.set(r.pax, r.t);
  const fresh = [...firstEver].filter(([,t]) => t >= a && t <= b).length;
  return {studies: studies.length, aoCount: aos.size, posts: posts.length, perPax: region.size ? posts.length/region.size : 0,
          uniqueQ: qs.size, unique: pax.size, perStudy: studies.length ? posts.length/studies.length : 0,
          reach: region.size ? pax.size/region.size*100 : 0, fresh};
}

// ---- Date range picker (shared) ---------------------------------------------
const picker = makeRangePicker({
  compare: true,
  el: $("picker"), storageKey: "qs-range-v2", defaultKey: "this-month~ly",
  first: firstT, last: lastT,
  hasData: (a, b) => QS.some(r => r.t >= a && r.t <= b),
  onChange: r => { CUR = r; logAll = false; render() }
});

// ---- Cards -----------------------------------------------------------------
const CARDS = [
  {k:"studies", label:"Total Studies", f:v => fmt(v), tip:() => `Q-Source sessions. One study = one AO on one date with Q-Source rows.\nData: ${QCOLS()}`},
  {k:"aoCount", label:"AO Count", f:v => fmt(v), tip:() => `AOs that held at least one study.\nData: ${QCOLS()}`},
  {k:"posts", label:"Total Posts", f:v => fmt(v), tip:() => `Q-Source attendance.\nCalc: rows with ${CONFIG.cols.master.qsource} = 1 (one per PAX per date).\nData: ${QCOLS()}`},
  {k:"perPax", label:"Avg Post Per PAX", f:v => v.toFixed(2), tip:() => `Q-Source posts spread across everyone active in the region.\nCalc: Total Posts ÷ PAX who posted anywhere in the range (workouts or Q-Source).\nData: ${QCOLS()}; ${W(["pax","post"])}`},
  {k:"uniqueQ", label:"Unique Qs", f:v => fmt(v), tip:() => `Different PAX who led a study.\nCalc: distinct names with ${CONFIG.cols.master.qqsource} = 1.\nData: ${QCOLS()}`},
  {k:"unique", label:"Unique PAX", f:v => fmt(v), tip:() => `Different PAX who attended a study.\nData: ${QCOLS()}`},
  {k:"perStudy", label:"Avg PAX per Study", f:v => v.toFixed(1), tip:() => `Calc: Total Posts ÷ Total Studies.\nData: ${QCOLS()}`},
  {k:"reach", label:"Reach", f:v => Math.round(v) + "%", pts:true, tip:() => `Share of the region's active PAX who came to at least one study.\nCalc: Unique PAX ÷ PAX who posted anywhere in the range. Change is in percentage points.\nData: ${QCOLS()}; ${W(["pax","post"])}`},
  {k:"fresh", label:"First-timers", f:v => fmt(v), tip:() => `PAX whose first Q-Source post on record is in the range.\nData: ${QCOLS()}`}
];
function nice(max){ if (max <= 4) return 4; const s = Math.pow(10, Math.floor(Math.log10(max))); for (const m of [1,2,2.5,5,10]) if (m*s >= max) return m*s; return 10*s }
const gridLines = max => [max, max/2].map(v => `<div class="gl" style="bottom:${v/max*100}%"><span>${fmt(Math.round(v))}</span></div>`).join("");
function spark(values){
  const vals = values.map(v => v ?? 0), lo = Math.min(...vals), hi = Math.max(...vals), n = vals.length;
  if (n < 2) return "";
  const y = v => hi === lo ? 14 : 25 - (v - lo)/(hi - lo)*22;
  return `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polyline points="${vals.map((v,i) => `${(i/(n-1)*100).toFixed(2)},${y(v).toFixed(2)}`).join(" ")}"/></svg>`;
}
// Week buckets (month buckets past ~13 months) for the sparklines
function buckets(){
  const span = CUR.b - CUR.a + 1, out = [];
  if (span > 400){ const a = dOf(CUR.a), b = dOf(CUR.b);
    for (let y = a.getUTCFullYear(), m = a.getUTCMonth(); y*12+m <= b.getUTCFullYear()*12+b.getUTCMonth(); m === 11 ? (y++, m = 0) : m++) out.push({a:Math.max(CUR.a, ymd(y,m,1)), b:Math.min(CUR.b, ymd(y,m+1,0))});
    return {unit:"month", rows:out} }
  for (let t = CUR.a - ((dOf(CUR.a).getUTCDay()+6)%7); t <= CUR.b; t += 7) out.push({a:Math.max(t, CUR.a), b:Math.min(t+6, CUR.b)});
  return {unit:"week", rows:out};
}
function kpis(){
  const s = metrics(CUR.a, CUR.b), p = CUR.pa != null ? metrics(CUR.pa, CUR.pb) : null, B = buckets(), per = B.rows.map(r => metrics(r.a, r.b));
  $("kpis").innerHTML = CARDS.map(c => {
    const v = s[c.k], pv = p ? p[c.k] : null;
    let change = "&nbsp;";
    if (p){ const d = c.pts ? Math.round(v - pv) : pv ? (v - pv)/pv*100 : null;
      if (d == null) change = `<span class="flat">${c.f(pv)} in ${CUR.prior}</span>`;
      else if (Math.abs(d) < 0.05) change = `<span class="flat">no change</span> vs ${CUR.prior}`;
      else change = `<span class="${d > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${c.pts ? Math.abs(d) + " pts" : Math.abs(d).toFixed(1) + "%"}</span> vs ${CUR.prior}` }
    return `<div class="kpi"${kdCard(c.k, c.label, c.f(v))}><span class="lab">${c.label}${infoTip(c.tip() + `\nLine: per ${B.unit} across the range.\nTap the card for details.`, c.label)}</span><b>${c.f(v)}</b><small>${change}</small>${spark(per.map(m => m[c.k]))}</div>`;
  }).join("");
}

// ---- Charts and lists --------------------------------------------------------
function hbars(el, rows, valueOf, labelOf){
  if (!rows.length){ el.innerHTML = `<p class="empty">No studies in this range.</p>`; return }
  const max = Math.max(...rows.map(valueOf)) || 1;
  el.innerHTML = rows.map(r => `<div class="hb"><span class="lab">${esc(r.name)}</span><span class="track"><i style="width:${valueOf(r)/max*100}%"></i></span><span class="val">${labelOf(r)}</span></div>`).join("");
}
function studyBars(list){
  if (!list.length){ $("studies").innerHTML = `<p class="empty" style="align-self:center;margin:auto">No studies in this range.</p>`; $("studiesX").innerHTML = ""; return }
  const max = nice(Math.max(1, ...list.map(s => s.pax.size)));
  $("studies").innerHTML = gridLines(max) + list.map(s => `<div class="bar" data-tip="${DOW_FULL[s.dow]}, ${long(s.t)}\n${esc(s.ao)} · ${s.pax.size} PAX\nQ: ${esc([...s.qs].join(", ") || "not recorded")}"><i style="height:${s.pax.size/max*100}%"></i></div>`).join("");
  const every = Math.ceil(list.length / (innerWidth < 600 ? 5 : 9));
  $("studiesX").innerHTML = list.map((s,i) => `<span>${i % every === 0 ? short(s.t) : ""}</span>`).join("");
}
const li = (rows, unit) => rows.map(([n,v],i) => `<li><span><span class="rank">${i+1}.</span>${nameBtn(n)}</span><span>${fmt(v)} ${v === 1 ? unit.replace(/s$/, "") : unit}</span></li>`).join("") || `<li><span class="empty">Nobody in this range.</span></li>`;
const topN = m => [...m].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).slice(0, TOP_ROWS);
function counts(rows, pick){ const m = new Map(); rows.filter(pick).forEach(r => m.set(r.pax, (m.get(r.pax)||0) + 1)); return m }

function milestones(){
  const seen = new Map(), out = [];
  for (const r of QS){ if (!r.post) continue; const n = (seen.get(r.pax) || 0) + 1; seen.set(r.pax, n);
    if (MILESTONES.includes(n) && r.t >= CUR.a && r.t <= CUR.b) out.push({pax:r.pax, n, t:r.t}) }
  out.sort((a,b) => b.t - a.t || b.n - a.n);
  $("ms").innerHTML = out.map(m => `<li><span>${nameBtn(m.pax)} <small style="color:var(--muted)">· ${m.n === 1 ? "first study" : fmt(m.n) + " posts"}</small></span><span>${long(m.t)}</span></li>`).join("") || `<li><span class="empty">No milestones in this range.</span></li>`;
  $("ms").style.cssText = out.length > 12 ? "max-height:440px;overflow:auto" : "";
}

function compare(){
  const ws = WORKOUTS.filter(w => w.t >= CUR.a && w.t <= CUR.b), qsPax = new Set(qsIn(CUR.a, CUR.b).filter(r => r.post).map(r => r.pax));
  const stat = new Map(); ws.forEach(w => { w.pax.forEach(p => { if (!stat.has(p)) stat.set(p, {posts:0, qs:0}); stat.get(p).posts++ }); (w.qs || []).forEach(q => { if (stat.has(q)) stat.get(q).qs++ }) });
  const group = inQs => { const l = [...stat].filter(([p]) => qsPax.has(p) === inQs).map(([,v]) => v); return {n:l.length, posts: l.length ? l.reduce((s,v) => s+v.posts, 0)/l.length : 0, qs: l.length ? l.reduce((s,v) => s+v.qs, 0)/l.length : 0, qRate: l.reduce((s,v) => s+v.posts, 0) ? l.reduce((s,v) => s+v.qs, 0)/l.reduce((s,v) => s+v.posts, 0)*100 : 0} };
  const a = group(true), b = group(false);
  $("cmpSub").textContent = `Workout activity in the same range, for PAX who came to Q-Source vs those who didn't. A pattern, not proof of cause.`;
  const side = (title, g, cls) => `<div class="side ${cls}"><h3>${title} <span style="color:var(--muted);font-weight:400">· ${fmt(g.n)} PAX</span></h3><div class="row"><span>Workout posts per PAX</span><b>${g.posts.toFixed(1)}</b></div><div class="row"><span>Qs per PAX</span><b>${g.qs.toFixed(2)}</b></div><div class="row"><span>Q rate (Qs ÷ posts)</span><b>${Math.round(g.qRate)}%</b></div></div>`;
  $("cmp").innerHTML = side("Came to Q-Source", a, "qs") + side("Didn't come", b, "");
}

function regulars(){
  const end = todayT(), from = end - 180, m = new Map();   // last 180 days, counting today as day 0
  QS.filter(r => r.post && r.t >= from && r.t <= end).forEach(r => { if (!m.has(r.pax)) m.set(r.pax, {months:new Set(), posts:0}); const x = m.get(r.pax); x.months.add(`${r.y}-${r.m}`); x.posts++ });
  const rows = [...m].map(([p,x]) => ({name:p, months:x.months.size, posts:x.posts})).filter(r => r.months >= 6).sort((a,b) => b.months - a.months || b.posts - a.posts || a.name.localeCompare(b.name));
  $("regulars").innerHTML = `<thead><tr><th>PAX</th><th>Months active</th><th>Posts</th></tr></thead><tbody>${rows.map(r => `<tr><td class="name">${nameBtn(r.name)}</td><td>${r.months}</td><td>${r.posts}</td></tr>`).join("") || `<tr><td class="empty" colspan="3">No regulars yet.</td></tr>`}</tbody>`;
}
function ready(){
  const posts = counts(QS, r => r.post), led = new Set(QS.filter(r => r.q).map(r => r.pax));
  const rows = [...posts].filter(([p,n]) => n >= READY_MIN && !led.has(p)).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0]));
  $("ready").innerHTML = rows.map(([p,n]) => `<li><span>${nameBtn(p)}</span><span>${n} posts · last ${short(QS.filter(r => r.pax === p && r.post).pop().t)}</span></li>`).join("") || `<li><span class="empty">Every Q-Source regular has led a study.</span></li>`;
  $("ready").style.cssText = rows.length > 12 ? "max-height:440px;overflow:auto" : "";
}
let KOTTER = [];
function kotter(){
  const end = todayT(), m = new Map();
  QS.forEach(r => { if (!m.has(r.pax)) m.set(r.pax, {posts:0, qs:0, last:null}); const x = m.get(r.pax); if (r.post){ x.posts++; x.last = r.t } if (r.q) x.qs++ });
  KOTTER = [...m].map(([p,x]) => ({name:p, ...x, days: x.last == null ? null : end - x.last})).filter(r => r.posts >= KOTTER_MIN && r.days >= KOTTER_FROM && r.days <= KOTTER_TO).sort((a,b) => b.days - a.days || a.name.localeCompare(b.name));
  const d = t => `${dOf(t).getUTCMonth()+1}/${dOf(t).getUTCDate()}/${String(dOf(t).getUTCFullYear()).slice(2)}`;
  $("kotter").innerHTML = `<thead><tr><th>PAX</th><th>Q-Source posts</th><th>Q-Source Qs</th><th>Last post</th><th>Days since</th></tr></thead><tbody>${KOTTER.map(r => `<tr><td class="name">${nameBtn(r.name)}</td><td>${r.posts}</td><td>${r.qs}</td><td>${d(r.last)}</td><td>${r.days}</td></tr>`).join("") || `<tr><td class="empty" colspan="5">Nobody to chase.</td></tr>`}</tbody>`;
  $("tblExport").hidden = !KOTTER.length;
}
function log(){
  const q = $("logSearch").value.trim().toLowerCase();
  const rows = studiesIn(CUR.a, CUR.b).slice().reverse().filter(s => !q || s.ao.toLowerCase().includes(q) || [...s.pax, ...s.qs].some(p => p.toLowerCase().includes(q)));
  const shown = logAll || q ? rows : rows.slice(0, LOG_ROWS);
  $("log").innerHTML = `<thead><tr><th>Date</th><th class="l">AO</th><th class="l">Q</th><th>PAX</th><th class="l">Who came</th></tr></thead><tbody>${shown.map(s =>
    `<tr><td class="name">${DOW[s.dow]} ${long(s.t)}</td><td class="l">${esc(s.ao)}</td><td class="l">${esc([...s.qs].join(", ")) || "–"}</td><td>${s.pax.size}</td><td class="l" style="white-space:normal;min-width:240px">${esc([...s.pax].sort().join(", "))}</td></tr>`).join("") || `<tr><td class="empty" colspan="5">No studies match.</td></tr>`}</tbody>`;
  $("logCount").textContent = `${fmt(rows.length)} stud${rows.length === 1 ? "y" : "ies"}`;
  $("logMore").hidden = !!q || rows.length <= LOG_ROWS;
  $("logMore").textContent = logAll ? `Show the latest ${LOG_ROWS}` : `Show all ${fmt(rows.length)} studies`;
}
$("logSearch").addEventListener("input", log);
$("logMore").addEventListener("click", () => { logAll = !logAll; log() });

// ---- Export (Q-Source Kotter) ------------------------------------------------
function exportText(){
  return document.querySelector('input[name="xpFmt"]:checked').value === "table"
    ? `| PAX Name | Days Since |\n\n` + KOTTER.map(r => `| @${r.name} | ${r.days} |`).join("\n")
    : KOTTER.map(r => "@" + r.name).join(" ");
}
$("tblExport").addEventListener("click", () => { $("xpSub").textContent = `${fmt(KOTTER.length)} PAX, longest gone first.`; $("xpText").value = exportText(); $("xpMsg").textContent = ""; $("xp").showModal() });
$("xp").addEventListener("change", e => { if (e.target.name === "xpFmt"){ $("xpText").value = exportText(); $("xpMsg").textContent = "" } });
$("xpCopy").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("xpText").value) } catch(e) { $("xpText").select(); document.execCommand && document.execCommand("copy") } $("xpMsg").textContent = "Copied." });
$("xpSave").addEventListener("click", () => {
  const a = document.createElement("a"), d = dOf(todayT()).toISOString().slice(0,10);
  a.href = URL.createObjectURL(new Blob([$("xpText").value + "\n"], {type:"text/plain"})); a.download = `q-source-kotter-${d}.txt`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); $("xpMsg").textContent = "Downloaded.";
});

// ---- ⓘ explanations ----------------------------------------------------------
const INFO = {
  studies: () => `Each bar is one study (AO + date); height = PAX who attended. Hover for the Q.\nData: ${QCOLS()}`,
  dow: () => `Calc: Q-Source posts ÷ studies for each weekday of the study date; the second number is studies.\nData: ${QCOLS()}`,
  ao: () => `Calc: Q-Source posts at each AO, and how many studies it held.\nData: ${QCOLS()}`,
  ms: () => `PAX whose all-time Q-Source post count reached 1, 10, 25, 50, 75, 100, 150, 200 or 300 on a date in the range.\nData: ${QCOLS()}`,
  topPosts: () => `Most Q-Source posts in the range (${CONFIG.cols.master.qsource} = 1).\nData: ${QCOLS()}`,
  topQs: () => `Most studies led in the range (${CONFIG.cols.master.qqsource} = 1).\nData: ${QCOLS()}`,
  cmp: () => `Splits PAX who posted at regular workouts in the range into those who also came to Q-Source and those who didn't, then averages their workout posts and Qs.\nData: ${W(["date","pax","post","q"])}; ${QCOLS()}`,
  regulars: () => `PAX with at least one Q-Source post in 6 or more different months within the last 180 days (to today), with their posts in that window.\nData: ${QCOLS()}`,
  ready: () => `PAX with ${READY_MIN}+ Q-Source posts (all time) and no Q-Source Qs: good candidates to lead a study.\nData: ${QCOLS()}`,
  kotter: () => `PAX with ${KOTTER_MIN}+ Q-Source posts (all time) whose last one was ${KOTTER_FROM} to ${KOTTER_TO} days ago, counted to today. Export list copies or downloads the names.\nData: ${QCOLS()}`,
  log: () => `Every study in the range: date, AO, who led it, and who came.\nData: ${QCOLS()}`
};

// ---- Render / start ------------------------------------------------------------
// ---- Card details: tap a card for a bigger chart, a description and the breakdown behind its number
const dayCell = t => `${DOW[dOf(t).getUTCDay()]} ${long(t)}`;
function qsAoRows(studies){
  const m = new Map(); studies.forEach(s => { if (!m.has(s.ao)) m.set(s.ao, {ao: s.ao, studies: 0, posts: 0, pax: new Set(), last: 0});
    const a = m.get(s.ao); a.studies++; a.posts += s.pax.size; s.pax.forEach(p => a.pax.add(p)); a.last = Math.max(a.last, s.t) });
  return [...m.values()];
}
function qsPax(a, b){
  const m = new Map(); qsIn(a, b).forEach(r => { if (!m.has(r.pax)) m.set(r.pax, {name: r.pax, posts: 0, qs: 0, last: 0}); const x = m.get(r.pax); if (r.post) x.posts++; if (r.q) x.qs++; x.last = Math.max(x.last, r.t) });
  return [...m.values()];
}
function activeNotQs(a, b){   // PAX who posted at workouts in the range but came to no study
  const came = new Set(qsIn(a, b).filter(r => r.post).map(r => r.pax)), m = new Map();
  WORKOUTS.filter(w => w.t >= a && w.t <= b).forEach(w => w.pax.forEach(p => { if (!came.has(p)) m.set(p, (m.get(p) || 0) + 1) }));
  return [...m].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
}
const byName = (a, b) => a.name.localeCompare(b.name);
const QS_DESC = {
  studies: "Every Q-Source study in the range: one AO on one date counts once, however many showed up.",
  aoCount: "How many different places held a Q-Source study in the range.",
  posts: "Total Q-Source attendance: every PAX at every study, added up.",
  perPax: "Q-Source posts spread over everyone active in the region, studies or workouts. It shows how much Q-Source the whole region is getting, not just the regulars.",
  uniqueQ: "How many different men led a study. More names means the teaching is shared around.",
  unique: "How many different PAX came to at least one study.",
  perStudy: "How many PAX were at a typical study.",
  reach: "Out of everyone active in the region, the share who came to at least one study. The rest are the men to invite.",
  fresh: "PAX who came to Q-Source for the first time in the range."
};
const QS_DETAILS = {
  studies: st => kdSec("By AO", "Studies and average PAX at each.", kdTable([["AO", r => esc(r.ao), "l"], ["Studies", r => r.studies], ["Avg PAX", r => (r.posts / r.studies).toFixed(1)]], qsAoRows(st).sort((a, b) => b.studies - a.studies || a.ao.localeCompare(b.ao))))
    + kdSec("Every study", "Newest first.", kdTable([["Date", s => dayCell(s.t), "l"], ["AO", s => esc(s.ao), "l"], ["Q", s => [...s.qs].map(esc).join(", ") || "–", "l"], ["PAX", s => s.pax.size]], st.slice().reverse())),
  aoCount: st => kdSec("Every AO", "Studies, posts and different PAX at each, with the latest study.", kdTable([["AO", r => esc(r.ao), "l"], ["Studies", r => r.studies], ["Posts", r => r.posts], ["PAX", r => r.pax.size], ["Last", r => short(r.last), "l"]], qsAoRows(st).sort((a, b) => b.studies - a.studies || a.ao.localeCompare(b.ao)))),
  posts: st => { const tot = st.reduce((s, x) => s + x.pax.size, 0);
    return kdSec("Top PAX", "Most studies attended in the range.", kdTable([["PAX", r => nameBtn(r.name), "l"], ["Posts", r => r.posts], ["Share", r => kdPct(r.posts, tot)]], qsPax(CUR.a, CUR.b).filter(r => r.posts).sort((a, b) => b.posts - a.posts || byName(a, b)).slice(0, 25)))
      + kdSec("By AO", "", kdTable([["AO", r => esc(r.ao), "l"], ["Posts", r => r.posts], ["Share", r => kdPct(r.posts, tot)]], qsAoRows(st).sort((a, b) => b.posts - a.posts))) },
  perPax: () => { const pp = qsPax(CUR.a, CUR.b).filter(r => r.posts), none = activeNotQs(CUR.a, CUR.b).length, all = pp.length + none;
    const bands = [["None", none], ["1 study", pp.filter(r => r.posts === 1).length], ["2–4 studies", pp.filter(r => r.posts >= 2 && r.posts <= 4).length], ["5+ studies", pp.filter(r => r.posts >= 5).length]];
    return kdSec("How much Q-Source the region got", "Active PAX by how many studies they came to.", kdTable([["Studies", r => r[0], "l"], ["PAX", r => r[1]], ["Share", r => kdPct(r[1], all)]], bands)) },
  uniqueQ: () => kdSec("Every Q", "Studies led in the range, most first.", kdTable([["PAX", r => nameBtn(r.name), "l"], ["Led", r => r.qs], ["Attended", r => r.posts], ["Last", r => short(r.last), "l"]], qsPax(CUR.a, CUR.b).filter(r => r.qs).sort((a, b) => b.qs - a.qs || byName(a, b)))),
  unique: () => kdSec("Every PAX", "Most studies first.", kdTable([["PAX", r => nameBtn(r.name), "l"], ["Posts", r => r.posts], ["Led", r => r.qs], ["Last", r => short(r.last), "l"]], qsPax(CUR.a, CUR.b).filter(r => r.posts).sort((a, b) => b.posts - a.posts || byName(a, b)))),
  perStudy: st => kdSec("By AO", "Average PAX per study, biggest first.", kdTable([["AO", r => esc(r.ao), "l"], ["Avg PAX", r => (r.posts / r.studies).toFixed(1)], ["Studies", r => r.studies]], qsAoRows(st).sort((a, b) => b.posts / b.studies - a.posts / a.studies)))
    + kdSec("Biggest studies", "The 10 studies with the most PAX.", kdTable([["Date", s => dayCell(s.t), "l"], ["AO", s => esc(s.ao), "l"], ["PAX", s => s.pax.size]], st.slice().sort((a, b) => b.pax.size - a.pax.size || b.t - a.t).slice(0, 10))),
  reach: () => kdSec("Who to invite", "Active at workouts in the range but not at a study: most workout posts first.", kdTable([["PAX", r => nameBtn(r[0]), "l"], ["Workout posts", r => r[1]]], activeNotQs(CUR.a, CUR.b).slice(0, 50), "Everyone active came to a study.")),
  fresh: () => { const first = new Map(); for (const r of QS) if (r.post && !first.has(r.pax)) first.set(r.pax, r);
    const since = p => QS.filter(r => r.pax === p && r.post).length;
    return kdSec("Every first-timer", "Newest first, with how many studies they've come to since.", kdTable([["PAX", r => nameBtn(r.pax), "l"], ["Date", r => long(r.t), "l"], ["AO", r => esc(r.ao), "l"], ["Studies", r => since(r.pax)]], [...first.values()].filter(r => r.t >= CUR.a && r.t <= CUR.b).sort((a, b) => b.t - a.t), "No first-timers in this range.")) }
};
function openDetail(k){
  const c = CARDS.find(x => x.k === k); if (!c || !CUR) return;
  const v = metrics(CUR.a, CUR.b)[k], p = CUR.pa != null ? metrics(CUR.pa, CUR.pb)[k] : null, B = kdBuckets(CUR.a, CUR.b);
  kdOpen({title: c.label, desc: QS_DESC[k], value: c.f(v),
    range: kdRange(CUR),
    change: p != null ? `${c.f(p)} in ${esc(CUR.prior)}` : "",
    bars: {f: c.f, name: c.label, rows: B.rows.map(r => ({...r, v: metrics(r.a, r.b)[k]}))},
    secs: QS_DETAILS[k](studiesIn(CUR.a, CUR.b))});
}
kdBind($("kpis"), openDetail);

function render(){
  picker.draw(CUR);
  document.title = pageTitle(`${CUR.k === "custom" ? `${short(CUR.a)} – ${long(CUR.b)}` : CUR.label} Q-Source Matrix`);
  const rows = qsIn(CUR.a, CUR.b), list = studiesIn(CUR.a, CUR.b);
  kpis(); studyBars(list);
  hbars($("dow"), DOW_ORDER.map(d => { const l = list.filter(s => s.dow === d); return {name:DOW_FULL[d], studies:l.length, avg: l.length ? l.reduce((s,x) => s + x.pax.size, 0)/l.length : 0} }).filter(r => r.studies), r => r.avg, r => `<b>${r.avg.toFixed(1)}</b> · ${r.studies}`);
  const byAo = new Map(); list.forEach(s => { if (!byAo.has(s.ao)) byAo.set(s.ao, {name:s.ao, posts:0, studies:0}); const x = byAo.get(s.ao); x.posts += s.pax.size; x.studies++ });
  hbars($("aos"), [...byAo.values()].sort((a,b) => b.posts - a.posts), r => r.posts, r => `<b>${fmt(r.posts)}</b> · ${r.studies} stud${r.studies === 1 ? "y" : "ies"}`);
  milestones();
  $("topPosts").innerHTML = li(topN(counts(rows, r => r.post)), "posts");
  $("topQs").innerHTML = li(topN(counts(rows, r => r.q)), "Qs");
  compare(); regulars(); ready(); kotter(); log();
}
const src = $("source");
function start(rows, workouts, live, why){
  prep(rows, workouts);
  document.querySelectorAll("[data-info]").forEach(el => el.innerHTML = infoTip(INFO[el.dataset.info](), el.dataset.what));
  const has = QS.length > 0;
  document.querySelectorAll(".needs-data").forEach(el => el.hidden = !has);
  picker.disabled = !has;
  if (has){ CUR = picker.pick(CUR); render() }
  if (has) setSource(src, live ? "live" : why === "checking" ? "checking" : "cached", lastUpdated(WORKOUTS, QS));
  else setSource(src, live || why === "checking" ? "live" : "error", why === "checking" ? "Loading Q-Source data from the Google Sheet…" : why);
}
const saved = fromCache();   // the copy saved in this browser, shown until the sheet answers
start(saved.qsource || null, saved, false, "checking");
fetchCSV(SHEET_CSV_URL).then(rows => {
  const live = fromRows(rows);
  if (!live.qsource) return start(null, live, true, `The workout data has no ${CONFIG.cols.master.qsource} / ${CONFIG.cols.master.qqsource} columns. Check Settings.`);
  start(live.qsource, live, true, "No Q-Source rows in the sheet yet.");
}).catch(e => saved.qsource ? start(saved.qsource, saved, false, "cached") : start(null, saved, false, `Couldn't read the sheet: ${/column not found/.test(e.message) ? e.message : "check the link and that it's shared as Anyone with the link"}. Q-Source data needs the live sheet.`));
