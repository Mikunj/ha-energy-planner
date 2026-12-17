/* Energy Planner front end: sidebar panel (editor) + dashboard card (glance).
   Built from src/planner.js + src/panel.css by build.py. Vanilla web components, no dependencies. */
const CSS = String.raw`/* ---------- semantic accents, all derived from HA variables ---------- */
:host {
  --t-free: var(--success-color);
  --t-cheap: color-mix(in srgb, var(--success-color) 55%, var(--info-color));
  --t-std: color-mix(in srgb, var(--secondary-text-color) 45%, var(--card-background-color));
  --t-peak: var(--warning-color);
  --b-charge: var(--info-color);
  --b-use: var(--purple-color);
  --b-normal: var(--secondary-text-color);
  --tint: 14%;
}
*{box-sizing:border-box}
:host{display:block;font-family:var(--paper-font-body1_-_font-family,Roboto,'Noto Sans',sans-serif);color:var(--primary-text-color);font-size:14px;-webkit-font-smoothing:antialiased}
button { font:inherit; color:inherit; }
svg.i { width:24px; height:24px; fill:currentColor; flex:none; }
svg.i.sm { width:18px; height:18px; }


/* ---------- ha-card look ---------- */
.ha-card {
  background:var(--card-background-color); border-radius:var(--ha-card-border-radius);
  border:var(--ha-card-border-width) solid var(--ha-card-border-color); overflow:hidden;
}

/* ---------- dashboard card ---------- */
.dash { padding:16px; }
.dash-head { display:flex; justify-content:space-between; align-items:center; color:var(--secondary-text-color); font-size:14px; }
.dash-head a { color:var(--primary-color); text-decoration:none; font-weight:500; padding:10px 4px; cursor:pointer; }
.hero { display:flex; gap:16px; align-items:center; margin:8px 0 16px; }
.hero .dot { width:56px; height:56px; border-radius:50%; display:grid; place-items:center; flex:none;
  background:color-mix(in srgb, var(--c) var(--tint), transparent); color:var(--c); }
.hero .big { font-size:28px; font-weight:400; line-height:1.1; }
.hero .big small { font-size:14px; color:var(--secondary-text-color); }
.hero .sub { color:var(--secondary-text-color); margin-top:2px; }
.next { display:flex; align-items:center; gap:8px; color:var(--secondary-text-color); padding:10px 0; border-top:1px solid var(--divider-color); }
.next b { color:var(--primary-text-color); font-weight:500; }
.chip-line { display:flex; align-items:center; gap:10px; padding:10px 0; border-top:1px solid var(--divider-color); }
.chip-line .ic { color:var(--c); display:flex; }
.chip-line .txt { flex:1; min-width:0; }
.chip-line .txt small { display:block; color:var(--secondary-text-color); }
.pill { font-size:11px; font-weight:500; padding:3px 8px; border-radius:999px; white-space:nowrap;
  background:color-mix(in srgb, var(--c, var(--secondary-text-color)) var(--tint), transparent); color:var(--c, var(--secondary-text-color)); }

/* 24h strip */
.strip-wrap { margin:4px 0 8px; }
.strip { position:relative; height:28px; border-radius:8px; overflow:hidden; display:flex; background:var(--secondary-background-color); }
.strip .seg { height:100%; background:var(--c); opacity:.85; border:0; padding:0; cursor:pointer; position:relative; }
.strip .seg + .seg { box-shadow: inset 1px 0 0 var(--card-background-color); }
.strip .seg span { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:500; color:#fff; overflow:hidden; white-space:nowrap; }
.strip .now { position:absolute; top:-3px; bottom:-3px; width:3px; margin-left:-1.5px; background:var(--primary-text-color); border-radius:2px; pointer-events:none; }
.bonusbar { position:relative; height:6px; margin-top:3px; }
.bonusbar i { position:absolute; top:0; bottom:0; border-radius:3px; background:repeating-linear-gradient(90deg, var(--accent-color) 0 6px, transparent 6px 9px); }
.ticks { display:flex; justify-content:space-between; font-size:11px; color:var(--secondary-text-color); margin-top:4px; }


/* switch */
.sw { position:relative; width:36px; height:20px; flex:none; cursor:pointer; padding:12px 0; box-sizing:content-box; }
.sw input { position:absolute; opacity:0; inset:0; margin:0; cursor:pointer; }
.sw .tr { position:absolute; top:12px; left:0; right:0; height:14px; margin-top:3px; border-radius:7px; background:var(--disabled-text-color); transition:.15s; }
.sw .th { position:absolute; top:12px; left:0; width:20px; height:20px; border-radius:50%; background:#fafafa; box-shadow:0 1px 3px rgba(0,0,0,.4); transition:.15s; }
.sw input:checked ~ .tr { background:color-mix(in srgb, var(--primary-color) 50%, transparent); }
.sw input:checked ~ .th { left:16px; background:var(--primary-color); }

/* ---------- editor panel ---------- */
.panel-top { padding:16px 16px 8px; display:flex; align-items:center; gap:8px; }
.panel-top .name { font-size:22px; flex:1; min-width:0; }
.panel-top .name small { display:block; font-size:13px; color:var(--secondary-text-color); }
.icon-btn { width:44px; height:44px; border-radius:50%; border:0; background:none; display:grid; place-items:center; cursor:pointer; color:var(--secondary-text-color); }
.icon-btn:hover { background:var(--secondary-background-color); }
.tabs { display:flex; border-bottom:1px solid var(--divider-color); padding:0 8px; }
.tabs button { flex:1; border:0; background:none; min-height:48px; cursor:pointer; color:var(--secondary-text-color); font-weight:500; border-bottom:2px solid transparent; }
.tabs button[aria-selected=true] { color:var(--primary-color); border-bottom-color:var(--primary-color); }
.pane { padding:16px; }

.seg-ctl { display:flex; background:var(--secondary-background-color); border-radius:999px; padding:3px; margin-bottom:16px; }
.seg-ctl button { flex:1; border:0; background:none; border-radius:999px; min-height:40px; cursor:pointer; color:var(--secondary-text-color); font-weight:500; }
.seg-ctl button[aria-pressed=true] { background:var(--card-background-color); color:var(--primary-text-color); box-shadow:0 1px 2px rgba(0,0,0,.2); }

.agenda { list-style:none; margin:16px 0 0; padding:0; display:grid; gap:6px; }
.row { width:100%; display:flex; align-items:center; gap:12px; text-align:left; cursor:pointer; min-height:60px; padding:8px 8px 8px 0;
  border:0; border-radius:10px; background:color-mix(in srgb, var(--c) 7%, transparent); position:relative; overflow:hidden; }
.row:hover { background:color-mix(in srgb, var(--c) 13%, transparent); }
.row .bar { align-self:stretch; width:6px; background:var(--c); border-radius:0 3px 3px 0; flex:none; }
.row .time { width:92px; flex:none; font-size:13px; color:var(--secondary-text-color); line-height:1.3; }
.row .main { flex:1; min-width:0; }
.row .main b { font-weight:500; font-size:15px; display:block; }
.row .main small { color:var(--secondary-text-color); font-size:12.5px; display:block; margin-top:1px; }
.row .price { font-size:20px; text-align:right; white-space:nowrap; }
.row .price small { display:block; font-size:11px; color:var(--secondary-text-color); }
.row .chev { color:var(--disabled-text-color); }
.row.dim .main b { font-weight:400; color:var(--secondary-text-color); }
.row.dim .price { color:var(--secondary-text-color); }
.row.locked { cursor:default; }
.nowtag { display:inline-block; font-size:10.5px; font-weight:700; letter-spacing:.05em; color:var(--text-primary-color); background:var(--primary-color); border-radius:4px; padding:1px 5px; margin-left:6px; vertical-align:2px; }

.add { margin-top:12px; width:100%; min-height:48px; border:1px dashed var(--divider-color); border-radius:10px; background:none; cursor:pointer; color:var(--primary-color); font-weight:500; display:flex; align-items:center; justify-content:center; gap:6px; }
.add:hover { background:color-mix(in srgb, var(--primary-color) 6%, transparent); }

.box { margin-top:20px; border:1px solid var(--divider-color); border-radius:12px; padding:4px 12px 4px 14px; }
.box .toggle-row .ic { color:var(--accent-color); display:flex; }
.box.clickable { cursor:pointer; }
.linkbtn { border:0; background:none; color:var(--primary-color); cursor:pointer; padding:12px 4px; min-height:44px; font-weight:500; }
.foot { margin-top:8px; display:flex; justify-content:center; }

.banner { display:flex; gap:12px; padding:12px; border-radius:10px; background:color-mix(in srgb, var(--info-color) 12%, transparent); margin-bottom:12px; align-items:flex-start; }
.banner .ic { color:var(--info-color); display:flex; }
.banner small { display:block; color:var(--secondary-text-color); margin-top:2px; }

/* ---------- bottom sheet / dialog ---------- */
.scrim { position:fixed; inset:0; background:var(--mdc-dialog-scrim-color); display:none; z-index:20; align-items:center; justify-content:center; }
.scrim.open { display:flex; }
.sheet { background:var(--card-background-color); color:var(--primary-text-color); width:min(460px, calc(100vw - 32px)); max-height:90vh; overflow:auto; border-radius:24px; box-shadow:0 10px 40px rgba(0,0,0,.35); }
@media (max-width:600px){
  .scrim { align-items:flex-end; }
  .sheet { width:100vw; border-radius:24px 24px 0 0; max-height:92vh; animation:up .18s ease-out; }
  .sheet::before { content:""; display:block; width:32px; height:4px; border-radius:2px; background:var(--disabled-text-color); margin:10px auto 0; }
}
@keyframes up { from { transform:translateY(40px); opacity:.4 } to { transform:none; opacity:1 } }
.sh-head { padding:18px 20px 4px; display:flex; align-items:center; gap:10px; }
.sh-head .sw-c { width:14px; height:14px; border-radius:50%; background:var(--c); flex:none; }
.sh-head input.title { flex:1; min-width:0; font:inherit; font-size:22px; border:0; border-bottom:1px solid transparent; background:none; color:var(--primary-text-color); padding:6px 0; }
.sh-head input.title:focus { outline:none; border-bottom-color:var(--primary-color); }
.sh-head h2 { font-size:22px; font-weight:400; margin:6px 0; flex:1; }
.sh-body { padding:8px 20px 4px; display:grid; gap:16px; }
.lbl { font-size:12.5px; color:var(--secondary-text-color); margin-bottom:6px; }
.times { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.tstep { display:flex; align-items:center; border:1px solid var(--divider-color); border-radius:12px; overflow:hidden; }
.tstep button { width:44px; height:52px; border:0; background:none; cursor:pointer; font-size:22px; color:var(--primary-color); flex:none; }
.tstep button:hover { background:var(--secondary-background-color); }
.tstep input { flex:1; min-width:0; width:100%; border:0; background:none; color:var(--primary-text-color); font:inherit; font-size:16px; text-align:center; height:52px; padding:0; }
.tstep input::-webkit-calendar-picker-indicator { display:none; }
.times > *, .money > * { min-width:0; }
@media (max-width:420px){ .times { grid-template-columns:1fr; gap:8px; } .sh-body { padding:8px 16px 4px; } }
.money { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.minput { border:1px solid var(--divider-color); border-radius:12px; display:flex; align-items:center; padding:0 12px; height:52px; }
.minput:focus-within { border-color:var(--primary-color); box-shadow:0 0 0 1px var(--primary-color); }
.minput input { flex:1; min-width:0; border:0; background:none; color:var(--primary-text-color); font:inherit; font-size:18px; height:100%; padding:0; }
.minput input:focus { outline:none; }
.minput span { color:var(--secondary-text-color); font-size:13px; }
.echo { font-size:12px; color:var(--secondary-text-color); margin-top:4px; min-height:16px; }
.echo.bad { color:var(--error-color); }
.sentence { background:var(--secondary-background-color); border-radius:12px; padding:12px 14px; line-height:1.5; }
.sentence .warn { color:var(--warning-color); display:block; margin-top:4px; font-size:13px; }
.slider-row { display:flex; align-items:center; gap:12px; }
.slider-row input { flex:1; accent-color:var(--c, var(--primary-color)); height:44px; }
.slider-row output { font-size:22px; width:64px; text-align:right; }
details.more summary { cursor:pointer; color:var(--primary-color); font-weight:500; min-height:44px; display:flex; align-items:center; list-style:none; }
details.more summary::-webkit-details-marker { display:none; }
details.more summary::before { content:"+"; width:20px; }
details.more[open] summary::before { content:"\2212"; }
.sh-actions { display:flex; gap:8px; padding:16px 12px 16px 20px; align-items:center; }
.sh-actions .spacer { flex:1; }
.btn { min-height:44px; padding:0 16px; border-radius:22px; border:0; cursor:pointer; font-weight:500; background:none; color:var(--primary-color); }
.btn.fill { background:var(--primary-color); color:var(--text-primary-color); }
.btn.danger { color:var(--error-color); padding:0 8px; }
.btn:hover { filter:brightness(1.08); background-color:color-mix(in srgb, currentColor 8%, transparent); }
.btn.fill:hover { background:var(--primary-color); }
.kind { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
.kind button { min-height:64px; border-radius:12px; border:1px solid var(--divider-color); background:none; cursor:pointer; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; color:var(--secondary-text-color); }
.kind button[aria-pressed=true] { border-color:var(--c); color:var(--c); background:color-mix(in srgb, var(--c) var(--tint), transparent); font-weight:500; }

.toast { position:fixed; left:50%; bottom:24px; transform:translateX(-50%) translateY(120px); background:#323232; color:#fff; padding:12px 16px; border-radius:6px; max-width:calc(100vw - 32px); transition:.2s; z-index:30; font-size:14px; }
.toast.show { transform:translateX(-50%); }

.toggle-row { display:flex; align-items:center; justify-content:space-between; min-height:48px; gap:12px; }
.toggle-row .txt small { display:block; color:var(--secondary-text-color); font-size:13px; margin-top:2px; }
.wrap { max-width:640px; margin:0 auto; padding:8px 8px 80px; }
.topbar { display:flex; align-items:center; gap:4px; height:56px; padding:0 8px; background:var(--app-header-background-color,var(--primary-color)); color:var(--app-header-text-color,var(--text-primary-color,#fff)); }
.topbar h1 { font-size:20px; font-weight:400; margin:0; }
.seg-style { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
.seg-style button { min-height:56px; border-radius:12px; border:1px solid var(--divider-color); background:none; cursor:pointer; padding:6px; font-size:13px; line-height:1.25; color:var(--primary-text-color); }
.seg-style button small { display:block; color:var(--secondary-text-color); font-size:11px; margin-top:2px; }
.seg-style button[aria-pressed=true] { border-color:var(--c); color:var(--c); background:color-mix(in srgb, var(--c) var(--tint), transparent); font-weight:500; }
.seg-style button[aria-pressed=true] small { color:var(--c); }
.err { padding:24px; text-align:center; color:var(--secondary-text-color); }

.where { font-size:12px; text-transform:uppercase; letter-spacing:.06em; color:var(--secondary-text-color); margin:0 4px 8px; }
`;

/* ---------------------------------------------------------------- icons */
const P = {
  flash: "M7,2V13H10V22L17,10H13L17,2H7Z",
  home: "M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z",
  pause: "M14,19H18V5H14M6,19H10V5H6V19Z",
  pencil: "M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z",
  plus: "M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z",
  star: "M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z",
  chev: "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",
  info: "M13,9H11V7H13M13,17H11V11H13M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z",
  auto: "M19,1L17.74,3.75L15,5L17.74,6.26L19,9L20.25,6.26L23,5L20.25,3.75M9,4L6.5,9.5L1,12L6.5,14.5L9,20L11.5,14.5L17,12L11.5,9.5M19,15L17.74,17.75L15,19L17.74,20.25L19,23L20.25,20.25L23,19L20.25,17.75",
  arrow: "M4,11V13H16L10.5,18.5L11.92,19.92L19.84,12L11.92,4.08L10.5,5.5L16,11H4Z",
  tower: "M12,2L8,6H10V9H8L5,22H8L9,18H15L16,22H19L16,9H14V6H16L12,2M10,16L11,11H13L14,16H10Z",
};
const ic = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24"><path d="${P[n]}"/></svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ------------------------------------------------------- shared helpers */
const pad = (n) => String(n).padStart(2, "0");
function fmtT(m, cap) {
  if (m === 0 || m === 1440) return cap ? "Midnight" : "midnight";
  const h = Math.floor(m / 60) % 24, mm = m % 60;
  return (h % 12 || 12) + (mm ? ":" + pad(mm) : "") + (h < 12 ? "am" : "pm");
}
const range = (s, e) => `${fmtT(s, true)} – ${fmtT(e)}`;
const toHHMM = (m) => pad(Math.floor(m / 60) % 24) + ":" + pad(m % 60);
const fromHHMM = (v) => { const [h, m] = v.split(":").map(Number); return h * 60 + m; };
const cents = (v) => { const n = Math.round(v * 1000) / 10; return n % 1 === 0 ? n.toFixed(0) : n.toFixed(1); };
// Currency comes from the integration settings: symbol for whole units ($, £, €), small unit for prices (c, p).
const CUR = { code: "AUD", sym: "$", minor: "c" };
function setCurrency(code) {
  code = (code || "AUD").toUpperCase();
  let sym = code;
  try { sym = new Intl.NumberFormat(undefined, { style: "currency", currency: code, currencyDisplay: "narrowSymbol" }).formatToParts(0).find((x) => x.type === "currency").value; } catch (e) { /* unknown code: show it as typed */ }
  CUR.code = code; CUR.sym = sym; CUR.minor = code === "GBP" ? "p" : "c";
}
const fp = (v) => cents(v) + CUR.minor;
const money = (v) => CUR.sym + v.toFixed(2);
// Forgiving price parser: "30.8", "30.8c" and "$0.308" all mean the same thing (whole currency units returned).
function parsePrice(str) {
  const s = String(str).trim().toLowerCase().replace(/\s/g, "");
  if (!s) return null;
  const n = parseFloat(s.replace(/[^0-9.\-]/g, ""));
  if (isNaN(n) || n < 0) return null;
  if (s.includes("$") || s.includes(CUR.sym.toLowerCase())) return n;
  if (s.endsWith(CUR.minor) || s.endsWith("c")) return n / 100;
  return n < 1 && s.startsWith("0.") ? n : n / 100;
}
const catVar = { free: "var(--t-free)", cheap: "var(--t-cheap)", std: "var(--t-std)", peak: "var(--t-peak)" };
const batVar = { charge: "var(--b-charge)", use: "var(--b-use)", normal: "var(--b-normal)" };
function cat(plan, imp) {
  if (imp <= 0.0005) return "free";
  if (imp < plan.imp - 0.001) return "cheap";
  if (imp > plan.imp + 0.001) return "peak";
  return "std";
}
let seq = 10;
const nid = () => "x" + Date.now().toString(36) + ++seq;

/* minute-array model: overlaps resolve themselves, the block you just edited wins */
function eachMin(s, e, f) {
  if (e === s) { for (let m = 0; m < 1440; m++) f(m); return; }
  if (e > s) { for (let m = s; m < e; m++) f(m); }
  else { for (let m = s; m < 1440; m++) f(m); for (let m = 0; m < e; m++) f(m); }
}
const toArr = (list) => { const a = new Array(1440).fill(null); list.forEach((p) => eachMin(p.start, p.end, (m) => (a[m] = p.id))); return a; };
function runs(a) {
  const out = []; let s = 0;
  for (let i = 1; i <= 1440; i++) if (i === 1440 || a[i] !== a[s]) { out.push({ start: s, end: i, id: a[s] }); s = i; }
  return out;
}
function fromArr(a, byId) {
  let rs = runs(a).filter((r) => r.id);
  if (rs.length > 1 && rs[0].start === 0 && rs[rs.length - 1].end === 1440 && rs[0].id === rs[rs.length - 1].id) {
    const merged = { ...rs[rs.length - 1], end: rs[0].end };
    rs = [...rs.slice(1, -1), merged];
  }
  const seen = new Set();
  return rs.map((r) => { const id = seen.has(r.id) ? nid() : r.id; seen.add(r.id); return { ...byId[r.id], id, start: r.start, end: r.end }; })
    .sort((x, y) => x.start - y.start);
}
function upsert(list, item) {
  const others = list.filter((p) => p.id !== item.id), byId = {};
  [...others, item].forEach((p) => (byId[p.id] = p));
  const a = toArr(others); eachMin(item.start, item.end, (m) => (a[m] = item.id));
  return fromArr(a, byId);
}
function overlapsWith(list, item) {
  const a = toArr(list.filter((p) => p.id !== item.id)), hit = {};
  eachMin(item.start, item.end, (m) => { if (a[m]) hit[a[m]] = true; });
  return list.filter((p) => hit[p.id]).map((p) => p.label);
}
const segs = (list) => { const a = toArr(list), by = {}; list.forEach((p) => (by[p.id] = p)); return runs(a).map((r) => ({ ...r, p: r.id ? by[r.id] : null })); };
const inWin = (m, s, e) => (e === s ? true : e > s ? m >= s && m < e : m >= s || m < e);
const pricesFor = (plan, day) => (day === "weekend" && plan.split && plan.days.weekend ? plan.days.weekend : plan.days.week);
const todaysDay = (d = new Date()) => (d.getDay() === 0 || d.getDay() === 6 ? "weekend" : "week");
const priceSeg = (plan, seg) => seg.p
  ? { label: seg.p.label, imp: seg.p.imp, exp: seg.p.exp }
  : { label: "Standard", imp: plan.imp, exp: plan.exp, std: true };

function suggest(plan) {
  // merge neighbouring blocks that cost the same to import (also across midnight), so a Peak split in rows stays one block
  let ss = segs(plan.days.week).map((s) => ({ ...s, ...priceSeg(plan, s) }));
  const merged = [];
  ss.forEach((s) => {
    const last = merged[merged.length - 1];
    if (last && Math.abs(last.imp - s.imp) < 0.0005) last.end = s.end; else merged.push({ ...s });
  });
  if (merged.length > 1 && Math.abs(merged[0].imp - merged[merged.length - 1].imp) < 0.0005) {
    merged[0].start = merged[merged.length - 1].start;
    merged.pop();
  }
  ss = merged;
  const len = (s) => (((s.end - s.start) % 1440) + 1440) % 1440 || 1440;
  const w = [];
  if (ss.length < 2) return w;
  const cheap = [...ss].sort((a, b) => a.imp - b.imp || len(b) - len(a))[0];
  const dear = [...ss].sort((a, b) => b.imp - a.imp || len(b) - len(a))[0];
  w.push({ id: "auto_charge", kind: "charge", start: cheap.start, end: cheap.end, target: 100, style: "full", maxKw: null, why: cheap.label });
  if (dear !== cheap && dear.imp > cheap.imp) w.push({ id: "auto_use", kind: "use", start: dear.start, end: dear.end, why: dear.label });
  return w;
}
const batWindows = (plan) => (plan.bat.auto ? suggest(plan) : plan.bat.windows);

function current(plan, nowMin, day) {
  const ss = segs(pricesFor(plan, day));
  const i = ss.findIndex((s) => nowMin >= s.start && nowMin < s.end);
  const cur = ss[i];
  let until = cur.end, nxt = ss[(i + 1) % ss.length];
  if (cur.end === 1440 && ss[0].id === cur.id && ss.length > 1) { until = ss[0].end; nxt = ss[1]; }
  const bw = batWindows(plan).find((w) => inWin(nowMin, w.start, w.end));
  return { cur: priceSeg(plan, cur), until, next: priceSeg(plan, nxt), nextAt: until, bat: bw ? bw.kind : "normal", batWin: bw,
    bonusNow: plan.bonus.on && inWin(nowMin, plan.bonus.start, plan.bonus.end) };
}
const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

function stripHTML(plan, list, kind, nowMin, clickable) {
  const ss = segs(list);
  let h = `<div class="strip-wrap"><div class="strip">`;
  ss.forEach((s) => {
    let c, label;
    if (kind === "price") { const x = priceSeg(plan, s); c = catVar[cat(plan, x.imp)]; label = x.std ? "" : x.label; }
    else { c = s.p ? batVar[s.p.kind] : "var(--secondary-background-color)"; label = s.p ? (s.p.kind === "charge" ? "Charge" : "Use") : ""; }
    const w = (s.end - s.start) / 14.4;
    h += `<button class="seg" style="--c:${c};flex:0 0 ${w}%" ${clickable ? `data-open="${kind === "price" ? "price" : "bat"}" data-id="${s.p ? esc(s.p.id) : ""}" data-s="${s.start}" data-e="${s.end}"` : 'tabindex="-1"'} title="${range(s.start, s.end)}"><span>${w > 9 ? esc(label) : ""}</span></button>`;
  });
  h += `<div class="now" style="left:${nowMin / 14.4}%"></div></div>`;
  if (kind === "price" && plan.bonus.on) {
    const b = plan.bonus;
    const parts = b.end > b.start ? [[b.start, b.end]] : [[b.start, 1440], [0, b.end]];
    h += `<div class="bonusbar" title="${esc(b.name)}">${parts.map(([a, z]) => `<i style="left:${a / 14.4}%;width:${(z - a) / 14.4}%"></i>`).join("")}</div>`;
  }
  return h + `<div class="ticks"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div></div>`;
}

function glanceHTML(plan, opts = {}) {
  const nowMin = nowMinutes(), day = todaysDay();
  const n = current(plan, nowMin, day), c = catVar[cat(plan, n.cur.imp)];
  const w = n.batWin;
  const batTxt = { charge: `Charging to ${w?.target ?? 100}%`, use: `Powering the house (keeps ${plan.bat.reserve}%)`, normal: "Holding - running as normal" }[n.bat];
  const batIc = { charge: "flash", use: "home", normal: "pause" }[n.bat];
  const free = n.cur.imp <= 0.0005;
  let h = `<div class="hero" style="--c:${c}">
      <div class="dot">${ic(free ? "star" : "flash")}</div>
      <div><div class="big">${free ? "Free power" : fp(n.cur.imp)} <small>${free ? "" : "/kWh"}</small></div>
      <div class="sub">${esc(n.cur.label)} until ${fmtT(n.until)}${n.cur.exp > 0 ? ` · export earns ${fp(n.cur.exp)}` : ""}</div></div></div>`;
  if (opts.strip !== false) h += stripHTML(plan, pricesFor(plan, day), "price", nowMin, false);
  h += `<div class="next">${ic("arrow", "sm")}<span>Next: <b>${esc(n.next.label)}</b> ${n.next.imp <= 0.0005 ? "free" : fp(n.next.imp)} at ${fmtT(n.nextAt)}</span></div>`;
  if (plan.bonus.on) h += `<div class="chip-line" style="--c:var(--accent-color)"><span class="ic">${ic("star")}</span><div class="txt">${esc(plan.bonus.name)}<small>Keep grid use near zero ${fmtT(plan.bonus.start)}–${fmtT(plan.bonus.end)} to earn ${money(plan.bonus.amount)}</small></div>${n.bonusNow ? '<span class="pill">On now</span>' : ""}</div>`;
  if (opts.battery !== false) h += `<div class="chip-line" style="--c:${batVar[n.bat]}"><span class="ic">${ic(batIc)}</span><div class="txt">Battery: ${batTxt}<small>${plan.bat.connected ? "" : "Plan only - battery not connected yet"}</small></div>${plan.bat.connected ? "" : '<span class="pill">Not connected</span>'}</div>`;
  return h;
}

function openPanel() {
  history.pushState(null, "", "/energy-planner");
  window.dispatchEvent(new CustomEvent("location-changed"));
}

/* ------------------------------------------------------ dashboard card */
class EnergyPlannerCard extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: "open" }); }
  static getStubConfig() { return { show_strip: true, show_battery: true }; }
  static getConfigForm() {
    return {
      schema: [
        { name: "show_strip", selector: { boolean: {} } },
        { name: "show_battery", selector: { boolean: {} } },
      ],
      computeLabel: (s) => ({ show_strip: "Show today's price strip", show_battery: "Show battery line" }[s.name]),
    };
  }
  setConfig(config) { this._config = { show_strip: true, show_battery: true, ...config }; this._draw(); }
  getCardSize() { return 4; }
  set hass(h) {
    const first = !this._hass;
    this._hass = h;
    if (first) this._load();
  }
  connectedCallback() { this._t = setInterval(() => (this._plan ? this._draw() : this._load()), 60000); this._poll = setInterval(() => this._load(), 300000); }
  disconnectedCallback() { clearInterval(this._t); clearInterval(this._poll); }
  async _load() {
    if (!this._hass) return;
    try { const r = await this._hass.callWS({ type: "energy_planner/get" }); setCurrency(r.currency); this._plan = r.plan; this._err = null; }
    catch (e) { this._err = "Energy Planner isn't set up yet."; }
    this._draw();
  }
  _draw() {
    if (!this.shadowRoot || !this._config) return;
    let body;
    if (this._plan) body = `<div class="dash"><div class="dash-head"><span>${esc(this._plan.name)}</span><a data-edit>Edit</a></div>${glanceHTML(this._plan, { strip: this._config.show_strip, battery: this._config.show_battery })}</div>`;
    else body = `<div class="err">${this._err || "Loading…"}</div>`;
    this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card>${body}</ha-card>`;
    const a = this.shadowRoot.querySelector("[data-edit]");
    if (a) a.onclick = openPanel;
  }
}

/* ---------------------------------------------------------- panel/editor */
class EnergyPlannerPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.root = this.shadowRoot;
    this.tab = "prices"; this.day = "week"; this.D = null; this.plan = null;
    this.root.addEventListener("click", (e) => this._click(e));
    this.root.addEventListener("change", (e) => this._change(e));
    this._esc = (e) => { if (e.key === "Escape") this.closeSheet(); };
  }
  set hass(h) { const first = !this._hass; this._hass = h; if (first) this.load(); this._menu(); }
  set narrow(v) { this._narrow = v; this._menu(); }
  set panel(v) { this._panel = v; }
  connectedCallback() { document.addEventListener("keydown", this._esc); this._t = setInterval(() => this.plan && this.render(), 60000); }
  disconnectedCallback() { document.removeEventListener("keydown", this._esc); clearInterval(this._t); }
  _menu() { const m = this.root.querySelector("ha-menu-button"); if (m) { m.hass = this._hass; m.narrow = this._narrow; } }

  async load() {
    try { const r = await this._hass.callWS({ type: "energy_planner/get" }); setCurrency(r.currency); this.plan = r.plan; this.err = null; }
    catch (e) { this.err = "Energy Planner isn't set up. Add the integration in Settings → Devices & services."; }
    this.build(); this.render();
  }
  async save(msg) {
    try { await this._hass.callWS({ type: "energy_planner/save", plan: this.plan }); this.toast(msg || "Saved"); }
    catch (e) { this.toast("Couldn't save: " + (e.message || "unknown error")); }
  }
  build() {
    this.root.innerHTML = `<style>${CSS}</style>
      <div class="topbar"><ha-menu-button></ha-menu-button><h1>Energy Planner</h1></div>
      <div class="wrap"><div class="ha-card" id="editor"></div></div>
      <div class="scrim" id="scrim"><div class="sheet" id="sheet" role="dialog" aria-modal="true"></div></div>
      <div class="toast" id="toast"></div>`;
    this.scrim = this.root.getElementById("scrim"); this.sheet = this.root.getElementById("sheet");
    this.scrim.addEventListener("click", (e) => { if (e.target === this.scrim) this.closeSheet(); });
    this._menu();
  }
  $(id) { return this.root.getElementById(id); }
  toast(m) {
    const t = this.$("toast"); if (!t) return;
    t.textContent = m; t.classList.add("show"); clearTimeout(this._tt);
    this._tt = setTimeout(() => t.classList.remove("show"), 2600);
  }
  setPrices(l) { if (this.day === "weekend" && this.plan.split) this.plan.days.weekend = l; else this.plan.days.week = l; }

  render() {
    const ed = this.$("editor"); if (!ed) return;
    if (this.err) { ed.innerHTML = `<div class="err">${esc(this.err)}</div>`; return; }
    const plan = this.plan, t = this.tab, nowMin = nowMinutes(), today = todaysDay();
    let h = `<div class="panel-top"><div class="name">${esc(plan.name)}<small>Standard rate ${fp(plan.imp)}/kWh · export ${fp(plan.exp)}</small></div>
      <button class="icon-btn" data-open="plan" title="Edit plan">${ic("pencil")}</button></div>
      <div class="tabs" role="tablist"><button role="tab" aria-selected="${t === "prices"}" data-act="tab-prices">Prices</button><button role="tab" aria-selected="${t === "battery"}" data-act="tab-battery">Battery</button></div>
      <div class="pane">`;
    if (t === "prices") {
      if (plan.split) h += `<div class="seg-ctl"><button aria-pressed="${this.day === "week"}" data-act="day-week">Weekdays</button><button aria-pressed="${this.day === "weekend"}" data-act="day-weekend">Weekends</button></div>`;
      const list = pricesFor(plan, this.day);
      h += stripHTML(plan, list, "price", nowMin, true) + `<ul class="agenda">`;
      segs(list).forEach((s) => {
        const x = priceSeg(plan, s), isNow = this.day === today && nowMin >= s.start && nowMin < s.end;
        const b = plan.bonus.on && (inWin(plan.bonus.start, s.start, s.end) || inWin(s.start, plan.bonus.start, plan.bonus.end));
        const subs = [];
        if (x.std) subs.push("Your normal rate");
        if (x.exp > 0) subs.push(`Export earns ${fp(x.exp)}`);
        if (b) subs.push(`★ ${esc(plan.bonus.name)} ${fmtT(plan.bonus.start)}–${fmtT(plan.bonus.end)}`);
        h += rowHTML({ c: catVar[cat(plan, x.imp)], time: range(s.start, s.end).replace(" – ", " –<br>"), title: esc(x.label), sub: subs.join(" · "),
          price: x.imp <= 0.0005 ? "Free" : fp(x.imp), priceSub: x.imp <= 0.0005 ? "" : "per kWh", now: isNow, dim: x.std,
          open: x.std ? "plan" : "price", id: s.p?.id });
      });
      h += `</ul><button class="add" data-open="price" data-id="">${ic("plus", "sm")} Add a time with a different price</button>`;
      h += `<div class="where" style="margin-top:20px">Extras</div>`;
      h += plan.bonus.on
        ? `<div class="box clickable" data-open="bonus" style="margin-top:0"><div class="toggle-row"><span class="ic">${ic("star")}</span><div class="txt" style="flex:1">${esc(plan.bonus.name)} · ${money(plan.bonus.amount)}/day<small>Earned when you use almost no grid power ${fmtT(plan.bonus.start)}–${fmtT(plan.bonus.end)}</small></div><span class="chev" style="color:var(--disabled-text-color)">${ic("chev", "sm")}</span></div></div>`
        : `<div class="foot"><button class="linkbtn" data-open="bonus">+ Add a daily credit for using little grid power</button></div>`;
      h += plan.supply.on
        ? `<div class="box clickable" data-open="supply"><div class="toggle-row"><span class="ic" style="color:var(--secondary-text-color)">${ic("tower")}</span><div class="txt" style="flex:1">Daily supply charge · ${fp(plan.supply.amount)}/day<small>Fixed charge for being connected, whatever you use</small></div><span class="chev" style="color:var(--disabled-text-color)">${ic("chev", "sm")}</span></div></div>`
        : `<div class="foot"><button class="linkbtn" data-open="supply">+ Add a daily supply charge</button></div>`;
      h += `<div class="foot"><button class="linkbtn" data-act="split">${plan.split ? "Use the same prices every day" : "Prices different on weekends?"}</button></div>`;
    } else {
      const list = batWindows(plan);
      if (!plan.bat.connected) h += `<div class="banner"><span class="ic">${ic("info")}</span><div>Your battery isn't connected yet<small>You can set the plan now. It starts working once the battery is added to Home Assistant.</small></div></div>`;
      h += `<div class="box" style="margin:0 0 12px"><div class="toggle-row"><span class="ic" style="color:var(--primary-color)">${ic("auto")}</span><div class="txt" style="flex:1">Follow my prices<small>Charge when power is cheapest, use the battery when it's dearest</small></div><label class="sw"><input type="checkbox" data-act="auto" ${plan.bat.auto ? "checked" : ""}><span class="tr"></span><span class="th"></span></label></div></div>`;
      h += `<div class="box" style="margin:0 0 16px;padding:10px 14px 12px"><div class="lbl">Keep at least this much for blackouts</div><div class="slider-row"><input type="range" min="0" max="90" step="5" data-act="reserve" value="${plan.bat.reserve}"><output>${plan.bat.reserve}%</output></div></div>`;
      h += stripHTML(plan, list, "bat", nowMin, !plan.bat.auto) + `<ul class="agenda">`;
      segs(list).forEach((s) => {
        const w = s.p, isNow = nowMin >= s.start && nowMin < s.end;
        const title = !w ? "Normal" : w.kind === "charge" ? `Charge to ${w.target}%` : "Use battery";
        let sub = !w ? "Battery runs as it normally would"
          : w.kind === "charge" ? `${{ full: "Full power", solar: "Solar first", gentle: "Gentle" }[w.style || "full"]}${w.maxKw ? ` · up to ${w.maxKw} kW` : ""}`
            : `Keeps ${plan.bat.reserve}% in reserve`;
        if (w && plan.bat.auto) sub += ` · during ${esc(w.why)}`;
        h += rowHTML({ c: w ? batVar[w.kind] : batVar.normal, time: range(s.start, s.end).replace(" – ", " –<br>"), title, sub, now: isNow, dim: !w,
          open: plan.bat.auto ? "locked" : "bat", id: w?.id, locked: plan.bat.auto, s: s.start, e: s.end });
      });
      h += `</ul>`;
      h += plan.bat.auto ? `<div class="foot"><button class="linkbtn" data-act="auto-off">Customise these times</button></div>`
        : `<button class="add" data-open="bat" data-id="">${ic("plus", "sm")} Add a charge or use time</button>`;
    }
    ed.innerHTML = h + `</div>`;
  }

  /* ------------------------------------------------------------ sheets */
  closeSheet() { if (this.scrim) this.scrim.classList.remove("open"); this.D = null; }
  timeStep(k, v) { return `<div><div class="lbl">${k === "start" ? "From" : "Until"}</div><div class="tstep" data-k="${k}"><button type="button" data-d="-30" aria-label="30 minutes earlier">&minus;</button><input type="time" step="900" value="${toHHMM(v)}"><button type="button" data-d="30" aria-label="30 minutes later">+</button></div></div>`; }
  moneyIn(k, label, v, unit = CUR.minor + "/kWh") { return `<div><div class="lbl">${label}</div><div class="minput"><input inputmode="decimal" data-k="${k}" value="${cents(v)}"><span>${unit}</span></div><div class="echo" data-echo="${k}"></div></div>`; }
  wireTimes(after) {
    this.sheet.querySelectorAll(".tstep").forEach((el) => {
      const k = el.dataset.k, inp = el.querySelector("input");
      el.querySelectorAll("button").forEach((b) => (b.onclick = () => {
        let v = this.D[k] + Number(b.dataset.d); v = ((v % 1440) + 1440) % 1440;
        if (k === "end" && v === 0) v = 1440;
        this.D[k] = v; inp.value = toHHMM(v); after();
      }));
      inp.onchange = () => { if (!inp.value) return; let v = fromHHMM(inp.value); if (k === "end" && v === 0) v = 1440; this.D[k] = v; after(); };
    });
  }
  wireMoney(after, perDay) {
    this.sheet.querySelectorAll(".minput input[data-k]").forEach((inp) => {
      const k = inp.dataset.k, echo = this.sheet.querySelector(`[data-echo="${k}"]`);
      const upd = () => {
        const v = parsePrice(inp.value);
        if (v == null) { echo.textContent = `Try something like 30.8 or ${CUR.sym}0.308`; echo.classList.add("bad"); this.D._bad = true; }
        else { this.D[k] = v; this.D._bad = false; echo.classList.remove("bad"); echo.textContent = perDay ? `= ${money(v)} per day` : `= ${CUR.sym}${v.toFixed(3)} per kWh`; }
        after();
      };
      inp.oninput = upd; upd();
    });
  }
  actions(del) { return `<div class="sh-actions">${del ? `<button class="btn danger" data-sh="delete">Delete</button>` : ""}<span class="spacer"></span><button class="btn" data-sh="cancel">Cancel</button><button class="btn fill" data-sh="save">Save</button></div>`; }
  wireActions(onSave, onDelete) {
    this.sheet.querySelector("[data-sh=cancel]").onclick = () => this.closeSheet();
    this.sheet.querySelector("[data-sh=save]").onclick = () => {
      if (this.D._bad) return this.toast("Check the price - it needs to be a number");
      onSave(); this.closeSheet(); this.render(); this.save();
    };
    const d = this.sheet.querySelector("[data-sh=delete]");
    if (d) d.onclick = () => { onDelete(); this.closeSheet(); this.render(); this.save(); };
  }
  show(html) { this.sheet.innerHTML = html; this.scrim.classList.add("open"); }

  openPrice(id) {
    const plan = this.plan, list = pricesFor(plan, this.day), p = list.find((x) => x.id === id);
    const D = (this.D = p ? { ...p } : { id: nid(), label: "", start: 7 * 60, end: 9 * 60, imp: plan.imp, exp: plan.exp, _new: true });
    this.show(`<div class="sh-head" style="--c:${catVar[cat(plan, D.imp)]}"><span class="sw-c"></span><input class="title" placeholder="Name it, e.g. Off-peak" value="${esc(D.label)}" aria-label="Name"></div>
      <div class="sh-body">
        <div class="times">${this.timeStep("start", D.start)}${this.timeStep("end", D.end)}</div>
        <div class="money">${this.moneyIn("imp", "You pay", D.imp)}${this.moneyIn("exp", "You earn for export", D.exp)}</div>
        <div class="sentence" id="sent"></div></div>${this.actions(!D._new)}`);
    const head = this.sheet.querySelector(".sh-head"), title = this.sheet.querySelector(".title");
    const after = () => {
      head.style.setProperty("--c", catVar[cat(plan, D.imp)]);
      const ov = overlapsWith(list, D).filter((v, i, a) => a.indexOf(v) === i);
      this.sheet.querySelector("#sent").innerHTML = `From <b>${fmtT(D.start)}</b> to <b>${fmtT(D.end)}</b>${plan.split ? (this.day === "week" ? " on weekdays" : " on weekends") : " every day"}, power costs <b>${D.imp <= 0.0005 ? "nothing" : fp(D.imp) + "/kWh"}</b>${D.exp > 0 ? ` and exports earn <b>${fp(D.exp)}</b>` : ""}.`
        + (ov.length ? `<span class="warn">This replaces part of ${esc(ov.join(" and "))}.</span>` : "");
    };
    title.oninput = () => (D.label = title.value);
    this.wireTimes(after); this.wireMoney(after); after();
    this.wireActions(() => { D.label = D.label.trim() || "Custom"; const { _new, _bad, ...item } = D; this.setPrices(upsert(list, item)); },
      () => { this.setPrices(list.filter((x) => x.id !== D.id)); this.toast(`${D.label} removed - that time is back to the standard rate`); });
    if (D._new) setTimeout(() => title.focus(), 50);
  }
  openPlan() {
    const D = (this.D = { name: this.plan.name, imp: this.plan.imp, exp: this.plan.exp });
    this.show(`<div class="sh-head"><h2>Your plan</h2></div><div class="sh-body">
      <div><div class="lbl">Plan name</div><div class="minput"><input id="pname" value="${esc(D.name)}"></div></div>
      <div class="money">${this.moneyIn("imp", "Standard rate", D.imp)}${this.moneyIn("exp", "Standard export", D.exp)}</div>
      <div class="sentence">The standard rate applies any time that isn't covered by another price.</div></div>${this.actions(false)}`);
    this.sheet.querySelector("#pname").oninput = (e) => (D.name = e.target.value);
    this.wireMoney(() => {});
    this.wireActions(() => { this.plan.name = D.name.trim() || "My plan"; this.plan.imp = D.imp; this.plan.exp = D.exp; });
  }
  openBonus() {
    const D = (this.D = { ...this.plan.bonus, on: true });
    this.show(`<div class="sh-head" style="--c:var(--accent-color)"><span class="sw-c"></span><input class="title" value="${esc(D.name)}" aria-label="Name"></div>
      <div class="sh-body">
        <div><div class="lbl">You earn</div><div class="minput"><span>$</span><input inputmode="decimal" id="amt" value="${D.amount.toFixed(2)}"><span>per day</span></div></div>
        <div><div class="lbl">When you use almost no grid power</div><div class="times">${this.timeStep("start", D.start)}${this.timeStep("end", D.end)}</div></div>
        <details class="more"><summary>What counts as "almost no"?</summary><div class="minput"><input inputmode="decimal" id="lim" value="${D.limit}"><span>kWh per hour or less</span></div></details>
        <div class="sentence" id="sent"></div></div>${this.actions(this.plan.bonus.on)}`);
    const after = () => (this.sheet.querySelector("#sent").innerHTML = `Earn <b>${money(D.amount || 0)}</b> on days your grid use stays under <b>${D.limit} kWh</b> each hour from <b>${fmtT(D.start)}</b> to <b>${fmtT(D.end)}</b>.`);
    this.sheet.querySelector(".title").oninput = (e) => (D.name = e.target.value);
    this.sheet.querySelector("#amt").oninput = (e) => { D.amount = parseFloat(e.target.value.replace(/[^0-9.]/g, "")) || 0; after(); };
    this.sheet.querySelector("#lim").oninput = (e) => { D.limit = parseFloat(e.target.value) || 0; after(); };
    this.wireTimes(after); after();
    this.wireActions(() => { const { _bad, ...b } = D; b.name = b.name.trim() || "Daily credit"; this.plan.bonus = b; }, () => { this.plan.bonus.on = false; });
  }
  openSupply() {
    const D = (this.D = { amount: this.plan.supply.amount });
    this.show(`<div class="sh-head"><h2>Daily supply charge</h2></div><div class="sh-body">
      <div>${this.moneyIn("amount", "You pay each day", D.amount, CUR.minor + "/day")}</div>
      <div class="sentence" id="sent"></div></div>${this.actions(this.plan.supply.on)}`);
    const after = () => (this.sheet.querySelector("#sent").innerHTML = `A fixed <b>${fp(D.amount)}</b> each day (<b>${money(D.amount)}</b>) for being connected, whatever you use.`);
    this.wireMoney(after, true); after();
    this.wireActions(() => { this.plan.supply = { on: true, amount: D.amount }; }, () => { this.plan.supply.on = false; });
  }
  openBat(id, s0, e0) {
    const plan = this.plan, w = plan.bat.windows.find((x) => x.id === id);
    const D = (this.D = w ? { ...w } : { id: nid(), kind: "charge", start: s0 ?? 22 * 60, end: e0 ?? 6 * 60, target: 100, style: "full", maxKw: null, _new: true });
    if (D.target == null) D.target = 100; if (!D.style) D.style = "full";
    const draw = () => {
      const c = batVar[D.kind === "charge" ? "charge" : "use"];
      this.show(`<div class="sh-head" style="--c:${c}"><h2>${D._new ? "New battery time" : "Battery time"}</h2></div>
        <div class="sh-body" style="--c:${c}">
          <div class="kind"><button aria-pressed="${D.kind === "charge"}" data-kind="charge" style="--c:${batVar.charge}">${ic("flash")}Charge</button><button aria-pressed="${D.kind === "use"}" data-kind="use" style="--c:${batVar.use}">${ic("home")}Use battery</button></div>
          <div class="times">${this.timeStep("start", D.start)}${this.timeStep("end", D.end)}</div>
          ${D.kind === "charge" ? `<div><div class="lbl">Charge until the battery is</div><div class="slider-row"><input type="range" min="10" max="100" step="5" id="pct" value="${D.target}"><output id="pctO"></output></div></div>
          <div><div class="lbl">How to charge</div><div class="seg-style" style="--c:${c}">
            <button data-style="full" aria-pressed="${D.style === "full"}">Full power<small>Fill it fast</small></button>
            <button data-style="solar" aria-pressed="${D.style === "solar"}">Solar first<small>No grid power</small></button>
            <button data-style="gentle" aria-pressed="${D.style === "gentle"}">Gentle<small>Done by the end</small></button></div></div>
          <details class="more" ${D.maxKw ? "open" : ""}><summary>Limit charging speed</summary><div class="minput"><input inputmode="decimal" id="kw" placeholder="No limit" value="${D.maxKw ?? ""}"><span>kW max</span></div></details>`
          : `<div class="sentence" style="background:none;padding:0;color:var(--secondary-text-color)">The battery stops when it reaches your blackout reserve (${plan.bat.reserve}%). Change that on the Battery tab.</div>`}
          <div class="sentence" id="sent"></div></div>${this.actions(!D._new)}`);
      const after = () => {
        const o = this.sheet.querySelector("#pctO"); if (o) o.textContent = D.target + "%";
        this.sheet.querySelector("#sent").innerHTML = D.kind === "charge"
          ? `From <b>${fmtT(D.start)}</b> to <b>${fmtT(D.end)}</b>, charge the battery up to <b>${D.target}%</b> (${{ full: "at full power", solar: "from solar only", gentle: "gently, finishing as the window ends" }[D.style]})${D.maxKw ? `, no more than <b>${D.maxKw} kW</b>` : ""}.`
          : `From <b>${fmtT(D.start)}</b> to <b>${fmtT(D.end)}</b>, run the house from the battery.`;
      };
      this.sheet.querySelectorAll("[data-kind]").forEach((b) => (b.onclick = () => { D.kind = b.dataset.kind; draw(); }));
      this.sheet.querySelectorAll("[data-style]").forEach((b) => (b.onclick = () => { D.style = b.dataset.style; draw(); }));
      const pct = this.sheet.querySelector("#pct"); if (pct) pct.oninput = (e) => { D.target = Number(e.target.value); after(); };
      const kw = this.sheet.querySelector("#kw"); if (kw) kw.oninput = (e) => { D.maxKw = parseFloat(e.target.value) || null; after(); };
      this.wireTimes(after); after();
      this.wireActions(() => { const { _new, _bad, ...item } = D; if (item.kind === "use") { delete item.target; delete item.style; delete item.maxKw; } plan.bat.windows = upsert(plan.bat.windows, item); },
        () => { plan.bat.windows = plan.bat.windows.filter((x) => x.id !== D.id); });
    };
    draw();
  }

  /* ------------------------------------------------------------ events */
  _click(e) {
    const o = e.target.closest("[data-open]"), a = e.target.closest("[data-act]");
    if (a && a.tagName !== "INPUT") {
      const act = a.dataset.act, plan = this.plan;
      if (act === "tab-prices") this.tab = "prices";
      if (act === "tab-battery") this.tab = "battery";
      if (act === "day-week") this.day = "week";
      if (act === "day-weekend") this.day = "weekend";
      if (act === "split") {
        plan.split = !plan.split;
        if (plan.split && !plan.days.weekend) plan.days.weekend = plan.days.week.map((p) => ({ ...p, id: nid() }));
        this.day = plan.split ? "weekend" : "week";
        if (plan.split) this.toast("Weekends start as a copy of weekdays - change what differs");
        this.save();
      }
      if (act === "auto-off") { plan.bat.windows = suggest(plan); plan.bat.auto = false; this.toast("Now you can change the times"); this.save(); }
      this.render(); return;
    }
    if (!o) return;
    const k = o.dataset.open, id = o.dataset.id;
    if (k === "price") { if (!id && o.classList.contains("seg")) return this.openPlan(); this.openPrice(id); }
    else if (k === "plan") this.openPlan();
    else if (k === "bonus") this.openBonus();
    else if (k === "supply") this.openSupply();
    else if (k === "bat") { const s0 = o.dataset.s, e0 = o.dataset.e; this.openBat(id, s0 ? Number(s0) : undefined, e0 ? Number(e0) : undefined); }
    else if (k === "locked") this.toast('These follow your prices. Tap "Customise these times" to change them.');
  }
  _change(e) {
    const t = e.target, plan = this.plan;
    if (t.dataset.act === "auto") { plan.bat.auto = t.checked; if (!plan.bat.auto) plan.bat.windows = suggest(plan); this.render(); this.save(); }
    if (t.dataset.act === "reserve") { plan.bat.reserve = Number(t.value); this.render(); this.save(); }
  }
}
function rowHTML({ c, time, title, sub, price, priceSub, now, dim, open, id, locked, s, e }) {
  return `<li><button class="row ${dim ? "dim" : ""} ${locked ? "locked" : ""}" style="--c:${c}" data-open="${open}" data-id="${esc(id || "")}" data-s="${s ?? ""}" data-e="${e ?? ""}">
    <span class="bar"></span><span class="time">${time}</span>
    <span class="main"><b>${title}${now ? '<span class="nowtag">NOW</span>' : ""}</b>${sub ? `<small>${sub}</small>` : ""}</span>
    ${price != null ? `<span class="price">${price}${priceSub ? `<small>${priceSub}</small>` : ""}</span>` : ""}
    ${locked ? "" : `<span class="chev">${ic("chev", "sm")}</span>`}</button></li>`;
}

if (!customElements.get("energy-planner-card")) customElements.define("energy-planner-card", EnergyPlannerCard);
if (!customElements.get("energy-planner-panel")) customElements.define("energy-planner-panel", EnergyPlannerPanel);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "energy-planner-card"))
  window.customCards.push({ type: "energy-planner-card", name: "Energy Planner", description: "Current price, today's strip and what the battery should be doing.", preview: false });
