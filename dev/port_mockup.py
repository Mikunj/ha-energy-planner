"""One-off: turn the approved mockup into src/editor.js and src/editor.css.

Run once (python3 dev/port_mockup.py <path to concept-layers.html>). After that the generated files
are the source of truth and are edited by hand; this script is kept so the transform is reviewable.
"""
import pathlib
import re
import sys

root = pathlib.Path(__file__).parent.parent
src = pathlib.Path(sys.argv[1]).read_text()


def sub1(s, old, new, count=1):
    assert s.count(old) == count, (old[:70], s.count(old))
    return s.replace(old, new)


# ------------------------------------------------------------------ CSS
css = re.search(r"<style>(.*?)</style>", src, re.S).group(1)
a = css.index("/* ---------- HA theme variables")
b = css.index("/* ---------- semantic accents")
css = css[:a] + css[b:]                                           # drop the stand-in HA theme
css = css.replace(":root {", ":host {", 1)
css = sub1(css, '[data-theme="dark"] {\n  --pp-shadow-1', ':host([data-theme="dark"]) {\n  --pp-shadow-1')
css = css.replace('[data-theme="light"] ', ':host([data-theme="light"]) ').replace('[data-theme="dark"] ', ':host([data-theme="dark"]) ')
css = sub1(css, "html,body { margin:0; }\n", "")
css = re.sub(r"body \{[^}]*\}", (
    ":host { display:block; font-family:var(--paper-font-body1_-_font-family,Roboto,'Noto Sans',system-ui,sans-serif);\n"
    "  color:var(--primary-text-color); -webkit-font-smoothing:antialiased; font-size:14px; line-height:1.4; }"), css, count=1)
css = re.sub(r"@media \(max-width:600px\)\{ \.mockbar[^\n]*\n", "", css)
css = re.sub(r"\.mockbar[^\n]*\n", "", css)
css = re.sub(r"/\* ---------- mockup chrome \(not part of HA\) ---------- \*/\n\.topbar[^\n]*\n\.topbar h1[^\n]*\n", (
    "/* ---------- Home Assistant top bar (panel only) ---------- */\n"
    ".topbar { display:flex; align-items:center; gap:4px; height:56px; padding:0 8px; background:var(--app-header-background-color,var(--primary-color)); color:var(--app-header-text-color,var(--text-primary-color,#fff)); }\n"
    ".topbar h1 { font-size:20px; font-weight:400; margin:0; }\n"), css)
assert "mockbar" not in css and "stand-in" not in css and "data-theme=\"light\"] " not in css
css += """
/* ---------- production additions ---------- */
.bnr .btn { margin-left:auto; flex:none; min-height:36px; padding:0 14px; }
.cardmode .where:first-child { margin-top:2px; }
.dash-head { display:flex; justify-content:space-between; align-items:center; color:var(--secondary-text-color); font-size:13px; padding:4px 4px 10px; }
.dash-head a { color:var(--primary-color); font-weight:500; padding:8px 4px; cursor:pointer; text-decoration:none; }
.cardwrap { padding:12px 16px 16px; display:grid; gap:18px; }
.cardwrap .where { margin-top:0; }
.err { padding:24px; text-align:center; color:var(--secondary-text-color); }
.tpl { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.tpl .lbl { width:100%; }
.tpl .btn { border:1px solid var(--divider-color); min-height:40px; }
.tpl .btn.armed { color:var(--error-color); border-color:var(--error-color); }
"""
(root / "src" / "editor.css").write_text(css)

# ------------------------------------------------------------------ JS
html = src
js = html[html.index("/* ================================================================ helpers */"):html.rindex("</script>")]

# currency-aware helpers
js = sub1(js, 'const fp = (v) => (v <= 0.0005 ? "0c" : cents(v) + "c");', 'const fp = (v) => (v <= 0.0005 ? "0" + CUR.minor : cents(v) + CUR.minor);')
js = sub1(js, 'const money = (v) => "$" + (Math.round(v * 1000) % 10 ? v.toFixed(3) : v.toFixed(2));', 'const money = (v) => CUR.sym + (Math.round(v * 1000) % 10 ? v.toFixed(3) : v.toFixed(2));')
PARSE = """function parsePrice(str) { // "30.8", "30.8c", "$0.308" -> whole currency units
  const s = String(str).trim().toLowerCase().replace(/\\s/g, ""); if (!s) return null;
  const n = parseFloat(s.replace(/[^0-9.\\-]/g, "")); if (isNaN(n) || n < 0) return null;
  if (s.includes("$") || s.includes(CUR.sym.toLowerCase())) return n;
  if (s.endsWith(CUR.minor) || s.endsWith("c") || s.endsWith("p")) return n / 100;
  return n < 1 && s.startsWith("0.") ? n : n / 100; }
"""
js = re.sub(r"function parsePrice\(str\) \{.*?\n  if \(s\.includes\(\"\$\"\)\).*?\}\n", lambda m: PARSE, js, count=1, flags=re.S)
js = sub1(js, 'const pad = (n)', '''// The currency comes from the integration settings: symbol for whole units, small unit for prices (c, p).
const CUR = { code: "AUD", sym: "$", minor: "c" };
function setCurrency(code) {
  code = (code || "AUD").toUpperCase(); let sym = code;
  try { sym = new Intl.NumberFormat(undefined, { style: "currency", currency: code, currencyDisplay: "narrowSymbol" }).formatToParts(0).find((x) => x.type === "currency").value; } catch (e) { /* unknown code: show it as written */ }
  CUR.code = code; CUR.sym = sym; CUR.minor = code === "GBP" ? "p" : "c"; }
const pad = (n)''')
js = js.replace('"c/kWh"', 'CUR.minor + "/kWh"')
js = sub1(js, '"Try something like 31.9 or $0.319"', '`Try something like 31.9 or ${CUR.sym}0.319`')
js = sub1(js, "`= $${v.toFixed(3)} per kWh`", "`= ${CUR.sym}${v.toFixed(3)} per kWh`")
js = sub1(js, '"Feed-in " + cents(r.price) + "c"', '"Feed-in " + cents(r.price) + CUR.minor')
js = js.replace('<span>$</span><input id="amt"', '<span>${CUR.sym}</span><input id="amt"')
assert js.count("${CUR.sym}</span><input id=\"amt\"") == 2

# drop the mock-only plan data and migration (the server migrates old plans)
a = js.index("/* v1 -> v2 migration")
b = js.index("/* ================================================================ engine")
js = js[:a] + js[b:]
js = sub1(js, 'cap_kwh: 5, cap_sensor: "sensor.grid_export_energy" }', 'cap_kwh: null, cap_sensor: null }')

# state + element lookups go through the shadow root
js = sub1(js, 'let plan = zeroHero(), tab = "prices", view = "wd", nowMin = 930, today = "wd", D = null, opener = null;',
          'let plan = blankPlan(), tab = "prices", view = "wd", nowMin = 0, today = "wd", D = null, opener = null;\nlet caps = {}, tz = null, savedJson = "", saveT = null, loaded = false;')
js = sub1(js, 'const app = document.getElementById("app"), scrim = document.getElementById("scrim"), sheet = document.getElementById("sheet");',
          'const app = root.getElementById("app"), scrim = root.getElementById("scrim"), sheet = root.getElementById("sheet");')
js = js.replace("document.getElementById(", "root.getElementById(").replace("document.querySelectorAll(", "root.querySelectorAll(")
js = sub1(js, "document.contains(opener)", "root.contains(opener)")

# render hook: save whatever changed
js = sub1(js, "function render() {\n  const t = tab;", "function _render() {\n  const t = tab;")
js = sub1(js, "function planSummary()", """function render() { _render(); autosave(); }
function autosave() {
  if (cardMode || !loaded) return;
  const s = JSON.stringify(plan); if (s === savedJson) return;
  clearTimeout(saveT);
  saveT = setTimeout(() => { const body = clone(plan), j = JSON.stringify(body);
    api.save(body).then(() => { savedJson = j; }, (e) => toast("Couldn't save: " + ((e && e.message) || "unknown error"))); }, 500); }
function planSummary()""")

# caps: a used-up top-up no longer counts as active
js = sub1(js, 'const bon = plan.extras.filter((x) => x.type === "export_bonus" && xActive(x, nowMin, today));',
          'const bon = plan.extras.filter((x) => x.type === "export_bonus" && xActive(x, nowMin, today) && !(caps[x.id] && caps[x.id].remaining === 0));')
js = sub1(js, '+${fp(x.price)} on exports until ${until}${x.cap_kwh ? `, first ${x.cap_kwh} kWh` : ""}`',
          '+${fp(x.price)} on exports until ${until}${x.cap_kwh ? (caps[x.id] && caps[x.id].remaining != null ? (caps[x.id].remaining > 0 ? `, ${+caps[x.id].remaining.toFixed(1)} kWh left` : ", used up") : `, first ${x.cap_kwh} kWh`) : ""}`')

# sensor picker lists real energy sensors
js = re.sub(r'<select id="csen">.*?</select>', lambda m: '<select id="csen">${sensorOptions(D.cap_sensor)}</select>', js, count=1, flags=re.S)
js = sub1(js, "function openAddExtra() {", '''function sensorOptions(sel) {
  const st = (api.hass() || {}).states || {}, score = (s) => (/export|feed|sold|to_grid|sell/i.test(s.entity_id + " " + (s.attributes.friendly_name || "")) ? 0 : 1);
  const list = Object.values(st).filter((s) => s.entity_id.startsWith("sensor.") && s.attributes && s.attributes.device_class === "energy")
    .sort((x, y) => score(x) - score(y) || String(x.attributes.friendly_name || x.entity_id).localeCompare(String(y.attributes.friendly_name || y.entity_id))).slice(0, 300);
  if (sel && !list.some((s) => s.entity_id === sel)) list.unshift({ entity_id: sel, attributes: {} });
  return `<option value="">Don't count, assume always on</option>` + list.map((s) => `<option value="${esc(s.entity_id)}"${s.entity_id === sel ? " selected" : ""}>${esc(s.attributes.friendly_name || s.entity_id)} (${esc(s.entity_id)})</option>`).join(""); }
function openAddExtra() {''')

# plan name sheet: start again from a template
js = sub1(js, '''<input id="pn" value="${esc(D.name)}" aria-label="Plan name"></div></div>${actions(false)}`, "#pn");''',
          '''<input id="pn" value="${esc(D.name)}" aria-label="Plan name"></div>
    <div class="tpl"><div class="lbl">Or start again from</div><button class="btn" data-tpl="blank">A blank plan</button><button class="btn" data-tpl="zh">GloBird ZeroHero example</button></div></div>${actions(false)}`, "#pn");
  sheet.querySelectorAll("[data-tpl]").forEach((b) => (b.onclick = () => {
    if (!b.classList.contains("armed")) { sheet.querySelectorAll("[data-tpl]").forEach((x) => { x.classList.remove("armed"); x.textContent = x.dataset.tpl === "zh" ? "GloBird ZeroHero example" : "A blank plan"; }); b.classList.add("armed"); b.textContent = "Tap again to replace this plan"; return; }
    const keep = plan.bat; plan = b.dataset.tpl === "zh" ? zeroHero() : blankPlan(); plan.bat = { ...plan.bat, connected: keep.connected, reserve: keep.reserve };
    closeSheet(); render(); toast("Plan replaced"); }));''')

# battery banner: say what the flag means and let people flip it
js = sub1(js, '<b>Battery connected.</b> <small style="display:inline">Home Assistant is following this plan.</small></div></div>`',
          '<b>Battery connected.</b> <small style="display:inline">The Battery plan sensor shows what to do right now.</small></div><button class="btn" data-conn="0">Not connected</button></div>`')
js = sub1(js, "once the battery is added to Home Assistant.</small></div></div>`",
          'once the battery is added to Home Assistant.</small></div><button class="btn" data-conn="1">It is set up</button></div>`')

# remove mock controls, theme toggle, final render
a = js.index("/* mockup controls */")
b = js.index("/* Hide any label that does not fully fit")
js = js[:a] + js[b:]
js = sub1(js, 'document.addEventListener("keydown", (e) => { if (e.key === "Escape" && scrim.classList.contains("open")) closeSheet(); });',
          'var onKey = (e) => { if (e.key === "Escape" && scrim && scrim.classList.contains("open")) closeSheet(); };')
js = sub1(js, 'const watch = () => fitObs.observe(document.body, { childList: true, subtree: true });', 'const watch = () => fitObs.observe(root, { childList: true, subtree: true });')
js = sub1(js, '\nwatch();\naddEventListener("resize", queueFit);\nqueueFit();', '')

# connect flag click: before the generic handler
js = sub1(js, 'app.addEventListener("click", (e) => {\n  const a = e.target.closest("[data-act]")',
          'app.addEventListener("click", (e) => {\n  const cn = e.target.closest("[data-conn]"); if (cn) { plan.bat.connected = cn.dataset.conn === "1"; return render(); }\n  const a = e.target.closest("[data-act]")')

# editor-only wiring is skipped in the card
a = js.index('app.addEventListener("click", (e) => {')
b = js.index("let tt; function toast")
events = js[a:b]
js = js[:a] + "if (!cardMode) {\n" + events + "}\n" + js[b:]

body = js
wrapper = '''/* Generated from the approved mockup (dev/port_mockup.py), then maintained by hand.
   mountEditor(root, api, cardMode) draws the whole plan editor into a shadow root, or, in card mode, just the glance. */
function mountEditor(root, api, cardMode) {
''' + body + '''
/* ================================================================ host API */
function clockNow() {
  try {
    const f = new Intl.DateTimeFormat("en-US", { timeZone: tz || undefined, hour: "numeric", minute: "numeric", hourCycle: "h23", weekday: "short" }).formatToParts(new Date());
    const g = (t) => f.find((p) => p.type === t).value;
    nowMin = (+g("hour") % 24) * 60 + +g("minute"); today = /^(Sat|Sun)/.test(g("weekday")) ? "we" : "wd";
  } catch (e) { const d = new Date(); nowMin = d.getHours() * 60 + d.getMinutes(); today = d.getDay() === 0 || d.getDay() === 6 ? "we" : "wd"; } }
function busy() { const a = root.activeElement; return !!(D || (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))); }
function renderCard(opts) {
  if (!loaded) return;
  clockNow();
  const o = { strip: true, battery: true, ...opts };
  app.innerHTML = `<div class="cardwrap"><div class="dash-head"><span>${esc(plan.name)}</span><a data-edit tabindex="0" role="link">Edit</a></div>${nowCard()}${o.strip ? overview() : ""}${o.battery ? batNow() : ""}</div>`;
  const e = app.querySelector("[data-edit]"); if (e) e.onclick = () => api.open(); }
if (cardMode) app.addEventListener("click", (e) => { if (e.target.closest("[data-open],[data-act]") && !e.target.closest("[data-act^=view]")) api.open(); else if (e.target.closest("[data-act^=view]")) { view = e.target.closest("[data-act]").dataset.act === "view-we" ? "we" : "wd"; opts_last && renderCard(opts_last); } });
let opts_last = null;
window.addEventListener("resize", queueFit);
document.addEventListener("keydown", onKey);
watch();
return {
  setData(r, keepEdits) {
    setCurrency(r.currency); tz = r.time_zone || tz; caps = r.caps || {};
    if (!keepEdits || !loaded) { plan = r.plan; savedJson = JSON.stringify(plan); }
    const first = !loaded; loaded = true; clockNow(); if (first) view = today;
    cardMode ? renderCard(opts_last) : _render(); queueFit(); },
  setCaps(c) { caps = c || {}; },
  tick() { if (!loaded) return; clockNow(); if (cardMode) return renderCard(opts_last); if (!busy()) _render(); queueFit(); },
  card(o) { opts_last = o; renderCard(o); queueFit(); },
  pending() { return !!saveT && JSON.stringify(plan) !== savedJson; },
  destroy() { window.removeEventListener("resize", queueFit); document.removeEventListener("keydown", onKey); fitObs.disconnect(); clearTimeout(saveT); },
};
}
'''
(root / "src" / "editor.js").write_text(wrapper)
print("editor.js", len(wrapper), "bytes; editor.css", len(css), "bytes")
