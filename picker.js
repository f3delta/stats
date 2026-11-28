// Shared date-range picker (Insights, Q-Source Matrix): one button that opens
// presets (This month, Last month, Last 30/90 days, This year, Last year, All time)
// and an exact start/end range. Each range carries the earlier period its change
// figures compare against (pa..pb). The choice is kept in the URL hash and this browser.
//
//   const picker = makeRangePicker({
//     el: document.getElementById("picker"),     // empty <div class="picker">
//     storageKey: "ins-range",
//     first: () => firstDayNumber, last: () => lastDayNumber,   // the data's span (UTC day numbers)
//     hasData: (a, b) => true/false,             // any data in a..b (drops empty comparisons)
//     onChange: range => { ... }                 // after the person picks a range
//   });
//   picker.pick(keep)  -> range from the link / saved choice (or keep's key); picker.draw(range)
const PICK_DAY = 864e5;
const pickToday = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())/PICK_DAY };
const pickYmd = (y,m,d) => Date.UTC(y,m,d)/PICK_DAY;      // month is 0-based; overflow rolls over
const pickIso = t => new Date(t*PICK_DAY).toISOString().slice(0,10);
const pickFromIso = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v||""); return m ? Date.UTC(+m[1], m[2]-1, +m[3])/PICK_DAY : null };
const pickLong = t => { const d = new Date(t*PICK_DAY); return `${MON[d.getUTCMonth()].slice(0,3)} ${d.getUTCDate()}, ${d.getUTCFullYear()}` };

function makeRangePicker(o){
  const el = o.el;
  el.innerHTML = `
    <button type="button" class="pick-btn" aria-haspopup="dialog" aria-expanded="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>
      <span class="pick-label">This year</span><span class="range"></span>
      <svg class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
    </button>
    <div class="pick-pop" role="dialog" aria-label="Date range" hidden>
      <div class="pick-presets"></div>
      <form class="pick-custom" novalidate>
        <h3>Custom range</h3>
        <div class="dates">
          <label>Start date<input type="date" class="d-start" required></label>
          <label>End date<input type="date" class="d-end" required></label>
        </div>
        <p class="pick-err" aria-live="polite"></p>
        <div class="pick-actions"><button type="button" class="pick-cancel">Cancel</button><button type="submit">Apply</button></div>
      </form>
    </div>`;
  const q = s => el.querySelector(s), btn = q(".pick-btn"), pop = q(".pick-pop"), dS = q(".d-start"), dE = q(".d-end"), err = q(".pick-err");
  let cur = null;

  function withPrior(r){
    if (r.pa == null && r.k !== "all"){ const len = r.b - r.a + 1; r.pa = r.a - len; r.pb = r.a - 1; r.prior = `prior ${len} days` }
    if (r.pa != null && !o.hasData(r.pa, r.pb)) r.pa = r.pb = r.prior = null;
    return r;
  }
  function presets(){
    const t = pickToday(), d = new Date(t*PICK_DAY), y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
    return [
      {k:"this-month", label:"This month",   a:pickYmd(y,m,1),   b:t,                 pa:pickYmd(y,m-1,1), pb:Math.min(pickYmd(y,m-1,day), pickYmd(y,m,0)), prior:"same days last month"},
      {k:"last-month", label:"Last month",   a:pickYmd(y,m-1,1), b:pickYmd(y,m,0),    pa:pickYmd(y,m-2,1), pb:pickYmd(y,m-1,0), prior:"the month before"},
      {k:"last-30",    label:"Last 30 days", a:t-29,             b:t},
      {k:"last-90",    label:"Last 90 days", a:t-89,             b:t},
      {k:"this-year",  label:"This year",    a:pickYmd(y,0,1),   b:t,                 pa:pickYmd(y-1,0,1), pb:pickYmd(y-1,m,day), prior:"same span last year"},
      {k:"last-year",  label:"Last year",    a:pickYmd(y-1,0,1), b:pickYmd(y-1,11,31),pa:pickYmd(y-2,0,1), pb:pickYmd(y-2,11,31), prior:String(y-2)},
      {k:"all",        label:"All time",     a:o.first(),        b:Math.max(t, o.last())}
    ].map(withPrior);
  }
  const customRange = (a,b) => withPrior({k:"custom", label:"Custom", a, b});
  // URL hash: #this-year, #last-month, ... or #2026-01-01_2026-03-31 (older #p4w / #p2026 links still work)
  function fromKey(k){
    if (!k) return null;
    const old = {p4w:"last-30", p13w:"last-90", pall:"all"}[k]; if (old) k = old;
    let m = /^p(\d{4})$/.exec(k); if (m) return customRange(pickYmd(+m[1],0,1), pickYmd(+m[1],11,31));
    m = /^(\d{4}-\d{2}-\d{2})_(\d{4}-\d{2}-\d{2})$/.exec(k);
    if (m){ const a = pickFromIso(m[1]), b = pickFromIso(m[2]); return a != null && b != null && a <= b ? customRange(a,b) : null }
    return presets().find(p => p.k === k) || null;
  }
  const keyOf = r => r.k === "custom" ? `${pickIso(r.a)}_${pickIso(r.b)}` : r.k;

  function close(refocus){ if (pop.hidden) return; pop.hidden = true; btn.setAttribute("aria-expanded", "false"); if (refocus) btn.focus() }
  function open(){
    const lo = pickIso(o.first()), hi = pickIso(Math.max(pickToday(), o.last()));
    for (const i of [dS, dE]) { i.min = lo; i.max = hi }
    dS.value = pickIso(cur.a); dE.value = pickIso(cur.b); err.textContent = "";
    pop.hidden = false; btn.setAttribute("aria-expanded", "true");
    (pop.querySelector('[aria-pressed="true"]') || dS).focus();
  }
  function set(r){
    cur = r;
    try { localStorage.setItem(o.storageKey, keyOf(r)) } catch(e) {}
    history.replaceState(null, "", "#" + keyOf(r));
    close(); o.onChange(r);
  }
  btn.addEventListener("click", () => pop.hidden ? open() : close());
  q(".pick-presets").addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (b) set(fromKey(b.dataset.k)) });
  q(".pick-cancel").addEventListener("click", () => close(true));
  q(".pick-custom").addEventListener("submit", e => {
    e.preventDefault();
    const a = pickFromIso(dS.value), b = pickFromIso(dE.value);
    if (a == null || b == null) { err.textContent = "Pick both a start and an end date."; return }
    if (a > b) { err.textContent = "The start date has to be on or before the end date."; return }
    set(customRange(a, b));
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) close(true) });
  document.addEventListener("pointerdown", e => { if (!pop.hidden && !el.contains(e.target)) close() });

  return {
    pick(keep){
      let r = keep ? fromKey(keyOf(keep)) : fromKey(location.hash.slice(1));
      if (!r) try { r = fromKey(localStorage.getItem(o.storageKey)) } catch(e) {}
      return cur = r || fromKey(o.defaultKey || "this-year");
    },
    draw(r){
      cur = r;
      q(".pick-label").textContent = r.label;
      q(".range").textContent = `${pickLong(r.a)} – ${pickLong(r.b)}`;
      q(".pick-presets").innerHTML = presets().map(p => `<button type="button" data-k="${p.k}" aria-pressed="${p.k===r.k}">${p.label}</button>`).join("");
    },
    set disabled(v){ btn.disabled = v }
  };
}
