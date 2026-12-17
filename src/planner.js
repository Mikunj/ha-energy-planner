/* Energy Planner front end: the sidebar panel (full editor) and the dashboard card (glance).
   Built by build.py from src/editor.js (the editor, ported from the approved mockup), src/editor.css and this shell.
   Vanilla web components, no dependencies. */
const CSS = String.raw`__CSS__`;

function openPanel() {
  history.pushState(null, "", "/energy-planner");
  window.dispatchEvent(new CustomEvent("location-changed"));
}

/* Is the Home Assistant theme dark? Two of the editor's text colours differ between light and dark. */
function themeFor(el) {
  try {
    const probe = document.createElement("span");
    probe.style.color = getComputedStyle(el).getPropertyValue("--card-background-color").trim() || "#fff";
    el.shadowRoot.appendChild(probe);
    const m = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number); probe.remove();
    return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2] < 128 ? "dark" : "light";
  } catch (e) { return "light"; }
}

/* ---------------------------------------------------------- panel (full editor) */
class EnergyPlannerPanel extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: "open" }); }
  set hass(h) { const first = !this._hass; this._hass = h; if (first) this._load(); this._menu(); }
  set narrow(v) { this._narrow = v; this._menu(); }
  set panel(v) { this._panel = v; }
  // live: refresh on the minute, every minute
  connectedCallback() { const next = () => { this._t = setTimeout(() => { this._refresh(); next(); }, 60000 - (Date.now() % 60000) + 250); }; clearTimeout(this._t); next();
    if (!this._loc) { this._loc = () => this._fromUrl(); window.addEventListener("location-changed", this._loc); window.addEventListener("popstate", this._loc); }
    this._fromUrl(); }
  _fromUrl() {   // ?plan=<id> from the device page's Visit link: open that plan, then tidy the address
    const want = new URLSearchParams(location.search).get("plan");
    if (!want || location.pathname !== "/energy-planner") return;
    history.replaceState(history.state, "", location.pathname);
    if (this._ed) this._ed.openPlan(want); else this._want = want; }
  disconnectedCallback() { clearTimeout(this._t); if (this._loc) { window.removeEventListener("location-changed", this._loc); window.removeEventListener("popstate", this._loc); this._loc = null; } if (this._ed) { this._ed.destroy(); this._ed = null; } }
  _menu() { const m = this.shadowRoot.querySelector("ha-menu-button"); if (m) { m.hass = this._hass; m.narrow = this._narrow; } }
  async _load() {
    let r;
    const want = this._want || new URLSearchParams(location.search).get("plan"); this._want = null;   // the device page's "Visit" link names a plan
    try { r = await this._hass.callWS({ type: "energy_planner/get", ...(want ? { plan_id: want } : {}) }).catch(() => this._hass.callWS({ type: "energy_planner/get" })); }
    catch (e) { this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="topbar"><ha-menu-button></ha-menu-button><h1>Energy Planner</h1></div><div class="err">Energy Planner isn't set up. Add the integration in Settings → Devices &amp; services.</div>`; this._menu(); return; }
    this.shadowRoot.innerHTML = `<style>${CSS}</style>
      <div class="topbar"><ha-menu-button></ha-menu-button><div class="tbx" id="tbx"></div></div>
      <div class="wrap"><div class="ha-card" id="app"></div></div>
      <div class="scrim" id="scrim"><div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="shTitle"></div></div>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>`;
    this._menu();
    this.setAttribute("data-theme", themeFor(this));
    this._ed = mountEditor(this.shadowRoot, {
      hass: () => this._hass,
      save: (plan, plan_id, id_prefix) => this._hass.callWS({ type: "energy_planner/save", plan, plan_id, ...(id_prefix ? { id_prefix } : {}) }),
      op: (type, data) => this._hass.callWS({ type: "energy_planner/" + type, ...data }),
      open: () => {},
    }, false);
    this._ed.setData(r, false);
  }
  async _refresh() {
    if (!this._ed || !this._hass) return;
    this.setAttribute("data-theme", themeFor(this));
    this._ed.tick();
    try { const r = await this._hass.callWS({ type: "energy_planner/get", plan_id: this._ed.cur() }); this._ed.setCaps(r.caps, r); } catch (e) { /* offline: try again next time */ }
  }
}

/* ---------------------------------------------------------- dashboard card (glance) */
class EnergyPlannerCard extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: "open" }); }
  static getStubConfig() { return { show_strip: true, show_battery: true }; }
  static getConfigForm() {
    return {
      schema: [{ name: "device", selector: { device: { integration: "energy_planner" } } }, { name: "show_strip", selector: { boolean: {} } }, { name: "show_battery", selector: { boolean: {} } }],
      computeLabel: (s) => ({ device: "Plan (leave empty for the first one)", show_strip: "Show today's price strip", show_battery: "Show battery line" }[s.name]),
    };
  }
  setConfig(config) { this._config = { show_strip: true, show_battery: true, ...config }; if (this._hass) this._load(); else if (this._ed) this._ed.card(this._config); }
  getCardSize() { return 5; }
  set hass(h) { const first = !this._hass; this._hass = h; if (first) this._load(); }
  connectedCallback() { const next = () => { this._t = setTimeout(() => { if (this._ed) this._ed.tick(); this._load(); next(); }, 60000 - (Date.now() % 60000) + 250); }; clearTimeout(this._t); next(); }
  disconnectedCallback() { clearTimeout(this._t); if (this._ed) { this._ed.destroy(); this._ed = null; } }
  async _load() {
    if (!this._hass) return;
    let r;
    try { r = await this._hass.callWS({ type: "energy_planner/get", device_id: (this._config || {}).device }); }
    catch (e) { if (!this._ed) this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card><div class="err">Energy Planner isn't set up yet.</div></ha-card>`; return; }
    if (!this._ed) {
      this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card><div id="app" class="cardmode"></div></ha-card>`;
      this.setAttribute("data-theme", themeFor(this));
      this._ed = mountEditor(this.shadowRoot, { hass: () => this._hass, save: async () => {}, open: openPanel }, true);
    }
    this._ed.setData(r, false);
    this._ed.card(this._config || { show_strip: true, show_battery: true });
  }
}

if (!customElements.get("energy-planner-card")) customElements.define("energy-planner-card", EnergyPlannerCard);
if (!customElements.get("energy-planner-panel")) customElements.define("energy-planner-panel", EnergyPlannerPanel);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "energy-planner-card"))
  window.customCards.push({ type: "energy-planner-card", name: "Energy Planner", description: "Right now, your day at a glance and what the battery should be doing.", preview: false });
