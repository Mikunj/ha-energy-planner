/* Energy Planner front end: the sidebar panel (full editor) and the dashboard card (glance).
   Built by build.py from src/editor.js (the editor, ported from the approved mockup), src/editor.css and this shell.
   Vanilla web components, no dependencies. */
const CSS = String.raw`
/* ---------- semantic accents, all derived from HA variables (same as src/panel.css) ---------- */
:host {
  --t-free: var(--success-color);
  --t-cheap: color-mix(in srgb, var(--success-color) 55%, var(--info-color));
  --t-std: color-mix(in srgb, var(--secondary-text-color) 45%, var(--card-background-color));
  --t-peak: var(--warning-color);
  --s-earn: var(--info-color);
  --s-none: color-mix(in srgb, var(--secondary-text-color) 30%, var(--card-background-color));
  --x-bonus: var(--accent-color);
  --b-charge: var(--info-color);
  --b-use: var(--purple-color);
  --b-export: var(--success-color);
  --tint: 14%;
  /* polish tokens: surfaces, hairlines, radii, depth (derived, theme-safe) */
  --pp-surface: color-mix(in srgb, var(--primary-text-color) 3.5%, var(--card-background-color));
  --pp-surface-2: color-mix(in srgb, var(--primary-text-color) 7%, var(--card-background-color));
  --pp-hair: color-mix(in srgb, var(--primary-text-color) 10%, transparent);
  --pp-hair-strong: color-mix(in srgb, var(--primary-text-color) 18%, transparent);
  --pp-r-lg: 18px; --pp-r-md: 14px; --pp-r-sm: 10px;
  --pp-shadow-1: 0 1px 2px rgba(0,0,0,.05), 0 1px 1px rgba(0,0,0,.03);
  --pp-shadow-2: 0 1px 2px rgba(0,0,0,.06), 0 4px 14px rgba(0,0,0,.06);
  --pp-ease: cubic-bezier(.2,.8,.2,1);
}
:host([data-theme="dark"]) {
  --pp-shadow-1: 0 1px 2px rgba(0,0,0,.4);
  --pp-shadow-2: 0 1px 2px rgba(0,0,0,.4), 0 6px 18px rgba(0,0,0,.35);
}
* { box-sizing:border-box; }
:host { display:block; font-family:var(--paper-font-body1_-_font-family,Roboto,'Noto Sans',system-ui,sans-serif);
  color:var(--primary-text-color); -webkit-font-smoothing:antialiased; font-size:14px; line-height:1.4; }
button { font:inherit; color:inherit; -webkit-tap-highlight-color:transparent; }
:focus-visible { outline:2px solid var(--primary-color); outline-offset:2px; }
svg.i { width:24px; height:24px; fill:currentColor; flex:none; }
svg.i.sm { width:18px; height:18px; }
.sr { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
.num, .nowline .val, .row .val, .ticks, .seg .lb, .xchip, .nowtag span, .fact { font-variant-numeric:tabular-nums; }

/* ---------- panel header (matches HA's own panel toolbar) ---------- */
.topbar { position:sticky; top:0; z-index:5; display:flex; align-items:center; gap:4px; height:var(--header-height,56px); padding:0 12px 0 4px;
  background:var(--app-header-background-color,var(--primary-background-color)); color:var(--app-header-text-color,var(--primary-text-color));
  border-bottom:var(--app-header-border-bottom,1px solid var(--divider-color)); box-sizing:border-box; }
.topbar ha-menu-button { flex:none; --mdc-icon-button-size:48px; }
.topbar h1 { font-size:20px; font-weight:400; line-height:1.2; margin:0 0 0 4px; letter-spacing:0; }

/* ---------- panel ---------- */
.wrap { max-width:1040px; margin:0 auto; padding:8px 8px 80px; }
.ha-card { background:var(--card-background-color); border-radius:var(--ha-card-border-radius);
  border:var(--ha-card-border-width) solid var(--ha-card-border-color); box-shadow:var(--pp-shadow-1); }
.panel-top { padding:18px 12px 10px 20px; display:flex; align-items:center; gap:8px; }
.panel-top .name { font-size:22px; font-weight:400; letter-spacing:-.01em; flex:1; min-width:0; line-height:1.25; }
.panel-top .name small { display:block; font-size:13px; color:var(--secondary-text-color); letter-spacing:0; margin-top:2px; }
.icon-btn { width:44px; height:44px; border-radius:50%; border:0; background:none; display:grid; place-items:center; cursor:pointer; color:var(--secondary-text-color); flex:none; }
.icon-btn:hover { background:var(--pp-surface-2); color:var(--primary-text-color); }
.tabs { display:flex; border-bottom:1px solid var(--divider-color); padding:0 8px; }
.tabs button { flex:1; border:0; background:none; min-height:48px; cursor:pointer; color:var(--secondary-text-color); font-weight:500; letter-spacing:.01em; position:relative; }
.tabs button:hover { color:var(--primary-text-color); }
.tabs button[aria-selected=true] { color:var(--primary-color); }
.tabs button[aria-selected=true]::after { content:""; position:absolute; left:20%; right:20%; bottom:-1px; height:3px; border-radius:3px 3px 0 0; background:var(--primary-color); }
.pane { padding:20px 16px 16px; }
.cols { display:grid; gap:28px; }
@media (min-width:900px) {
  .pane { padding:24px; }
  .cols { grid-template-columns:minmax(0,380px) minmax(0,1fr); align-items:start; gap:36px; }
  .col-left { position:sticky; top:64px; }
}
.where { font-size:11.5px; font-weight:500; text-transform:uppercase; letter-spacing:.08em; color:var(--secondary-text-color); margin:0 4px 10px; display:flex; justify-content:space-between; align-items:center; }

/* right-now card (hero) */
.nowc { border-radius:var(--pp-r-lg); padding:4px 16px; border:1px solid var(--pp-hair);
  background:linear-gradient(180deg, color-mix(in srgb, var(--primary-color) 7%, var(--card-background-color)), var(--pp-surface));
  box-shadow:var(--pp-shadow-2); }
.nowline { display:flex; align-items:center; gap:14px; min-height:64px; padding:10px 0; }
.nowline + .nowline { border-top:1px solid var(--pp-hair); }
.nowline .dot { width:40px; height:40px; border-radius:12px; display:grid; place-items:center; flex:none;
  background:color-mix(in srgb, var(--c) 16%, transparent); color:var(--c); }
.nowline .txt { flex:1; min-width:0; line-height:1.3; }
.nowline .txt b { font-weight:500; }
.nowline .txt small { display:block; color:var(--secondary-text-color); font-size:12.5px; margin-top:3px; }
.nowline .val { font-size:28px; font-weight:500; letter-spacing:-.02em; line-height:1.05; white-space:nowrap; text-align:right; }
.nowline .val small { display:block; font-size:11px; font-weight:400; letter-spacing:0; color:var(--secondary-text-color); margin-top:3px; }
.nowline:last-child .txt small { line-height:1.35; }
@media (max-width:360px) {
  .nowc { padding:2px 12px; } .nowline { gap:10px; } .nowline .dot { width:34px; height:34px; border-radius:10px; }
  .nowline .val { font-size:24px; } .pane { padding:16px 12px 12px; }
}
.pill { font-size:11px; font-weight:500; padding:3px 9px; border-radius:999px; white-space:nowrap; vertical-align:1px; letter-spacing:.01em;
  background:color-mix(in srgb, var(--c, var(--secondary-text-color)) 16%, transparent); color:var(--c, var(--secondary-text-color)); }
:host([data-theme="light"]) .pill[style*="--x-bonus"] { color:color-mix(in srgb, var(--x-bonus) 70%, #000); }

/* ---------- Your day: one card, plain-words facts on top, stacked lanes (name above each strip), shared 24h axis ---------- */
.ov { margin-top:28px; }
.dayc { border-radius:var(--pp-r-lg); border:1px solid var(--pp-hair); background:var(--card-background-color); box-shadow:var(--pp-shadow-2); overflow:hidden; }
.dayc > .daytoggle { margin:12px 12px 0; }
.facts { display:grid; grid-template-columns:repeat(var(--n), minmax(0,1fr)); border-bottom:1px solid var(--pp-hair);
  background:linear-gradient(180deg, color-mix(in srgb, var(--primary-color) 5%, var(--card-background-color)), var(--pp-surface)); }
.fact { padding:12px 8px 12px 14px; min-width:0; }
.fact + .fact { border-left:1px solid var(--pp-hair); }
.fact .k { display:flex; align-items:center; gap:6px; font-size:11px; font-weight:500; color:var(--secondary-text-color); letter-spacing:.02em; white-space:nowrap; }
.fact .k::before { content:""; width:8px; height:8px; border-radius:3px; background:var(--c); flex:none; box-shadow:inset 0 0 0 1px rgba(0,0,0,.06); }
.fact .v { display:block; font-size:19px; font-weight:500; letter-spacing:-.02em; line-height:1.15; margin-top:5px; }
.fact .w { display:block; font-size:11.5px; color:var(--secondary-text-color); margin-top:2px; line-height:1.3; }
@media (max-width:360px) { .fact { padding:10px 6px 10px 10px; } .fact .v { font-size:17px; } .fact .w { font-size:11px; } }

.daywrap { position:relative; }
.dayscroll { --fl:0px; --fr:0px; --el:1; --er:1; overflow-x:auto; overflow-y:hidden; overscroll-behavior-x:contain; scroll-snap-type:x proximity;
  scrollbar-width:thin; scrollbar-color:var(--pp-hair-strong) transparent;
  -webkit-mask-image:linear-gradient(to right, rgba(0,0,0,var(--el)), #000 var(--fl), #000 calc(100% - var(--fr)), rgba(0,0,0,var(--er)));
          mask-image:linear-gradient(to right, rgba(0,0,0,var(--el)), #000 var(--fl), #000 calc(100% - var(--fr)), rgba(0,0,0,var(--er))); }
.dayscroll.dragging, .dayscroll.dragging * { cursor:grabbing !important; user-select:none; }
.dayscroll.fade-l { --fl:16px; --el:.45; } .dayscroll.fade-r { --fr:16px; --er:.45; }
.dayscroll:focus-visible { outline-offset:-2px; border-radius:var(--pp-r-lg); }
.daytrack { width:max(100%, 676px); padding:12px 14px 6px; }   /* 648px of day on phones = 27px per hour, so labels fit */
.dayarea { position:relative; }
.snap { position:absolute; top:0; width:1px; height:1px; scroll-snap-align:start; scroll-margin-left:14px; pointer-events:none; }
.grid { position:absolute; left:0; right:0; top:28px; bottom:26px; pointer-events:none;
  background:repeating-linear-gradient(to right, var(--pp-hair-strong) 0 1px, transparent 1px 25%),
             repeating-linear-gradient(to right, var(--pp-hair) 0 1px, transparent 1px 12.5%); }
.lane { position:relative; }
.lane + .lane { margin-top:4px; }
.lh { height:26px; display:flex; align-items:center; }
.strip { position:relative; height:42px; border-radius:var(--pp-r-sm); overflow:hidden; display:flex; background:var(--pp-surface-2); box-shadow:inset 0 0 0 1px var(--pp-hair); }
.strip .seg { height:100%; background:var(--c); border:0; padding:0; cursor:pointer; position:relative; min-width:0;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.16), inset 0 -1px 0 rgba(0,0,0,.06); }
.strip .seg + .seg { box-shadow:inset 2px 0 0 var(--card-background-color), inset 0 1px 0 rgba(255,255,255,.16), inset 0 -1px 0 rgba(0,0,0,.06); }
.seg .lb { position:absolute; inset:0; z-index:4; display:flex; flex-direction:column; align-items:center; justify-content:center; line-height:1.15; overflow:hidden; white-space:nowrap;
  color:color-mix(in srgb, var(--c) 18%, #000); }
.seg .lb b { font-size:12.5px; font-weight:600; letter-spacing:.01em; }
.seg .lb small { font-size:10px; font-weight:500; opacity:.72; margin-top:1px; letter-spacing:.01em; }
.seg .lb.noname small { display:none; }
.seg.was .lb, .xchip.was { opacity:.5; }   /* already over today */
.strip .seg.light .lb { color:var(--primary-text-color); }
.strip .seg.light .lb b { font-weight:500; }
.strip .seg.dim { opacity:.25; }
.nofit { visibility:hidden !important; }
.strip .seg:hover { filter:brightness(1.06) saturate(1.05); }
.strip .seg:focus-visible { outline:2px solid var(--primary-text-color); outline-offset:-2px; z-index:6; }
.past { position:absolute; left:0; top:0; bottom:0; z-index:2; pointer-events:none;
  background:color-mix(in srgb, var(--card-background-color) 45%, transparent); }
.preview .strip { height:28px; }

/* extras: bonus windows as labelled chips */
.xrows { display:grid; gap:4px; }
.xtrack { position:relative; height:32px; border-radius:var(--pp-r-sm); overflow:hidden; background:color-mix(in srgb, var(--card-background-color) 60%, transparent); box-shadow:inset 0 0 0 1px var(--pp-hair); }
.xchip { position:absolute; z-index:4; top:3px; bottom:3px; display:flex; align-items:center; gap:3px; padding:0 5px; border-radius:7px; cursor:pointer; overflow:hidden; white-space:nowrap; min-width:0;
  border:1px solid color-mix(in srgb, var(--x-bonus) 50%, transparent); background:color-mix(in srgb, var(--x-bonus) 18%, var(--card-background-color));
  color:color-mix(in srgb, var(--x-bonus) 62%, #000); font-size:11px; font-weight:600; letter-spacing:.01em; }
:host([data-theme="dark"]) .xchip { color:color-mix(in srgb, var(--x-bonus) 75%, #fff); }
.xchip svg { width:14px; height:14px; flex:none; fill:var(--x-bonus); }
.xchip .xt { min-width:0; overflow:hidden; }
.xchip .xt.nofit { display:none; }
.xchip.noicon svg { display:none; }
.xchip.noicon { justify-content:center; padding:0 2px; }
.xchip:has(.xt.nofit) { justify-content:center; padding:0; }
.xchip:hover { background:color-mix(in srgb, var(--x-bonus) 28%, var(--card-background-color)); }
.xchip:focus-visible { outline:2px solid var(--primary-text-color); outline-offset:-2px; z-index:6; }

/* now: pill + one line through every lane */
.nowtag { position:relative; height:28px; z-index:4; }
.nowtag span { position:absolute; left:calc(var(--f) * 100%); top:0; transform:translateX(calc(var(--sh) * -1%)); font-size:11px; font-weight:600; line-height:22px; padding:0 10px; border-radius:999px; white-space:nowrap;
  background:var(--primary-text-color); color:var(--card-background-color); box-shadow:var(--pp-shadow-2); letter-spacing:.01em; }
.nowtag span i { font-style:normal; font-weight:500; opacity:.7; }
.nowln { position:absolute; top:18px; bottom:24px; width:2px; margin-left:-1px; background:var(--primary-text-color); border-radius:2px; z-index:3; pointer-events:none;
  box-shadow:0 0 0 1.5px color-mix(in srgb, var(--card-background-color) 70%, transparent); }
.nowln::after { content:""; position:absolute; bottom:-3px; left:50%; width:8px; height:8px; margin-left:-4px; border-radius:50%; background:var(--primary-text-color); box-shadow:0 0 0 2px var(--card-background-color); }

/* time axis */
.ticks { position:relative; height:26px; font-size:10.5px; color:var(--disabled-text-color); }
.ticks span { position:absolute; top:8px; transform:translateX(-50%); white-space:nowrap; line-height:14px; display:flex; align-items:center; gap:3px; }
.ticks span.mj { color:var(--secondary-text-color); font-weight:500; }
.ticks span.l0 { transform:none; } .ticks span.l1 { transform:translateX(-100%); }
.ticks svg { width:11px; height:11px; fill:currentColor; opacity:.8; }

/* lane names sit above each strip in a layer that does not scroll, so they never cover a segment label */
.laneover { position:absolute; left:14px; right:0; top:0; padding-top:12px; pointer-events:none; z-index:5; }
.laneover .nowsp { height:28px; position:relative; margin-right:14px; }
.seg .lb.off { opacity:0; }
.jump { position:absolute; top:0; height:22px; padding:0 10px; border-radius:999px; border:0; cursor:pointer; pointer-events:auto; font-size:11px; font-weight:600; white-space:nowrap;
  background:var(--primary-text-color); color:var(--card-background-color); box-shadow:var(--pp-shadow-2); display:flex; align-items:center; gap:4px; }
.jump::before { content:""; position:absolute; inset:-11px -4px; }          /* 44px tall tap area */
.jump[data-side=l] { left:0; } .jump[data-side=r] { right:0; }
.jump[data-side=l]::after, .jump[data-side=r]::after { content:""; order:-1; width:0; height:0; border-top:4px solid transparent; border-bottom:4px solid transparent; border-right:5px solid currentColor; }
.jump[data-side=r]::after { order:1; border-right:0; border-left:5px solid currentColor; }
.jump[hidden] { display:none; }
.laneover .lh span { display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:500; color:var(--secondary-text-color); letter-spacing:.01em;
  background:var(--card-background-color); padding:1px 8px 1px 6px; margin-left:-6px; border-radius:999px; box-shadow:4px 0 6px var(--card-background-color); }
.laneover .lh svg { width:15px; height:15px; fill:var(--c); }
.laneover .lh small { font-size:11px; font-weight:400; color:var(--disabled-text-color); }
.laneover .sp { height:42px; }
.dayfoot { display:flex; align-items:center; gap:6px; padding:0 14px 12px; font-size:11.5px; color:var(--secondary-text-color); }

.daytoggle { display:flex; background:var(--pp-surface-2); border-radius:999px; padding:3px; margin:0 0 14px; }
.daytoggle button { flex:1; border:0; background:none; border-radius:999px; min-height:40px; cursor:pointer; color:var(--secondary-text-color); font-weight:500; }
.daytoggle button[aria-pressed=true] { background:var(--card-background-color); color:var(--primary-text-color); box-shadow:var(--pp-shadow-2); }

/* lane sections */
.sec + .sec { margin-top:32px; }
.sec-head { display:flex; align-items:center; gap:12px; margin:0 2px 12px; }
.sec-head .ic { width:40px; height:40px; border-radius:12px; display:grid; place-items:center; flex:none; background:color-mix(in srgb, var(--c) 15%, transparent); color:var(--c); }
.sec-head h3 { margin:0; font-size:16px; font-weight:500; letter-spacing:.005em; line-height:1.3; }
.sec-head small { display:block; color:var(--secondary-text-color); font-size:12.5px; margin-top:1px; }
.rates { list-style:none; margin:0; padding:0; display:grid; gap:8px; }
.row { width:100%; display:flex; align-items:center; gap:12px; text-align:left; cursor:pointer; min-height:64px; padding:10px 6px 10px 12px;
  border:1px solid var(--pp-hair); border-radius:var(--pp-r-md); overflow:hidden; box-shadow:var(--pp-shadow-1);
  background:linear-gradient(90deg, color-mix(in srgb, var(--c) 9%, var(--card-background-color)), var(--card-background-color) 70%); }
.row:hover { border-color:color-mix(in srgb, var(--c) 40%, var(--pp-hair)); background:linear-gradient(90deg, color-mix(in srgb, var(--c) 14%, var(--card-background-color)), color-mix(in srgb, var(--c) 3%, var(--card-background-color)) 70%); }
.row .bar { align-self:stretch; width:4px; margin:2px 0; background:var(--c); border-radius:4px; flex:none; }
.row .main { flex:1; min-width:0; }
.row .main b { font-weight:500; font-size:15px; display:block; line-height:1.3; }
.row .main small { color:var(--secondary-text-color); font-size:12.5px; display:block; margin-top:3px; line-height:1.35; }
.row .val { font-size:22px; font-weight:500; letter-spacing:-.015em; line-height:1.1; text-align:right; white-space:nowrap; }
.row .val small { display:block; font-size:11px; font-weight:400; letter-spacing:0; color:var(--secondary-text-color); margin-top:2px; }
.row .val small:empty { display:none; }
.row .chev { color:var(--disabled-text-color); display:flex; }
.row:hover .chev { color:var(--secondary-text-color); }
.row.base .main b::after { content:"all other times"; font-size:10.5px; font-weight:500; margin-left:8px; padding:2px 8px; border-radius:999px;
  background:var(--pp-surface-2); color:var(--secondary-text-color); vertical-align:1px; letter-spacing:.01em; white-space:nowrap; display:inline-block; }
.row.x .ico { color:var(--c); display:grid; place-items:center; width:36px; height:36px; border-radius:10px; flex:none;
  background:color-mix(in srgb, var(--c) 15%, transparent); }
.add { margin-top:10px; width:100%; min-height:48px; border:1.5px dashed color-mix(in srgb, var(--primary-color) 35%, var(--divider-color)); border-radius:var(--pp-r-md);
  background:none; cursor:pointer; color:var(--primary-color); font-weight:500; display:flex; align-items:center; justify-content:center; gap:6px; }
.add:hover { background:color-mix(in srgb, var(--primary-color) 7%, transparent); border-style:solid; }
.quick { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; align-items:center; }
.quick span { color:var(--secondary-text-color); font-size:12.5px; margin-right:2px; }
.chipbtn { min-height:44px; padding:0 16px; border-radius:22px; border:1px solid var(--pp-hair-strong); background:var(--card-background-color); cursor:pointer; color:var(--primary-text-color); font-weight:500; }
.chipbtn:hover { background:var(--pp-surface-2); }
.hint { background:color-mix(in srgb, var(--info-color) 9%, var(--card-background-color)); border:1px solid color-mix(in srgb, var(--info-color) 22%, transparent);
  border-radius:var(--pp-r-md); padding:14px 16px; line-height:1.5; margin-bottom:20px; }
.hint b { font-weight:500; }

/* ---------- sheet ---------- */
.scrim { position:fixed; inset:0; background:var(--mdc-dialog-scrim-color); display:none; z-index:20; align-items:center; justify-content:center; }
.scrim.open { display:flex; }
.sheet { background:var(--card-background-color); color:var(--primary-text-color); width:min(480px, calc(100vw - 32px)); max-height:90vh; overflow:auto; border-radius:28px;
  box-shadow:0 2px 6px rgba(0,0,0,.12), 0 24px 60px rgba(0,0,0,.3); overscroll-behavior:contain; }
@media (max-width:600px) {
  .scrim { align-items:flex-end; }
  .sheet { width:100vw; border-radius:28px 28px 0 0; max-height:92vh; }
  .sheet::before { content:""; display:block; width:36px; height:4px; border-radius:2px; background:var(--pp-hair-strong); margin:10px auto 0; }
}
@keyframes up { from { transform:translateY(48px); opacity:.3 } to { transform:none; opacity:1 } }
@keyframes pop { from { transform:translateY(12px) scale(.98); opacity:0 } to { transform:none; opacity:1 } }
@keyframes fade { from { opacity:0 } to { opacity:1 } }
.sh-head { padding:20px 20px 4px; display:flex; align-items:center; gap:12px; }
.sh-head .sw-c { width:12px; height:12px; border-radius:50%; background:var(--c); flex:none; box-shadow:0 0 0 4px color-mix(in srgb, var(--c) 22%, transparent); margin-left:4px; }
.sh-head input.title { flex:1; min-width:0; font:inherit; font-size:22px; letter-spacing:-.01em; border:0; border-bottom:1px solid var(--pp-hair-strong); background:none; color:var(--primary-text-color); padding:6px 0; border-radius:0; }
.sh-head input.title:focus { outline:none; border-bottom-color:var(--primary-color); box-shadow:0 1px 0 var(--primary-color); }
.sh-head input.title::placeholder { color:var(--disabled-text-color); }
.sh-head h2 { font-size:22px; font-weight:400; letter-spacing:-.01em; margin:6px 0; flex:1; }
.sh-kicker { padding:0 20px; font-size:11.5px; font-weight:500; text-transform:uppercase; letter-spacing:.08em; color:var(--secondary-text-color); margin-top:18px; }
.sh-body { padding:12px 20px 8px; display:grid; grid-template-columns:minmax(0,1fr); gap:18px; }
.lbl { font-size:12.5px; font-weight:500; color:var(--secondary-text-color); margin-bottom:6px; }
.minput { border:1px solid var(--pp-hair-strong); border-radius:var(--pp-r-md); display:flex; align-items:center; gap:8px; padding:0 14px; height:52px; background:var(--pp-surface); }
.minput:hover { border-color:color-mix(in srgb, var(--primary-text-color) 30%, transparent); }
.minput:focus-within { border-color:var(--primary-color); box-shadow:0 0 0 1px var(--primary-color), 0 0 0 5px color-mix(in srgb, var(--primary-color) 14%, transparent); background:var(--card-background-color); }
.minput input, .minput select { flex:1; min-width:0; width:0; border:0; background:none; color:var(--primary-text-color); font:inherit; font-size:18px; height:100%; padding:0; }
.minput select { font-size:15px; }
.minput select option { background:var(--card-background-color); color:var(--primary-text-color); }
.minput input:focus, .minput select:focus { outline:none; }
.minput span { color:var(--secondary-text-color); font-size:13px; white-space:nowrap; }
.minput:has(> #pr) { height:64px; }
.minput #pr { font-size:28px; font-weight:500; letter-spacing:-.02em; font-variant-numeric:tabular-nums; }
.minput:has(> #pr) span { font-size:15px; }
.echo { font-size:12px; color:var(--secondary-text-color); margin:6px 2px 0; min-height:16px; font-variant-numeric:tabular-nums; }
.echo.bad { color:var(--error-color); }
.two { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.two > * { min-width:0; }
.times { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.times > * { min-width:0; }
.tstep { display:flex; align-items:center; border:1px solid var(--pp-hair-strong); border-radius:var(--pp-r-md); overflow:hidden; background:var(--card-background-color); }
.tstep:focus-within { border-color:var(--primary-color); }
.tstep button { width:44px; height:48px; border:0; background:none; cursor:pointer; font-size:22px; line-height:1; color:var(--primary-color); flex:none; }
.tstep button:hover { background:color-mix(in srgb, var(--primary-color) 10%, transparent); }
.tstep button:focus-visible { outline-offset:-3px; }
.tstep input { flex:1; min-width:0; width:100%; border:0; background:none; color:var(--primary-text-color); font:inherit; font-size:16px; font-weight:500; text-align:center; height:48px; padding:0; font-variant-numeric:tabular-nums; color-scheme:light dark; }
.tstep input:focus { outline:none; }
.tstep input::-webkit-calendar-picker-indicator { display:none; }
@media (max-width:420px) { .times { grid-template-columns:1fr; gap:8px; } .sh-body { padding:12px 16px 8px; } .sh-head { padding:18px 16px 4px; } .sh-kicker { padding:0 16px; } }
.tlist { display:grid; gap:8px; }
.trow { border:1px solid var(--pp-hair-strong); border-radius:var(--pp-r-md); overflow:hidden; background:var(--card-background-color); }
.trow.open { border-color:color-mix(in srgb, var(--c) 55%, var(--divider-color)); box-shadow:0 0 0 3px color-mix(in srgb, var(--c) 12%, transparent); }
.trow .tl { display:flex; align-items:center; }
.trow .tchip { flex:1; min-height:52px; border:0; background:none; text-align:left; padding:0 4px 0 14px; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:16px; font-weight:500; font-variant-numeric:tabular-nums; }
.trow .tchip small { color:var(--secondary-text-color); font-size:12.5px; font-weight:400; }
.trow .tchip .pen { margin-left:auto; color:var(--disabled-text-color); display:flex; }
.trow .tchip:hover .pen { color:var(--secondary-text-color); }
.trow .tchip:focus-visible { outline-offset:-3px; }
.tedit { padding:6px 12px 12px; display:grid; gap:10px; background:color-mix(in srgb, var(--c) 6%, transparent); border-top:1px solid var(--pp-hair); }
.wrapnote { font-size:12.5px; color:var(--secondary-text-color); padding:0 2px; }
.wrapnote b { color:var(--primary-text-color); font-weight:500; }
.dayseg { display:flex; background:var(--pp-surface-2); border-radius:999px; padding:3px; gap:2px; }
.dayseg button { flex:1; min-height:42px; border:0; border-radius:999px; background:none; cursor:pointer; color:var(--secondary-text-color); font-weight:500; }
.dayseg button[aria-pressed=true] { background:var(--card-background-color); color:var(--primary-color); box-shadow:var(--pp-shadow-2); }
.linkbtn { border:0; background:none; color:var(--primary-color); cursor:pointer; padding:10px 4px; min-height:44px; font-weight:500; text-align:left; border-radius:8px; }
.linkbtn:hover { text-decoration:underline; text-underline-offset:3px; }
.sentence { background:var(--pp-surface); border:1px solid var(--pp-hair); border-radius:var(--pp-r-md); padding:12px 14px; line-height:1.55; }
.sentence b { font-weight:500; }
.sentence .warn { color:var(--warning-color); display:flex; gap:6px; margin-top:8px; font-size:13px; font-weight:500; }
.sentence .warn::before { content:"!"; flex:none; width:18px; height:18px; border-radius:50%; display:grid; place-items:center; font-size:11.5px; font-weight:700; line-height:1;
  background:color-mix(in srgb, var(--warning-color) 20%, transparent); margin-top:0; }
:host([data-theme="light"]) .sentence .warn { color:#a35f00; }
.preview .lbl { display:flex; justify-content:space-between; }
details.more { border-top:1px solid var(--pp-hair); }
details.more summary { cursor:pointer; color:var(--primary-color); font-weight:500; min-height:48px; display:flex; align-items:center; list-style:none; gap:8px; border-radius:8px; }
details.more summary::-webkit-details-marker { display:none; }
details.more summary::before { content:"+"; width:22px; height:22px; border-radius:50%; display:grid; place-items:center; font-size:16px; line-height:1; flex:none;
  background:color-mix(in srgb, var(--primary-color) 12%, transparent); }
details.more[open] summary::before { content:"\2212"; }
details.more > div { display:grid; gap:10px; padding-bottom:4px; }
.toggle-row { display:flex; align-items:center; justify-content:space-between; min-height:56px; gap:12px; padding:4px 0; }
.toggle-row .txt { flex:1; }
.toggle-row .txt small { display:block; color:var(--secondary-text-color); font-size:12.5px; margin-top:2px; }
.sw { position:relative; width:36px; height:20px; flex:none; cursor:pointer; padding:12px 0; box-sizing:content-box; }
.sw input { position:absolute; opacity:0; inset:0; margin:0; cursor:pointer; }
.sw .tr { position:absolute; top:12px; left:0; right:0; height:14px; margin-top:3px; border-radius:7px; background:var(--disabled-text-color); }
.sw .th { position:absolute; top:12px; left:0; width:20px; height:20px; border-radius:50%; background:#fafafa; box-shadow:0 1px 3px rgba(0,0,0,.4); }
.sw input:checked ~ .tr { background:color-mix(in srgb, var(--primary-color) 50%, transparent); }
.sw input:checked ~ .th { left:16px; background:var(--primary-color); }
.sw input:focus-visible ~ .th { outline:2px solid var(--primary-color); outline-offset:2px; }
.choices { display:grid; gap:8px; }
.choice { display:flex; gap:14px; align-items:center; text-align:left; min-height:68px; padding:12px 14px; border:1px solid var(--pp-hair-strong); border-radius:var(--pp-r-md); background:var(--card-background-color); cursor:pointer; }
.choice:hover { background:var(--pp-surface); border-color:color-mix(in srgb, var(--c) 45%, var(--pp-hair-strong)); }
.choice .ic { color:var(--c); display:grid; place-items:center; width:40px; height:40px; border-radius:12px; flex:none; background:color-mix(in srgb, var(--c) 15%, transparent); }
.choice b { font-weight:500; }
.choice small { display:block; color:var(--secondary-text-color); font-size:12.5px; margin-top:2px; line-height:1.35; }
.sh-actions { display:flex; gap:8px; padding:14px 16px 16px 20px; align-items:center; position:sticky; bottom:0; margin-top:8px;
  background:color-mix(in srgb, var(--card-background-color) 92%, transparent); -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); border-top:1px solid var(--pp-hair); }
@media (max-width:600px) { .sh-actions { padding-bottom:max(16px, env(safe-area-inset-bottom)); } }
.sh-actions .spacer { flex:1; }
.btn { min-height:44px; padding:0 18px; border-radius:22px; border:0; cursor:pointer; font-weight:500; letter-spacing:.01em; background:none; color:var(--primary-color); }
.btn:not(.fill)[data-sh=cancel] { color:var(--secondary-text-color); }
.btn.fill { background:var(--primary-color); color:var(--text-primary-color); padding:0 26px;
  box-shadow:0 1px 2px color-mix(in srgb, var(--primary-color) 30%, transparent), 0 3px 10px color-mix(in srgb, var(--primary-color) 25%, transparent); }
.btn.danger { color:var(--error-color); padding:0 12px; }
.btn:hover { background-color:color-mix(in srgb, currentColor 9%, transparent); }
.btn.fill:hover { background:var(--primary-color); filter:brightness(1.08); }
pre.json { margin:0; font-size:12px; line-height:1.45; background:var(--pp-surface); border:1px solid var(--pp-hair); padding:12px; border-radius:var(--pp-r-md); overflow:auto; max-height:60vh; }
.toast { position:fixed; left:50%; bottom:24px; transform:translateX(-50%) translateY(140px); background:#2b2f33; color:#fff; padding:12px 18px; border-radius:12px;
  box-shadow:0 6px 24px rgba(0,0,0,.25); max-width:calc(100vw - 32px); z-index:30; }
.toast.show { transform:translateX(-50%); }
/* ---------- battery tab ---------- */
.bnr { display:flex; gap:12px; align-items:flex-start; padding:12px 16px; border-radius:var(--pp-r-md); margin-bottom:20px; line-height:1.4;
  background:color-mix(in srgb, var(--c) 8%, var(--card-background-color)); border:1px solid color-mix(in srgb, var(--c) 24%, transparent); }
.bnr > svg { color:var(--c); margin-top:1px; }
.bnr b { font-weight:500; }
.bnr small { display:block; color:var(--secondary-text-color); font-size:12.5px; margin-top:2px; }
.bnr.ok { align-items:center; padding:8px 16px; }
@media (min-width:900px) { .bnr { margin-bottom:24px; } }
.setc { border:1px solid var(--pp-hair); border-radius:var(--pp-r-lg); background:var(--card-background-color); box-shadow:var(--pp-shadow-1); padding:2px 16px; }
.setc > * + * { border-top:1px solid var(--pp-hair); }
.setc .toggle-row { min-height:68px; padding:10px 0; gap:14px; }
.setc .toggle-row .ic { width:36px; height:36px; border-radius:10px; display:grid; place-items:center; flex:none; color:var(--c); background:color-mix(in srgb, var(--c) 14%, transparent); }
.setc .toggle-row .txt label { font-weight:500; cursor:pointer; }
.setc .toggle-row.sub { min-height:60px; padding-left:50px; position:relative; }
.setc .toggle-row.sub::before { content:""; position:absolute; left:17px; top:-1px; height:calc(50% + 1px); width:14px; border-left:2px solid var(--pp-hair-strong); border-bottom:2px solid var(--pp-hair-strong); border-bottom-left-radius:8px; }
.setc .toggle-row.sub .txt label { font-weight:400; }
.rsv { padding:14px 0 12px; }
.rsv .top { display:flex; align-items:center; gap:14px; }
.rsv .top .txt { flex:1; min-width:0; }
.rsv .top .txt label { font-weight:500; }
.rsv .top .txt small { display:block; color:var(--secondary-text-color); font-size:12.5px; margin-top:2px; }
.rsv output, .slider output { font-size:22px; font-weight:500; letter-spacing:-.02em; font-variant-numeric:tabular-nums; min-width:56px; text-align:right; }
.rsv .scale { display:flex; justify-content:space-between; font-size:10.5px; color:var(--disabled-text-color); margin-top:-6px; font-variant-numeric:tabular-nums; }
.slider { display:flex; align-items:center; gap:14px; }
input.rng { -webkit-appearance:none; appearance:none; flex:1; min-width:0; width:100%; height:44px; margin:0; background:none; cursor:pointer; --c:var(--primary-color); }
input.rng::-webkit-slider-runnable-track { height:6px; border-radius:3px; background:linear-gradient(to right, var(--c) var(--p), var(--pp-hair-strong) var(--p)); }
input.rng::-moz-range-track { height:6px; border-radius:3px; background:linear-gradient(to right, var(--c) var(--p), var(--pp-hair-strong) var(--p)); }
input.rng::-webkit-slider-thumb { -webkit-appearance:none; width:22px; height:22px; margin-top:-8px; border-radius:50%; background:var(--c); border:0;
  box-shadow:0 0 0 3px var(--card-background-color), 0 1px 4px 3px rgba(0,0,0,.18); }
input.rng::-moz-range-thumb { width:22px; height:22px; border-radius:50%; background:var(--c); border:0; box-shadow:0 0 0 3px var(--card-background-color), 0 1px 4px 3px rgba(0,0,0,.18); }
input.rng:focus-visible { outline:none; }
input.rng:focus-visible::-webkit-slider-thumb { box-shadow:0 0 0 3px var(--card-background-color), 0 0 0 6px color-mix(in srgb, var(--c) 45%, transparent); }
input.rng:focus-visible::-moz-range-thumb { box-shadow:0 0 0 3px var(--card-background-color), 0 0 0 6px color-mix(in srgb, var(--c) 45%, transparent); }
.row.bw { padding-right:4px; }
.row.bw .val { font-size:17px; letter-spacing:-.01em; }
.row.bw .main b .pill { margin-left:6px; }
.row.bw .main small + small { margin-top:1px; }
.row.bw .main small.lost { color:var(--warning-color); font-weight:500; }
:host([data-theme="light"]) .row.bw .main small.lost { color:#a35f00; }
.row.locked .chev { color:var(--disabled-text-color); }
.row.locked .chev svg { width:16px; height:16px; }
.batfoot { font-size:12.5px; color:var(--secondary-text-color); margin:12px 4px 0; display:flex; align-items:center; gap:8px; }
.batfoot svg { width:16px; height:16px; color:var(--disabled-text-color); }
.quietlink { display:flex; align-items:center; gap:10px; margin-top:8px; padding:0 4px; flex-wrap:wrap; }
.quietlink small { color:var(--secondary-text-color); font-size:12.5px; }
.empty { border:1.5px dashed var(--pp-hair-strong); border-radius:var(--pp-r-md); padding:18px 16px; text-align:center; color:var(--secondary-text-color); line-height:1.5; }
.empty svg { display:block; margin:0 auto 6px; color:var(--disabled-text-color); }
.empty b { color:var(--primary-text-color); font-weight:500; display:block; }
.strip.faint { height:28px; opacity:.6; }
.strip.faint .seg { cursor:default; }
.strip.faint .seg:hover { filter:none; }
.laneover .sp.faint { height:28px; }
.strip .seg.hold { background:transparent; box-shadow:none; }
.strip .seg.hold + .seg, .strip .seg + .seg.hold { box-shadow:inset 2px 0 0 var(--card-background-color); }
.strip .seg.hold .lb { color:var(--disabled-text-color); }
.strip .seg.hold .lb b { font-weight:500; }
.strip .seg.hold:hover { background:var(--pp-hair); filter:none; }
.bfacts .fact .v { font-size:16px; letter-spacing:-.015em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
@media (max-width:360px) { .bfacts .fact .v { font-size:13.5px; letter-spacing:-.02em; } }
.kindseg { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); background:var(--pp-surface-2); border-radius:var(--pp-r-md); padding:3px; gap:2px; }
.kindseg button { min-height:48px; border:0; border-radius:11px; background:none; cursor:pointer; color:var(--secondary-text-color); font-weight:500; font-size:13px; line-height:1.15;
  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; padding:4px 2px; }
.kindseg button svg { width:18px; height:18px; }
.kindseg button[aria-pressed=true] { background:var(--card-background-color); color:var(--c); box-shadow:var(--pp-shadow-2); }
.kindseg button:not([aria-pressed=true]):hover { color:var(--primary-text-color); }
.stylepick { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:8px; }
.stylepick button { min-height:60px; padding:9px 10px; text-align:left; border:1px solid var(--pp-hair-strong); border-radius:var(--pp-r-md); background:var(--card-background-color); cursor:pointer; line-height:1.25; }
.stylepick button b { display:block; font-weight:500; font-size:13.5px; }
.stylepick button small { display:block; color:var(--secondary-text-color); font-size:11.5px; margin-top:2px; }
.stylepick button:hover { background:var(--pp-surface); }
.stylepick button[aria-pressed=true] { border-color:var(--c); background:color-mix(in srgb, var(--c) 9%, var(--card-background-color)); box-shadow:0 0 0 1px var(--c); }
.earn { display:flex; gap:12px; padding:12px 14px; border-radius:var(--pp-r-md); line-height:1.5;
  background:color-mix(in srgb, var(--b-export) 8%, var(--card-background-color)); border:1px solid color-mix(in srgb, var(--b-export) 24%, transparent); }
.earn > svg { color:var(--b-export); margin-top:1px; }
.earn b { font-weight:500; }
.earn .sub { display:block; color:var(--secondary-text-color); font-size:12.5px; margin-top:6px; line-height:1.45; }
.earn .sub b { color:var(--primary-text-color); }
.pvstack { display:grid; gap:4px; }
.pvstack .pvl { font-size:10.5px; font-weight:500; letter-spacing:.06em; text-transform:uppercase; color:var(--disabled-text-color); }
.pvstack .strip.faint { height:18px; }
.pvstack .pvl + .strip, .pvstack .strip + .pvl { margin-top:0; }
.pvstack .strip.faint + .pvl { margin-top:4px; }
.quiet { color:var(--secondary-text-color); font-size:13px; line-height:1.5; padding:0 2px; }
.quiet b { color:var(--primary-text-color); font-weight:500; }

/* ---------- gentle motion (only when the user has not asked for less) ---------- */
@media (prefers-reduced-motion: no-preference) {
  .scrim.open { animation:fade .2s ease-out; }
  .sheet { animation:pop .26s var(--pp-ease); }
  @media (max-width:600px) { .sheet { animation:up .3s var(--pp-ease); } }
  .row, .add, .chipbtn, .choice, .btn, .icon-btn, .tabs button, .daytoggle button, .dayseg button, .tstep button, .linkbtn, .xchip, .strip .seg, .minput, .tstep, .trow, .kindseg button, .stylepick button {
    transition:background-color .15s ease, border-color .15s ease, box-shadow .15s ease, color .15s ease, filter .15s ease, transform .12s ease; }
  .row:active, .choice:active, .add:active, .chipbtn:active { transform:scale(.985); }
  .btn:active, .icon-btn:active { transform:scale(.96); }
  .sw .tr, .sw .th { transition:.18s var(--pp-ease); }
  .seg .lb { transition:opacity .15s ease; }
  .toast { transition:transform .3s var(--pp-ease); }
}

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

/* ---------- toolbar: plan picker, new, edit ---------- */
.tbx { flex:1; min-width:0; display:flex; align-items:center; gap:2px; }
.tb-sp { flex:1; }
.tb-pick { position:relative; min-width:0; }
.tb-cur { display:flex; align-items:center; gap:4px; max-width:100%; min-height:40px; padding:0 8px 0 10px; border:0; border-radius:10px; background:none; color:inherit; font:inherit; font-size:20px; font-weight:400; cursor:pointer; }
.tb-cur:hover, .tb-cur[aria-expanded=true], .tb-btn:hover, .tb-btn[aria-expanded=true] { background:color-mix(in srgb, currentColor 10%, transparent); }
.tb-nm { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.tb-chev { width:20px; height:20px; transform:rotate(90deg); opacity:.7; flex:none; transition:transform .15s; }
.tb-cur[aria-expanded=true] .tb-chev { transform:rotate(-90deg); }
.tb-btn { display:inline-flex; align-items:center; gap:6px; min-height:40px; min-width:40px; justify-content:center; padding:0 10px; border:0; border-radius:10px; background:none; color:inherit; font:inherit; font-size:14px; font-weight:500; cursor:pointer; flex:none; }
@media (max-width:520px) { .tb-lbl { display:none; } .tb-cur { font-size:18px; } }
.tb-menu { position:absolute; top:calc(100% + 6px); left:0; z-index:20; min-width:260px; max-width:min(360px, calc(100vw - 24px)); max-height:min(70vh, 480px); overflow:auto; padding:6px;
  background:var(--card-background-color); color:var(--primary-text-color); border:1px solid var(--pp-hair-strong); border-radius:14px; box-shadow:var(--pp-shadow-2), 0 12px 32px rgba(0,0,0,.18); }
.tb-menu.right { left:auto; right:0; }
.tb-menu button { display:grid; grid-template-columns:1fr auto; grid-template-areas:"t ok" "s ok"; align-items:center; column-gap:10px; width:100%; text-align:left; padding:9px 12px; border:0; border-radius:10px; background:none; color:inherit; font:inherit; cursor:pointer; }
.tb-menu button:hover, .tb-menu button:focus-visible { background:var(--pp-surface-2); outline:none; }
.tb-menu button[aria-selected=true] .tm-t { color:var(--primary-color); font-weight:500; }
.tm-t { grid-area:t; font-size:14.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.tm-s { grid-area:s; font-size:12px; color:var(--secondary-text-color); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.tm-s:empty { display:none; }
.tm-ok { grid-area:ok; width:18px; height:18px; color:var(--primary-color); }
.tb-menu .tm-add { display:flex; gap:8px; align-items:center; margin-top:4px; padding-top:10px; border-top:1px solid var(--pp-hair); border-radius:0 0 10px 10px; color:var(--primary-color); font-weight:500; }
.sh-body .hint { font-size:12.5px; color:var(--secondary-text-color); line-height:1.5; }
.sh-body .hint code { font-size:11.5px; word-break:break-all; }
.chk { display:flex; gap:10px; align-items:flex-start; margin-top:10px; font-size:13.5px; cursor:pointer; }
.chk[hidden] { display:none; }
.chk input { width:18px; height:18px; margin:1px 0 0; accent-color:var(--primary-color); flex:none; }
.chk small { display:block; font-size:12px; color:var(--secondary-text-color); margin-top:3px; line-height:1.45; }
.tbx .tb-btn .i.sm { width:20px; height:20px; }
.sh-body .hint b { color:var(--primary-text-color); font-weight:500; }
.minput #ni { font-family:var(--code-font-family,ui-monospace,monospace); font-size:15px; }
.btn.danger:disabled { opacity:.45; cursor:not-allowed; }
.cscrim { position:fixed; inset:0; z-index:30; display:flex; align-items:center; justify-content:center; padding:24px; background:rgba(0,0,0,.32); }
.confirm { width:min(400px, 100%); background:var(--card-background-color); color:var(--primary-text-color); border-radius:var(--ha-dialog-border-radius, 24px); padding:24px 24px 16px; box-shadow:0 12px 40px rgba(0,0,0,.3); }
.confirm h2 { margin:0 0 12px; font-size:22px; font-weight:400; line-height:1.3; }
.confirm p { margin:0 0 20px; font-size:14.5px; line-height:1.5; color:var(--secondary-text-color); }
.cf-actions { display:flex; justify-content:flex-end; gap:8px; }
.cf-actions .btn { border:0; background:none; color:var(--primary-color); font-weight:500; }
.cf-actions .cf-yes { color:var(--error-color); }
.cf-actions .btn:hover { background:color-mix(in srgb, currentColor 8%, transparent); }
.fhelp { margin:6px 4px 0; font-size:12px; line-height:1.45; color:var(--secondary-text-color); }
.fhelp code { font-size:11.5px; background:none; padding:0; white-space:nowrap; }
.fhelp.warn { color:var(--warning-color); }
.minput.ha-pick, .minput.ha-pick:hover, .minput.ha-pick:focus-within { display:block; height:auto; padding:0; border:0; border-radius:0; background:none; box-shadow:none; }
.minput.ha-pick ha-selector { display:block; }
`;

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

/* Generated from the approved mockup (dev/port_mockup.py), then maintained by hand.
   mountEditor(root, api, cardMode) draws the whole plan editor into a shadow root, or, in card mode, just the glance. */
function mountEditor(root, api, cardMode) {
/* ================================================================ helpers */
const P = {
  tower:"M12,2L8,6H10V9H8L5,22H8L9,18H15L16,22H19L16,9H14V6H16L12,2M10,16L11,11H13L14,16H10Z",
  solar:"M4,2H20A2,2 0 0,1 22,4V14A2,2 0 0,1 20,16H15V20H18V22H13V16H11V22H6V20H9V16H4A2,2 0 0,1 2,14V4A2,2 0 0,1 4,2M4,4V8H11V4H4M4,14H11V10H4V14M20,14V10H13V14H20M20,4H13V8H20V4Z",
  star:"M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z",
  plus:"M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z",
  chev:"M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",
  pencil:"M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z",
  del:"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z",
  up:"M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z",
  flash:"M7,2V13H10V22L17,10H13L17,2H7Z", home:"M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z",
  plug:"M16,7V3H14V7H10V3H8V7H8C7,7 6,8 6,9V14.5L9.5,18V21H14.5V18L18,14.5V9C18,8 17,7 16,7Z",
  sun:"M12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,2L14.39,5.42C13.65,5.15 12.84,5 12,5C11.16,5 10.35,5.15 9.61,5.42L12,2M3.34,7L7.5,6.65C6.9,7.16 6.36,7.78 5.94,8.5C5.5,9.24 5.25,10 5.11,10.79L3.34,7M3.36,17L5.12,13.23C5.26,14 5.53,14.78 5.95,15.5C6.37,16.24 6.91,16.86 7.5,17.37L3.36,17M20.65,7L18.88,10.79C18.74,10 18.47,9.23 18.05,8.5C17.63,7.78 17.1,7.15 16.5,6.64L20.65,7M20.64,17L16.5,17.36C17.09,16.85 17.62,16.22 18.04,15.5C18.46,14.77 18.73,14 18.87,13.21L20.64,17M12,22L9.59,18.56C10.33,18.83 11.14,19 12,19C12.82,19 13.63,18.83 14.37,18.56L12,22Z",
  moon:"M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95M17.33,17.97C14.5,17.81 11.7,16.64 9.53,14.5C7.36,12.31 6.2,9.5 6.04,6.68C3.23,9.82 3.34,14.64 6.35,17.66C9.37,20.67 14.19,20.78 17.33,17.97Z",
  cash:"M3,6H21V18H3V6M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M7,8A2,2 0 0,1 5,10V14A2,2 0 0,1 7,16H17A2,2 0 0,1 19,14V10A2,2 0 0,1 17,8H7Z",
  info:"M13,9H11V7H13M13,17H11V11H13M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z",
  check:"M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M10 17L5 12L6.41 10.59L10 14.17L17.59 6.58L19 8L10 17Z",
  lock:"M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z",
  clock:"M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z",
  pause:"M14,19H18V5H14M6,19H10V5H6V19Z",
  auto:"M12,18A6,6 0 0,1 6,12C6,11 6.25,10.03 6.7,9.2L5.24,7.74C4.46,8.97 4,10.43 4,12A8,8 0 0,0 12,20V23L16,19L12,15M12,4V1L8,5L12,9V6A6,6 0 0,1 18,12C18,13 17.75,13.97 17.3,14.8L18.76,16.26C19.54,15.03 20,13.57 20,12A8,8 0 0,0 12,4Z",
  shield:"M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1M12,3.2L19,6.3V11C19,15.5 16,19.7 12,20.9C8,19.7 5,15.5 5,11V6.3L12,3.2Z",
  battery:"M16,20H8V6H16M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4M15,13H9V18H15V13Z",
};
const ic = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
// The currency comes from the integration settings: symbol for whole units, small unit for prices (c, p).
const CUR = { code: "AUD", sym: "$", minor: "c" };
function setCurrency(code) {
  code = (code || "AUD").toUpperCase(); let sym = code;
  try { sym = new Intl.NumberFormat(undefined, { style: "currency", currency: code, currencyDisplay: "narrowSymbol" }).formatToParts(0).find((x) => x.type === "currency").value; } catch (e) { /* unknown code: show it as written */ }
  CUR.code = code; CUR.sym = sym; CUR.minor = code === "GBP" ? "p" : "c"; }
const pad = (n) => String(n).padStart(2, "0");
function fmtT(m) { m = ((m % 1440) + 1440) % 1440; if (m === 0) return "midnight"; if (m === 720) return "noon";
  const h = Math.floor(m / 60), mm = m % 60; return (h % 12 || 12) + (mm ? ":" + pad(mm) : "") + (h < 12 ? "am" : "pm"); }
const rng = (s, e) => `${fmtT(s)} – ${fmtT(e)}`;
const toHHMM = (m) => pad(Math.floor(m / 60) % 24) + ":" + pad(m % 60);
const fromHHMM = (v) => { const [h, m] = v.split(":").map(Number); return h * 60 + m; };
const cents = (v) => { const n = Math.round(v * 1000) / 10; return n % 1 === 0 ? n.toFixed(0) : n.toFixed(1); };
const fp = (v) => (v <= 0.0005 ? "0" + CUR.minor : cents(v) + CUR.minor);
const money = (v) => CUR.sym + (Math.round(v * 1000) % 10 ? v.toFixed(3) : v.toFixed(2));
const len = (s, e) => ((e - s + 1440) % 1440) || 1440;
function parsePrice(str) { // "30.8", "30.8c", "$0.308" -> whole currency units
  const s = String(str).trim().toLowerCase().replace(/\s/g, ""); if (!s) return null;
  const n = parseFloat(s.replace(/[^0-9.\-]/g, "")); if (isNaN(n) || n < 0) return null;
  if (s.includes("$") || s.includes(CUR.sym.toLowerCase())) return n;
  if (s.endsWith(CUR.minor) || s.endsWith("c") || s.endsWith("p")) return n / 100;
  return n < 1 && s.startsWith("0.") ? n : n / 100; }
function parseDollars(str) { const n = parseFloat(String(str).replace(/[^0-9.]/g, "")); return isNaN(n) ? null : n; }
let seq = 1; const nid = (p = "r") => p + Date.now().toString(36) + seq++;
const clone = (o) => JSON.parse(JSON.stringify(o));
function eachMin(s, e, f) { if (e === s) { for (let m = 0; m < 1440; m++) f(m); return; }
  if (e > s) for (let m = s; m < e; m++) f(m); else { for (let m = s; m < 1440; m++) f(m); for (let m = 0; m < e; m++) f(m); } }
const inWin = (m, s, e) => (e === s ? true : e > s ? m >= s && m < e : m >= s || m < e);
const dayOk = (days, dt) => !days || days === "all" || (days === "weekdays" && dt === "wd") || (days === "weekends" && dt === "we");
const DAYS = { all: "every day", weekdays: "weekdays", weekends: "weekends" };

/* ================================================================ plan model (v2) */
function zeroHero() { return {
  version: 2, name: "GloBird ZeroHero",
  buy: { base: { id: "shoulder", label: "Shoulder", price: 0.319 },
    rates: [ { id: "peak", label: "Peak", price: 0.506, times: [{ start: 960, end: 1380, days: "all" }] },
             { id: "offpeak", label: "Off-peak", price: 0, times: [{ start: 660, end: 840, days: "all" }] } ] },
  sell: { base: { id: "fit", label: "Feed-in", price: 0 },
    rates: [ { id: "fit_eve", label: "Evening feed-in", price: 0.02, times: [{ start: 960, end: 1260, days: "all" }] } ] },
  extras: [
    { id: "sx", type: "export_bonus", label: "Super Export top-up", price: 0.08, start: 1080, end: 1200, days: "all", cap_kwh: null, cap_sensor: null },
    { id: "zh", type: "daily_credit", label: "ZeroHero credit", amount: 1.0, start: 1080, end: 1200, days: "all", limit_kwh_h: 0.03 },
    { id: "sup", type: "supply", label: "Daily supply charge", amount: 1.485 } ],
  bat: { connected: false, auto: true, reserve: 20, exportBonus: false, windows: [] } }; }
function blankPlan() { return { version: 2, name: "My plan",
  buy: { base: { id: "std", label: "Standard", price: 0.30 }, rates: [] },
  sell: { base: { id: "fit", label: "Feed-in", price: 0.05 }, rates: [] },
  extras: [], bat: { connected: false, auto: true, reserve: 20, exportBonus: false, windows: [] } }; }

/* ================================================================ engine (mirrors proposed tariff.py) */
function laneArr(lane, dt, draft) {
  let rates = lane.rates;
  if (draft) rates = rates.some((r) => r.id === draft.id) ? rates.map((r) => (r.id === draft.id ? draft : r)) : [...rates, draft];
  const a = new Array(1440).fill(lane.base.id);
  rates.forEach((r) => r.times.forEach((t) => { if (dayOk(t.days, dt)) eachMin(t.start, t.end, (m) => (a[m] = r.id)); }));
  return a; }
function runs(a) { const out = []; let s = 0;
  for (let i = 1; i <= 1440; i++) if (i === 1440 || a[i] !== a[s]) { out.push({ start: s, end: i % 1440 === 0 ? 1440 : i, id: a[s] }); s = i; }
  return out; }
function wrapRuns(a) { // joined across midnight, for listing
  const r = runs(a); if (r.length > 1 && r[0].id === r[r.length - 1].id) { const last = r.pop(); r[0] = { ...r[0], start: last.start }; }
  return r; }
const rateById = (lane, id, draft) => (draft && draft.id === id ? draft : id === lane.base.id ? lane.base : lane.rates.find((r) => r.id === id));
const anySplit = (p) => [p.buy, p.sell].some((l) => l.rates.some((r) => r.times.some((t) => t.days && t.days !== "all"))) || p.extras.some((x) => x.days && x.days !== "all");
function colorFor(lk, lane, rate) {
  const b = lane.base.price, v = rate.price;
  if (lk === "buy") { if (v <= 0.0005) return "var(--t-free)"; if (v < b - 0.001) return "var(--t-cheap)"; if (v > b + 0.001) return "var(--t-peak)"; return "var(--t-std)"; }
  if (v <= 0.0005) return "var(--s-none)";
  return v > b + 0.001 ? "var(--s-earn)" : "color-mix(in srgb, var(--s-earn) 55%, var(--card-background-color))"; }
const isLight = (c) => c.includes("--t-std") || c.includes("--s-none") || c.includes("55%");
function at(lane, m, dt) { return rateById(lane, laneArr(lane, dt)[m]); }
function nextChange(lane, m, dt) { // scan forward up to 24h
  const a = laneArr(lane, dt), cur = a[m];
  for (let k = 1; k < 1440; k++) { const mm = (m + k) % 1440; if (a[mm] !== cur) return { at: mm, rate: rateById(lane, a[mm]) }; }
  return null; }
const xActive = (x, m, dt) => x.start != null && dayOk(x.days, dt) && inWin(m, x.start, x.end);

/* ================================================================ state */
let plan = blankPlan(), tab = "prices", view = "wd", nowMin = 0, today = "wd", D = null, opener = null;
let caps = {}, tz = null, savedJson = "", saveT = null, loaded = false;
let plans = [], curId = null, renameIds = null;   // renameIds: a sensor id prefix to apply with the next save
const tbx = root.getElementById("tbx"); let menu = null;
const app = root.getElementById("app"), scrim = root.getElementById("scrim"), sheet = root.getElementById("sheet");
const LANES = {
  buy: { title: "Buying from the grid", sub: "“Usage” on your bill · what you pay", icon: "tower", c: "var(--t-peak)", add: "Add a price", unit: "per kWh" },
  sell: { title: "Selling to the grid", sub: "“Feed-in” on your bill · what you earn", icon: "solar", c: "var(--s-earn)", add: "Add a feed-in price", unit: "per kWh" } };

/* ================================================================ render */
function _render() {
  const t = tab;
  renderTop();
  let h = `<div class="tabs" role="tablist"><button role="tab" aria-selected="${t === "prices"}" data-act="tab-prices">Prices</button><button role="tab" aria-selected="${t === "battery"}" data-act="tab-battery">Battery</button></div>
    <div class="pane">`;
  h += t === "prices" ? pricesHTML() : batteryHTML();
  app.innerHTML = h + `</div>`;
}
function render() { _render(); autosave(); }
function autosave() {
  if (cardMode || !loaded) return;
  const s = JSON.stringify(plan); if (s === savedJson && !renameIds) return;
  clearTimeout(saveT);
  saveT = setTimeout(() => { const body = clone(plan), j = JSON.stringify(body);
    const ri = renameIds; renameIds = null;
    api.save(body, curId, ri).then((r) => { savedJson = j; if (r && r.plans) { plans = r.plans; renderTop(); } }, (e) => toast("Couldn't save: " + ((e && e.message) || "unknown error"))); }, 500); }
function planSummary() {
  const n = plan.buy.rates.length + 1, s = plan.sell.rates.length + 1;
  return `${n} buy price${n > 1 ? "s" : ""} · ${s} feed-in price${s > 1 ? "s" : ""} · ${plan.extras.length} extra${plan.extras.length === 1 ? "" : "s"}`; }

function pricesHTML() {
  const blank = !plan.buy.rates.length && !plan.sell.rates.length && !plan.extras.length;
  return `<div class="cols"><div class="col-left">${nowCard()}${overview()}</div><div class="col-right">
    ${blank ? `<div class="hint"><b>Copy your bill, one line at a time.</b> Lines called <b>Usage</b> go in Buying. Lines called <b>Feed in</b> go in Selling. Daily charges, credits and top-ups go in Extras.</div>` : ""}
    ${laneSection("buy")}${laneSection("sell")}${extrasSection()}</div></div>`; }

/* when the price you are on right now started and ends, e.g. "11am – 2pm" (or "All day") */
function curSpan(lane) {
  const r = wrapRuns(laneArr(lane, today)).find((x) => (x.start < x.end ? nowMin >= x.start && nowMin < x.end : nowMin >= x.start || nowMin < x.end));
  if (!r) return "";
  if (len(r.start, r.end % 1440) === 1440) return "All day";
  return rng(r.start, r.end); }
function nowCard() {
  const b = at(plan.buy, nowMin, today), s = at(plan.sell, nowMin, today);
  const nb = nextChange(plan.buy, nowMin, today), ns = nextChange(plan.sell, nowMin, today);
  const bon = plan.extras.filter((x) => x.type === "export_bonus" && xActive(x, nowMin, today) && !(caps[x.id] && caps[x.id].remaining === 0));
  const sellNow = s.price + bon.reduce((a, x) => a + x.price, 0);
  const cred = plan.extras.filter((x) => x.type === "daily_credit");
  const live = plan.extras.filter((x) => x.start != null && dayOk(x.days, today) && xActive(x, nowMin, today));   // bonus windows running right now
  let h = `<div class="where">Right now · ${fmtT(nowMin)}</div><div class="nowc" aria-live="polite">
    <div class="nowline" style="--c:${b.id === plan.buy.base.id ? "var(--secondary-text-color)" : colorFor("buy", plan.buy, b)}"><span class="dot">${ic("tower")}</span>
      <div class="txt"><b>Buying</b> · ${esc(b.label)}<small>${curSpan(plan.buy)}</small></div>
      <div class="val">${b.price <= .0005 ? "Free" : fp(b.price)}<small>per kWh</small></div></div>
    <div class="nowline" style="--c:var(--s-earn)"><span class="dot">${ic("solar")}</span>
      <div class="txt"><b>Selling</b> · ${esc(s.label)}<small>${curSpan(plan.sell)}</small></div>
      <div class="val">${fp(sellNow)}<small>per kWh</small></div></div>`;
  live.forEach((x) => {   // only while a bonus window is running; upcoming ones live in Your day and the Extras list
    const until = fmtT(x.end), txt = x.type === "export_bonus"
      ? `+${fp(x.price)} on exports until ${until}${x.cap_kwh ? (caps[x.id] && caps[x.id].remaining != null ? (caps[x.id].remaining > 0 ? `, ${+caps[x.id].remaining.toFixed(1)} kWh left` : ", used up") : `, first ${x.cap_kwh} kWh`) : ""}`
      : `${money(x.amount)} a day if you use ≤ ${x.limit_kwh_h} kWh/h, until ${until}`;
    h += `<div class="nowline" style="--c:var(--x-bonus)"><span class="dot">${ic("star")}</span><div class="txt"><b>${esc(x.label)}</b><small>${txt}</small></div><span class="pill" style="--c:var(--x-bonus)">On now</span></div>`; });
  return h + `</div>`; }

function stripHTML(lk, lane, dt, opts = {}) {
  const a = laneArr(lane, dt, opts.draft), live = !opts.preview && dt === today;
  return `<div class="strip${opts.faint ? " faint" : ""}" role="group" aria-label="${lk === "buy" ? "Buying" : "Selling"} prices across the day">` + runs(a).map((r) => {
    const rate = rateById(lane, r.id, opts.draft), c = colorFor(lk, lane, rate), w = (r.end - r.start) / 14.4;
    const dim = opts.draft && r.id !== opts.draft.id, cur = live && nowMin >= r.start && nowMin < r.end, was = live && r.end <= nowMin;
    const txt = lk === "buy" && rate.price <= .0005 ? "Free" : fp(rate.price);
    return `<button class="seg ${isLight(c) ? "light" : ""} ${dim ? "dim" : ""} ${cur ? "cur" : ""} ${was ? "was" : ""}" style="--c:${c};flex:0 0 ${w}%" ${opts.preview || opts.inert ? 'tabindex="-1"' : `data-open="rate" data-lane="${lk}" data-id="${esc(r.id)}"`}
      ${cur ? 'aria-current="time"' : ""} aria-label="${esc(rate.label)}, ${txt}, ${rng(r.start, r.end)}${cur ? ", now" : ""}" title="${esc(rate.label)} · ${txt} · ${rng(r.start, r.end)}"><span class="lb" ${txt === "Free" ? 'data-short="0c"' : ""}><b>${txt}</b>${opts.preview ? "" : `<small>${esc(rate.label)}</small>`}</span></button>`;
  }).join("") + (live ? `<i class="past" style="width:calc(${nowMin / 14.4}% - 1px)"></i>` : "") + `</div>`; }

/* plain-words facts for the top of the day card */
const crng = (s, e) => `${fmtT(s)}–${fmtT(e)}`;
function whenText(rs) { if (rs.length === 1 && len(rs[0].start, rs[0].end % 1440) === 1440) return "all day";
  rs = [...rs].sort((a, b) => len(b.start, b.end % 1440) - len(a.start, a.end % 1440));
  return crng(rs[0].start, rs[0].end) + (rs.length > 1 ? ` +${rs.length - 1}` : ""); }
function dayFacts(dt) {
  const out = [], bp = (v) => (v <= .0005 ? "Free" : fp(v));
  const br = wrapRuns(laneArr(plan.buy, dt)).map((r) => ({ ...r, rate: rateById(plan.buy, r.id) }));
  const prices = br.map((r) => r.rate.price), lo = Math.min(...prices), hi = Math.max(...prices);
  if (hi - lo < .0005) out.push({ k: "Buying", c: colorFor("buy", plan.buy, br[0].rate), v: bp(lo), w: "all day" });
  else { const L = br.filter((r) => r.rate.price === lo), H = br.filter((r) => r.rate.price === hi);
    out.push({ k: "Cheapest", c: colorFor("buy", plan.buy, L[0].rate), v: bp(lo), w: whenText(L) });
    out.push({ k: "Dearest", c: colorFor("buy", plan.buy, H[0].rate), v: bp(hi), w: whenText(H) }); }
  const sa = laneArr(plan.sell, dt), xs = plan.extras.filter((x) => x.type === "export_bonus" && x.start != null && dayOk(x.days, dt));
  const val = sa.map((id, m) => Math.round((rateById(plan.sell, id).price + xs.reduce((t, x) => t + (inWin(m, x.start, x.end) ? x.price : 0), 0)) * 1e4));
  const top = Math.max(...val), best = wrapRuns(val.map((v) => (v === top ? "y" : "n"))).filter((r) => r.id === "y");
  const flat = Math.min(...val) === top;
  out.push({ k: flat ? "Selling" : "Best sell", c: "var(--s-earn)", v: fp(top / 1e4), w: flat ? "all day" : whenText(best) + (xs.some((x) => inWin(best[0].start, x.start, x.end)) ? " with top-up" : "") });
  return out; }

const TICKS = [[0, "12am", 1, "moon"], [180, "3am"], [360, "6am", 1], [540, "9am"], [720, "noon", 1, "sun"], [900, "3pm"], [1080, "6pm", 1], [1260, "9pm"], [1440, "12am", 1, "moon"]];
function packRows(xs) { // extras that overlap in time go on separate rows
  const rows = [];
  xs.forEach((x) => { const parts = x.end > x.start ? [[x.start, x.end]] : [[x.start, 1440], [0, x.end]];
    const row = rows.find((r) => r.every((o) => o.parts.every(([s, e]) => parts.every(([s2, e2]) => e2 <= s || s2 >= e))));
    (row || (rows[rows.length] = [])).push({ x, parts }); });
  return rows; }
function overview() {
  const timed = plan.extras.filter((x) => x.start != null && dayOk(x.days, view)), rows = packRows(timed);
  const live = view === today, f = nowMin / 1440, sh = f < 0.06 ? 0 : f > 0.94 ? 100 : 50;   // keep the pill inside the day near midnight
  const lanes = [["buy", "Buying", "tower", "var(--t-peak)"], ["sell", "Selling", "solar", "var(--s-earn)"]];
  let h = `<div class="ov"><div class="where">Your day</div><div class="dayc">`;
  if (anySplit(plan)) h += `<div class="daytoggle" role="group" aria-label="Show prices for"><button aria-pressed="${view === "wd"}" data-act="view-wd">Weekdays</button><button aria-pressed="${view === "we"}" data-act="view-we">Weekends</button></div>`;
  h += `<div class="daywrap"><div class="dayscroll" id="ovscroll" tabindex="0" role="group" aria-label="Prices across the day. Scroll sideways to see all 24 hours."><div class="daytrack"><div class="dayarea">`;
  h += TICKS.slice(0, 8).map(([m]) => `<i class="snap" style="left:${m / 14.4}%"></i>`).join("") + `<div class="grid"></div>`;
  h += live ? `<div class="nowtag" style="--f:${f};--sh:${sh}"><span>Now <i>·</i> ${fmtT(nowMin)}</span></div>` : `<div class="nowtag"></div>`;
  lanes.forEach(([lk]) => (h += `<div class="lane"><div class="lh"></div>${stripHTML(lk, plan[lk], view)}</div>`));
  if (rows.length) {                                   // no timed extras -> no Extras lane at all
    h += `<div class="lane"><div class="lh"></div><div class="xrows" role="group" aria-label="Bonus windows">${rows.map((row) => `<div class="xtrack">${row.map(({ x, parts }) => {
      const T = XT[x.type], tag = x.type === "export_bonus" ? "+" + fp(x.price) : money(x.amount).replace(/\.00$/, "");
      return parts.map(([s, e]) => `<button class="xchip ${live && e <= nowMin ? "was" : ""}" style="left:calc(${s / 14.4}% + 1px);width:calc(${(e - s) / 14.4}% - 2px)" data-open="extra" data-id="${x.id}"
        aria-label="${esc(x.label)}, ${tag}, ${rng(x.start, x.end)}" title="${esc(x.label)} · ${tag} · ${rng(x.start, x.end)}">${ic(T.icon)}<span class="xt" data-short="${tag}">${esc(x.label)} ${tag}</span></button>`).join(""); }).join("")}${live ? `<i class="past" style="width:calc(${f * 100}% - 1px)"></i>` : ""}</div>`).join("")}</div></div>`;
  }
  h += `<div class="ticks" aria-hidden="true">${TICKS.map(([m, l, mj, icn], i) => `<span class="${mj ? "mj" : ""} ${i === 0 ? "l0" : i === 8 ? "l1" : ""}" style="left:${m / 14.4}%">${icn && i < 8 ? ic(icn) : ""}${l}${icn && i === 8 ? ic(icn) : ""}</span>`).join("")}</div>`;
  if (live) h += `<div class="nowln" style="left:${f * 100}%"></div>`;
  h += `</div></div></div>`;
  // lane names: a fixed layer over the scroller, same row heights as the lanes underneath
  h += `<div class="laneover" aria-hidden="true"><div class="nowsp">${live ? `<button class="jump" hidden tabindex="-1">Now · ${fmtT(nowMin)}</button>` : ""}</div>${lanes.map(([, n, icn, c]) => `<div class="lane"><div class="lh" style="--c:${c}"><span>${ic(icn)}${n}</span></div><div class="sp"></div></div>`).join("")}`;
  if (rows.length) h += `<div class="lane"><div class="lh" style="--c:var(--x-bonus)"><span>${ic("star")}Extras <small>bonus windows</small></span></div></div>`;
  h += `</div></div>`;
  if (!live) h += `<div class="dayfoot">Showing ${view === "we" ? "weekends" : "weekdays"}. Today is a ${today === "we" ? "weekend" : "weekday"}.</div>`;
  return h + `</div></div>`; }

function timesText(lane, rate, isBase) {
  if (isBase) { // computed: whatever is left over
    const parts = [["wd", "weekdays"], ["we", "weekends"]].map(([dt, nm]) => [nm, wrapRuns(laneArr(lane, dt)).filter((r) => r.id === lane.base.id).map((r) => rng(r.start, r.end))]);
    const same = parts[0][1].join() === parts[1][1].join();
    const fmt = (l) => (l.length ? (l.length === 1 && l[0] === rng(0, 1440) ? "All day" : l.join(", ")) : "Not used");
    return same ? fmt(parts[0][1]) : parts.map(([nm, l]) => `${nm}: ${fmt(l)}`).join(" · "); }
  return rate.times.map((t) => rng(t.start, t.end) + (t.days && t.days !== "all" ? ` (${DAYS[t.days]})` : "")).join(", ") || "No times yet"; }

function laneSection(lk) {
  const L = LANES[lk], lane = plan[lk];
  const sorted = [...lane.rates].sort((a, b) => b.price - a.price);
  let h = `<section class="sec" aria-labelledby="h-${lk}"><div class="sec-head"><span class="ic" style="--c:${L.c}">${ic(L.icon)}</span><div><h3 id="h-${lk}">${L.title}</h3><small>${L.sub}</small></div></div><ul class="rates">`;
  const row = (rate, isBase) => {
    const c = colorFor(lk, lane, rate), v = lk === "buy" && rate.price <= .0005 ? "Free" : fp(rate.price);
    const step = rate.step ? ` · ${fp(rate.step.price)} after ${rate.step.kwh} kWh/day` : "";
    return `<li><button class="row ${isBase && lane.rates.length ? "base" : ""}" style="--c:${c}" data-open="${isBase ? "base" : "rate"}" data-lane="${lk}" data-id="${esc(rate.id)}">
      <span class="bar"></span><span class="main"><b>${esc(rate.label)}</b><small>${timesText(lane, rate, isBase)}${step}</small></span>
      <span class="val">${v}<small>${v === "Free" ? "" : L.unit}</small></span><span class="chev">${ic("chev", "sm")}</span></button></li>`; };
  sorted.forEach((r) => (h += row(r, false)));
  h += row(lane.base, true) + `</ul><button class="add" data-open="rate" data-lane="${lk}" data-id="">${ic("plus", "sm")} ${L.add}</button>`;
  if (!lane.rates.length && lk === "buy") h += `<div class="quick"><span>Common:</span>${["Peak", "Off-peak", "Shoulder"].map((n) => `<button class="chipbtn" data-quick="${n}">+ ${n}</button>`).join("")}</div>`;
  return h + `</section>`; }

function xText(x) {
  if (x.type === "export_bonus") return `+${fp(x.price)} on exports ${rng(x.start, x.end)}${x.cap_kwh ? `, first ${x.cap_kwh} kWh` : ""}`;
  if (x.type === "daily_credit") return `${money(x.amount)} a day if you use ≤ ${x.limit_kwh_h} kWh/h, ${rng(x.start, x.end)}`;
  return `${money(x.amount)} every day, whatever you use`; }
const XT = {
  export_bonus: { icon: "up", c: "var(--x-bonus)", name: "Export top-up", desc: "Extra money for exports at certain times, e.g. Super Export" },
  daily_credit: { icon: "star", c: "var(--x-bonus)", name: "Daily credit", desc: "Money back for using little grid power at certain times, e.g. ZeroHero" },
  supply: { icon: "plug", c: "var(--secondary-text-color)", name: "Daily supply charge", desc: "Fixed amount each day for being connected" } };
function extrasSection() {
  let h = `<section class="sec" aria-labelledby="h-x"><div class="sec-head"><span class="ic" style="--c:var(--x-bonus)">${ic("star")}</span><div><h3 id="h-x">Extras</h3><small>Daily charges, credits and top-ups</small></div></div><ul class="rates">`;
  plan.extras.forEach((x) => {
    const T = XT[x.type], v = x.type === "export_bonus" ? "+" + fp(x.price) : (x.type === "supply" ? "" : "") + money(x.amount);
    h += `<li><button class="row x" style="--c:${T.c}" data-open="extra" data-id="${x.id}"><span class="ico">${ic(T.icon)}</span>
      <span class="main"><b>${esc(x.label)}</b><small>${xText(x)}</small></span><span class="val">${v}<small>${x.type === "export_bonus" ? "per kWh" : "per day"}</small></span><span class="chev">${ic("chev", "sm")}</span></button></li>`; });
  return h + `</ul><button class="add" data-open="addextra">${ic("plus", "sm")} Add an extra</button></section>`; }

/* ================================================================ battery */
const BK = {
  charge: { name: "Charge", short: "Charge", icon: "flash", c: "var(--b-charge)", add: "Fill the battery, e.g. while power is cheap" },
  use: { name: "Use battery", short: "Use", icon: "home", c: "var(--b-use)", add: "Power the house from the battery, e.g. at peak times" },
  export: { name: "Export to the grid", short: "Export", icon: "up", c: "var(--b-export)", add: "Sell stored power, e.g. during an export top-up" } };
const STYLE = { full: ["Full power", "Fill it fast", "at full power"], solar: ["Solar first", "No grid power", "from solar only"], gentle: ["Gentle", "Done by the end", "gently, finishing as the window ends"] };
const bonusX = (p) => p.extras.filter((x) => x.type === "export_bonus" && x.start != null);
const winTitle = (w) => (w.kind === "charge" ? `Charge to ${w.target}%` : BK[w.kind].name);
const doing = (w) => (!w ? "Holding" : w.kind === "charge" ? `Charging to ${w.target}%` : w.kind === "use" ? "Powering the house" : "Exporting to the grid");
const pctVar = (v, lo, hi) => `--p:${((v - lo) / (hi - lo)) * 100}%`;

/* suggestions read the Buying lane only: charge in the cheapest block, use the battery in the dearest */
function suggest(p, dt = "wd") {
  const rs = wrapRuns(laneArr(p.buy, dt)).map((r) => ({ ...r, rate: rateById(p.buy, r.id) })), w = [];
  if (new Set(rs.map((r) => r.id)).size < 2) return w;
  const L = (r) => len(r.start, r.end % 1440);
  const cheap = [...rs].sort((a, b) => a.rate.price - b.rate.price || L(b) - L(a))[0];
  const dear = [...rs].sort((a, b) => b.rate.price - a.rate.price || L(b) - L(a))[0];
  w.push({ id: "auto_charge", kind: "charge", start: cheap.start, end: cheap.end % 1440, days: "all", target: 100, style: "full", maxKw: null });
  if (dear.rate.price > cheap.rate.price) w.push({ id: "auto_use", kind: "use", start: dear.start, end: dear.end % 1440, days: "all" });
  return w; }
/* what the battery follows on a given day type; later windows win where they overlap */
function batWins(p, dt) {
  if (!p.bat.auto) return p.bat.windows;
  const w = suggest(p, dt);
  if (p.bat.exportBonus) bonusX(p).filter((x) => dayOk(x.days, dt)).forEach((x) =>
    w.push({ id: "auto_export_" + x.id, kind: "export", start: x.start, end: x.end, days: "all", stopAt: p.bat.reserve, maxKw: null }));
  return w; }
function batArr(list, dt, draft) {
  let L = list;
  if (draft) L = list.some((w) => w.id === draft.id) ? list.map((w) => (w.id === draft.id ? draft : w)) : [...list, draft];
  const a = new Array(1440).fill(-1);
  L.forEach((w, i) => { if (dayOk(w.days, dt)) eachMin(w.start, w.end, (m) => (a[m] = i)); });
  return { a, L }; }
/* copy what Follow my prices would do into editable windows */
function seedWins() {
  const auto = { ...plan, bat: { ...plan.bat, auto: true } }, A = batWins(auto, "wd"), B = batWins(auto, "we");
  const key = (l) => l.map((w) => `${w.kind}${w.start}-${w.end}`).join();
  const fresh = (w, days) => { const { id, ...r } = w; return { id: nid("b"), ...r, days }; };
  return key(A) === key(B) ? A.map((w) => fresh(w, "all")) : [...A.map((w) => fresh(w, "weekdays")), ...B.map((w) => fresh(w, "weekends"))]; }
function buyDuring(s, e, dt) {
  const a = laneArr(plan.buy, dt), n = {};
  eachMin(s, e, (m) => (n[a[m]] = (n[a[m]] || 0) + 1));
  const ids = Object.keys(n).sort((x, y) => n[y] - n[x]), r0 = rateById(plan.buy, ids[0]);
  if (ids.length === 1) return `During ${esc(r0.label)}, ${r0.price <= .0005 ? "free" : fp(r0.price) + "/kWh"}`;
  return `During ${ids.slice(0, 2).map((id) => esc(rateById(plan.buy, id).label)).join(" and ")}${ids.length > 2 ? ` +${ids.length - 2}` : ""}`; }
/* what exports earn inside a window, split where the feed-in price or a top-up changes */
function earnInfo(s, e, dt) {
  const sa = laneArr(plan.sell, dt), xs = bonusX(plan).filter((x) => dayOk(x.days, dt)), key = new Array(1440).fill(null);
  eachMin(s, e, (m) => { const fit = rateById(plan.sell, sa[m]).price; key[m] = JSON.stringify([fit, xs.filter((x) => inWin(m, x.start, x.end)).map((x) => x.id)]); });
  const parts = wrapRuns(key).filter((r) => r.id != null).map((r) => { const [fit, ids] = JSON.parse(r.id), bon = xs.filter((x) => ids.includes(x.id));
    return { start: r.start, end: r.end % 1440, fit, bon, total: fit + bon.reduce((t, x) => t + x.price, 0) }; });
  const best = [...parts].sort((a, b) => b.total - a.total || len(b.start, b.end) - len(a.start, a.end))[0];
  return { parts, best, lo: Math.min(...parts.map((p) => p.total)), xs }; }
const dur = (h) => { const m = Math.max(15, Math.round((h * 60) / 15) * 15), hh = Math.floor(m / 60), mm = m % 60; return (hh ? hh + " h" : "") + (hh && mm ? " " : "") + (mm ? mm + " min" : ""); };
function earnShort(w, dt) {
  const { best, lo } = earnInfo(w.start, w.end, dt);
  if (!best || best.total <= .0005) return "Exports earn nothing at this time";
  return `Earns ${Math.abs(best.total - lo) > .0005 ? "up to " : ""}${fp(best.total)}/kWh${best.bon.length ? " with the top-up" : ""}`; }
function earnHTML(w, dt) {
  const { parts, best, lo, xs } = earnInfo(w.start, w.end, dt);
  if (!parts.length) return "";
  const desc = (p) => (p.bon.length ? ` (${fp(p.fit)} plus ${p.bon.map((x) => fp(x.price) + " top-up").join(" plus ")})` : "");
  let h;
  if (best.total <= .0005) h = `Exports earn <b>nothing</b> at this time.`;
  else if (Math.abs(best.total - lo) < .0005) h = `Exports earn <b>${fp(best.total)}/kWh</b> in this window${desc(best)}.`;
  else h = `Exports earn <b>${fp(best.total)}/kWh</b> from ${rng(best.start, best.end)}${desc(best)}, and as little as ${fp(lo)} at other times in this window.`;
  best.bon.filter((x) => x.cap_kwh).forEach((x) => {
    const same = x.start === w.start && x.end === w.end;
    h += `<span class="sub">The ${fp(x.price)} top-up covers the first <b>${x.cap_kwh} kWh</b> exported ${same ? "in this window" : `each time its window opens (${rng(x.start, x.end)})`}. Exporting beyond that earns ${fp(best.fit)}.${w.maxKw ? ` At ${w.maxKw} kW that takes about ${dur(x.cap_kwh / w.maxKw)}.` : ""}</span>`; });
  if (!best.bon.length && xs.length) h += `<span class="sub">Your ${esc(xs[0].label)} pays +${fp(xs[0].price)} from ${rng(xs[0].start, xs[0].end)}. Exporting then earns more.</span>`;
  return `<div class="earn">${ic("cash")}<div>${h}</div></div>`; }
/* parts of a window that a later window takes over, e.g. "Export takes over 6pm – 8pm" */
function takenText(w, list, dt) {
  if (!dayOk(w.days, dt)) return "";
  const { a, L } = batArr(list, dt), me = L.indexOf(w), lost = new Array(1440).fill(-1);
  eachMin(w.start, w.end, (m) => { if (a[m] !== me) lost[m] = a[m]; });
  const rs = wrapRuns(lost).filter((r) => r.id >= 0);
  return rs.length ? rs.map((r) => `${BK[L[r.id].kind].short} takes over ${rng(r.start, r.end).replace(/ /g, "\u00a0")}`).join(" · ") : ""; }

function batteryHTML() {
  const B = plan.bat;
  const h = B.connected
    ? `<div class="bnr ok" style="--c:var(--success-color)">${ic("check")}<div><b>Battery connected.</b> <small style="display:inline">The Battery plan sensor shows what to do right now.</small></div><button class="btn" data-conn="0">Not connected</button></div>`
    : `<div class="bnr" style="--c:var(--info-color)" role="note">${ic("info")}<div><b>Your battery isn't connected yet</b><small>You can set the plan now. It starts working once the battery is added to Home Assistant.</small></div><button class="btn" data-conn="1">It is set up</button></div>`;
  return h + `<div class="cols"><div class="col-left">${batNow()}${batDay()}</div><div class="col-right">${batSettings()}${batTimes()}</div></div>`; }

function batNow() {
  const wins = batWins(plan, today), { a, L } = batArr(wins, today), i = a[nowMin], w = i >= 0 ? L[i] : null;
  let k = 1; while (k < 1440 && a[(nowMin + k) % 1440] === i) k++;
  const until = k < 1440 ? (nowMin + k) % 1440 : null, nx = until != null ? a[until] : -1, nw = nx >= 0 ? L[nx] : null;
  const c = w ? BK[w.kind].c : "var(--secondary-text-color)";
  let sub = !w ? "Running as normal" : w.kind === "charge" ? STYLE[w.style || "full"][0] + (w.maxKw ? ` · up to ${w.maxKw} kW` : "")
    : w.kind === "use" ? `Keeps ${plan.bat.reserve}% in reserve` : `Stops at ${w.stopAt}%` + (w.maxKw ? ` · up to ${w.maxKw} kW` : "");
  if (until != null) sub += ` · then ${doing(nw).charAt(0).toLowerCase() + doing(nw).slice(1)}`;
  if (!wins.length) sub = "No battery times. It runs as normal all day.";
  return `<div class="where">Right now · ${fmtT(nowMin)}</div><div class="nowc" aria-live="polite">
    <div class="nowline" style="--c:${c}"><span class="dot">${ic(w ? BK[w.kind].icon : "pause")}</span>
      <div class="txt"><b>${doing(w)}</b><small>${sub}</small></div>
      ${until != null ? `<span class="pill" style="--c:${c}">until ${fmtT(until)}</span>` : ""}</div></div>`; }

function batDay() {
  const B = plan.bat, wins = batWins(plan, view), { a, L } = batArr(wins, view);
  const live = view === today, f = nowMin / 1440, sh = f < 0.06 ? 0 : f > 0.94 ? 100 : 50;
  const split = anySplit(plan) || (!B.auto && B.windows.some((w) => w.days && w.days !== "all"));
  let h = `<div class="ov"><div class="where">${live ? "Today's battery plan" : `Battery plan · ${view === "we" ? "weekends" : "weekdays"}`}</div><div class="dayc">`;
  if (split) h += `<div class="daytoggle" role="group" aria-label="Show the plan for"><button aria-pressed="${view === "wd"}" data-act="view-wd">Weekdays</button><button aria-pressed="${view === "we"}" data-act="view-we">Weekends</button></div>`;
  h += `<div class="daywrap"><div class="dayscroll" id="ovscroll" tabindex="0" role="group" aria-label="Battery plan across the day, with buying prices for context. Scroll sideways to see all 24 hours."><div class="daytrack"><div class="dayarea">`;
  h += TICKS.slice(0, 8).map(([m]) => `<i class="snap" style="left:${m / 14.4}%"></i>`).join("") + `<div class="grid"></div>`;
  h += live ? `<div class="nowtag" style="--f:${f};--sh:${sh}"><span>Now <i>·</i> ${fmtT(nowMin)}</span></div>` : `<div class="nowtag"></div>`;
  h += `<div class="lane"><div class="lh"></div>${stripHTML("buy", plan.buy, view, { inert: true, faint: true })}</div>`;
  h += `<div class="lane"><div class="lh"></div>${batStrip(wins, view)}</div>`;
  h += `<div class="ticks" aria-hidden="true">${TICKS.map(([m, l, mj, icn], i) => `<span class="${mj ? "mj" : ""} ${i === 0 ? "l0" : i === 8 ? "l1" : ""}" style="left:${m / 14.4}%">${icn && i < 8 ? ic(icn) : ""}${l}${icn && i === 8 ? ic(icn) : ""}</span>`).join("")}</div>`;
  if (live) h += `<div class="nowln" style="left:${f * 100}%"></div>`;
  h += `</div></div></div>`;
  h += `<div class="laneover" aria-hidden="true"><div class="nowsp">${live ? `<button class="jump" hidden tabindex="-1">Now · ${fmtT(nowMin)}</button>` : ""}</div>
    <div class="lane"><div class="lh" style="--c:var(--t-peak)"><span>${ic("tower")}Buying <small>for context</small></span></div><div class="sp faint"></div></div>
    <div class="lane"><div class="lh" style="--c:var(--b-charge)"><span>${ic("battery")}Battery</span></div><div class="sp"></div></div></div></div>`;
  if (!live) h += `<div class="dayfoot">Showing ${view === "we" ? "weekends" : "weekdays"}. Today is a ${today === "we" ? "weekend" : "weekday"}.</div>`;
  return h + `</div></div>`; }

function batStrip(list, dt, opts = {}) {
  const { a, L } = batArr(list, dt, opts.draft), live = !opts.preview && dt === today, locked = plan.bat.auto && !opts.preview;
  return `<div class="strip" role="group" aria-label="Battery plan across the day">` + runs(a).map((r) => {
    const w = r.id >= 0 ? L[r.id] : null, wd = (r.end - r.start) / 14.4, cur = live && nowMin >= r.start && nowMin < r.end, was = live && r.end <= nowMin;
    const dim = opts.draft && (!w || w.id !== opts.draft.id);
    const name = w ? (w.kind === "charge" ? "Charge" : w.kind === "use" ? "Use battery" : "Export") : "Normal";
    const sub = !w ? "" : w.kind === "charge" ? `to ${w.target}%` : w.kind === "use" ? "for the house" : "to the grid";
    const open = opts.preview ? 'tabindex="-1"' : locked ? 'data-open="batlocked"' : w ? `data-open="bat" data-id="${esc(w.id)}"` : `data-open="addbat" data-s="${r.start}" data-e="${r.end % 1440}"`;
    const desc = (w ? winTitle(w) : "Running as normal") + ", " + rng(r.start, r.end) + (cur ? ", now" : "") + (!opts.preview && !locked && !w ? ". Add a battery time here" : "");
    return `<button class="seg ${w ? "" : "hold"} ${dim ? "dim" : ""} ${cur ? "cur" : ""} ${was ? "was" : ""}" style="--c:${w ? BK[w.kind].c : "transparent"};flex:0 0 ${wd}%" ${open}
      ${cur ? 'aria-current="time"' : ""} aria-label="${desc}" title="${(w ? winTitle(w) : "Running as normal")} · ${rng(r.start, r.end)}"><span class="lb" ${w && w.kind === "use" ? 'data-short="Use"' : ""}><b>${name}</b>${opts.preview || !sub ? "" : `<small>${sub}</small>`}</span></button>`;
  }).join("") + (live ? `<i class="past" style="width:calc(${nowMin / 14.4}% - 1px)"></i>` : "") + `</div>`; }

function batSettings() {
  const B = plan.bat, xs = bonusX(plan);
  let h = `<section class="sec" aria-labelledby="h-bs"><div class="sec-head"><span class="ic" style="--c:var(--primary-color)">${ic("battery")}</span><div><h3 id="h-bs">How the battery runs</h3><small>Set it once, it repeats every day</small></div></div><div class="setc">
    <div class="toggle-row"><span class="ic" style="--c:var(--primary-color)">${ic("auto")}</span><div class="txt"><label for="bAuto">Follow my prices</label><small>Charge when power is cheapest, use the battery when it's dearest</small></div>
      <label class="sw"><input type="checkbox" id="bAuto" data-bat="auto" ${B.auto ? "checked" : ""}><span class="tr"></span><span class="th"></span></label></div>`;
  if (B.auto && xs.length) {
    const x = xs[0];
    h += `<div class="toggle-row sub"><div class="txt"><label for="bX">Also export during my bonus window</label><small>${esc(x.label)} pays +${fp(x.price)} from ${rng(x.start, x.end)}${x.cap_kwh ? ` for the first ${x.cap_kwh} kWh` : ""}. Stops at your ${B.reserve}% reserve.</small></div>
      <label class="sw"><input type="checkbox" id="bX" data-bat="xbonus" ${B.exportBonus ? "checked" : ""}><span class="tr"></span><span class="th"></span></label></div>`; }
  h += `<div class="rsv"><div class="top"><span class="ic" style="width:36px;height:36px;border-radius:10px;display:grid;place-items:center;flex:none;color:var(--b-use);background:color-mix(in srgb, var(--b-use) 14%, transparent)">${ic("shield")}</span>
      <div class="txt"><label for="bRes">Keep at least this much for blackouts</label><small>Using and exporting stop here</small></div><output id="bResO" for="bRes">${B.reserve}%</output></div>
    <input type="range" class="rng" id="bRes" data-bat="reserve" min="0" max="90" step="5" value="${B.reserve}" style="--c:var(--b-use);${pctVar(B.reserve, 0, 90)}" aria-valuetext="${B.reserve} percent">
    <div class="scale" aria-hidden="true"><span>0%</span><span>90%</span></div></div></div></section>`;
  return h; }

function batTimes() {
  const B = plan.bat, wins = batWins(plan, view);
  const tw = batWins(plan, today), t = batArr(tw, today), nowId = t.a[nowMin] >= 0 ? t.L[t.a[nowMin]].id : null;
  let h = `<section class="sec" aria-labelledby="h-bt"><div class="sec-head"><span class="ic" style="--c:var(--b-charge)">${ic("clock")}</span><div><h3 id="h-bt">Battery times</h3><small>${B.auto ? "Set from your prices" : "Your own times. Where two overlap, the later one wins."}</small></div></div>`;
  if (!wins.length) {
    h += B.auto ? `<div class="empty">${ic("info")}<b>Your prices are the same all day, so there is nothing to optimise.</b>You can still add your own times.</div>`
      : `<div class="empty">${ic("battery")}<b>No battery times yet.</b>The battery runs as normal all day.</div>`;
    return h + `<button class="add" data-open="addbat">${ic("plus", "sm")} Add a charge, use or export time</button></section>`; }
  const sorted = wins.map((w) => w).sort((x, y) => x.start - y.start);
  h += `<ul class="rates">` + sorted.map((w) => {
    const K = BK[w.kind], days = w.days && w.days !== "all" ? ` · ${DAYS[w.days]}` : "";
    const det = w.kind === "charge" ? STYLE[w.style || "full"][0] + (w.maxKw ? ` · up to ${w.maxKw} kW` : "") : w.kind === "use" ? `Keeps ${B.reserve}% in reserve` : `Stops at ${w.stopAt}%` + (w.maxKw ? ` · up to ${w.maxKw} kW` : "");
    const dt = dayOk(w.days, view) ? view : w.days === "weekends" ? "we" : "wd";
    const why = w.kind === "export" ? earnShort(w, dt) : buyDuring(w.start, w.end, dt), lost = takenText(w, wins, view), now = w.id === nowId;
    return `<li><button class="row x bw ${B.auto ? "locked" : ""}" style="--c:${K.c}" data-open="${B.auto ? "batlocked" : "bat"}" data-id="${esc(w.id)}" aria-label="${winTitle(w)}, ${rng(w.start, w.end)}${days}${now ? ", now" : ""}${B.auto ? ", set by Follow my prices" : ""}">
      <span class="ico">${ic(K.icon)}</span><span class="main"><b>${winTitle(w)}${now ? `<span class="pill" style="--c:${K.c}">Now</span>` : ""}</b><small>${det}${days}</small><small>${why}</small>${lost ? `<small class="lost">${lost}</small>` : ""}</span>
      <span class="val">${fmtT(w.start)}<small>to ${fmtT(w.end)}</small></span><span class="chev">${ic(B.auto ? "lock" : "chev", "sm")}</span></button></li>`; }).join("") + `</ul>`;
  h += `<div class="batfoot">${ic("pause", "sm")}All other times, the battery runs as normal.</div>`;
  h += B.auto ? `<div class="quietlink"><button class="linkbtn" data-open="customise">Customise these times</button></div>`
    : `<button class="add" data-open="addbat">${ic("plus", "sm")} Add a charge, use or export time</button>`;
  return h + `</section>`; }

/* ================================================================ sheets */
function show(html, focusSel) { sheet.innerHTML = html; scrim.classList.add("open"); const f = sheet.querySelector(focusSel || "input,button"); if (f) setTimeout(() => f.focus(), 30); }
/* Home Assistant style confirmation: title, one line, Cancel and a red action. Sits over the sheet; Cancel goes back to it. */
let cnf = null;
function confirmBox(title, text, action, onYes) {
  closeConfirm();
  const back = root.activeElement;
  cnf = document.createElement("div"); cnf.className = "cscrim";
  cnf.innerHTML = `<div class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="cfT" aria-describedby="cfX"><h2 id="cfT">${title}</h2><p id="cfX">${text}</p>
    <div class="cf-actions"><button class="btn" data-cf="no">Cancel</button><button class="btn cf-yes" data-cf="yes">${action}</button></div></div>`;
  (scrim.parentNode || root).appendChild(cnf);
  const done = () => { closeConfirm(); if (back && back.focus) back.focus(); };
  cnf.onclick = (e) => { if (e.target === cnf) done(); };
  cnf.querySelector("[data-cf=no]").onclick = done;
  cnf.querySelector("[data-cf=yes]").onclick = () => { closeConfirm(); onYes(); };
  setTimeout(() => cnf && cnf.querySelector("[data-cf=no]").focus(), 30); }
function closeConfirm() { if (cnf) { cnf.remove(); cnf = null; } }
function closeSheet() { closeConfirm(); scrim.classList.remove("open"); D = null; if (opener && root.contains(opener)) opener.focus(); }
function actions(del, delLabel = "Delete") { return `<div class="sh-actions">${del ? `<button class="btn danger" data-sh="delete">${delLabel}</button>` : ""}<span class="spacer"></span><button class="btn" data-sh="cancel">Cancel</button><button class="btn fill" data-sh="save">Save</button></div>`; }
function wireActions(onSave, onDelete) {
  sheet.querySelector("[data-sh=cancel]").onclick = closeSheet;
  sheet.querySelector("[data-sh=save]").onclick = () => { if (D && D._bad) return toast("Check the price - it needs to be a number"); const m = onSave(); closeSheet(); render(); toast(m || "Saved"); };
  const d = sheet.querySelector("[data-sh=delete]"); if (d && onDelete) d.onclick = () => { const m = onDelete(); closeSheet(); render(); toast(m); }; }
function priceIn(id, label, v, unit, prefix = "") {
  return `<div><div class="lbl"><label for="${id}">${label}</label></div><div class="minput">${prefix ? `<span>${prefix}</span>` : ""}<input id="${id}" inputmode="decimal" value="${cents(v)}" autocomplete="off"><span>${unit}</span></div><div class="echo" id="${id}-echo" aria-live="polite"></div></div>`; }
function wirePrice(id, set, after) {
  const inp = sheet.querySelector("#" + id), echo = sheet.querySelector(`#${id}-echo`);
  const upd = () => { const v = parsePrice(inp.value);
    if (v == null) { echo.textContent = `Try something like 31.9 or ${CUR.sym}0.319`; echo.classList.add("bad"); D._bad = true; }
    else { set(v); D._bad = false; echo.classList.remove("bad"); echo.textContent = `= ${CUR.sym}${v.toFixed(3)} per kWh`; }
    after && after(); };
  inp.oninput = upd; upd(); }
function tstep(key, label, v) {
  return `<div><div class="lbl">${label}</div><div class="tstep" data-k="${key}"><button type="button" data-d="-30" aria-label="${label} 30 minutes earlier">&minus;</button><input type="time" step="1800" value="${toHHMM(v)}" aria-label="${label}"><button type="button" data-d="30" aria-label="${label} 30 minutes later">+</button></div></div>`; }
function wireTsteps(root, get, set, after) {
  root.querySelectorAll(".tstep").forEach((el) => {
    const k = el.dataset.k, inp = el.querySelector("input");
    el.querySelectorAll("button").forEach((b) => (b.onclick = () => { let v = (get(k) + Number(b.dataset.d) + 1440) % 1440; set(k, v); inp.value = toHHMM(v); after(); }));
    inp.onchange = () => { if (inp.value) { set(k, fromHHMM(inp.value)); after(); } }; }); }
function wrapNote(s, e) { return e <= s && !(s === 0 && e === 0) ? `Runs past midnight: <b>${fmtT(s)}</b> tonight until <b>${fmtT(e)}</b> tomorrow · ${len(s, e) / 60} h` : `${len(s, e) / 60} hours`; }

/* ----- a named price (rate) in the Buying or Selling lane */
function openRate(lk, id, preset) {
  const lane = plan[lk], ex = lane.rates.find((r) => r.id === id);
  D = ex ? clone(ex) : { id: nid(), label: "", price: lane.base.price, times: [{ start: 420, end: 540, days: "all" }], _new: true, ...(preset || {}) };
  D.times.forEach((t, i) => (t._open = D._new || D.times.length === 1));
  const L = LANES[lk];
  show(`<div class="sh-kicker">${lk === "buy" ? "Buying price" : "Feed-in price"}</div>
    <div class="sh-head" id="hd"><span class="sw-c"></span><input class="title" id="shTitle" placeholder="${lk === "buy" ? "Name, e.g. Peak" : "Name, e.g. Evening feed-in"}" value="${esc(D.label)}" aria-label="Name"></div>
    <div class="sh-body">
      ${priceIn("pr", lk === "buy" ? "You pay" : "You earn", D.price, CUR.minor + "/kWh")}
      <div><div class="lbl">When</div><div class="tlist" id="tl"></div><button class="linkbtn" id="addT">+ Add another time</button></div>
      <div class="preview"><div class="lbl"><span>${lk === "buy" ? "Buying" : "Selling"} after this change</span><span>${anySplit({ ...plan, [lk]: { ...lane, rates: [...lane.rates.filter((r) => r.id !== D.id), D] } }) ? (view === "we" ? "weekends" : "weekdays") : ""}</span></div><div id="pv"></div></div>
      <div class="sentence" id="sent"></div>
      ${lk === "buy" ? `<details class="more" ${D.step ? "open" : ""}><summary>Price changes after some kWh a day?</summary><div>
        <div class="two"><div><div class="lbl"><label for="stk">After</label></div><div class="minput"><input id="stk" inputmode="decimal" placeholder="none" value="${D.step ? D.step.kwh : ""}"><span>kWh a day</span></div></div>
        ${priceIn("stp", "Price becomes", D.step ? D.step.price : D.price, CUR.minor + "/kWh")}</div></div></details>` : ""}
    </div>${actions(!D._new)}`, D._new ? "#shTitle" : "#pr");
  const hd = sheet.querySelector("#hd"), title = sheet.querySelector("#shTitle");
  const after = () => {
    hd.style.setProperty("--c", colorFor(lk, lane, D)); sheet.querySelector("#tl").style.setProperty("--c", colorFor(lk, lane, D));
    sheet.querySelector("#pv").innerHTML = stripHTML(lk, lane, view, { draft: D, preview: true });
    // what does this take from other prices?
    const before = laneArr(lane, view), taken = {};
    D.times.forEach((t) => { if (dayOk(t.days, view)) eachMin(t.start, t.end, (m) => { if (before[m] !== D.id && before[m] !== lane.base.id) taken[before[m]] = 1; }); });
    const names = Object.keys(taken).map((k) => rateById(lane, k).label);
    const when = D.times.map((t) => `<b>${rng(t.start, t.end)}</b>${t.days !== "all" ? " on " + DAYS[t.days] : ""}`).join(" and ");
    const pv = D.price <= .0005 && lk === "buy" ? "nothing" : fp(D.price) + "/kWh";
    sheet.querySelector("#sent").innerHTML = (lk === "buy" ? `Power costs <b>${pv}</b>` : `Exports earn <b>${pv}</b>`) + ` ${when || "(no times)"}${D.times.every((t) => t.days === "all") ? ", every day" : ""}. Other times stay as they are.`
      + (names.length ? `<span class="warn">This takes over part of ${esc(names.join(" and "))}.</span>` : "")
      + `<span style="display:block;color:var(--secondary-text-color);font-size:12.5px;margin-top:4px">${lk === "buy" ? "Selling" : "Buying"} prices are not affected.</span>`; };
  const drawTimes = () => {
    const tl = sheet.querySelector("#tl");
    tl.innerHTML = D.times.map((t, i) => `<div class="trow ${t._open ? "open" : ""}"><div class="tl">
      <button class="tchip" data-ti="${i}" aria-expanded="${!!t._open}">${rng(t.start, t.end)} <small>${DAYS[t.days || "all"]}</small><span class="pen">${ic("pencil", "sm")}</span></button>
      ${D.times.length > 1 ? `<button class="icon-btn" data-trm="${i}" aria-label="Remove ${rng(t.start, t.end)}">${ic("del", "sm")}</button>` : ""}</div>
      ${t._open ? `<div class="tedit" data-row="${i}"><div class="times">${tstep("start", "From", t.start)}${tstep("end", "Until", t.end)}</div>
        <div class="wrapnote" id="wn${i}">${wrapNote(t.start, t.end)}</div>
        ${t.days !== "all" || t._days ? `<div class="dayseg" role="group" aria-label="Which days">${["all", "weekdays", "weekends"].map((d) => `<button data-days="${d}" aria-pressed="${t.days === d}">${d === "all" ? "Every day" : DAYS[d][0].toUpperCase() + DAYS[d].slice(1)}</button>`).join("")}</div>`
          : `<button class="linkbtn" data-somedays="${i}">Only on some days?</button>`}</div>` : ""}</div>`).join("");
    tl.querySelectorAll("[data-ti]").forEach((b) => (b.onclick = () => { const t = D.times[+b.dataset.ti]; t._open = !t._open; drawTimes(); }));
    tl.querySelectorAll("[data-trm]").forEach((b) => (b.onclick = () => { D.times.splice(+b.dataset.trm, 1); drawTimes(); }));
    tl.querySelectorAll("[data-somedays]").forEach((b) => (b.onclick = () => { D.times[+b.dataset.somedays]._days = true; drawTimes(); }));
    tl.querySelectorAll(".tedit").forEach((ed) => {
      const i = +ed.dataset.row, t = D.times[i];
      wireTsteps(ed, (k) => t[k], (k, v) => (t[k] = v), () => { ed.querySelector(".wrapnote").innerHTML = wrapNote(t.start, t.end); ed.parentElement.querySelector(".tchip").firstChild.textContent = rng(t.start, t.end) + " "; after(); });
      ed.querySelectorAll("[data-days]").forEach((b) => (b.onclick = () => { t.days = b.dataset.days; drawTimes(); })); });
    after(); };
  sheet.querySelector("#addT").onclick = () => { D.times.forEach((t) => (t._open = false)); D.times.push({ start: 420, end: 540, days: "all", _open: true }); drawTimes(); };
  title.oninput = () => (D.label = title.value);
  wirePrice("pr", (v) => (D.price = v), after);
  if (lk === "buy") { const stk = sheet.querySelector("#stk");
    const st = () => { const k = parseFloat(stk.value); D.step = k > 0 ? { kwh: k, price: D._stp ?? D.price } : null; };
    stk.oninput = st; wirePrice("stp", (v) => { D._stp = v; if (D.step) D.step.price = v; }); }
  drawTimes();
  wireActions(() => {
    const { _new, _bad, _stp, ...r } = D; r.label = r.label.trim() || (lk === "buy" ? "Custom price" : "Feed-in " + cents(r.price) + CUR.minor);
    r.times = r.times.map(({ _open, _days, ...t }) => t);
    lane.rates = [...lane.rates.filter((x) => x.id !== r.id), r]; // edited one goes last, so it wins overlaps
    return `${r.label} saved`; },
  () => { lane.rates = lane.rates.filter((x) => x.id !== D.id); return `${D.label} removed. Those times are back to ${lane.base.label}.`; }); }

/* ----- the "all other times" price of a lane */
function openBase(lk) {
  const lane = plan[lk]; D = clone(lane.base);
  show(`<div class="sh-kicker">${lk === "buy" ? "Buying price" : "Feed-in price"} · all other times</div>
    <div class="sh-head" id="hd" style="--c:${colorFor(lk, lane, D)}"><span class="sw-c"></span><input class="title" id="shTitle" value="${esc(D.label)}" aria-label="Name"></div>
    <div class="sh-body">${priceIn("pr", lk === "buy" ? "You pay" : "You earn", D.price, CUR.minor + "/kWh")}
      <div class="sentence">This price fills every time not covered by another ${lk === "buy" ? "price" : "feed-in price"}. Right now that is: <b>${timesText(lane, D, true)}</b>.<br><small style="color:var(--secondary-text-color)">Tip: on most bills this is the line with the most hours, like Shoulder.</small></div>
    </div>${actions(false)}`, "#pr");
  sheet.querySelector("#shTitle").oninput = (e) => (D.label = e.target.value);
  wirePrice("pr", (v) => (D.price = v), () => sheet.querySelector("#hd").style.setProperty("--c", colorFor(lk, lane, D)));
  wireActions(() => { const { _bad, ...b } = D; b.label = b.label.trim() || "Standard"; lane.base = b; }); }

/* ----- extras */
function sensorOptions(sel) {
  const st = (api.hass() || {}).states || {}, score = (s) => (/export|feed|sold|to_grid|sell/i.test(s.entity_id + " " + (s.attributes.friendly_name || "")) ? 0 : 1);
  const list = Object.values(st).filter((s) => s.entity_id.startsWith("sensor.") && s.attributes && s.attributes.device_class === "energy")
    .sort((x, y) => score(x) - score(y) || String(x.attributes.friendly_name || x.entity_id).localeCompare(String(y.attributes.friendly_name || y.entity_id))).slice(0, 300);
  if (sel && !list.some((s) => s.entity_id === sel)) list.unshift({ entity_id: sel, attributes: {} });
  return `<option value="">Don't count, assume always on</option>` + list.map((s) => `<option value="${esc(s.entity_id)}"${s.entity_id === sel ? " selected" : ""}>${esc(s.attributes.friendly_name || s.entity_id)} (${esc(s.entity_id)})</option>`).join(""); }
/* Home Assistant's own entity picker (search, icons, names). Loaded on demand; the plain list stays as a fallback. */
async function haPicker() {
  if (customElements.get("ha-selector")) return true;
  try {
    if (window.loadCardHelpers) { const h = await window.loadCardHelpers(); const c = await h.createCardElement({ type: "entities", entities: [] }); if (c && c.constructor.getConfigElement) await c.constructor.getConfigElement(); }
    await Promise.race([customElements.whenDefined("ha-selector"), new Promise((res) => setTimeout(res, 3000))]);
  } catch (e) { /* fall back to the plain list */ }
  return !!customElements.get("ha-selector"); }
async function mountEntityPicker(host, value, onPick) {
  const hass = api.hass(); if (!host || !hass || !(await haPicker()) || !host.isConnected) return;
  const el = document.createElement("ha-selector");
  el.hass = hass; el.selector = { entity: { filter: { domain: "sensor", device_class: "energy" } } }; el.value = value || ""; el.required = false;
  el.addEventListener("value-changed", (e) => { e.stopPropagation(); onPick(e.detail.value || null); });
  host.replaceChildren(el); host.classList.add("ha-pick"); }
function openAddExtra() {
  show(`<div class="sh-head"><h2 id="shTitle">Add an extra</h2></div><div class="sh-body"><div class="choices">
    ${Object.entries(XT).map(([k, T]) => `<button class="choice" data-x="${k}" style="--c:${T.c}"><span class="ic">${ic(T.icon)}</span><span><b>${T.name}</b><small>${T.desc}</small></span></button>`).join("")}
    </div><div class="sentence" style="font-size:13px">Controlled load (a separate meter for hot water) would go here later as its own small price list.</div></div>
    <div class="sh-actions"><span class="spacer"></span><button class="btn" data-sh="cancel">Cancel</button></div>`, ".choice");
  sheet.querySelector("[data-sh=cancel]").onclick = closeSheet;
  sheet.querySelectorAll("[data-x]").forEach((b) => (b.onclick = () => openExtra(null, b.dataset.x))); }
function openExtra(id, type) {
  const ex = plan.extras.find((x) => x.id === id);
  type = ex ? ex.type : type; const T = XT[type];
  const defaults = { export_bonus: { label: "Export top-up", price: 0.08, start: 1080, end: 1200, days: "all", cap_kwh: null },
    daily_credit: { label: "Daily credit", amount: 1, start: 1080, end: 1200, days: "all", limit_kwh_h: 0.03 }, supply: { label: "Daily supply charge", amount: 1.0 } };
  D = ex ? clone(ex) : { id: nid("x"), type, ...defaults[type], _new: true };
  let body = "";
  if (type === "export_bonus") body = `${priceIn("pr", "Extra you earn, on top of feed-in", D.price, CUR.minor + "/kWh", "+")}
    <div><div class="lbl">When</div><div class="times">${tstep("start", "From", D.start)}${tstep("end", "Until", D.end)}</div><div class="wrapnote" id="wn" style="margin-top:6px"></div></div>
    <div class="toggle-row"><div class="txt"><label for="capOn">Only for the first few kWh in this window</label><small>Bills often call this “Step 1”. The count starts again each time the window opens.</small></div><label class="sw"><input type="checkbox" id="capOn" ${D.cap_kwh ? "checked" : ""}><span class="tr"></span><span class="th"></span></label></div>
    <div id="capBox" ${D.cap_kwh ? "" : "hidden"} style="display:${D.cap_kwh ? "grid" : "none"};gap:10px">
      <div><div class="lbl"><label for="cap">Up to</label></div><div class="minput"><input id="cap" inputmode="decimal" value="${D.cap_kwh || 5}"><span>kWh per window</span></div></div>
      <div><div class="lbl"><label for="csen">Count exports with</label></div><div class="minput" id="csenw"><select id="csen">${sensorOptions(D.cap_sensor)}</select></div><div class="fhelp">Any meter that adds up exported kWh, daily or lifetime. Leave empty to assume every window gets the full amount.</div></div></div>`;
  else if (type === "daily_credit") body = `<div><div class="lbl"><label for="amt">You get</label></div><div class="minput"><span>${CUR.sym}</span><input id="amt" inputmode="decimal" value="${D.amount.toFixed(2)}"><span>a day</span></div></div>
    <div><div class="lbl">If you use almost no grid power</div><div class="times">${tstep("start", "From", D.start)}${tstep("end", "Until", D.end)}</div><div class="wrapnote" id="wn" style="margin-top:6px"></div></div>
    <details class="more"><summary>What counts as “almost no”?</summary><div><div class="minput"><input id="lim" inputmode="decimal" value="${D.limit_kwh_h}" aria-label="Limit"><span>kWh per hour or less</span></div></div></details>`;
  else body = `<div><div class="lbl"><label for="amt">You pay</label></div><div class="minput"><span>${CUR.sym}</span><input id="amt" inputmode="decimal" value="${D.amount}"><span>a day</span></div></div>`;
  show(`<div class="sh-kicker">Extra · ${T.name}</div><div class="sh-head" style="--c:${T.c}"><span class="sw-c"></span><input class="title" id="shTitle" value="${esc(D.label)}" aria-label="Name"></div>
    <div class="sh-body">${body}<div class="sentence" id="sent"></div></div>${actions(!D._new, "Remove")}`, "#shTitle");
  const sent = sheet.querySelector("#sent"), wn = sheet.querySelector("#wn");
  const after = () => {
    if (wn) wn.innerHTML = wrapNote(D.start, D.end);
    if (type === "export_bonus") { const fit = at(plan.sell, D.start, "wd");
      sent.innerHTML = `From <b>${fmtT(D.start)}</b> to <b>${fmtT(D.end)}</b>, exports earn an extra <b>${fp(D.price)}</b>, so <b>${fp(fit.price + D.price)}</b> in total with ${esc(fit.label)}${D.cap_kwh ? `, for the first <b>${D.cap_kwh} kWh</b> exported in this window. After that it's back to ${fp(fit.price)}` : ""}.`; }
    else if (type === "daily_credit") sent.innerHTML = `Get <b>${money(D.amount || 0)}</b> on days your grid use stays at or under <b>${D.limit_kwh_h} kWh</b> each hour from <b>${fmtT(D.start)}</b> to <b>${fmtT(D.end)}</b>.`;
    else sent.innerHTML = `A fixed <b>${money(D.amount || 0)}</b> each day for being connected, whatever you use.`; };
  sheet.querySelector("#shTitle").oninput = (e) => (D.label = e.target.value);
  if (type === "export_bonus") { wirePrice("pr", (v) => (D.price = v), after);
    const on = sheet.querySelector("#capOn"), box = sheet.querySelector("#capBox"), cap = sheet.querySelector("#cap");
    on.onchange = () => { box.hidden = !on.checked; box.style.display = on.checked ? "grid" : "none"; D.cap_kwh = on.checked ? parseFloat(cap.value) || 5 : null; after(); };
    cap.oninput = () => { D.cap_kwh = parseFloat(cap.value) || null; after(); };
    sheet.querySelector("#csen").onchange = (e) => (D.cap_sensor = e.target.value || null);
    mountEntityPicker(sheet.querySelector("#csenw"), D.cap_sensor, (v) => (D.cap_sensor = v)); }
  const amt = sheet.querySelector("#amt"); if (amt) amt.oninput = () => { D.amount = parseDollars(amt.value) || 0; after(); };
  const lim = sheet.querySelector("#lim"); if (lim) lim.oninput = () => { D.limit_kwh_h = parseFloat(lim.value) || 0; after(); };
  wireTsteps(sheet, (k) => D[k], (k, v) => (D[k] = v), after); after();
  wireActions(() => { const { _new, _bad, ...x } = D; x.label = x.label.trim() || T.name;
    plan.extras = ex ? plan.extras.map((y) => (y.id === x.id ? x : y)) : [...plan.extras, x]; return `${x.label} saved`; },
  () => { plan.extras = plan.extras.filter((y) => y.id !== D.id); return `${D.label} removed`; }); }

/* ---------- several plans: switch between them, add, copy, schedule a switch-over ---------- */
async function flush() {
  if (!saveT) return; clearTimeout(saveT); saveT = null;
  const body = clone(plan), j = JSON.stringify(body), ri = renameIds; renameIds = null; await api.save(body, curId, ri); savedJson = j; }
async function doOp(type, data, msg) {
  try { await flush(); const r = await api.op(type, data); closeSheet(); apply(r, false); if (msg) toast(msg); }
  catch (e) { toast((e && e.message) || "That didn't work"); } }
/* ---------- toolbar: plan picker, new plan, edit ---------- */
const sensorOf = (x) => (x && x.entities && x.entities.buy) || "";
function renderTop() {
  if (!tbx) return;
  const NEW = [["blank", "Blank plan", "Start from one price"], ["globird_zerohero", "GloBird ZeroHero example", "Peak, free and feed-in times filled in"], ["copy", `Copy of “${esc(plan.name)}”`, "Same prices, edit from there"]];
  tbx.innerHTML = `<div class="tb-pick"><button class="tb-cur" data-tb="pick" aria-haspopup="listbox" aria-expanded="${menu === "pick"}" aria-label="Plan: ${esc(plan.name)}. Switch plan"><span class="tb-nm">${esc(plan.name)}</span>${ic("chev", "tb-chev")}</button>
      ${menu === "pick" ? `<div class="tb-menu" role="listbox" aria-label="Plans">${plans.map((x) => `<button role="option" aria-selected="${x.id === curId}" data-pl="${x.id}"><span class="tm-t">${esc(x.name)}</span><span class="tm-s">${esc(sensorOf(x))}</span>${x.id === curId ? ic("check", "tm-ok") : ""}</button>`).join("")}</div>` : ""}</div>
    <button class="tb-btn" data-open-name title="Edit plan" aria-label="Edit plan">${ic("pencil", "sm")}</button>
    <span class="tb-sp"></span>
    <div class="tb-pick"><button class="tb-btn" data-tb="new" aria-haspopup="menu" aria-expanded="${menu === "new"}" aria-label="New plan">${ic("plus")}<span class="tb-lbl">New plan</span></button>
      ${menu === "new" ? `<div class="tb-menu right" role="menu" aria-label="New plan">${NEW.map(([k, t, d]) => `<button role="menuitem" data-new="${k}"><span class="tm-t">${t}</span><span class="tm-s">${d}</span></button>`).join("")}</div>` : ""}</div>`;
}
function setMenu(m) { menu = m; renderTop(); const f = tbx && tbx.querySelector(".tb-menu [aria-selected=true], .tb-menu button"); if (f) f.focus(); }
if (tbx) {
  tbx.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tb]"), pl = e.target.closest("[data-pl]"), nw = e.target.closest("[data-new]");
    if (pl) { setMenu(null); if (pl.dataset.pl !== curId) doOp("get", { plan_id: pl.dataset.pl }); return; }
    if (nw) { setMenu(null); opener = tbx.querySelector("[data-tb=new]"); return openNew(nw.dataset.new); }
    if (e.target.closest("[data-open-name]")) { setMenu(null); opener = e.target.closest("button"); return openName(); }
    if (t) return setMenu(menu === t.dataset.tb ? null : t.dataset.tb);
  });
  root.addEventListener("click", (e) => { if (menu && !e.composedPath().includes(tbx)) setMenu(null); });
  document.addEventListener("click", (e) => { if (menu && !e.composedPath().includes(tbx)) setMenu(null); });
  tbx.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu) { e.stopPropagation(); const m = menu; setMenu(null); const b = tbx.querySelector(`[data-tb=${m}]`); if (b) b.focus(); }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && menu) { e.preventDefault(); const it = [...tbx.querySelectorAll(".tb-menu button")], i = it.indexOf(root.activeElement); const n = it[(i + (e.key === "ArrowDown" ? 1 : -1) + it.length) % it.length]; if (n) n.focus(); }
  });
}

const idSlug = (x) => (x || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
function openNew(kind) {
  const taken = new Set(plans.map((x) => x.name));
  const uniq = (n) => { let o = n, i = 2; while (taken.has(o)) o = `${n} (${i++})`; return o; };
  const from = { blank: "A blank plan", globird_zerohero: "The GloBird ZeroHero example", copy: `A copy of “${esc(plan.name)}”` }[kind];
  D = { name: uniq(kind === "copy" ? `${plan.name} copy` : kind === "blank" ? "New plan" : "GloBird ZeroHero"), ids: null };
  const usedIds = new Set(plans.map(prefixOf));
  show(`<div class="sh-head"><h2 id="shTitle">New plan</h2></div><div class="sh-body">
    <div class="hint">Starting from: <b>${from}</b>. You can change everything afterwards.</div>
    <div><div class="lbl"><label for="nn">Name</label></div><div class="minput"><input id="nn" value="${esc(D.name)}" autocomplete="off"></div></div>
    ${idField("ni", idSlug(D.name))}
  </div><div class="sh-actions"><span class="spacer"></span><button class="btn" data-sh="cancel">Cancel</button><button class="btn fill" data-sh="create">Create plan</button></div>`, "#nn");
  const nn = sheet.querySelector("#nn"), ni = sheet.querySelector("#ni"), nih = sheet.querySelector("#nih");
  const upd = () => { const id = idSlug(ni.value) || idSlug(nn.value) || "plan";
    nih.innerHTML = usedIds.has(id) ? `Already used by another plan, so <code>_2</code> is added.` : `For example <code>sensor.${id}_buy_price</code>`;
    nih.classList.toggle("warn", usedIds.has(id)); };
  nn.oninput = () => { D.name = nn.value; if (D.ids == null) ni.value = idSlug(nn.value); upd(); };
  ni.oninput = () => { D.ids = ni.value; upd(); };
  ni.onblur = () => { ni.value = idSlug(ni.value) || idSlug(nn.value); };
  upd();
  sheet.querySelector("[data-sh=cancel]").onclick = closeSheet;
  sheet.querySelector("[data-sh=create]").onclick = () => {
    const name = nn.value.trim() || "New plan", id = idSlug(ni.value) || idSlug(name);
    doOp("plan_create", { ...(kind === "copy" ? { copy_from: curId } : { template: kind }), name, id_prefix: id }, `“${name}” added`); }; }

const prefixOf = (x) => { const b = (x && x.entities && x.entities.buy) || ""; return /^sensor\.(.+)_buy_price$/.test(b) ? b.slice(7, -10) : ""; };
function idField(id, value) {
  return `<div><div class="lbl"><label for="${id}">Sensor prefix</label></div><div class="minput"><input id="${id}" value="${esc(value)}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
    <div class="fhelp" id="${id}h"></div></div>`; }
function openName() {
  const me = plans.find((x) => x.id === curId), cur = prefixOf(me);
  D = { name: plan.name };
  const used = new Set(plans.filter((x) => x.id !== curId).map(prefixOf));
  show(`<div class="sh-head"><h2 id="shTitle">Edit plan</h2></div><div class="sh-body">
    <div><div class="lbl"><label for="pn">Name</label></div><div class="minput"><input id="pn" value="${esc(D.name)}" autocomplete="off"></div></div>
    ${cur ? idField("pi", cur) : ""}
    <div class="tpl"><div class="lbl">Or start again from</div><button class="btn" data-tpl="blank">A blank plan</button><button class="btn" data-tpl="zh">GloBird ZeroHero example</button></div></div>${actions(true, "Delete plan")}`, "#pn");
  const del = sheet.querySelector("[data-sh=delete]");
  if (plans.length < 2) { del.disabled = true; del.title = "You need at least one plan. Add another one first."; }
  if (del) del.onclick = () => confirmBox(`Delete “${esc(plan.name)}”?`, "This plan, its device and its sensors will be permanently deleted. Anything using those sensors will stop working.", "Delete",
    () => doOp("plan_delete", { plan_id: curId }, `“${plan.name}” deleted`));
  sheet.querySelectorAll("[data-tpl]").forEach((b) => (b.onclick = () => confirmBox("Replace this plan's prices?",
    `All of “${esc(plan.name)}”'s prices and times will be replaced with ${b.dataset.tpl === "zh" ? "the GloBird ZeroHero example" : "a blank plan"}. Its name, sensors and battery settings stay.`, "Replace", () => {
    const keep = plan.bat, nm = plan.name; plan = b.dataset.tpl === "zh" ? zeroHero() : blankPlan(); plan.name = nm; plan.bat = { ...plan.bat, connected: keep.connected, reserve: keep.reserve };
    closeSheet(); render(); toast("Plan replaced"); })));
  const pi = sheet.querySelector("#pi"), pih = sheet.querySelector("#pih");
  const upd = () => { if (!pi) return; const id = idSlug(pi.value) || cur;
    pih.innerHTML = id === cur ? `For example <code>sensor.${id}_buy_price</code>`
      : `${used.has(id) ? "Already used by another plan, so <code>_2</code> is added. " : ""}Anything using the old sensors (Energy dashboard, cards, automations) will need updating.`;
    pih.classList.toggle("warn", id !== cur); };
  sheet.querySelector("#pn").oninput = (e) => (D.name = e.target.value);
  if (pi) { pi.oninput = upd; pi.onblur = () => { pi.value = idSlug(pi.value) || cur; upd(); }; upd(); }
  wireActions(() => { plan.name = D.name.trim() || "My plan"; const id = pi && idSlug(pi.value);
    if (id && id !== cur) { renameIds = id; return "Saved. Sensor ids changed"; } }); }
function openJSON(title, obj) {
  show(`<div class="sh-head"><h2 id="shTitle">${title}</h2></div><div class="sh-body"><pre class="json">${esc(JSON.stringify(obj, null, 2))}</pre></div><div class="sh-actions"><span class="spacer"></span><button class="btn fill" data-sh="cancel">Close</button></div>`, "[data-sh]");
  sheet.querySelector("[data-sh=cancel]").onclick = closeSheet; }

/* ----- battery times */
function batDefaults(kind) {
  const rs = wrapRuns(laneArr(plan.buy, today)).map((r) => ({ ...r, rate: rateById(plan.buy, r.id) }));
  const pick = (f) => (new Set(rs.map((r) => r.id)).size > 1 ? [...rs].sort(f)[0] : null);
  const cheap = pick((a, b) => a.rate.price - b.rate.price), dear = pick((a, b) => b.rate.price - a.rate.price), x = bonusX(plan)[0];
  const t = kind === "charge" ? (cheap ? [cheap.start, cheap.end % 1440] : [1320, 360]) : kind === "use" ? (dear ? [dear.start, dear.end % 1440] : [960, 1260]) : x ? [x.start, x.end] : [1080, 1200];
  return { start: t[0], end: t[1] }; }
function openAddBat(s, e) {
  const x = bonusX(plan)[0], has = s != null;
  show(`<div class="sh-kicker">Battery time${has ? ` · ${rng(s, e)}` : ""}</div><div class="sh-head"><h2 id="shTitle">What should the battery do?</h2></div><div class="sh-body"><div class="choices">
    ${Object.entries(BK).map(([k, K]) => `<button class="choice" data-k="${k}" style="--c:${K.c}"><span class="ic">${ic(K.icon)}</span><span><b>${K.name}</b><small>${k === "export" && x ? `Sell stored power, e.g. during ${esc(x.label)} (+${fp(x.price)})` : K.add}</small></span></button>`).join("")}
    </div></div><div class="sh-actions"><span class="spacer"></span><button class="btn" data-sh="cancel">Cancel</button></div>`, ".choice");
  sheet.querySelector("[data-sh=cancel]").onclick = closeSheet;
  sheet.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => openBat(null, b.dataset.k, has ? { start: s, end: e } : null))); }
function openBat(id, kind, pre) {
  const B = plan.bat, ex = B.windows.find((w) => w.id === id);
  D = ex ? clone(ex) : { id: nid("b"), kind, days: "all", ...batDefaults(kind), ...(pre || {}), _new: true };
  D = { target: 100, style: "full", maxKw: null, stopAt: B.reserve, days: "all", ...D };
  if (D.stopAt < B.reserve) D.stopAt = B.reserve;
  const draw = (focus) => {
    const K = BK[D.kind], c = K.c, kw = D.kind === "charge" ? "charging" : "export";
    let body = "";
    if (D.kind === "charge") body = `<div><div class="lbl"><label for="bt">Charge up to</label></div><div class="slider"><input type="range" class="rng" id="bt" min="10" max="100" step="5" value="${D.target}" style="--c:${c};${pctVar(D.target, 10, 100)}"><output id="btO" for="bt">${D.target}%</output></div></div>
      <div><div class="lbl" id="styL">How to charge</div><div class="stylepick" role="group" aria-labelledby="styL" style="--c:${c}">${Object.entries(STYLE).map(([k, [n, d]]) => `<button type="button" data-style="${k}" aria-pressed="${D.style === k}"><b>${n}</b><small>${d}</small></button>`).join("")}</div></div>`;
    else if (D.kind === "use") body = `<div class="quiet">Keeps <b>${B.reserve}%</b> in reserve for blackouts. Change that under <b>How the battery runs</b>.</div>`;
    else body = `<div><div class="lbl"><label for="bs">Stop exporting at</label></div><div class="slider"><input type="range" class="rng" id="bs" min="${B.reserve}" max="100" step="5" value="${D.stopAt}" style="--c:${c};${pctVar(D.stopAt, B.reserve, 100)}"><output id="bsO" for="bs">${D.stopAt}%</output></div>
      <div class="echo">Never below your ${B.reserve}% blackout reserve</div></div><div id="earn"></div>`;
    if (D.kind !== "use") body += `<details class="more" ${D.maxKw ? "open" : ""}><summary>Limit the ${kw} speed?</summary><div><div class="minput"><span>Up to</span><input id="kw" inputmode="decimal" placeholder="no limit" value="${D.maxKw ?? ""}" aria-label="Most kW"><span>kW</span></div></div></details>`;
    show(`<div class="sh-kicker">Battery time</div>
      <div class="sh-head" style="--c:${c}"><span class="sw-c"></span><h2 id="shTitle">${D.kind === "charge" ? "Charge the battery" : D.kind === "use" ? "Use the battery" : "Export to the grid"}</h2></div>
      <div class="sh-body">
        <div class="kindseg" role="group" aria-label="What the battery does">${Object.entries(BK).map(([k, X]) => `<button type="button" data-kind="${k}" aria-pressed="${D.kind === k}" style="--c:${X.c}">${ic(X.icon)}${X.short}</button>`).join("")}</div>
        <div><div class="lbl">When</div><div class="times">${tstep("start", "From", D.start)}${tstep("end", "Until", D.end)}</div><div class="wrapnote" id="wn" style="margin-top:6px"></div>
          ${D.days !== "all" || D._days ? `<div class="dayseg" role="group" aria-label="Which days" style="margin-top:10px">${["all", "weekdays", "weekends"].map((d) => `<button type="button" data-days="${d}" aria-pressed="${D.days === d}">${d === "all" ? "Every day" : DAYS[d][0].toUpperCase() + DAYS[d].slice(1)}</button>`).join("")}</div>`
            : `<button class="linkbtn" data-somedays="1">Only on some days?</button>`}</div>
        ${body}
        <div class="preview"><div class="lbl"><span>Your day after this change</span><span>${D.days === "weekends" || (D.days === "all" && view === "we") ? "weekends" : "weekdays"}</span></div><div class="pvstack" id="pv"></div></div>
        <div class="sentence" id="sent"></div>
      </div>${actions(!D._new)}`, focus || (D._new ? `[data-kind="${D.kind}"]` : ".tstep input"));
    const after = () => {
      const dt = D.days === "weekends" ? "we" : D.days === "weekdays" ? "wd" : view;
      sheet.querySelector("#wn").innerHTML = wrapNote(D.start, D.end);
      sheet.querySelector("#pv").innerHTML = `<div class="pvl">Buying</div>${stripHTML("buy", plan.buy, dt, { preview: true, faint: true })}<div class="pvl">Battery</div>${batStrip(B.auto ? [] : B.windows, dt, { draft: D, preview: true })}`;
      const e = sheet.querySelector("#earn"); if (e) e.innerHTML = earnHTML(D, dt);
      // overlaps: this one wins over earlier windows; later windows win over this one
      const list = B.auto ? [] : B.windows, idx = list.findIndex((w) => w.id === D.id);
      const earlier = idx >= 0 ? list.slice(0, idx) : list, later = idx >= 0 ? list.slice(idx + 1) : [];
      const both = (w) => { for (const d of ["wd", "we"]) { if (!dayOk(D.days, d) || !dayOk(w.days, d)) continue; const o = new Array(1440).fill(0);
        eachMin(D.start, D.end, (m) => { if (inWin(m, w.start, w.end)) o[m] = 1; }); const r = wrapRuns(o).filter((x) => x.id === 1); if (r.length) return r[0]; } return null; };
      const takes = earlier.map((w) => [w, both(w)]).filter(([, r]) => r), lose = later.map((w) => [w, both(w)]).filter(([, r]) => r);
      const when = `From <b>${fmtT(D.start)}</b> to <b>${fmtT(D.end)}</b>${D.days === "all" ? ", every day" : " on " + DAYS[D.days]}`;
      const lim = D.maxKw && D.kind !== "use" ? `, no faster than <b>${D.maxKw} kW</b>` : "";
      sheet.querySelector("#sent").innerHTML = (D.kind === "charge" ? `${when}, charge the battery up to <b>${D.target}%</b> ${STYLE[D.style][2]}${lim}.`
        : D.kind === "use" ? `${when}, run the house from the battery. It stops at your <b>${B.reserve}%</b> blackout reserve.`
        : `${when}, send stored power to the grid until the battery is down to <b>${D.stopAt}%</b>${lim}.`)
        + (takes.length ? `<span class="warn">This takes over part of ${takes.map(([w, r]) => `${esc(winTitle(w))} (${rng(r.start, r.end)})`).join(" and ")}.</span>` : "")
        + lose.map(([w, r]) => `<span class="warn">${esc(winTitle(w))} takes over ${rng(r.start, r.end)} of this one, because it comes later.</span>`).join("")
        + `<span style="display:block;color:var(--secondary-text-color);font-size:12.5px;margin-top:4px">All other times, the battery runs as normal.</span>`; };
    sheet.querySelectorAll("[data-kind]").forEach((b) => (b.onclick = () => { D.kind = b.dataset.kind; draw(`[data-kind="${D.kind}"]`); }));
    sheet.querySelectorAll("[data-style]").forEach((b) => (b.onclick = () => { D.style = b.dataset.style; sheet.querySelectorAll("[data-style]").forEach((x) => x.setAttribute("aria-pressed", x === b)); after(); }));
    sheet.querySelectorAll("[data-days]").forEach((b) => (b.onclick = () => { D.days = b.dataset.days; draw(`[data-days="${D.days}"]`); }));
    const sd = sheet.querySelector("[data-somedays]"); if (sd) sd.onclick = () => { D._days = true; draw('[data-days="all"]'); };
    const slide = (id, key, lo, hi) => { const r = sheet.querySelector("#" + id); if (!r) return;
      r.oninput = () => { D[key] = +r.value; r.style.setProperty("--p", ((D[key] - lo) / (hi - lo)) * 100 + "%"); sheet.querySelector(`#${id}O`).textContent = D[key] + "%"; after(); }; };
    slide("bt", "target", 10, 100); slide("bs", "stopAt", B.reserve, 100);
    const kwI = sheet.querySelector("#kw"); if (kwI) kwI.oninput = () => { const v = parseFloat(kwI.value); D.maxKw = v > 0 ? v : null; after(); };
    wireTsteps(sheet, (k) => D[k], (k, v) => (D[k] = v), after); after();
    wireActions(() => {
      const item = { id: D.id, kind: D.kind, start: D.start, end: D.end, days: D.days || "all" };
      if (D.kind === "charge") Object.assign(item, { target: D.target, style: D.style, maxKw: D.maxKw || null });
      if (D.kind === "export") Object.assign(item, { stopAt: Math.max(D.stopAt, B.reserve), maxKw: D.maxKw || null });
      const i = B.windows.findIndex((w) => w.id === item.id);   // edits keep their place; new times go last, so they win overlaps
      if (i >= 0) B.windows[i] = item; else B.windows.push(item);
      if (B.auto) { B.auto = false; return "Saved. Follow my prices is off now, so your own times are used."; }
      return `${BK[item.kind].name} ${rng(item.start, item.end)} saved`; },
    () => { B.windows = B.windows.filter((w) => w.id !== D.id); return "Removed. Those times are back to normal."; }); };
  draw(); }
function customiseBat() { plan.bat.windows = seedWins(); plan.bat.auto = false; }
function rerender(focusId) { render(); const el = focusId && root.getElementById(focusId); if (el) el.focus({ preventScroll: true }); }

/* ================================================================ events */
const QUICK = { Peak: { label: "Peak", price: 0.45, times: [{ start: 960, end: 1260, days: "all" }] },
  "Off-peak": { label: "Off-peak", price: 0.15, times: [{ start: 1320, end: 420, days: "all" }] },
  Shoulder: { label: "Shoulder", price: 0.25, times: [{ start: 420, end: 960, days: "all" }] } };
if (!cardMode) {
app.addEventListener("click", (e) => {
  const cn = e.target.closest("[data-conn]"); if (cn) { plan.bat.connected = cn.dataset.conn === "1"; return render(); }
  const a = e.target.closest("[data-act]"), o = e.target.closest("[data-open]"), q = e.target.closest("[data-quick]");
  if (a) { const k = a.dataset.act;
    if (k === "tab-prices") tab = "prices"; if (k === "tab-battery") tab = "battery";
    if (k === "view-wd") view = "wd"; if (k === "view-we") view = "we";
    return render(); }
  opener = e.target.closest("button");
  if (q) return openRate("buy", null, clone(QUICK[q.dataset.quick]));
  if (!o) return;
  const k = o.dataset.open, lk = o.dataset.lane, id = o.dataset.id;
  if (k === "rate") { if (id && plan[lk].base.id === id) return openBase(lk); return openRate(lk, id || null); }
  if (k === "base") return openBase(lk);
  if (k === "extra") return openExtra(id);
  if (k === "addextra") return openAddExtra();
  if (k === "name") return openName();
  if (k === "batlocked") return toast('These follow your prices. Tap "Customise these times" to change them.');
  if (k === "bat") return openBat(id);
  if (k === "addbat") return o.dataset.s != null ? openAddBat(+o.dataset.s, +o.dataset.e) : openAddBat();
  if (k === "customise") { customiseBat(); rerender(); const r = app.querySelector(".row.bw"); if (r) r.focus({ preventScroll: true }); return toast("Now you can change the times"); } });
app.addEventListener("input", (e) => { const t = e.target; if (t.dataset.bat !== "reserve") return;
  plan.bat.reserve = +t.value; t.style.setProperty("--p", (plan.bat.reserve / 90) * 100 + "%"); t.setAttribute("aria-valuetext", t.value + " percent");
  root.getElementById("bResO").textContent = t.value + "%"; });
app.addEventListener("change", (e) => { const t = e.target, k = t.dataset.bat; if (!k) return; const B = plan.bat;
  if (k === "reserve") { B.reserve = +t.value; B.windows.forEach((w) => { if (w.kind === "export" && w.stopAt < B.reserve) w.stopAt = B.reserve; }); return rerender("bRes"); }
  if (k === "auto") {
    if (t.checked) { B.auto = true; rerender("bAuto"); return toast(B.windows.length ? "Following your prices again. Your own times are kept for later." : "Following your prices"); }
    if (!B.windows.length) B.windows = seedWins(); B.auto = false; rerender("bAuto"); return toast("Now you can change the times"); }
  if (k === "xbonus") { B.exportBonus = t.checked; rerender("bX"); return toast(t.checked ? "The battery will also export during your bonus window" : "No longer exporting during your bonus window"); } });
scrim.addEventListener("click", (e) => { if (e.target === scrim) closeSheet(); });
var onKey = (e) => { if (e.key !== "Escape") return;
  if (e.defaultPrevented || e.composedPath().some((n) => n.tagName && /^(HA-SELECTOR|HA-ENTITY-PICKER|HA-GENERIC-PICKER|HA-PICKER|HA-BOTTOM-SHEET|HA-DIALOG|WA-)/.test(n.tagName))) return;   /* Escape inside HA's picker closes only the picker */
  if (cnf) { e.stopPropagation(); closeConfirm(); const d = sheet.querySelector("[data-sh=delete]"); if (d) d.focus(); return; } if (scrim && scrim.classList.contains("open")) closeSheet(); };
}
let tt; function toast(m) { const t = root.getElementById("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2800); }

/* Hide any label that does not fully fit its segment (never show a clipped "1.9c"). The segment's tooltip, aria-label and the list below keep the info. */
let ovLeft = null;                                     // remembered scroll position of the day strips
function setupOverview() {
  const sc = root.getElementById("ovscroll");
  if (!sc || sc.dataset.bound) return;
  sc.dataset.bound = "1";
  const fade = () => { const max = sc.scrollWidth - sc.clientWidth;
    sc.classList.toggle("fade-l", sc.scrollLeft > 4); sc.classList.toggle("fade-r", max - sc.scrollLeft > 4); placeLabels(sc); };
  const jump = sc.parentElement.querySelector(".jump");
  if (jump) jump.onclick = () => { const area = sc.querySelector(".dayarea");
    sc.scrollTo({ left: area.offsetLeft + area.offsetWidth * (nowMin / 1440) - sc.clientWidth / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  if (sc.scrollWidth > sc.clientWidth + 1) {
    const area = sc.querySelector(".dayarea"), nowX = area.offsetLeft + area.offsetWidth * (nowMin / 1440);
    sc.style.scrollSnapType = "none";                  // place it exactly, then let snapping help the user
    sc.scrollLeft = ovLeft != null ? ovLeft : Math.max(0, nowX - sc.clientWidth / 2);   // first time: centre on now
    requestAnimationFrame(() => (sc.style.scrollSnapType = ""));
  }
  sc.addEventListener("scroll", () => { ovLeft = sc.scrollLeft; fade(); }, { passive: true });
  // mouse: drag the day sideways (touch already scrolls natively); a real drag does not open a sheet
  sc.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 0 && sc.scrollWidth > sc.clientWidth) ovDrag = { sc, x: e.clientX, l: sc.scrollLeft, moved: false }; });
  fade();
}
let ovDrag = null;
addEventListener("pointermove", (e) => { const d = ovDrag; if (!d) return; const dx = e.clientX - d.x;
  if (!d.moved && Math.abs(dx) > 5) { d.moved = true; d.sc.style.scrollSnapType = "none"; d.sc.classList.add("dragging"); }
  if (d.moved) d.sc.scrollLeft = d.l - dx; });
addEventListener("pointerup", () => { const d = ovDrag; ovDrag = null; if (!d || !d.moved) return;
  d.sc.style.scrollSnapType = ""; d.sc.classList.remove("dragging");
  const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
  d.sc.addEventListener("click", eat, { capture: true, once: true }); setTimeout(() => d.sc.removeEventListener("click", eat, { capture: true }), 0); });
/* While the day scrolls, keep each price label centred in the visible part of its segment, and hide it
   (never half-show it) when that part is too narrow. Also show a "Now" shortcut when now is off-screen. */
function placeLabels(sc) {
  const S = sc.getBoundingClientRect(), L = S.left + (sc.classList.contains("fade-l") ? 16 : 0), R = S.right - (sc.classList.contains("fade-r") ? 16 : 0);
  sc.querySelectorAll(".seg .lb:not(.nofit)").forEach((el) => {
    const g = el.parentElement.getBoundingClientRect(), vl = Math.max(g.left, L), vr = Math.min(g.right, R), tw = +el.dataset.tw || 0;
    if (vr - vl >= tw + 6) { el.classList.remove("off"); el.style.left = vl - g.left + "px"; el.style.right = g.right - vr + "px"; }
    else el.classList.add("off"); });
  const ln = sc.querySelector(".nowln"), jump = sc.parentElement.querySelector(".jump");
  if (jump) { const x = ln ? ln.getBoundingClientRect().left : 0, side = !ln ? "" : x < L ? "l" : x > R ? "r" : "";
    jump.hidden = !side; jump.dataset.side = side; }
}
function fitLabels() {
  setupOverview();
  const fits = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width + 6 <= el.getBoundingClientRect().width; };
  root.querySelectorAll(".seg .lb").forEach((el) => {          // price + name -> price -> short price -> nothing
    const b = el.querySelector("b"); el.classList.remove("nofit", "noname", "off"); el.style.left = el.style.right = "";
    if (el.dataset.full != null) b.textContent = el.dataset.full; else el.dataset.full = b.textContent;
    if (fits(el)) return;
    el.classList.add("noname"); if (fits(el)) return;
    if (el.dataset.short) { b.textContent = el.dataset.short; if (fits(el)) return; }
    el.classList.add("nofit"); });
  root.querySelectorAll(".dayscroll .seg .lb:not(.nofit)").forEach((el) => { const r = document.createRange(); r.selectNodeContents(el); el.dataset.tw = r.getBoundingClientRect().width; });
  root.querySelectorAll(".xchip .xt").forEach((el) => {        // "Super Export top-up +8c" -> "+8c" -> icon only
    el.classList.remove("nofit"); el.parentElement.classList.remove("noicon");
    if (el.dataset.full != null) el.textContent = el.dataset.full; else el.dataset.full = el.textContent;
    const ok = () => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width <= el.getBoundingClientRect().width + .5; };
    if (ok()) return;
    el.textContent = el.dataset.short; if (ok()) return;
    el.parentElement.classList.add("noicon"); if (ok()) return;   // keep the number, drop the icon
    el.parentElement.classList.remove("noicon"); el.classList.add("nofit"); });
  const sc = root.getElementById("ovscroll"); if (sc) placeLabels(sc);
}
let fitQueued = false;
const fitObs = new MutationObserver(() => queueFit());
const watch = () => fitObs.observe(root, { childList: true, subtree: true });
function queueFit() { if (fitQueued) return; fitQueued = true; requestAnimationFrame(() => { fitQueued = false; fitObs.disconnect(); fitLabels(); watch(); }); }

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
function apply(r, keepEdits) {
  setCurrency(r.currency); tz = r.time_zone || tz; caps = r.caps || {};
  plans = r.plans || plans;
  const switched = r.plan_id && r.plan_id !== curId; curId = r.plan_id || curId;
  if (!keepEdits || !loaded || switched) { plan = r.plan; savedJson = JSON.stringify(plan); }
  const first = !loaded; loaded = true; clockNow(); if (first || switched) view = today;
  cardMode ? renderCard(opts_last) : _render(); queueFit(); }
window.addEventListener("resize", queueFit);
document.addEventListener("keydown", onKey);
watch();
return {
  setData(r, keepEdits) { apply(r, keepEdits); },
  cur() { return curId; },
  openPlan(id) { if (id && id !== curId && plans.some((x) => x.id === id)) doOp("get", { plan_id: id }); },
  setCaps(c, r) { caps = c || {}; if (r && r.plans) plans = r.plans; },
  tick() { if (!loaded) return; clockNow(); if (cardMode) return renderCard(opts_last); if (!busy()) _render(); queueFit(); },
  card(o) { opts_last = o; renderCard(o); queueFit(); },
  pending() { return !!saveT && (JSON.stringify(plan) !== savedJson || !!renameIds); },
  destroy() { window.removeEventListener("resize", queueFit); document.removeEventListener("keydown", onKey); fitObs.disconnect(); clearTimeout(saveT); },
};
}
