/* Namų observatorija – Panel CSS (shadow DOM) and the few document-level assets (font, view transitions). */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { ISO_CSS } = await import(`../floorplan.js${Q}`);

/* ------------------------------------------------------------------- CSS */
export const CSS = `
:host{--bg:var(--md-sys-color-surface,#11131c);--panel:var(--md-sys-color-surface-container,#1d1f29);--line:var(--md-sys-color-outline-variant,#414659);--text:var(--md-sys-color-on-surface,#e1e1ef);--muted:var(--md-sys-color-on-surface-variant,#c1c5dd);--primary:var(--md-sys-color-primary,#5dd5fb);--on-primary:var(--md-sys-color-on-primary,#003543);--sage:var(--md-sys-color-primary,#5dd5fb);--orange:#ffb38a;--gold:#f5c56b;--blue:var(--md-sys-color-tertiary,#b5c4ff);--rose:#ffb1c8;display:block;min-height:100vh;background:var(--bg);color:var(--text);font:15px/1.55 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased}
*{box-sizing:border-box}
button,.button,select,input{font:inherit;background:#272a34;color:var(--text);border:1px solid #414659;border-radius:20px;padding:8px 13px;cursor:pointer;text-decoration:none}
input{cursor:text;width:100%}
button:hover,.button:hover{background:#32343f;border-color:#8b90a5}
button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
a{color:var(--sage)}
.wrap{display:flex;min-height:100vh}
aside{width:216px;flex:none;border-right:1px solid var(--line);padding:34px 22px;background:#191b25;display:flex;flex-direction:column;position:sticky;top:0;height:100vh}
.brand{font-size:17px;font-weight:750;letter-spacing:3px;color:var(--text);line-height:1.2}
.brand span{display:block;font-size:8px;letter-spacing:2px;font-weight:400;color:var(--muted);margin-top:9px}
.edition{font:9px ui-monospace,monospace;color:var(--primary);letter-spacing:2px;margin-top:24px}
nav{margin-top:38px;display:grid;gap:8px}
nav button{border-color:transparent;background:transparent;text-align:left;font-size:13px;padding:11px 14px;border-radius:28px;color:var(--muted);display:flex;gap:13px;transition:background .25s,color .25s}
nav button[aria-current=page]{background:#004e61;border-color:#414659;color:#b7eaff}
.sidebar-note{margin-top:auto;display:flex;gap:10px;align-items:start;font:10px/1.9 ui-monospace,monospace;color:var(--sage)}
.sidebar-note small{color:var(--muted);font-size:9px}
.pulse{width:7px;height:7px;border-radius:50%;background:var(--sage);margin-top:6px;flex:none;box-shadow:0 0 0 0 rgba(93,213,251,.6);animation:pulse 2.4s infinite}
.pulse.bad{background:var(--orange);animation:none}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(93,213,251,.55)}70%{box-shadow:0 0 0 9px rgba(93,213,251,0)}100%{box-shadow:0 0 0 0 rgba(93,213,251,0)}}
main{flex:1;min-width:0;padding:36px 38px 22px;max-width:2200px;overflow-x:clip}
header{display:flex;justify-content:space-between;align-items:center;gap:25px;margin-bottom:27px}
.menu{display:none;background:transparent;border:0;font-size:22px;padding:4px 10px 4px 0;color:var(--muted)}
.eyebrow{font:10px/1.6 ui-monospace,monospace;letter-spacing:2px;color:var(--primary)}
h1{font-size:38px;letter-spacing:-1px;line-height:1.15;margin:10px 0;font-weight:650}
h2{font-size:21px;line-height:1.3;font-weight:550;margin:12px 0}
p{color:var(--muted);margin:10px 0 16px}
header p{margin:0;font-size:13px}
.mode{display:flex;flex-direction:column;align-items:end;gap:9px;font:10px/1.5 ui-monospace,monospace;color:var(--muted);text-align:right}
.badge{background:#004e61;color:#b7eaff;border:1px solid #004e61;border-radius:3px;padding:7px 11px;letter-spacing:1px;display:inline-flex;gap:8px;align-items:center}
.badge i{width:6px;height:6px;border-radius:50%;background:var(--sage);animation:blink 2s infinite}
@keyframes blink{50%{opacity:.25}}
.toolbar{display:flex;align-items:center;justify-content:space-between;border-block:1px solid var(--line);padding:12px 0;margin-bottom:24px;gap:15px;font-size:12px;color:var(--muted)}
.actions{display:flex;gap:8px;flex-wrap:wrap}
.actions button{font-size:11px;padding:7px 10px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:24px;min-width:0;position:relative;animation:rise .6s cubic-bezier(.2,.7,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.d1{animation-delay:.06s}.d2{animation-delay:.12s}.d3{animation-delay:.18s}.d4{animation-delay:.24s}.d5{animation-delay:.3s}.d6{animation-delay:.36s}
.edit{position:absolute;top:10px;right:10px;font-size:11px;padding:3px 7px;opacity:0;transition:opacity .2s;background:#2e3140}
.editing .edit{opacity:1}
.overview-grid{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(260px,.85fr);gap:20px}
.scene{padding:0;display:flex;flex-direction:column;overflow:hidden}
.scene svg{width:100%;height:360px;display:block;flex:1;min-height:0}
.scene-caption{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:18px 24px;border-top:1px solid #414659;background:#272a34}
.scene-caption span{color:var(--muted);font-size:11px}
.scene-caption h2{font-size:19px;margin:5px 0}
.scene-caption button{font-size:11px;white-space:nowrap}
.energy-cards{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.energy-card{padding:19px 16px;display:flex;flex-direction:column}
.label{font:9px/1.6 ui-monospace,monospace;letter-spacing:1px;color:var(--muted);text-transform:uppercase}
.reading{font-size:clamp(25px,2.6vw,43px);font-weight:400;letter-spacing:-1.5px;white-space:nowrap;margin:12px 0 4px;line-height:1.1}
.reading small,.val small{font-size:12px;letter-spacing:0;margin-left:4px;color:var(--muted)}
.energy-card p{font-size:10px;line-height:1.6;margin:0}
.spark{height:34px;margin-top:auto;padding-top:8px}
.spark svg{width:100%;height:100%;display:block;overflow:visible}
.spark svg.reveal{animation:reveal 1.4s cubic-bezier(.4,0,.2,1) both}
@keyframes reveal{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.c-gold{border-top:2px solid var(--gold)}.c-orange{border-top:2px solid var(--orange)}.c-sage{border-top:2px solid var(--sage)}.c-blue{border-top:2px solid var(--blue)}.c-rose{border-top:2px solid var(--rose)}
.lower-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:20px;margin-top:20px}
.heading{display:flex;justify-content:space-between;align-items:center;gap:18px;margin-bottom:10px}
.heading h2{margin:5px 0}
.heading select{font-size:11px;max-width:230px}
.unit{font:10px ui-monospace,monospace;color:var(--muted)}
.legend{display:flex;gap:18px;font-size:11px;color:var(--muted);margin:16px 0 8px;flex-wrap:wrap}
.legend span:before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--c);margin-right:7px}
.chart{height:205px;width:100%;position:relative}
.chart svg{width:100%;height:100%;display:block;overflow:visible}
.chart.small{height:150px}.chart.tall{height:320px}
.chart text{fill:#8b90a5;font:10px ui-monospace,monospace}
.chart .empty,.empty{display:flex;flex-direction:column;gap:4px;align-items:center;justify-content:center;height:100%;min-height:80px;border:1px dashed var(--line);color:var(--muted);font-size:12px;border-radius:5px;text-align:center;padding:10px}
.draw{stroke-dasharray:1;stroke-dashoffset:1;animation:draw 1.4s cubic-bezier(.4,0,.2,1) forwards}
@keyframes draw{to{stroke-dashoffset:0}}
.quiet .draw{animation:none;stroke-dashoffset:0}.quiet svg.reveal,.quiet .barsvg rect.b{animation:none}
.tip{position:absolute;pointer-events:none;background:#191b25ee;border:1px solid #414659;border-radius:4px;padding:7px 9px;font:10px/1.6 ui-monospace,monospace;color:var(--text);white-space:nowrap;transform:translate(-50%,-105%);opacity:0;transition:opacity .12s}
.note{font-size:11px;line-height:1.65;margin:15px 0 0;color:#8b90a5}
.row{display:flex;justify-content:space-between;align-items:center;gap:15px;padding:13px 0;border-bottom:1px solid var(--line);font-size:13px}
.row:last-child{border-bottom:0}
.row b{font-weight:500;color:var(--sage);white-space:nowrap}
.row small{color:var(--muted)}
.bar{height:4px;background:#32343f;border-radius:2px;overflow:hidden;margin-top:7px}
.bar i{display:block;height:100%;width:0;background:var(--c,var(--gold));transition:width 1.2s cubic-bezier(.2,.7,.2,1)}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:20px}
.tile{padding:16px;cursor:pointer}
.tile .reading{font-size:28px;margin:8px 0 0}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin:20px 0}
.four{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px}
.four .card{padding:16px}.four .reading{font-size:26px;margin:8px 0 2px}
.section-intro{display:flex;justify-content:space-between;align-items:center;gap:35px;margin:10px 0 22px}
.section-intro h2{font-size:28px;max-width:520px}
.section-intro p{max-width:480px;font-size:13px}
.chart-card+.chart-card{margin-top:20px}
.diagram svg{width:100%;height:auto;max-height:340px;display:block;margin:0 auto}
.diagram text{font:11px ui-monospace,monospace;fill:#c1c5dd;letter-spacing:1px}
.diagram text.big{font-size:17px;fill:var(--text);letter-spacing:0}
.diagram text.lbl{font-size:9px;fill:var(--muted);letter-spacing:2px}
.flow{fill:none;stroke-width:3;stroke-linecap:round;stroke-dasharray:3 11;animation:dash var(--dur,1.4s) linear infinite;transition:opacity .8s}
.flow.rev{animation-direction:reverse}
.flow.off{opacity:0}
@keyframes dash{to{stroke-dashoffset:-28}}
.spin{animation:spin var(--dur,1.2s) linear infinite;animation-play-state:paused}
.spin.on{animation-play-state:running}
@keyframes spin{to{transform:rotate(360deg)}}
.win{fill:#e2b877;opacity:.08;transition:opacity 1.4s,filter 1.4s}
.win.on{opacity:.92;filter:url(#glow)}
#skyNight,#stars{transition:opacity 2s}
.twinkle{animation:blink 3s infinite}
.rooms{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px}
.room h2{margin:6px 0 4px}
.meta{display:flex;gap:14px;flex-wrap:wrap;font:11px ui-monospace,monospace;color:var(--muted);margin-bottom:14px}
.meta b{color:var(--text);font-weight:500}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{display:flex;align-items:center;gap:8px;font-size:12px;padding:7px 11px;border-radius:20px;background:#272a34;border-color:#414659;max-width:100%;transition:background .2s ease,border-color .2s ease,box-shadow .25s ease,color .2s ease,transform .16s var(--ease-out);user-select:none;-webkit-user-select:none;touch-action:manipulation}
.chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.chip i{width:9px;height:9px;border-radius:50%;background:#414659;flex:none;transition:background .4s,box-shadow .4s}
.chip.on{background:color-mix(in srgb,var(--lc,#e2b877) 16%,#272a34);border-color:color-mix(in srgb,var(--lc,#e2b877) 55%,#414659);color:#f3ecd9}
.chip.on i{background:var(--lc,#e2b877);box-shadow:0 0 10px 2px var(--lc,#e2b877)}
.chip.extra{border-style:dashed}
.chip.na{opacity:.45}
.room-foot{display:flex;justify-content:space-between;align-items:center;margin-top:16px;gap:10px}
.room-foot button{font-size:11px;padding:6px 10px}
.motion{color:var(--orange)!important}
table{width:100%;border-collapse:collapse;font:12px/1.8 ui-monospace,monospace}
th{text-align:left;color:var(--muted);font-weight:500}
td,th{padding:9px 8px;border-bottom:1px solid var(--line)}
.table-scroll{overflow:auto}
.pick{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.pick input{max-width:360px}
/* settings */
.form{display:grid;gap:20px}
.fields{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px 22px;margin-top:10px}
.field{display:grid;gap:5px;font-size:12px;color:var(--muted)}
.field>span em{font-style:normal;color:#8b90a5;font-size:10px;margin-left:6px}
.field small{font:10px ui-monospace,monospace;color:#8b90a5;min-height:14px}
.field small.bad{color:var(--orange)}
.field input{font-size:12px;padding:8px 10px;background:#191b25}
.field.hl input{border-color:var(--gold);box-shadow:0 0 0 3px #5dd5fb33}
.elist{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.elist .chip{font-size:11px;padding:4px 6px 4px 10px;cursor:default}
.elist .chip button{padding:0 6px;font-size:12px;border:0;background:transparent;color:var(--muted)}
.elist .adder{display:flex;gap:6px;flex:1;min-width:220px}
.elist .adder button{padding:6px 11px}
.roomedit{border:1px solid var(--line);border-radius:6px;padding:16px;margin-top:14px;background:#191b25}
.roomedit .top{display:flex;gap:8px;align-items:center}
.roomedit .top input{max-width:280px;font-weight:600}
.roomedit .top button{font-size:11px;padding:6px 9px}
.grid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px 18px;margin-top:12px}
.tilerow{display:grid;grid-template-columns:1fr 2fr 120px auto;gap:8px;margin-top:8px}
.tilerow select,.tilerow input{font-size:12px;padding:7px 9px}
.savebar{position:sticky;bottom:0;margin:20px -38px -22px;padding:14px 38px;background:#191b25f2;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:12px;backdrop-filter:blur(6px);z-index:3}
.savebar .actions button.primary{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}
.msg{font:11px ui-monospace,monospace;color:var(--gold)}
footer{margin-top:30px;display:flex;justify-content:space-between;gap:20px;color:#8b90a5;font:9px/1.8 ui-monospace,monospace}
[hidden]{display:none!important}
@media(min-width:1800px){main{padding:45px 55px}.scene svg{height:440px}.reading{font-size:48px}.chart{height:240px}}
@media(max-width:1150px){main{padding:25px}.overview-grid{grid-template-columns:1fr}.energy-cards{grid-template-columns:repeat(4,1fr)}.reading{font-size:30px}.lower-grid{grid-template-columns:1fr}.section-intro{display:block}.four{grid-template-columns:repeat(2,1fr)}.savebar{margin:20px -25px -22px;padding:14px 25px}}
@media(max-width:870px){.wrap{display:block}aside{width:auto;height:auto;position:static;padding:16px 15px 10px;border-right:0;border-bottom:1px solid var(--line)}.brand{font-size:17px}.brand span,.edition,.sidebar-note{display:none}aside nav{margin-top:12px;grid-template-columns:repeat(8,1fr);gap:4px}aside nav button{padding:8px 2px;font-size:10px;display:block;text-align:center}aside nav button span{display:block;font-size:9px}main{padding:20px 15px}.menu{display:inline-block}header{align-items:start}h1{font-size:28px}.energy-cards{grid-template-columns:1fr 1fr}.scene svg{height:230px}.three{grid-template-columns:1fr}.scene-caption{padding:14px 16px}.scene-caption h2{font-size:16px}.card{padding:18px}.scene{padding:0}footer{display:block}footer span{display:block}.mode #clock{display:none}.mode .badge{font-size:8px}header>div:first-child{min-width:0}.tilerow{grid-template-columns:1fr 1fr}.savebar{margin:20px -15px -22px;padding:12px 15px}.mode .badge{padding:5px 8px}}
@media(prefers-reduced-motion:reduce){*,.flow,.spin{animation:none!important;transition:none!important}}

/* ---- minimal Material skin ---- */
:host{interpolate-size:allow-keywords;--ease-out:cubic-bezier(.23,1,.32,1);--ease-io:cubic-bezier(.77,0,.175,1);--ease-drawer:cubic-bezier(.32,.72,0,1);font-family:'Google Sans','Google Sans Text',Roboto,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;--panel-hi:var(--md-sys-color-surface-container-high,#272a34);--outline:var(--md-sys-color-outline,#8b90a5);--primary-c:var(--md-sys-color-primary-container,#004e61);--on-primary-c:var(--md-sys-color-on-primary-container,#b7eaff)}
aside{width:232px;padding:28px 16px;background:var(--bg);border-right:0}
.brand{display:flex;align-items:center;gap:10px;font-size:18px;font-weight:600;letter-spacing:0;padding:0 12px}
.brand .pulse{margin:0}
nav{margin-top:28px;gap:4px}
nav button{display:flex;align-items:center;gap:14px;padding:12px 16px;border:0;border-radius:28px;font-size:14px;color:var(--muted);transition:background .3s,color .3s}
nav button:hover{background:var(--panel-hi)}
nav button[aria-current=page]{background:var(--primary-c);color:var(--on-primary-c);border:0}
nav ha-icon{--mdc-icon-size:22px}
nav .ic{font-weight:400;width:22px;text-align:center}
main{padding:28px 32px 18px}
header{margin-bottom:22px;align-items:center}
.ht{display:flex;align-items:center;gap:10px}
h1{font-size:30px;font-weight:500;letter-spacing:-.5px;margin:0}
h2{font-size:16px;font-weight:500;margin:0 0 6px}
.mode{flex-direction:row;align-items:center;gap:14px;font:13px 'Google Sans',Roboto,sans-serif;color:var(--muted)}
.icon-btn{width:40px;height:40px;border-radius:50%;padding:0;display:inline-grid;place-items:center;font-size:16px;background:var(--panel-hi);border:0;color:var(--text);transition:background .25s,transform .25s}
.icon-btn:hover{transform:scale(1.06)}
.icon-btn.on{background:var(--primary);color:var(--on-primary)}
.eyebrow,.edition,.sidebar-note,.section-intro,.note,footer span:last-child{display:none!important}
footer{margin-top:18px;font:11px 'Google Sans',Roboto,sans-serif;color:var(--outline)}
.card{border:0;border-radius:24px;background:var(--panel);transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s,background .35s}
.card[data-more]:hover,.tile:hover,.room:hover{transform:translateY(-3px);box-shadow:0 12px 32px -12px #000a;background:var(--panel-hi)}
.label{font:500 12px 'Google Sans',Roboto,sans-serif;letter-spacing:.2px;text-transform:none;color:var(--muted);display:flex;align-items:center;gap:8px}
.c-gold,.c-orange,.c-sage,.c-blue,.c-rose{border-top:0}
.c-gold .label:before,.c-orange .label:before,.c-sage .label:before,.c-blue .label:before,.c-rose .label:before{content:'';width:8px;height:8px;border-radius:50%;flex:none}
.c-gold .label:before{background:var(--gold);box-shadow:0 0 10px var(--gold)}.c-orange .label:before{background:var(--orange);box-shadow:0 0 10px var(--orange)}.c-sage .label:before{background:var(--primary);box-shadow:0 0 10px var(--primary)}.c-blue .label:before{background:var(--blue);box-shadow:0 0 10px var(--blue)}.c-rose .label:before{background:var(--rose);box-shadow:0 0 10px var(--rose)}
.energy-card p:not(#hpNote){display:none}
.energy-card #hpNote{display:block;font-size:12px;color:var(--muted)}
.reading{font-weight:400;letter-spacing:-1px}
.scene-caption{background:transparent;border-top:0;padding:4px 24px 20px;display:block}
.scene-caption h2{font-size:18px;font-weight:400;color:var(--muted)}
.scene{background:var(--panel)}
.row{border-bottom-color:color-mix(in srgb,var(--line) 60%,transparent)}
.heading{margin-bottom:4px}
.legend{margin:8px 0 4px}
.chip{border:0;background:var(--panel-hi);border-radius:12px;padding:8px 12px}
.chip.on{background:color-mix(in srgb,var(--lc,#ffd58a) 22%,var(--panel-hi));box-shadow:0 0 22px -6px var(--lc,#ffd58a)}
.room h2{font-size:18px;margin-bottom:8px}
.meta{font:12px 'Google Sans',Roboto,sans-serif}
.room-foot{margin-top:12px}
select,input{border-radius:12px}
#view{animation:viewIn .45s ease both}
@keyframes viewIn{from{opacity:0}}
.card{animation:rise .55s cubic-bezier(.2,.7,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:none}}
.bar{background:var(--panel-hi);height:6px;border-radius:3px}
.bar i{border-radius:3px}
@media(max-width:870px){aside{padding:12px}.brand{font-size:16px}aside nav{margin-top:10px}aside nav button{display:flex;flex-direction:column;gap:2px;padding:8px 2px;font-size:10px;border-radius:16px}aside nav button span{font-size:10px}h1{font-size:24px}main{padding:16px 14px}}
@media(prefers-reduced-motion:reduce){#view,.card{animation:none!important}.card:hover{transform:none}}
.copgrid{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1fr) minmax(0,1.2fr);gap:20px;margin-top:20px}
.copcard{display:flex;flex-direction:column}
.gauge{width:100%;max-width:260px;margin:6px auto 0;display:block}
.gtrack,.garc{fill:none;stroke-width:14;stroke-linecap:round}
.gtrack{stroke:var(--panel-hi)}
.garc{stroke:var(--primary);stroke-dasharray:100;stroke-dashoffset:100;transition:stroke-dashoffset 1.6s cubic-bezier(.2,.7,.2,1),stroke .8s;filter:drop-shadow(0 0 6px color-mix(in srgb,currentColor 40%,transparent))}
.gval{fill:var(--text);font:400 44px 'Google Sans',Roboto,sans-serif;letter-spacing:-1px}
.gsub{text-align:center;font-size:12px;color:var(--muted);margin-top:2px}
.split{display:flex;gap:18px;flex-wrap:wrap;font-size:12px;color:var(--muted);margin-top:6px}
.split b{color:var(--text);font-weight:500}
.cmp{display:grid;grid-template-columns:minmax(0,1fr) 54px 54px 62px 62px;align-items:center;padding:10px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 60%,transparent);font-size:13px}
.cmp:last-child{border-bottom:0}
.cmp.head{font-size:11px;color:var(--muted);padding:2px 0 6px}
.cmp b{font-weight:500;font-size:18px;text-align:right}
.cmp .prev,.cmp .d{text-align:right;color:var(--muted)}
.cmp .d{font-size:14px;color:var(--text)}.cmp .d.y{color:var(--muted)}
.cmp.yr{grid-template-columns:minmax(0,1fr) auto auto}.cmp.yr b{padding-left:14px}.cmp.yr .prev{padding-left:12px;min-width:62px}
.cmp.head span{text-align:right}
.cmp.up b.now{color:var(--primary)}.cmp.up b.now:after{content:' ▲';font-size:10px}
.cmp.down b.now{color:var(--orange)}.cmp.down b.now:after{content:' ▼';font-size:10px}
.cmp.yr b{font-size:15px}
@media(max-width:1150px){.copgrid{grid-template-columns:1fr 1fr}.copgrid .card:last-child{grid-column:1/-1}}
@media(max-width:870px){.copgrid{grid-template-columns:1fr}}
.isoscene svg{height:430px}
@media(max-width:870px){.isoscene svg{height:280px}}

/* ---- periods, KPIs, bars ---- */
.pbar{display:inline-flex;gap:2px;margin:0 0 20px;padding:4px;background:var(--panel);border-radius:999px;max-width:100%;position:relative;overflow-x:auto;scrollbar-width:none;animation:rise .5s cubic-bezier(.2,.7,.2,1) both}
.pbar::-webkit-scrollbar{display:none}
.pbar button{border:0;background:transparent;color:var(--muted);border-radius:999px;padding:8px 16px;font-size:13px;position:relative;z-index:1;white-space:nowrap;transition:color .35s}
.pbar button:hover{background:transparent;color:var(--text)}
.pbar button[aria-pressed=true]{color:var(--on-primary-c)}
.pbar .pill{position:absolute;top:4px;bottom:4px;left:4px;width:0;border-radius:999px;background:var(--primary-c);box-shadow:0 4px 18px -6px var(--primary);transition:left .45s cubic-bezier(.2,.7,.2,1),width .45s cubic-bezier(.2,.7,.2,1)}
.sumhead{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:28px 4px 12px;flex-wrap:wrap}
.sumhead h2{font-size:18px;margin:0}.sumhead>span{font-size:12px;color:var(--outline)}
.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.lower-grid>.chart-card{display:flex;flex-direction:column}.lower-grid>.chart-card>.chart{flex:1;min-height:205px;max-height:300px}
.lower-grid>.chart-card{margin-top:0}
.mix{margin-top:auto;padding-top:14px}.mixbar{display:flex;gap:3px;height:8px}.mixbar i{border-radius:4px;min-width:4px;transition:flex .8s cubic-bezier(.2,.7,.2,1)}.mixl{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px 10px;margin-top:8px;font-size:11.5px;color:var(--muted)}.mixl span{white-space:nowrap}.mixl span:before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--c);margin-right:6px;vertical-align:1px}.lower-grid>.chart-card .chart{max-height:none;min-height:260px}
.kpi{padding:16px 18px;min-height:122px;display:flex;flex-direction:column;cursor:default}
.kpi[data-more]{cursor:pointer}
.kpi .kv{font-size:30px;letter-spacing:-1px;line-height:1.15;margin:10px 0 6px;white-space:nowrap;transition:opacity .4s}
.kpi .kv small,.sumrow .kv small{font-size:12px;color:var(--muted);margin-left:4px;letter-spacing:0}
.kpi .ks{font-size:12px;color:var(--muted);margin-top:auto;display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;min-height:20px}
.kpi.loading .kv,.sumrow.loading .kv{opacity:.3;animation:breathe 1.4s ease-in-out infinite}
@keyframes breathe{50%{opacity:.12}}
.dchip{display:inline-flex;align-items:center;gap:3px;font-size:11px;padding:2px 8px;border-radius:999px;background:var(--panel-hi);color:var(--muted);white-space:nowrap}
.dchip.good{color:#9ee6b0;background:color-mix(in srgb,#9ee6b0 14%,var(--panel-hi))}
.dchip.bad{color:var(--orange);background:color-mix(in srgb,var(--orange) 14%,var(--panel-hi))}
.sumrow{gap:10px}.sumrow>span:first-child{display:flex;align-items:center;gap:10px}
.sumrow>span:first-child:before{content:'';width:8px;height:8px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c);flex:none}
.sumrow .rv{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:end}
.sumrow .ks{display:flex;gap:6px;font-size:11px;color:var(--outline)}
.sumrow .kv{color:var(--text)!important;font-size:15px}
.sumcard .heading{align-items:baseline}
.barsvg rect.b{transform-box:fill-box;transform-origin:50% 100%;animation:grow .4s cubic-bezier(.2,.7,.2,1) both}
.morph .barsvg rect.b{animation:none}.morph .barsvg .draw{animation:viewIn .3s ease both;stroke-dashoffset:0}.quiet.morph .barsvg .draw{animation:none}
.barsvg rect.b.neg{transform-origin:50% 0}
@keyframes grow{from{transform:scaleY(0);opacity:.4}}
.hint{font-size:12px;color:var(--outline);margin:12px 4px 0;line-height:1.6}
.stack{display:grid;gap:20px;align-content:start}
/* ---- labs ---- */
.labs-top{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px}
.labs-top .kv{font-size:28px}
.labs-top [data-state=warn] .kv{color:var(--gold)}.labs-top [data-state=bad] .kv{color:var(--orange)}
.nodecard .node{display:grid;grid-template-columns:auto minmax(0,1fr);gap:28px;align-items:center;margin-top:6px}
.rings{display:flex;gap:14px}
.ring{width:118px;text-align:center}.ring svg{width:118px;height:118px;display:block}
.ring small{font-size:11px;color:var(--muted)}
.rtrack{fill:none;stroke:var(--panel-hi);stroke-width:9}
.rarc{fill:none;stroke:var(--primary);stroke-width:9;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:100;transition:stroke-dashoffset 1.4s cubic-bezier(.2,.7,.2,1),stroke .6s;filter:drop-shadow(0 0 5px color-mix(in srgb,var(--primary) 45%,transparent))}
.rt{fill:var(--text);font:400 22px 'Google Sans',Roboto,sans-serif}.rl{fill:var(--muted);font:12px 'Google Sans',Roboto,sans-serif}
.nodespark .spark.big{height:54px;margin:4px 0 12px}
.guests{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.guest{padding:18px 20px;cursor:pointer}
.guest.stopped{opacity:.55}
.gh{display:flex;align-items:center;gap:10px}.gh h2{margin:0;font-size:16px;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gup{font-size:11px;color:var(--outline);white-space:nowrap}
.dot{width:9px;height:9px;border-radius:50%;background:var(--outline);flex:none;transition:background .4s,box-shadow .4s}
.dot.ok{background:#9ee6b0;box-shadow:0 0 10px #9ee6b0;animation:blink 3s infinite}.dot.warn{background:var(--gold);box-shadow:0 0 10px var(--gold)}.dot.bad{background:var(--orange);box-shadow:0 0 10px var(--orange)}.dot.off{background:#5b5f73}
.mbar{display:grid;grid-template-columns:52px 1fr 42px;align-items:center;gap:10px;font-size:12px;color:var(--muted);margin-top:12px}
.mbar .bar{margin:0}.mbar b{font-weight:500;color:var(--text);text-align:right}
.gnet{font-size:11px;color:var(--outline);margin-top:12px;min-height:14px}
.upd{display:flex;align-items:center;gap:12px;padding:11px 4px;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);cursor:pointer;border-radius:10px;transition:background .25s}
.upd:hover{background:var(--panel-hi)}
.upd:last-child{border-bottom:0}
.upd .un{flex:1;min-width:0;display:flex;flex-direction:column}.upd .un b{font-weight:500;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.upd .un small{font-size:11px;color:var(--outline)}
.ver{font:12px ui-monospace,monospace;color:var(--muted);white-space:nowrap}.ver b{color:var(--primary);font-weight:500}
.upd.pending{background:color-mix(in srgb,var(--gold) 7%,transparent)}
button.mini{font-size:12px;padding:6px 12px;border:0;background:var(--primary-c);color:var(--on-primary-c)}
button.mini.armed{background:var(--gold);color:#1d1f29}
button.mini:disabled{opacity:.55}
button.mini.ghost{background:transparent;color:var(--primary);margin-top:8px}
.upd.tool{cursor:default}.upd.tool:hover{background:transparent}
.tools .hint{margin:10px 4px 0}
/* a finger sliding sideways over a chart reads its values, up or down scrolls the page */
.chart svg{touch-action:pan-y}
/* sub-pages inside a view */
.vtabs{position:relative;display:flex;gap:22px;margin:0 0 20px;border-bottom:1px solid color-mix(in srgb,var(--line,#414659) 60%,transparent);overflow-x:auto;scrollbar-width:none}
.vtabs::-webkit-scrollbar{display:none}
.vtabs button,.vtabs button:hover{background:transparent!important;border:0;border-radius:0;padding:10px 0 12px;font:inherit;font-size:15px;color:var(--muted);cursor:pointer;flex:none;-webkit-tap-highlight-color:transparent;transition:color .2s ease}
.vtabs button[aria-selected=true]{color:var(--text)}
@media (hover:hover) and (pointer:fine){.vtabs button:hover{color:var(--text)}}
.vtabs button[hidden]{display:none}
.vtbar{position:absolute;left:0;bottom:0;height:2px;width:0;border-radius:2px;background:var(--primary);transition:transform .3s var(--ease-io),width .3s var(--ease-io)}
.vtabs.noanim .vtbar{transition:none}
section[data-tab][hidden]{display:none}
.card.wide{max-width:none}
.devgrid{margin-top:0}
/* COP actions menu, opens from its ⋯ button */
.copt .heading{position:relative}
.menuwrap{position:relative}
.mbtn{width:34px;height:34px;font-size:18px;line-height:1}
.copmenu{position:absolute;right:0;top:calc(100% + 6px);z-index:5;min-width:250px;display:grid;gap:2px;padding:6px;background:var(--panel-hi);border-radius:16px;box-shadow:0 18px 40px -14px #000c;transform-origin:top right;transition:opacity .15s var(--ease-out),transform .15s var(--ease-out)}
@starting-style{.copmenu{opacity:0;transform:scale(.97) translateY(-4px)}}
.copmenu[hidden]{display:none}
.copmenu button{display:grid;gap:2px;text-align:left;border:0;background:transparent;border-radius:12px;padding:10px 12px;font:inherit;color:var(--text);cursor:pointer;transition:background .15s ease,transform .16s var(--ease-out)}
.copmenu button b{font-size:14px!important;font-weight:500!important;line-height:1.3!important;font-family:inherit!important;font-variation-settings:normal!important;letter-spacing:0!important;color:inherit}.copmenu button small{color:var(--muted);font-size:11.5px;line-height:1.3}
.copmenu button:active{transform:scale(.97)}
.copmenu button:disabled{opacity:.5}
.copmenu button.armed{background:var(--gold)!important;color:#241a00!important}.copmenu button.armed small{color:#241a00}
@media (hover:hover) and (pointer:fine){.copmenu button:hover{background:color-mix(in srgb,var(--text) 8%,transparent)}}
.tools .hint,#boostRow{transition:opacity .2s var(--ease-out),transform .2s var(--ease-out)}
@starting-style{.tools .hint,#boostRow{opacity:0;transform:translateY(4px)}}.tools .hint.bad{color:var(--orange)}
.tools .stack{display:grid;gap:20px;align-content:start}
.allgood{display:flex;align-items:center;gap:10px;padding:14px 4px;color:var(--muted)}.allgood span{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,#9ee6b0 20%,transparent);color:#9ee6b0}
details.grp{border-top:1px solid color-mix(in srgb,var(--line) 55%,transparent)}
details.grp summary{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 4px;cursor:pointer;list-style:none;font-size:13px}
details.grp summary::-webkit-details-marker{display:none}
.grp::details-content{height:0;overflow:clip;transition:height .25s var(--ease-out),content-visibility .25s allow-discrete}
.grp[open]::details-content{height:auto}
details.grp summary:after{content:'›';color:var(--muted);transition:transform .3s;font-size:18px;margin-left:6px}
details.grp[open] summary:after{transform:rotate(90deg)}
details.grp summary small{color:var(--outline);font-size:11px;margin-left:auto}
details.grp .upd{padding-left:12px}
@media(max-width:870px){.upd{flex-wrap:wrap}.upd .un{flex:1 1 60%}.upd .ver{order:3;width:100%;padding-left:21px;white-space:normal}}
@media(max-width:1150px){.labs-top{grid-template-columns:repeat(2,1fr)}.nodecard .node{grid-template-columns:1fr}}
@media(max-width:870px){.rings{justify-content:space-between}.ring{width:30%}.ring svg{width:100%;height:auto}.kpis{grid-template-columns:1fr 1fr}.kpi .kv{font-size:24px}.pbar{display:flex}.pbar button{padding:7px 12px;font-size:12px}}

/* ---- notifications ---- */
.icon-btn.bell{position:relative}
.icon-btn.bell i{position:absolute;top:-2px;right:-2px;min-width:18px;height:18px;border-radius:9px;background:var(--primary);color:var(--on-primary);font:600 10px/18px 'Google Sans',Roboto,sans-serif;font-style:normal;padding:0 5px;animation:pop .4s cubic-bezier(.2,.7,.2,1.4)}
.icon-btn.bell i.warn{background:var(--gold);color:#241a00}.icon-btn.bell i.bad{background:var(--orange);color:#2b1200;animation:pop .4s,blink 1.2s infinite}
@keyframes pop{from{transform:scale(.6);opacity:0}}
.notes{width:344px;flex:none;box-sizing:border-box;padding:28px 24px 24px 12px;position:sticky;top:0;height:100vh;overflow-y:auto;scrollbar-width:thin}
.notes .nh{display:flex;align-items:center;gap:10px;margin:6px 4px 16px}
.notes .nh h2{margin:0;font-size:16px;flex:1}
.notes .nh>span{min-width:22px;height:22px;border-radius:11px;background:var(--panel-hi);color:var(--muted);font-size:11px;display:grid;place-items:center;padding:0 6px}
.notes .nh>span:empty{display:none}
.nclose{display:none}
#notesList{display:grid;gap:10px}
.note-card{display:flex;gap:12px;align-items:center;background:var(--panel);border-radius:20px;padding:12px 12px 12px 12px;cursor:pointer;position:relative;overflow:hidden;transition:opacity .3s var(--ease-out),transform .3s var(--ease-out),background .2s ease;transition:background .25s,transform .25s}
.note-card:hover{background:var(--panel-hi);transform:translateX(-2px)}
.note-card:before{content:'';position:absolute;left:0;top:14px;bottom:14px;width:3px;border-radius:0 3px 3px 0;background:var(--primary)}
.note-card.lvl-warn:before{background:var(--gold)}.note-card.lvl-bad:before{background:var(--orange)}
.note-card.lvl-bad{background:color-mix(in srgb,var(--orange) 14%,var(--panel))}
@keyframes slidein{from{opacity:0;transform:translateX(24px)}}
.ni{width:42px;height:42px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--panel-hi);color:var(--primary)}
.lvl-warn .ni{color:var(--gold);background:color-mix(in srgb,var(--gold) 14%,var(--panel-hi))}.lvl-bad .ni{color:var(--orange);background:color-mix(in srgb,var(--orange) 18%,var(--panel-hi))}
.ni ha-icon{--mdc-icon-size:22px}.gl{font-size:15px}
.a-spin .ni ha-icon,.a-spin .ni .gl{animation:spin 1.6s linear infinite;display:inline-block}
.a-pulse .ni,.note-card.hot .ni{animation:npulse 1.8s ease-in-out infinite}
.lvl-bad.hot .ni{animation-duration:1s}
.ngroup{display:flex;align-items:center;gap:8px;margin:8px 6px -2px;font-size:11px;letter-spacing:.6px;text-transform:uppercase;color:var(--outline)}
.ngroup:first-child{margin-top:0}
.ngroup i{font-style:normal;min-width:18px;height:18px;border-radius:9px;background:var(--panel-hi);display:grid;place-items:center;font-size:10px;padding:0 5px;letter-spacing:0}
.ngroup:after{content:'';flex:1;height:1px;background:color-mix(in srgb,var(--line) 60%,transparent)}
@keyframes npulse{50%{box-shadow:0 0 0 8px transparent,0 0 18px currentColor}0%{box-shadow:0 0 0 0 color-mix(in srgb,currentColor 40%,transparent)}}
.a-shake .ni ha-icon,.a-shake .ni .gl{animation:shake .5s ease-in-out infinite;display:inline-block}
@keyframes shake{25%{transform:translate(-1px,1px) rotate(-3deg)}75%{transform:translate(1px,-1px) rotate(3deg)}}
.a-flip .ni ha-icon,.a-flip .ni .gl{animation:flip 2.4s ease-in-out infinite;display:inline-block}
@keyframes flip{0%,40%{transform:rotate(0)}50%,90%{transform:rotate(180deg)}100%{transform:rotate(360deg)}}
.nb{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.nb b{font-weight:500;font-size:13px;line-height:1.3}
.nb small{font-size:12px;color:var(--muted)}
.nprog{height:4px;border-radius:2px;background:var(--panel-hi);margin-top:6px;overflow:hidden}.nprog i{display:block;height:100%;width:0;background:var(--primary);border-radius:2px;transition:width 1s linear}
.lvl-warn .nprog i{background:var(--gold)}
.note-card .mini{flex:none}
.calm{display:flex;flex-direction:column;align-items:center;gap:4px;padding:30px 10px;color:var(--muted);text-align:center;background:var(--panel);border-radius:20px}
.calm span{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,#9ee6b0 16%,transparent);color:#9ee6b0;margin-bottom:6px}
.calm b{font-weight:500;color:var(--text)}.calm small{font-size:12px}
.nscrim{display:none}
@media(min-width:1500px){.icon-btn.bell{display:none}}
.toasts{position:fixed;top:14px;right:14px;z-index:20;display:grid;gap:10px;width:min(360px,calc(100vw - 28px))}
.note-card.toast{box-shadow:0 16px 40px -12px #000c;background:var(--panel-hi);touch-action:pan-y}
.note-card.toast.out{opacity:0;transform:translateX(24px);transition:opacity .2s var(--ease-out),transform .2s var(--ease-out)}
.note-card .nx{border:0;background:transparent;color:var(--muted);padding:4px 6px;flex:none}
@media(max-width:1499px){
 .notes{position:fixed;top:0;right:0;bottom:0;height:auto;z-index:15;background:var(--bg);padding:max(64px,calc(env(safe-area-inset-top,0px) + 24px)) 20px calc(100px + env(safe-area-inset-bottom,0px));box-sizing:border-box;transform:translateX(105%);transition:transform .4s var(--ease-drawer);box-shadow:-20px 0 50px -20px #000a,30px 0 0 var(--bg);width:min(360px,92vw);touch-action:pan-y;overscroll-behavior:contain}
 .notes.open{transform:none}
 .nclose{display:inline-grid}
 .nscrim{display:block;position:fixed;inset:0;background:#0008;z-index:14;opacity:0;pointer-events:none;transition:opacity .35s}
 .nscrim.on{opacity:1;pointer-events:auto}
}
/* ---- controls ---- */
.ctlgrid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:20px}
.ctl h2{margin-bottom:10px}
.crow{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);font-size:13px;flex-wrap:wrap}
.crow:last-child{border-bottom:0}
.crow>span{color:var(--muted)}.crow>span b{color:var(--text);font-weight:500}
.seg{display:inline-flex;position:relative;background:var(--panel-hi);border-radius:999px;padding:3px;gap:2px;flex-wrap:wrap}
.seg button{position:relative;z-index:1;border:0;background:transparent;border-radius:999px;padding:7px 14px;font-size:12px;color:var(--muted);transition:color .3s}
.seg button:hover{background:transparent;color:var(--text)}
.seg button.on{color:var(--on-primary-c)}
.segpill{position:absolute;border-radius:999px;background:var(--primary-c);transition:left .3s var(--ease-io),top .3s var(--ease-io),width .3s var(--ease-io),height .3s var(--ease-io),opacity .2s;opacity:0}
.step{display:inline-flex;align-items:center;gap:6px;background:var(--panel-hi);border-radius:999px;padding:3px}
.step button{width:34px;height:34px;border-radius:50%;padding:0;border:0;background:var(--panel);font-size:18px;line-height:1}
.step b{min-width:72px;text-align:center;font-weight:500;font-size:15px;transition:color .3s}
.step.dirty b{color:var(--gold)}
.rng{display:flex;align-items:center;gap:10px;flex:1;max-width:340px}
.rng b{min-width:34px;text-align:right;font-weight:500}.rng small{color:var(--muted);font-size:11px;min-width:30px}
input[type=range]{-webkit-appearance:none;appearance:none;flex:1;height:6px;border-radius:3px;background:var(--panel-hi);border:0;padding:0;cursor:pointer}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:var(--primary);box-shadow:0 0 0 5px color-mix(in srgb,var(--primary) 20%,transparent);transition:transform .2s}
input[type=range]::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:var(--primary);border:0}
input[type=range]:active::-webkit-slider-thumb{transform:scale(1.15)}
.pillbtn{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:9px 16px;background:var(--primary-c);color:var(--on-primary-c);font-size:13px;transition:transform .2s,background .3s}
.pillbtn:hover{transform:translateY(-1px);background:var(--primary-c)}
.pillbtn.ghost{background:var(--panel-hi);color:var(--text)}
.pillbtn.armed,.qa.armed,.sectile.armed{background:var(--gold)!important;color:#241a00!important}
/* how long the confirmation stays armed */
.armed{position:relative;overflow:hidden}.armed:after{content:'';position:absolute;left:0;right:0;bottom:0;height:2px;background:currentColor;opacity:.55;animation:armline 3.5s linear forwards}
@starting-style{.note-card.enter{opacity:0;transform:translateX(16px)}.note-card.toast{opacity:0;transform:translateX(24px)}}
@keyframes armline{from{clip-path:inset(0 0 0 0)}to{clip-path:inset(0 100% 0 0)}}
.mini,.qa,.sectile{transition:background .2s ease,color .2s ease,transform .16s var(--ease-out)}
.pillbtn.done,.qa.done{animation:done .9s}
@keyframes done{30%{transform:scale(.94)}60%{transform:scale(1.04)}}
.pillbtn ha-icon{--mdc-icon-size:18px}
/* quick actions */
.qacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}
.qa,.sectile{display:flex;align-items:center;gap:12px;text-align:left;border:0;border-radius:22px;padding:12px 16px 12px 12px;background:var(--panel);transition:background .3s,transform .25s,box-shadow .3s;animation:rise .55s cubic-bezier(.2,.7,.2,1) both}
.qa:hover,.sectile:hover{background:var(--panel-hi);transform:translateY(-2px)}
.qa:disabled{opacity:.4}
.qi{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--panel-hi);flex:none;transition:background .3s,color .3s}
.qa.on .qi,.sectile.on .qi{background:var(--primary);color:var(--on-primary);box-shadow:0 0 18px -4px var(--primary)}
.ql{display:flex;flex-direction:column;min-width:0}.ql b{font-weight:500;font-size:13px}.ql small{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* room slider */
.rslider{--p:0%;position:relative;height:44px;border-radius:14px;background:var(--panel-hi);margin:2px 0 14px;overflow:hidden;cursor:ew-resize;display:flex;align-items:center;justify-content:space-between;padding:0 14px;font-size:12px;color:var(--muted);touch-action:pan-y;user-select:none}
.rslider .rfill{position:absolute;inset:0 auto 0 0;width:var(--p);background:linear-gradient(90deg,color-mix(in srgb,#ffd58a 30%,var(--panel-hi)),color-mix(in srgb,#ffd58a 55%,var(--panel-hi)));transition:width .5s cubic-bezier(.2,.7,.2,1);border-radius:14px 0 0 14px}
.rslider.drag .rfill{transition:none}
.rslider span,.rslider b{position:relative;display:flex;align-items:center;gap:6px}.rslider b{color:var(--text);font-weight:500}
.rslider.on span{color:var(--text)}
.rslider ha-icon{--mdc-icon-size:16px}
.chip.sw{border:1px dashed color-mix(in srgb,var(--outline) 50%,transparent)}
/* security */
.secgrid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:20px}
.alarm{display:flex;gap:24px;align-items:center;padding:24px 28px}
.ashield{width:150px;flex:none}.ashield svg{width:100%;display:block}
.aring{fill:none;stroke:var(--panel-hi);stroke-width:6}
.aring.a2{stroke:var(--a,#9ee6b0);stroke-dasharray:4 10;transform-origin:70px 70px;animation:spin 18s linear infinite;opacity:.6}
.ash{fill:color-mix(in srgb,var(--a,#9ee6b0) 16%,var(--panel-hi));stroke:var(--a,#9ee6b0);stroke-width:2.5;transition:fill .6s ease,stroke .6s ease}
.ashield{position:relative}
/* arming fills the shield from the bottom up, disarming drains it faster */
.ashield .ashf{position:absolute;inset:0;clip-path:inset(82% 0 0 0);transition:clip-path .3s var(--ease-out)}
.ashf path{fill:color-mix(in srgb,var(--a) 30%,transparent)}
.alarm[data-state^=armed] .ashf,.alarm[data-state=triggered] .ashf{clip-path:inset(18% 0 0 0);transition-duration:.6s}
.alock{fill:none;stroke:var(--a,#9ee6b0);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.alarm{--a:var(--outline)}
.alarm[data-state^=armed]{--a:#9ee6b0}.alarm[data-state=disarmed]{--a:var(--outline)}.alarm[data-state=arming],.alarm[data-state=pending],.alarm[data-state=disarming]{--a:var(--gold)}
.alarm[data-state=triggered]{--a:var(--orange);background:color-mix(in srgb,var(--orange) 14%,var(--panel))}
.alarm[data-state=triggered] .ashield{animation:npulse 1s infinite;border-radius:50%;color:var(--orange)}
.alarm[data-state^=armed] .ash{filter:drop-shadow(0 0 12px #9ee6b0)}
.alarm[data-state=disarmed] .aring.a2{animation:none;opacity:.2}
.ainfo{flex:1;min-width:0}.ainfo h2{font-size:26px;font-weight:400;margin:6px 0 2px}.ainfo>small{color:var(--muted);font-size:12px}
.aact{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.aact button{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:9px 14px;background:var(--panel-hi);font-size:13px;transition:background .3s,color .3s}
.aact button.cur{background:var(--primary-c);color:var(--on-primary-c)}
.aact button.dis.cur{background:var(--panel-hi);color:var(--muted)}
.aact button.sel{outline:2px solid var(--gold);outline-offset:2px}
.aact ha-icon{--mdc-icon-size:18px}
.keypad{margin-top:14px;max-width:260px;transition:opacity .2s var(--ease-out),transform .2s var(--ease-out)}
@starting-style{.keypad{opacity:0;transform:translateY(6px) scale(.98)}}
.keypad.out{opacity:0;transform:translateY(6px) scale(.98);transition-duration:.15s}
#kpDots{display:inline-block;transition:color .2s ease}#kpDots.bad{color:var(--orange)}
.kpd{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--muted);margin-bottom:8px}.kpd b{font-size:22px;letter-spacing:4px;color:var(--text);min-height:24px}
.kpg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.kpg button{height:48px;border-radius:16px;border:0;background:var(--panel-hi);font-size:18px}
.kpg .kok{background:var(--primary);color:var(--on-primary);font-size:14px}.kpg .kx{font-size:14px;color:var(--muted)}
.sectiles{display:grid;gap:12px;align-content:start}
.cams{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.cam{padding:0;overflow:hidden}
.cam.alert{box-shadow:0 0 0 2px var(--gold),0 0 28px -6px var(--gold)}
.camimg{position:relative;aspect-ratio:16/9;background:linear-gradient(135deg,#191b25,#272a34);cursor:pointer;overflow:hidden}
.camimg img{width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity .6s}
.camimg img.ok{opacity:1}
.camimg:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,#0006 0,transparent 30%,transparent 65%,#000a);pointer-events:none}
.live{position:absolute;top:12px;left:12px;z-index:1;display:flex;align-items:center;gap:6px;font:600 10px/1 'Google Sans',Roboto,sans-serif;letter-spacing:1px;padding:6px 9px;border-radius:999px;background:#0007;color:#fff;backdrop-filter:blur(6px)}
.live i{width:7px;height:7px;border-radius:50%;background:#9ee6b0}.live.rec i{background:#ff6b6b;animation:blink 1.4s infinite}
.camname{position:absolute;left:14px;bottom:12px;z-index:1;color:#fff;font-weight:500;font-size:15px;text-shadow:0 1px 6px #000}
.camtags{position:absolute;top:12px;right:12px;z-index:1;display:flex;gap:6px}
.ctag{display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:5px 9px;border-radius:999px;background:var(--gold);color:#241a00;transition:opacity .2s var(--ease-out),transform .2s var(--ease-out)}
@starting-style{.ctag{opacity:0;transform:scale(.9)}}
.ctag.car,.ctag.dog{background:color-mix(in srgb,#0b0d14 62%,transparent);color:#e8e9f2;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.ctag ha-icon{--mdc-icon-size:14px}
.camfoot{display:flex;align-items:center;gap:8px;padding:10px 12px;flex-wrap:wrap}
.mini-chip{font-size:11px;padding:5px 10px}
.camlast{margin-left:auto;font-size:11px;color:var(--outline)}
.snaps{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
@media(max-width:560px){.snaps{grid-template-columns:1fr 1fr;gap:10px}.snap b{font-size:13px}.snap small{font-size:11px}}
.snap{border:0;padding:0;border-radius:18px;overflow:hidden;background:var(--panel);text-align:left;animation:rise .55s cubic-bezier(.2,.7,.2,1) both;transition:transform .25s}
.snap:hover{transform:translateY(-3px);background:var(--panel)}
.snap img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:var(--panel-hi)}
.snap span{display:flex;flex-direction:column;padding:8px 12px 10px}.snap b{font-weight:500;font-size:13px;text-transform:capitalize}.snap small{font-size:11px;color:var(--muted)}
.alertrow{grid-template-columns:1.4fr .8fr .9fr 1.3fr 1.6fr .9fr auto}
.stalerow{grid-template-columns:2fr 1fr 90px auto}
@media(max-width:1150px){.secgrid,.ctlgrid{grid-template-columns:1fr}.alertrow,.stalerow{grid-template-columns:1fr 1fr}}
@media(max-width:870px){.cams{grid-template-columns:1fr}.alarm{flex-direction:column;align-items:stretch;text-align:center}.ashield{width:120px;margin:0 auto}.aact{justify-content:center}.keypad{margin:14px auto 0}.qacts{grid-template-columns:1fr 1fr}.qa{padding:10px}.qi{width:36px;height:36px}
 aside nav{display:flex!important;overflow-x:auto;scrollbar-width:none;gap:2px}aside nav::-webkit-scrollbar{display:none}aside nav button{flex:0 0 64px}}

/* ---- mobile ---- */
@media(max-width:870px){
 .wrap{display:block}
 aside:not(.notes){position:sticky;top:0;z-index:6;width:auto;height:auto;padding:8px 0;border:0;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
 aside:not(.notes) .brand{display:none}
 aside nav{display:flex!important;margin:0;gap:6px;overflow-x:auto;padding:0 12px;scroll-snap-type:x proximity;scrollbar-width:none;-webkit-mask:linear-gradient(90deg,transparent 0,#000 12px,#000 calc(100% - 24px),transparent)}
 aside nav::-webkit-scrollbar{display:none}
 aside nav button{flex:none!important;display:flex!important;flex-direction:row!important;align-items:center;gap:7px!important;padding:8px 14px!important;border-radius:999px!important;font-size:13px!important;background:var(--panel);scroll-snap-align:center}
 aside nav button span{font-size:13px!important;display:inline!important}
 aside nav ha-icon{--mdc-icon-size:18px}
 main{padding:12px 12px 16px}
 header{margin-bottom:14px;gap:10px;align-items:center}
 .ht{min-width:0;flex:1}
 h1{font-size:22px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .mode{gap:8px}.mode #clock{display:none}
 .icon-btn{width:38px;height:38px}
 .card{padding:16px;border-radius:20px}
 .scene,.cam{padding:0}
 .overview-grid,.lower-grid,.copgrid,.ctlgrid,.secgrid{gap:12px}
 .lower-grid,.copgrid,.ctlgrid,.cams{margin-top:12px}
 .energy-cards{gap:10px}.energy-card{padding:14px}
 .reading{font-size:26px!important}
 .pbar{margin-bottom:14px;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 28px),transparent)}
 .isoscene svg{height:300px}
 .scene-caption{padding:2px 16px 14px}.scene-caption h2{font-size:15px}
 .sumhead{margin:20px 2px 10px}
 .kpis{gap:10px}.kpi{padding:14px;min-height:108px}
 .four{gap:10px;margin-bottom:12px}
 .crow{flex-direction:column;align-items:stretch;gap:8px}.crow>.seg,.crow>.step,.crow>.rng,.crow>.pillbtn{align-self:flex-start;max-width:100%}
 .seg{overflow-x:auto;flex-wrap:nowrap;max-width:100%}
 .rooms{grid-template-columns:1fr;gap:12px}
 .tiles{grid-template-columns:1fr 1fr}
 footer{margin-top:12px}
 .diagram{padding:10px}
 .diagram text{font-size:17px;letter-spacing:0}.diagram text.lbl{font-size:15px;letter-spacing:.5px}.diagram text.big{font-size:28px}
}

/* ---- energy ---- */
.egrid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:20px}
.flowsvg{width:100%;max-height:340px;display:block;margin:4px auto 0}
.efl{fill:none;stroke:var(--panel-hi);stroke-width:10;stroke-linecap:round}
.efa{fill:none;stroke-linecap:round;stroke-dasharray:2 14;animation:dash var(--dur,1.6s) linear infinite;transition:opacity .6s,stroke-width .6s}
.efa.off{opacity:0}.efa.sol{stroke:var(--gold)}.efa.grid{stroke:var(--blue)}
.enode circle{fill:var(--panel-hi);stroke-width:4}
.enode.solar circle{stroke:var(--gold);filter:drop-shadow(0 0 10px color-mix(in srgb,var(--gold) 45%,transparent))}
.enode.gridn circle{stroke:var(--blue)}
.enode.home .hbase{stroke:#414659}
.hring{fill:none!important;stroke-width:5;stroke-dasharray:0 100;transition:stroke-dasharray 1.2s,stroke-dashoffset 1.2s}
.hring.sol{stroke:var(--gold)}.hring.grid{stroke:var(--blue)}
.enode text{text-anchor:middle;font-family:'Google Sans',Roboto,sans-serif}
.en{fill:var(--muted);font-size:13px}.ev{fill:var(--text);font-size:17px;font-weight:500}.ev.sm{font-size:13px}.ev.out{fill:#c9a7ff}.en.sm{font-size:10.5px;fill:var(--outline)}
.efv{fill:var(--muted);font:12px 'Google Sans',Roboto,sans-serif}
.egauges{display:flex;flex-direction:column}.egs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:14px;flex:1;align-items:center}
.eg{text-align:center;display:flex;flex-direction:column;align-items:center}
.eg svg{width:100%;max-width:220px}.eg b{font-weight:500;font-size:13px;margin-top:2px}.eg small{font-size:11px;color:var(--outline);line-height:1.35;margin-top:3px}
.gval.sm{font-size:30px}
.edev{padding:10px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);cursor:pointer}
.edev:last-child{border-bottom:0}
.edev.un{cursor:default;opacity:.75}
.edh{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;margin-bottom:7px}
.edh>span{display:flex;align-items:center;gap:8px}.edh i{width:9px;height:9px;border-radius:50%}
.edh b{font-weight:500}.edh small{color:var(--outline);font-size:11px;min-width:32px;text-align:right}
@media(max-width:1150px){.egrid{grid-template-columns:1fr}}
@media(max-width:870px){.egs{grid-template-columns:repeat(3,1fr);gap:4px}.eg small{display:none}.gval.sm{font-size:34px}}

/* =================== look: quieter chrome, one living sky =================== */
:host{font-family:'Roboto Flex','Google Sans',Roboto,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-optical-sizing:auto;--num:'Roboto Flex','Google Sans',Roboto,sans-serif;--r-hero:30px;--r-card:22px;--r-in:12px}
.sky{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;background:
 radial-gradient(120% 70% at var(--sx,50%) calc(var(--sy,0%) - 10%), color-mix(in srgb,#ffb38a calc(var(--golden,0)*26%),transparent), transparent 60%),
 linear-gradient(180deg, color-mix(in srgb,#1b2a4a calc(var(--day,0)*55%),var(--bg)) 0%, var(--bg) 62%);transition:background 4s}
.sky .glow{position:absolute;width:70vmax;height:70vmax;left:calc(var(--sx,50%) - 35vmax);top:calc(var(--sy,0%) - 35vmax);border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,#f5c56b calc(var(--day,0)*12% + var(--golden,0)*14%),transparent),transparent);transition:left 6s,top 6s;filter:blur(10px)}
.sky .stars{position:absolute;inset:-50% 0 0 0;opacity:calc(var(--night,0)*.9);transition:opacity 5s;background-repeat:repeat}
.sky .s1{background-image:radial-gradient(1px 1px at 20px 30px,#fff,transparent),radial-gradient(1px 1px at 130px 80px,#dfe6ff,transparent),radial-gradient(1.4px 1.4px at 250px 160px,#fff,transparent),radial-gradient(1px 1px at 330px 40px,#cfd8ff,transparent),radial-gradient(1px 1px at 90px 210px,#fff,transparent);background-size:380px 260px;animation:twinkle 7s ease-in-out infinite alternate}
.sky .s2{background-image:radial-gradient(1px 1px at 60px 120px,#fff,transparent),radial-gradient(1.6px 1.6px at 300px 230px,#fff8e8,transparent),radial-gradient(1px 1px at 190px 20px,#dfe6ff,transparent);background-size:520px 340px;animation:twinkle 11s ease-in-out infinite alternate-reverse,drift 240s linear infinite}
@keyframes twinkle{from{filter:brightness(.45)}to{filter:brightness(1.25)}}
@keyframes drift{to{transform:translateY(50%)}}
:host{background:var(--bg);isolation:isolate}
.wrap{background:transparent;position:relative;z-index:1}
.toasts{z-index:30}
main,aside:not(.notes){background:transparent}
/* type: readouts in a narrow, light cut; labels plain sentence case */
.reading,.kpi .kv,.gval,.big,.rt,.ainfo h2,.ev,.labs-top .kv,.qa b{font-family:var(--num);font-variant-numeric:tabular-nums}
.reading,.kpi .kv,.labs-top .kv{font-variation-settings:'wdth' 72,'wght' 330,'opsz' 96;letter-spacing:-.5px}
.gval{font-variation-settings:'wdth' 70,'wght' 300}
h1{font-variation-settings:'wdth' 88,'wght' 480,'opsz' 72;letter-spacing:-.6px}
h2{font-variation-settings:'wght' 520;letter-spacing:-.1px}
.label{font-size:13px;font-weight:450;color:var(--muted);text-transform:none;letter-spacing:0}
.c-gold .label:before,.c-orange .label:before,.c-sage .label:before,.c-blue .label:before,.c-rose .label:before{display:none}
.sumrow>span:first-child:before{display:none}
.unit,.ver,.meta,.mode,.field small,.msg,footer,.tip,table,.edition,.eyebrow{font-family:inherit;font-variant-numeric:tabular-nums;letter-spacing:0}
.unit{font-size:12px;color:var(--outline)}
.chart text{font:11px var(--num);font-variant-numeric:tabular-nums}
.diagram text{font-family:var(--num);letter-spacing:0}
.diagram text.lbl{font-size:12px;letter-spacing:0;fill:var(--muted)}
.diagram text.big{font-variation-settings:'wdth' 75,'wght' 380}
/* phones: the diagram is scaled to under half, so its labels are drawn larger and its empty side margins are cut off */
@media(max-width:870px){.diagram{overflow:hidden}.diagram svg{width:108%;margin:0 -4%;max-height:none}.diagram text.lbl{font-size:23px;font-variation-settings:'wdth' 75}.diagram text.big{font-size:29px}
 .diagram text.tank{transform:translate(-8px,2px)}.diagram text.lbl.tank{font-size:20px;transform:translate(-8px,-2px)}#tankMax{display:none}}
.eyebrow{display:none}
.ngroup{text-transform:none;letter-spacing:0;font-size:12px;font-weight:500;color:var(--muted)}
.live{letter-spacing:0;font-weight:500;font-size:11px}
/* hierarchy through radius and surface instead of identical boxes */
.card{border-radius:var(--r-card)}
.scene,.diagram,.alarm,.eflow{border-radius:var(--r-hero)}
.chip,.pbar,.seg,.pillbtn{border-radius:999px}
.mbar .bar,.bar,.rslider{border-radius:var(--r-in)}
.scenes{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.scenes::-webkit-scrollbar{display:none}
.scn{flex:none;border:0;border-radius:999px;padding:8px 14px;background:transparent;box-shadow:inset 0 0 0 1px #414659;color:var(--muted);font:inherit;font-size:12.5px;cursor:pointer;transition:background .2s ease,color .2s ease,box-shadow .2s ease,transform .16s var(--ease-out);-webkit-tap-highlight-color:transparent}
.scn:hover{color:var(--text)}.scn.on{background:var(--primary-c,#004f5d);box-shadow:none;color:var(--md-sys-color-on-primary-container,#b4ebff)}
/* KPI ledger: one surface, hairline columns – reads as a single report, not eight tiles */
.kpis{gap:0;background:var(--panel);border-radius:var(--r-card);overflow:hidden}
.kpis>.kpi{background:transparent;border-radius:0;box-shadow:none;animation:none;border-left:1px solid color-mix(in srgb,var(--line) 55%,transparent);border-top:1px solid color-mix(in srgb,var(--line) 55%,transparent);margin:-1px 0 0 -1px}
.kpis>.kpi:hover{background:color-mix(in srgb,var(--panel-hi) 60%,transparent)}
.kpis{animation:rise .6s cubic-bezier(.2,.7,.2,1) both}
/* motion that answers an action */
#view.enter{animation:viewin .26s cubic-bezier(.2,.7,.2,1) both}
@keyframes viewin{from{opacity:.55;transform:translateX(calc(var(--dir,1) * 14px))}}
/* after a page switch the content is already there: no fade from blank, no staggered card entrances */
#view.vswap,#view.vswap .card,#view.vswap .pbar,#view.vswap .kpis,#view.vswap .qa,#view.vswap .sectile,#view.vswap .snap
#view.vswap.enter{animation-name:viewin}
.chip,.qa,.pillbtn,.sectile,.seg button,.aact button{transition:transform .18s cubic-bezier(.2,.7,.2,1),background .3s,color .3s}
.chip:active,.qa:active,.pillbtn:active,.sectile:active,.aact button:active,.kpg button:active,.scn:active,.mini:active,.bpanel button:active{transform:scale(.97)}
.chip.on i{animation:lampOn .5s cubic-bezier(.2,.7,.2,1.6)}
@keyframes lampOn{from{transform:scale(.3)}}
.reading b,.kv b{display:inline-block;transition:transform .35s}
.card:hover{transform:none}
nav button{transition:transform .16s var(--ease-out),background .3s,color .3s}
.pbar button,.step button{transition:transform .16s var(--ease-out),color .35s,background .25s}
.icon-btn{transition:transform .16s var(--ease-out),background .25s}
.bnav button .bi{transition:transform .16s var(--ease-out),background .2s ease}.bnav button:active .bi{transform:scale(.92)}
/* live things breathe – only while they are actually running */
.qa.on .qi,.sectile.on .qi{animation:breathe2 3.2s ease-in-out infinite}
@keyframes breathe2{50%{box-shadow:0 0 26px -2px var(--primary)}}
@media(prefers-reduced-motion:reduce){.keypad,.keypad.out,.tools .hint,#boostRow{transform:none!important}.armed:after{animation:none}.grp::details-content{transition:none}}
@media(prefers-reduced-motion:reduce){.sky .stars,.sky .glow{animation:none!important;transition:none!important}.qa.on .qi,.sectile.on .qi{animation:none}}
@media(max-width:870px){.kpis{grid-template-columns:1fr 1fr}.sky .glow{width:110vmax;height:110vmax;left:calc(var(--sx,50%) - 55vmax);top:calc(var(--sy,0%) - 55vmax)}}
 aside:not(.notes){overflow:hidden}
nav{display:flex;flex-direction:column;flex:1;min-height:0}
.navgap{flex:1;min-height:16px;display:block}
.navgap+button{position:relative}
.navgap+button:before{content:'';position:absolute;left:16px;right:16px;top:-6px;height:1px;background:color-mix(in srgb,var(--line) 50%,transparent)}
@media(max-width:870px){nav{flex-direction:row}.navgap{flex:none;min-height:0;width:1px;align-self:stretch;margin:6px 4px;background:color-mix(in srgb,var(--line) 70%,transparent)}.navgap+button:before{display:none}}
/* ---- bottom navigation (phones), like the HA app ---- */
.bnav,.bsheet{display:none}
@media(max-width:870px){
 aside:not(.notes){display:none!important}
 main{padding-bottom:calc(96px + env(safe-area-inset-bottom))}
 /* the settings save bar sticks above the bottom menu, not under it */
 .savebar{bottom:calc(77px + env(safe-area-inset-bottom))}
 .bnav{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:12;padding:8px 6px calc(10px + env(safe-area-inset-bottom));background:color-mix(in srgb,var(--panel) 88%,transparent);backdrop-filter:blur(18px) saturate(1.2);-webkit-backdrop-filter:blur(18px) saturate(1.2);border-top:1px solid color-mix(in srgb,var(--line) 45%,transparent)}
 .bnav button{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;border:0;background:transparent;padding:4px 0;color:var(--muted);font-size:11px;font-weight:500;min-width:0}
 .bnav button,.bnav button:hover,.bnav button:active,.bnav button:focus,.bnav button[aria-current=page],.bnav button.cur{background:transparent!important;border:0!important;box-shadow:none!important;outline:0;transform:none!important;-webkit-tap-highlight-color:transparent}
 .bnav button:focus-visible .bi{outline:2px solid var(--primary);outline-offset:2px}
 .bi{width:56px;height:30px;border-radius:15px;display:grid;place-items:center;transition:background .2s ease}
 .bi ha-icon{--mdc-icon-size:22px}
 .bnav button[aria-current=page],.bnav button.cur{color:var(--text)}
 .bnav button[aria-current=page] .bi,.bnav button.cur .bi{background:var(--primary-c);color:var(--on-primary-c);animation:bpop .3s var(--ease-out)}
 @keyframes bpop{from{transform:scaleX(.55);opacity:.5}}
 .bnav span{display:block;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
 .bsheet{display:block;position:fixed;inset:0;z-index:11;touch-action:none}
 .bpanel button{transition:transform .16s var(--ease-out)}
 .bsheet[hidden]{display:none}
 .bscrim{position:absolute;inset:0;background:#0009;opacity:0;transition:opacity .3s}
 .bpanel{position:absolute;left:0;right:0;bottom:0;background:var(--panel);border-radius:28px 28px 0 0;padding:10px 16px calc(96px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(3,1fr);gap:8px;transform:translateY(100%);transition:transform .35s cubic-bezier(.2,.7,.2,1);box-shadow:0 30px 0 var(--panel)}
 .bsheet.open .bscrim{opacity:1}.bsheet.open .bpanel{transform:none}
 .grab{grid-column:1/-1;justify-self:center;width:36px;height:4px;border-radius:2px;background:var(--outline);opacity:.5;margin-bottom:8px}
 .bpanel button{display:flex;flex-direction:column;align-items:center;gap:6px;border:0;background:var(--panel-hi);border-radius:18px;padding:14px 4px;font-size:12px;color:var(--text)}
 .bpanel button[aria-current=page]{background:var(--primary-c);color:var(--on-primary-c)}
 .bpanel .bi{width:auto;height:auto;background:none!important;animation:none!important}
 .toasts{top:auto;bottom:calc(92px + env(safe-area-inset-bottom))}
}
/* touch screens: a tap leaves :hover stuck, so no lift / nudge there */
@media (hover:none),(pointer:coarse){
 .icon-btn:hover,.card:hover,.tile:hover,.room:hover,.note-card:hover,.pillbtn:hover,.qa:hover,.sectile:hover,.snap:hover{transform:none;box-shadow:none}
 .note-card:hover,.sectile:hover{background:var(--panel)}.upd:hover{background:transparent}
 .snap:hover{background:var(--panel)}
 .chip,.qa,.sectile,.scn,.mini,.bpanel button{-webkit-tap-highlight-color:transparent}
}
/* after the :hover resets above, which a touch also matches and which would cancel the press */
nav button:active,.pbar button:active,.seg button:active,.qa:active,.pillbtn:active,.sectile:active{transform:scale(.97)}
.step button:active,.icon-btn:active{transform:scale(.92)}
${ISO_CSS}
`;

/* --------------------------------------------------------------- element */
/** Document-level bits a shadow root cannot hold: the variable font and the view-transition animation. */
export function ensureDocAssets() {
  if (document.getElementById('obs-doc-assets')) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,wdth,wght@8..144,25..151,100..1000&display=swap';
  document.head.append(l);
  const st = document.createElement('style');
  st.id = 'obs-doc-assets';
  st.textContent = `
::view-transition-old(root),::view-transition-new(root){animation-duration:.42s;animation-timing-function:cubic-bezier(.2,.7,.2,1)}
::view-transition-old(root){animation-name:obs-out}
::view-transition-new(root){animation-name:obs-in}
@keyframes obs-out{to{opacity:0;transform:translateX(calc(var(--obs-dir,1) * -28px))}}
@keyframes obs-in{from{opacity:0;transform:translateX(calc(var(--obs-dir,1) * 28px))}}
@media(prefers-reduced-motion:reduce){::view-transition-old(root),::view-transition-new(root){animation:none}}`;
  document.head.append(st);
}
