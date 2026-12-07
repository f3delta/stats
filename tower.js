// Tower Challenge progress, shared by the PAX Vault and the Gloom Report.
// In the challenge year (CONFIG.tower): posts, every challenge site N times, Qs,
// Q-Source posts and Qs, and qualifying 1st F events (Tower Data tab).
// Tower % = everything done (each goal capped at its target) ÷ everything required,
// which ranks PAX the same way as the F3 South Fork tools.

// The challenge's name (CHALLENGE variable / site-config.js), and the label for its % ("Tower %")
const challengeName = () => CONFIG.tower.name || "Tower Challenge";
const challengePctLabel = () => (challengeName().replace(/\s*challenge\s*$/i, "") || "Challenge") + " %";
// Challenge sites: Sites rows with Challenge = Y; with no Challenge column, every active site
function towerSites(sites){
  const marked = [...sites].filter(([,v]) => v.challenge).map(([ao]) => ao);
  return marked.length ? marked : [...sites].filter(([,v]) => !v.retired && !v.qsourceOnly).map(([ao]) => ao);
}
// p = PAX name; workouts = that PAX's workouts ({y, ao, qs}); qsource = Q-Source rows ({y,m,d,pax,post,q}) or null;
// tower = towerFromRows() result or null
function towerProgress(p, workouts, qsource, sites, tower){
  const G = CONFIG.tower, ws = workouts.filter(w => w.y === G.year), list = towerSites(sites), visits = {};
  list.forEach(a => visits[a] = 0); ws.forEach(w => { if (w.ao in visits) visits[w.ao]++ });
  const qsr = (qsource || []).filter(r => r.pax === p && r.y === G.year), day = r => `${r.y}-${r.m}-${r.d}`;
  const t = tower && tower.pax.get(p);
  const r = {posts: ws.length, sitesDone: list.filter(a => visits[a] >= G.siteVisits).length, siteCount: list.length, visits,
    qs: ws.filter(w => w.qs.includes(p)).length,
    qsource: new Set(qsr.filter(x => x.post).map(day)).size, qsourceQs: new Set(qsr.filter(x => x.q).map(day)).size,
    events: t ? t.count : 0, attended: t ? t.attended : []};
  r.parts = [["Posts", r.posts, G.posts], [`All sites ${G.siteVisits}x`, r.sitesDone, r.siteCount], ["Qs", r.qs, G.qs],
             ["Q Source", r.qsource, G.qsource], ["Q Source Qs", r.qsourceQs, G.qsourceQs], ["1st F events", r.events, G.events]]
    .filter(([label]) => SHOW_QSOURCE || !/^Q Source/.test(label))   // FiA: no Q-Source goals
    .map(([label, value, goal]) => ({label, value, goal, ratio: goal ? Math.min(1, value/goal) : 1}));
  r.pct = r.parts.reduce((s,x) => s + Math.min(x.value, x.goal), 0) / (r.parts.reduce((s,x) => s + x.goal, 0) || 1) * 100;
  return r;
}
function towerRuleText(sites){
  const G = CONFIG.tower, f = n => n.toLocaleString("en-US");
  return SHOW_QSOURCE
    ? `${f(G.posts)} posts, every challenge site ${G.siteVisits} times, ${G.qs} Qs, ${G.qsourceQs} Q Source Q${G.qsourceQs===1?"":"s"}, ${G.qsource} Q Source posts and ${G.events} qualifying 1st F event${G.events===1?"":"s"} in ${G.year}`
    : `${f(G.posts)} posts, every challenge site ${G.siteVisits} times, ${G.qs} Qs and ${G.events} qualifying 1st F event${G.events===1?"":"s"} in ${G.year}`;
}
