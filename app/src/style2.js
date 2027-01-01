// TT ASE 2.0 layer: semantic tokens, extra themes, typography scale, navigation shell and new components.
export const CSS2 = `
:root{--fw:400;--fw-strong:560;--lh:1.45;--q-fs:40px;--num-fs:32px;--edu-fs:15.5px;--edu:'IBM Plex Sans Variable','Segoe UI',sans-serif;--sb:224px;--focus:0 0 0 2px var(--acc);
--c1:#FFAA00;--c2:#338BFF;--c3:#24C78B;--c4:#FF5263;--c5:#a98bff;--c6:#3fd0d4;--ok:var(--grn);--bad:var(--red)}
html,body{font-weight:var(--fw);line-height:var(--lh);font-feature-settings:"cv11","ss01"}
h1,h2,h3,b,strong,.btn,.tn,.logo{font-weight:var(--fw-strong)}
.res-score{font-weight:500;font-size:var(--num-fs)}.q-big{font-weight:500;font-size:var(--q-fs);line-height:1.15}
.howto,.edu,.q-txt,.rb-a,.ac-sec{font-family:var(--edu);font-size:var(--edu-fs)}
.num,.mono,.hud,.ibar,td.n,.stat-v{font-variant-numeric:tabular-nums}
[data-motion=reduce] *{transition:none!important;animation:none!important}
:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
.btn,.tbtn,.inp,.seg,.panel,.tile,.stage{border-radius:2px}
.btn{font-weight:500}.btn.pri{font-weight:600}
/* extra themes */
[data-theme=graphite]{--bg:#1a1b1e;--bg2:#1f2124;--pn:#25272b;--pn2:#2c2f34;--bd:#3a3e45;--bd2:#474c54;--tx:#e4e6ea;--dim:#a2a8b1;--mut:#727882;--acc:#f0b429;--acc2:#ffcd5c;--blu:#5aa6ff;--grn:#3cc98a;--red:#f06060;--hdr:#2a2d31}
[data-theme=oled]{--bg:#000;--bg2:#050505;--pn:#0a0a0a;--pn2:#111;--bd:#222;--bd2:#2e2e2e;--tx:#f2f2f2;--dim:#9a9a9a;--mut:#5c5c5c;--acc:#FFAA00;--acc2:#ffc54d;--blu:#3d8bff;--grn:#1fcf8a;--red:#ff4d5e;--hdr:#0d0d0d}
[data-theme=bbg]{--bg:#000;--bg2:#05070a;--pn:#0b0e13;--pn2:#121722;--bd:#1f2836;--bd2:#2b3647;--tx:#f5f5f5;--dim:#ffb340;--mut:#8a7a5c;--acc:#ff9f1a;--acc2:#ffc266;--blu:#4fa3ff;--grn:#4af626;--red:#ff433d;--hdr:#101722}
[data-theme=hc]{--bg:#000;--bg2:#000;--pn:#000;--pn2:#111;--bd:#fff;--bd2:#fff;--tx:#fff;--dim:#e0e0e0;--mut:#bdbdbd;--acc:#ffd400;--acc2:#ffe766;--blu:#66b3ff;--grn:#00ff88;--red:#ff5c5c;--hdr:#000}
/* ---------- app shell: sidebar + main ---------- */
.shell{display:grid;grid-template-columns:var(--sb) minmax(0,1fr);min-height:calc(100vh - 41px)}
.shell.sbc{--sb:46px}.shell.sbh{--sb:0px}
nav.sb{position:sticky;top:41px;height:calc(100vh - 41px - 22px);overflow:auto;background:var(--bg2);border-right:1px solid var(--bd);font-size:12.5px;user-select:none}
.sbh nav.sb{display:none}
nav.sb .grp{border-bottom:1px solid var(--bd)}
nav.sb .gh{display:flex;align-items:center;gap:6px;padding:7px 10px 5px;font:500 10.5px var(--mono);letter-spacing:1.2px;color:var(--mut);cursor:pointer;text-transform:uppercase}
nav.sb .gh:hover{color:var(--dim)}nav.sb .gh .car{margin-left:auto;font-size:9px}
nav.sb .it{display:flex;align-items:center;gap:8px;padding:4px 10px 4px 12px;cursor:pointer;color:var(--dim);border-left:2px solid transparent;white-space:nowrap;overflow:hidden}
nav.sb .it:hover{background:var(--pn);color:var(--tx)}nav.sb .it.on{color:var(--tx);border-left-color:var(--acc);background:var(--pn)}
nav.sb .it.kf{outline:1px solid var(--acc);outline-offset:-1px}
nav.sb .it .ic{width:18px;flex:none;text-align:center;font-family:var(--mono);color:var(--mut)}nav.sb .it.on .ic{color:var(--acc)}
nav.sb .it .c{margin-left:auto;font:11px var(--mono);color:var(--mut)}nav.sb .it .pin{margin-left:4px;color:var(--mut);font-size:10px}
.sbc nav.sb .gh span:not(.car),.sbc nav.sb .it span:not(.ic),.sbc nav.sb .gh .car,.sbc nav.sb .sbs{display:none}.sbc nav.sb .it{padding:6px 0;justify-content:center}
nav.sb .sbs{padding:6px 8px;border-bottom:1px solid var(--bd)}nav.sb .sbs input{width:100%;height:24px;font-size:12px;padding:0 6px}
nav.sb .grip{position:absolute;right:-3px;top:0;bottom:0;width:6px;cursor:col-resize}
.main{min-width:0}
.crumbs{display:flex;align-items:center;gap:6px;padding:5px 14px;font:11.5px var(--mono);color:var(--mut);border-bottom:1px solid var(--bd);background:var(--bg)}
.crumbs a{color:var(--dim);cursor:pointer;text-decoration:none}.crumbs a:hover{color:var(--acc)}.crumbs .nb{background:none;border:1px solid var(--bd);color:var(--dim);padding:0 6px;cursor:pointer;height:20px}
.crumbs .nb:disabled{opacity:.35;cursor:default}.crumbs .sp{flex:1}
nav.sb .it[draggable=true]{cursor:grab}nav.sb .it.dragover{border-top:1px solid var(--acc)}
/* ---------- universal game info bar + progress grid ---------- */
.ibar{display:flex;flex-wrap:wrap;gap:0;align-items:stretch;border:1px solid var(--bd);background:var(--bg2);margin-bottom:10px;font:12px var(--mono)}
.ibar .ib{padding:4px 10px;border-right:1px solid var(--bd);display:flex;flex-direction:column;min-width:64px}
.ibar .ib:last-child{border-right:0}.ibar .ib i{font-style:normal;font-size:9.5px;letter-spacing:.8px;color:var(--mut);text-transform:uppercase}
.ibar .ib b{font-weight:500;font-size:14px}.ibar .ib.g b{color:var(--grn)}.ibar .ib.r b{color:var(--red)}.ibar .ib.a b{color:var(--acc)}
.ibar .sp{flex:1}.ibar .ib.btns{flex-direction:row;align-items:center;gap:4px}
.pgrid{display:flex;flex-wrap:wrap;gap:2px;margin:-4px 0 10px}.pgrid span{width:12px;height:12px;border:1px solid var(--bd2);background:var(--bg2)}
.pgrid span.ok{background:var(--grn);border-color:var(--grn)}.pgrid span.bad{background:var(--red);border-color:var(--red)}.pgrid span.sk{background:var(--mut)}.pgrid span.cur{border-color:var(--acc);outline:1px solid var(--acc)}
.qa-in{font:500 calc(var(--q-fs) * .7) var(--mono);width:min(340px,80vw);text-align:center;padding:8px 10px}
.qa-fb{min-height:26px;margin-top:8px;font:500 15px var(--mono)}.qa-fb.good{color:var(--grn)}.qa-fb.bad{color:var(--red)}
.qa-keys{margin-top:10px;font:11px var(--mono);color:var(--mut)}.qa-keys .kbd{margin:0 2px}
.opt .k{display:inline-block;min-width:18px;border:1px solid var(--bd2);padding:0 4px;margin-right:8px;font:11px var(--mono);color:var(--acc)}
.layout-compact .stage{padding:8px;min-height:300px}.layout-compact .q-big{font-size:calc(var(--q-fs) * .75)}
.layout-numeric .q-big{font-size:calc(var(--q-fs) * 1.3)}.layout-numeric .ibar .ib:not(.keep){display:none}
.layout-exam .ibar .ib.g,.layout-exam .ibar .ib.r,.layout-exam .ibar .ib.acc,.layout-exam .ibar .ib.streak{display:none}
.paused-ov{position:absolute;inset:0;background:rgba(0,0,0,.72);display:grid;place-items:center;z-index:5;font:500 22px var(--mono);color:var(--acc)}
/* ---------- modal / shortcuts / confirm ---------- */
.dlg{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:200;display:grid;place-items:center}
.dlg>div{background:var(--pn);border:1px solid var(--bd2);width:min(760px,94vw);max-height:86vh;overflow:auto;padding:14px}
.dlg h3{margin:0 0 8px}.dlg .act{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}
table.keys td{padding:3px 8px;border-bottom:1px solid var(--bd)}table.keys td:first-child{color:var(--dim)}table.keys .kbd{font-size:11.5px}
.kbd{display:inline-block;border:1px solid var(--bd2);border-bottom-width:2px;padding:0 5px;font:11px var(--mono);background:var(--bg2);color:var(--tx);border-radius:2px}
.kcap{min-width:150px;text-align:left;cursor:pointer}.kcap.rec{border-color:var(--acc);color:var(--acc)}.conf{color:var(--red);font-size:11px}
/* ---------- dashboard ---------- */
.dash{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:10px;padding:12px 14px}
.wdg{background:var(--pn);border:1px solid var(--bd);display:flex;flex-direction:column;min-width:0}
.wdg .wh2{display:flex;align-items:center;gap:6px;padding:5px 8px;border-bottom:1px solid var(--bd);background:var(--hdr);font:500 10.5px var(--mono);letter-spacing:1px;text-transform:uppercase;color:var(--dim)}
.wdg .wh2 .sp{flex:1}.wdg .wh2 button{background:none;border:0;color:var(--mut);cursor:pointer;padding:0 3px;font-size:11px}.wdg .wh2 button:hover{color:var(--acc)}
.wdg .wb{padding:8px 10px;flex:1;min-height:0;overflow:auto}
.wdg.w3{grid-column:span 3}.wdg.w4{grid-column:span 4}.wdg.w6{grid-column:span 6}.wdg.w8{grid-column:span 8}.wdg.w12{grid-column:span 12}
@media(max-width:1100px){.wdg.w3,.wdg.w4{grid-column:span 6}.wdg.w8{grid-column:span 12}}
@media(max-width:700px){.dash{grid-template-columns:1fr}.wdg{grid-column:1/-1!important}}
.kpi{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}.kpi div{border:1px solid var(--bd);padding:6px 8px}.kpi b{display:block;font:500 20px var(--mono)}.kpi i{font-style:normal;font-size:10.5px;color:var(--mut);text-transform:uppercase;letter-spacing:.6px}
.qs{display:flex;gap:6px;flex-wrap:wrap}.qs button{min-width:56px}
.li{display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid var(--bd);cursor:pointer}.li:last-child{border-bottom:0}.li:hover .nm{color:var(--acc)}.li .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.li .v{font:12px var(--mono);color:var(--dim)}
.wdg.drag{opacity:.5}.wdg.over{outline:1px dashed var(--acc)}
/* ---------- library ---------- */
.lib-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 14px;border-bottom:1px solid var(--bd);background:var(--bg2)}
.lib-bar .inp{height:28px;padding:0 8px;font-size:12.5px}.lib-bar select.inp{height:28px}
.lib-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;padding:12px 14px}
.lib-card{background:var(--pn);border:1px solid var(--bd);padding:10px;display:flex;flex-direction:column;gap:6px;cursor:pointer;position:relative}
.lib-card:hover,.lib-card.kf{border-color:var(--acc)}.lib-card .t{display:flex;gap:8px;align-items:center}.lib-card .ic{width:26px;height:26px;border:1px solid var(--bd2);display:grid;place-items:center;font-family:var(--mono);color:var(--acc)}
.lib-card .m{display:flex;gap:10px;flex-wrap:wrap;font:11px var(--mono);color:var(--mut)}.lib-card .m b{color:var(--tx);font-weight:500}
.lib-card .go{position:absolute;right:8px;top:8px}
.lib-list .lib-card{flex-direction:row;align-items:center}.lib-list{grid-template-columns:1fr}
.ctx{position:fixed;z-index:300;background:var(--pn);border:1px solid var(--bd2);min-width:200px;box-shadow:0 6px 20px rgba(0,0,0,.4)}
.ctx div{padding:6px 12px;cursor:pointer;font-size:12.5px}.ctx div:hover,.ctx div.on{background:var(--pn2);color:var(--acc)}
.lvl{display:inline-block;padding:0 5px;border:1px solid var(--bd2);font:10.5px var(--mono)}.lvl.l0{color:var(--mut)}.lvl.l1,.lvl.l2{color:var(--blu)}.lvl.l3,.lvl.l4{color:var(--grn)}.lvl.l5,.lvl.l6{color:var(--acc)}
/* ---------- settings center ---------- */
.setc{display:grid;grid-template-columns:200px minmax(0,1fr);min-height:calc(100vh - 90px)}
.setc .cats{border-right:1px solid var(--bd);background:var(--bg2);padding:8px 0}
.setc .cats a{display:block;padding:5px 14px;cursor:pointer;color:var(--dim);font-size:12.5px;border-left:2px solid transparent}.setc .cats a.on{color:var(--tx);border-left-color:var(--acc);background:var(--pn)}
.setc .body{padding:12px 18px;max-width:900px}
.srow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 16px;padding:8px 0;border-bottom:1px solid var(--bd);align-items:center}
.srow .sl{font-size:13px}.srow .sd{grid-column:1;font-size:11.5px;color:var(--mut)}.srow .sc{grid-row:1/span 2;grid-column:2;display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
.srow .rs{background:none;border:0;color:var(--mut);cursor:pointer;font-size:11px}.srow .rs:hover{color:var(--acc)}
.preview{border:1px solid var(--bd);padding:10px;margin:8px 0;background:var(--bg2)}
@media(max-width:760px){.setc{grid-template-columns:1fr}.setc .cats{display:flex;overflow:auto;border-right:0;border-bottom:1px solid var(--bd)}.setc .cats a{white-space:nowrap}}
/* ---------- learning centre ---------- */
.kb{display:grid;grid-template-columns:260px minmax(0,1fr);min-height:calc(100vh - 90px)}
.kb .lst{border-right:1px solid var(--bd);overflow:auto;max-height:calc(100vh - 90px)}.kb .lst .it{padding:5px 10px;cursor:pointer;border-bottom:1px solid var(--bd);font-size:12.5px}.kb .lst .it.on{background:var(--pn);color:var(--acc)}.kb .lst .it .s{display:block;font-size:10.5px;color:var(--mut)}
.kb .art{padding:12px 20px;max-width:900px;font-family:var(--edu);font-size:var(--edu-fs);line-height:1.6}
.kb .art h2{font-family:var(--sans)}.kb .art .fx{border-left:2px solid var(--acc);padding:4px 10px;margin:8px 0;background:var(--bg2)}
.kb .art .lab{font:500 10.5px var(--mono);letter-spacing:1px;color:var(--mut);text-transform:uppercase;margin-top:12px}
.depth{display:inline-flex;gap:0}.depth button{border:1px solid var(--bd2);background:var(--bg2);padding:2px 8px;cursor:pointer;font:11px var(--mono);color:var(--dim)}.depth button.on{background:var(--acc);color:#111;border-color:var(--acc)}
@media(max-width:760px){.kb{grid-template-columns:1fr}.kb .lst{max-height:220px;border-right:0;border-bottom:1px solid var(--bd)}}
/* ---------- flashcards / mistakes ---------- */
.fc{max-width:640px;margin:20px auto;border:1px solid var(--bd2);background:var(--pn);padding:22px;text-align:center}
.fc .front{font:500 26px var(--edu);margin:10px 0}.fc .back{border-top:1px solid var(--bd);margin-top:12px;padding-top:12px;font-family:var(--edu)}
.mtag{display:inline-block;padding:0 6px;border:1px solid var(--bd2);font-size:11px;margin:1px;cursor:pointer;color:var(--dim)}.mtag.on{border-color:var(--acc);color:var(--acc)}
/* ---------- skill map ---------- */
.smap{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
.smap .sk{border:1px solid var(--bd);background:var(--pn)}.smap .sk .skh{padding:6px 10px;border-bottom:1px solid var(--bd);display:flex;gap:8px;align-items:center;background:var(--hdr)}
.smap .sub2{display:flex;align-items:center;gap:8px;padding:4px 10px;border-bottom:1px solid var(--bd);cursor:pointer;font-size:12.5px}.smap .sub2:hover{color:var(--acc)}
.bar{height:6px;background:var(--bg2);border:1px solid var(--bd);flex:0 0 90px;position:relative}.bar i{position:absolute;left:0;top:0;bottom:0;background:var(--acc)}.bar.na i{background:repeating-linear-gradient(45deg,var(--mut) 0 3px,transparent 3px 6px)}
@media(max-width:760px){.shell{grid-template-columns:1fr}nav.sb{position:fixed;left:0;top:41px;z-index:40;width:260px;box-shadow:4px 0 16px rgba(0,0,0,.5);display:none}.shell.mob-open nav.sb{display:block}nav.sb{top:var(--toph,52px)!important;bottom:0;height:auto!important;max-height:none;overflow-y:auto;z-index:60!important;width:min(300px,84vw)!important}.shell.mob-open .sb-back{display:block}.crumbs .mob{display:inline-block}}
.crumbs .mob{display:none}

.lob-tabs{display:block!important;padding:0}
.lob-cats{display:flex;gap:0;border-bottom:1px solid var(--bd);background:var(--hdr)}
.lob-cats button{background:none;border:0;border-right:1px solid var(--bd);color:var(--dim);font:var(--fw-strong) 11px var(--sans);letter-spacing:.06em;text-transform:uppercase;padding:9px 16px;cursor:pointer}
.lob-cats button.on{color:var(--acc);background:var(--pn);box-shadow:inset 0 -2px 0 var(--acc)}.lob-cats button:hover{color:var(--tx)}
.lob-subs{display:flex;flex-wrap:wrap;gap:0;background:var(--pn);border-bottom:1px solid var(--bd);min-height:30px}
.lob-subs button{background:none;border:0;color:var(--dim);font:500 11.5px var(--sans);padding:7px 13px;cursor:pointer;border-bottom:2px solid transparent}
.lob-subs button.on{color:var(--tx);border-bottom-color:var(--acc)}.lob-subs button:hover{color:var(--tx)}
.setc-nav{border-right:1px solid var(--bd);background:var(--bg2);padding:8px 0}
.setc-nav .it{padding:6px 14px;cursor:pointer;color:var(--dim);font-size:12.5px;border-left:2px solid transparent}
.setc-nav .it.on{color:var(--tx);border-left-color:var(--acc);background:var(--pn)}.setc-nav .it:hover{color:var(--tx)}
.setc-body{padding:12px 18px;max-width:960px;min-width:0}
.srow .sc .btn.ghost{background:none;border:0;color:var(--mut)}.srow .sc .btn.ghost:hover{color:var(--acc)}
.card:has(.c-mid),.card.back,.die{zoom:var(--card-scale,1)}
@media(max-width:760px){.setc-nav{display:flex;overflow:auto;border-right:0;border-bottom:1px solid var(--bd);padding:0}.setc-nav .it{white-space:nowrap;border-left:0;border-bottom:2px solid transparent}.setc-nav .it.on{border-bottom-color:var(--acc)}}
.palbtn{min-width:260px;text-align:left;color:var(--mut)}
@media(max-width:760px){.palbtn{min-width:0}.palbtn .pl{display:none}.top .thsel{max-width:92px}.top .logo b{display:none}}
@media(max-width:420px){.top .thsel{display:none}}
@media(max-width:760px){.crumbs .crh{display:none}.statusbar>span:nth-child(n+3){display:none}.crumbs{white-space:nowrap;overflow:hidden}}

/* ===== maths typesetting (KaTeX) inside games ===== */
.am{white-space:nowrap}.am .katex{font-size:1.08em}
.q-big .am .katex,.q-big .katex,.qfrac .katex{font-size:1em}
.q-big{font-variant-numeric:tabular-nums}.qfrac{font-size:calc(var(--q-fs) * 1.15);line-height:1.5;padding:6px 0 16px}
.q-big .mathi,.qfrac .mathi,.opt .mathi{background:none;padding:0}.q-big .katex-display{margin:0}
.qa-keys.center{flex-direction:row;flex-wrap:wrap;gap:4px 6px;justify-content:center}
.opt .am .katex{font-size:1.12em}.qa-fb .am .katex{font-size:1.05em}
.in-prev{min-height:30px;margin-top:6px;text-align:center;color:var(--dim);font-size:calc(var(--q-fs) * .5)}
.in-prev .katex{font-size:1em}
[data-live]{font-family:var(--mono);font-variant-numeric:tabular-nums}
/* ===== TraderMath theme (colours sampled from Eray's own TraderMath screen recordings) ===== */
[data-theme=tradermath]{--bg:#f4efec;--bg2:#efe8e3;--pn:#faf9f7;--pn2:#ede4dd;--bd:#e4dcd8;--bd2:#cfc5c0;--tx:#2a2623;--dim:#6b6460;--mut:#9c938e;
  --acc:#b11405;--acc2:#8e1004;--blu:#3a5a8c;--grn:#2f7a46;--red:#b11405;--pur:#6b4fa0;--cy:#2b7f86;--hdr:#f1eae5;--r:10px;--serif:'Newsreader Variable',Georgia,'Times New Roman',serif;
  --tm-sel:#e9e2dd;--tm-sel-bd:#b9afab;--tm-good-bg:#ecf2ec;--tm-good-bd:#c3d1c3;--tm-bad-bg:#f8ebe8;--tm-bad-bd:#e5b4ab;color-scheme:light}
[data-theme=tradermath] body{background:var(--bg)}
[data-theme=tradermath] h1,[data-theme=tradermath] h2,[data-theme=tradermath] .lob-head h1,[data-theme=tradermath] .dlg h3,[data-theme=tradermath] .tile .tn,[data-theme=tradermath] .wdg h3{font-family:var(--serif);font-weight:400;letter-spacing:-.01em;color:var(--tx)}
[data-theme=tradermath] h1{font-size:2.1em}[data-theme=tradermath] h2{font-size:1.45em}
[data-theme=tradermath] .btn,[data-theme=tradermath] .tbtn,[data-theme=tradermath] .inp,[data-theme=tradermath] .seg,[data-theme=tradermath] .tile{border-radius:8px}
[data-theme=tradermath] .panel,[data-theme=tradermath] .stage,[data-theme=tradermath] .wdg{border-radius:12px;box-shadow:0 1px 2px rgba(70,45,35,.05)}
[data-theme=tradermath] .stage{background:var(--bg);border-color:transparent;box-shadow:none}
[data-theme=tradermath] .panel-h{background:transparent;border-bottom:1px solid var(--bd);font-family:var(--serif);text-transform:none;letter-spacing:0;font-size:1.25em;color:var(--tx);border-radius:12px 12px 0 0}
[data-theme=tradermath] .btn{background:var(--pn);border-color:var(--bd2);color:var(--tx);font-weight:500}
[data-theme=tradermath] .btn:hover{border-color:var(--tm-sel-bd);background:var(--tm-sel)}
[data-theme=tradermath] .btn.pri,[data-theme=tradermath] .btn.acc{background:var(--acc);border-color:var(--acc);color:#fff;border-radius:999px;font-weight:600;padding-left:20px;padding-right:20px}
[data-theme=tradermath] .btn.pri:hover,[data-theme=tradermath] .btn.acc:hover{background:var(--acc2);border-color:var(--acc2)}
[data-theme=tradermath] .seg{background:var(--pn2);border-color:transparent;padding:3px}
[data-theme=tradermath] .seg-b{border-radius:6px;color:var(--dim)}
[data-theme=tradermath] .seg-b.on{background:var(--acc);color:#fff}
[data-theme=tradermath] .inp{background:var(--pn);border-color:var(--bd2);border-radius:8px}
[data-theme=tradermath] .inp:focus{border-color:var(--acc);box-shadow:0 0 0 3px rgba(177,20,5,.10)}
[data-theme=tradermath] .qa-in{background:var(--pn);font-family:var(--mono)}
[data-theme=tradermath] .opt{background:var(--pn);border:1px solid var(--bd);border-radius:6px;box-shadow:0 1px 1px rgba(70,45,35,.04);font-family:var(--mono);color:var(--tx)}
[data-theme=tradermath] .opt:hover,[data-theme=tradermath] .opt.sel,[data-theme=tradermath] .opt.on{background:var(--tm-sel);border-color:var(--tm-sel-bd)}
[data-theme=tradermath] .opt .k{border-color:var(--bd);color:var(--mut);border-radius:4px}
[data-theme=tradermath] .opt.good,[data-theme=tradermath] .opt.ok{background:var(--tm-good-bg);border-color:var(--tm-good-bd);color:var(--grn)}
[data-theme=tradermath] .opt.bad{background:var(--tm-bad-bg);border-color:var(--tm-bad-bd);color:var(--red)}
[data-theme=tradermath] .qa-fb.good,[data-theme=tradermath] .qa-fb.bad{display:flex;flex-direction:row;width:fit-content;margin:10px auto 0;padding:6px 14px;border-radius:10px;border:1px solid}
[data-theme=tradermath] .qa-fb.good{background:var(--tm-good-bg);border-color:var(--tm-good-bd);color:var(--grn)}
[data-theme=tradermath] .qa-fb.bad{background:var(--tm-bad-bg);border-color:var(--tm-bad-bd);color:var(--red)}
[data-theme=tradermath] .ibar{background:transparent;border:0;border-bottom:1px solid var(--bd);font-family:var(--mono)}
[data-theme=tradermath] .ibar .ib{border-right:0;padding:4px 14px 6px 0}
[data-theme=tradermath] .ibar .ib i{font-style:normal;text-transform:none;letter-spacing:0;color:var(--mut);font-size:11px}
[data-theme=tradermath] .ibar .ib b{font-weight:500;color:var(--tx)}
[data-theme=tradermath] .q-big{font-weight:400;color:var(--tx)}
[data-theme=tradermath] .res-score{color:var(--tx);font-family:var(--serif);font-weight:400}
[data-theme=tradermath] .top{background:var(--bg);border-bottom:1px solid var(--bd)}
[data-theme=tradermath] .logo{color:var(--acc)}
[data-theme=tradermath] nav.sb{background:var(--bg)}
[data-theme=tradermath] nav.sb .it:hover{background:var(--pn2)}
[data-theme=tradermath] nav.sb .it.on,[data-theme=tradermath] nav.sb .it.act{background:var(--pn);color:var(--tx);box-shadow:inset 2px 0 0 var(--acc)}
[data-theme=tradermath] nav.sb .gh{font-family:var(--mono);letter-spacing:.08em}
[data-theme=tradermath] .crumbs{background:var(--bg)}
[data-theme=tradermath] .statusbar{background:var(--bg2);border-top:1px solid var(--bd);color:var(--mut)}
[data-theme=tradermath] .tile{background:var(--pn)}[data-theme=tradermath] .tile:hover{border-color:var(--tm-sel-bd);transform:translateY(-1px)}
[data-theme=tradermath] .lob-cats{background:var(--bg)}[data-theme=tradermath] .lob-cats button{font-family:var(--mono)}
[data-theme=tradermath] .lob-cats button.on{background:var(--pn);color:var(--acc)}
[data-theme=tradermath] .lob-subs{background:var(--pn)}
[data-theme=tradermath] .chip{background:var(--pn2);border-color:var(--bd);color:var(--dim);font-family:var(--mono)}
[data-theme=tradermath] .kbd{background:var(--pn);border-color:var(--bd2);color:var(--dim)}
[data-theme=tradermath] .dlg>div{background:var(--pn);border-color:var(--bd);border-radius:14px;box-shadow:0 20px 50px rgba(60,35,25,.18)}
[data-theme=tradermath] .dlg{background:rgba(42,38,35,.28)}
[data-theme=tradermath] .note,[data-theme=tradermath] .tip{border-radius:10px}
[data-theme=tradermath] table.tbl th{font-family:var(--mono);color:var(--mut)}
[data-theme=tradermath] input[type=range]{accent-color:var(--acc)}
[data-theme=tradermath] .pgrid span.cur{border-color:var(--acc)}
[data-theme=tradermath] .timebar{height:6px;border:0;border-radius:999px;background:var(--pn2)}
[data-theme=tradermath] .tb-fill{background:var(--acc);opacity:.85;border-radius:999px}
[data-theme=tradermath] .tb-txt{position:absolute;right:0;top:-16px;font:11px var(--mono);color:var(--mut)}
[data-theme=tradermath] .timebar{overflow:visible;margin-top:18px}
[data-theme=tradermath] .hud{background:transparent;border:0;border-bottom:1px solid var(--bd);border-radius:0;color:var(--dim)}
[data-theme=tradermath] .hud b{color:var(--tx)}
[data-theme=tradermath] .card{border-radius:6px;box-shadow:0 1px 3px rgba(70,45,35,.12)}
.sessbox{display:flex;align-items:baseline;gap:6px;margin-left:auto;margin-right:8px;font-size:12px}
.sessbox .sess-t{font:600 18px var(--mono);font-variant-numeric:tabular-nums;color:var(--tx);min-width:52px;text-align:right}
.sessbox.low .sess-t{color:var(--red)}
.sessbar{height:4px;margin:2px 0 8px;background:var(--pn2);border:0;border-radius:999px;overflow:hidden}
.sessbar .tb-fill{height:100%;background:var(--acc);transition:width .2s linear}
.q-big:has(.mfrac){padding-bottom:16px}
.main,.wrap{padding-bottom:84px}
[data-theme=tradermath] .ai-fab{color:#fff;box-shadow:0 4px 14px rgba(120,20,5,.25)}
.stage.qa-locked .opt{opacity:.55;pointer-events:none}
.stage.qa-locked .opt.good,.stage.qa-locked .opt.ok,.stage.qa-locked .opt.bad,.stage.qa-locked .opt.sel{opacity:1}
button:disabled{opacity:.45;cursor:not-allowed}
.sb-back{display:none;position:fixed;left:0;right:0;bottom:0;top:var(--toph,52px);background:rgba(0,0,0,.35);z-index:55}
.top .menubtn{display:inline-flex;align-items:center;justify-content:center;width:46px;height:42px;padding:0;border:2px solid var(--acc);border-radius:10px;background:var(--pn);flex:none;touch-action:manipulation}
.top .menubtn:active{transform:scale(.96)}
.mb-ic{display:flex;flex-direction:column;gap:5px;width:22px}.mb-ic i{display:block;height:3px;border-radius:2px;background:var(--acc)}
[data-theme=tradermath] .top .menubtn{border-color:#B11405;background:#FAF9F7}[data-theme=tradermath] .mb-ic i{background:#B11405}
.shell.mob-open .menubtn,.top .menubtn[aria-expanded=true]{background:var(--acc)}
/* v1.7.2 AI chat: readable, keyboard-aware, nothing lost while typing */
.ai-panel{top:var(--vvt,0)!important;bottom:auto!important;height:var(--vvh,100vh)}
.ai-msgs{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.ai-in .row{align-items:flex-end}
.ai-ta{min-height:44px;max-height:35vh;line-height:1.4;font-size:15px;padding:10px 12px}
.ai-send{min-width:48px;height:44px;font-size:18px;padding:0 12px}
.ai-send:disabled{opacity:.45}
.ai-opt-t{display:none}
@media(max-width:760px){
.ai-panel{width:100vw!important;left:0!important;right:0!important;border-left:0;box-shadow:none}
.ai-panel>div[style*=col-resize]{display:none}
.ai-head{padding:6px 8px;gap:6px;flex-wrap:nowrap}.ai-head .seg{flex:none}
.ai-head .tbtn{min-width:40px;height:38px;font-size:16px}
.ai-wide{display:none!important}.ai-opt-t{display:inline-block}
.ai-close{font-size:18px!important;font-weight:700}
.ai-ctx{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11.5px}
.ai-bar{display:none!important}
.ai-bar.open{display:flex!important;max-height:38vh;overflow-y:auto}
.ai-bar .chip{font-size:13.5px;padding:7px 11px}
.ai-msgs{padding:10px 10px 14px;gap:10px}
.ai-msg{font-size:15.5px;line-height:1.6;max-width:100%;padding:10px 12px}
.ai-msg.user{max-width:88%}
.ai-msg .katex{font-size:1.05em}
.ai-msg .katex-display{overflow-x:auto;overflow-y:hidden;padding:4px 0}
.ai-ta{font-size:16px}
.ai-panel.typing .ai-ctx,.ai-panel.typing .ai-bar{display:none!important}
.ai-in{padding:8px 8px calc(8px + env(safe-area-inset-bottom,0px))}
}
.qa-review .row>button{visibility:hidden}.qa-review .numpad button:not(.ent){opacity:.3;pointer-events:none}.qa-review .qa-in{opacity:.85}
.qa-cmp{max-width:720px;margin:10px auto 6px;text-align:left}.qa-cmp-row{display:flex;gap:28px;flex-wrap:wrap}.qa-cmp-row span{display:flex;flex-direction:column;gap:2px}.qa-cmp-row i{font-style:normal;font-size:11px;color:var(--dim)}.qa-cmp-row b{font-family:var(--mono);font-size:22px;font-variant-numeric:tabular-nums}
.quote2{display:flex;gap:18px;justify-content:center;margin:6px 0}.quote2 .qside{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:150px}.quote2 .qside i{font-style:normal;font-size:11px;color:var(--dim);letter-spacing:.02em}.quote2 .qside b{font:700 38px var(--mono);font-variant-numeric:tabular-nums}
.q-act{min-width:140px;min-height:48px;display:inline-flex;gap:8px;align-items:center;justify-content:center}.q-act .kbd,.btn .kbd{font-size:11px;opacity:.85}
.lead-box{max-width:760px;margin:6px auto 12px;padding:10px 14px;border:1px solid var(--bd2);border-left:3px solid var(--acc);border-radius:8px;background:var(--pn);text-align:left}
.resume-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--bd)}.resume-row:last-child{border-bottom:0}
.lob:not(.noL) .tab-start{display:none}.start-box{display:flex;flex-direction:column;gap:8px}.start-sum{font-size:12.5px;color:var(--dim);line-height:1.4}
.lob-l .start-box{padding:2px 0 10px;border-bottom:1px solid var(--bd)}
body.in-game .ai-fab{display:none!important}
@media(max-width:760px){body.in-game .top .srch,body.in-game .top input[type=search]{display:none}}
body.drawer-open .ai-fab{visibility:hidden}
.mk-list{display:flex;flex-direction:column;gap:0;border:1px solid var(--bd);border-radius:8px;background:var(--pn)}
.mk-row{display:grid;grid-template-columns:minmax(0,1fr) 110px 110px 170px auto;gap:10px;align-items:center;padding:9px 12px;border-bottom:1px solid var(--bd)}.mk-row:last-child{border-bottom:0}
.mk-q{font-family:var(--edu);font-size:var(--edu-fs)}.mk-v{display:flex;flex-direction:column}.mk-v i{font-style:normal;font-size:11px;color:var(--dim)}.mk-v b{font-family:var(--mono);font-variant-numeric:tabular-nums}.mk-st{font-size:12px;color:var(--dim)}
.mk-det{grid-column:1/-1;margin:0}
@media(max-width:760px){.mk-row{grid-template-columns:1fr 1fr;}.mk-main{grid-column:1/-1}.mk-st{grid-column:1/-1}}
.rc-rule{font:600 18px var(--sans);margin-top:10px;color:var(--tx)}
@media(max-width:760px){.ibar .ib:not(.keep):not(.g):not(.r){display:none}.ibar{gap:10px;padding:4px 0}.qa-review .numpad{display:grid}.stage .qa-cmp{margin:6px auto}.stage .qa-cmp-row b{font-size:19px}.qa-review .numpad .ent{font-size:14px;font-weight:700}}
/* v1.8 phone rounds: no app navigation, one compact control row, decision area first */
@media(max-width:760px){body.in-game .top{display:none}body.in-game .gtop{padding:4px 0;gap:6px;flex-wrap:nowrap}body.in-game .gtop .gt{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.in-game .gtop .btn,body.in-game .gtop .tbtn{min-height:40px;min-width:40px;padding:0 8px;font-size:0}body.in-game .gtop .btn::first-letter,body.in-game .gtop .tbtn::first-letter{font-size:16px}
body.in-game .gtop .back-link{min-height:40px;display:inline-flex;align-items:center;font-size:14px}
.ibar .ib.btns{display:none}.in-prev:empty{min-height:0;margin:0}.stage .qa-keys{display:none}}
@media(max-width:760px){body.in-game .gtop .tbtn{width:40px;overflow:hidden;white-space:nowrap}.ibar .ib i{font-size:10px}.ibar .ib b{font-size:15px}.ibar{gap:8px 14px}}
/* v1.8: narrow lobby (phone, Fold split, 800 px windows): settings + the one launch button come first */
@media(max-width:900px){.lob,.lob.swap{grid-template-areas:"h" "l" "c" "r" "b"!important}.lob-c{min-height:0!important}}
@media(max-width:760px){.gtop .tbtn .lbl{display:none}body.in-game .gtop .tbtn.keep{font-size:18px;font-weight:600}}
@media(max-width:760px){.top .tbtn .lbl{display:none}}
@media(max-width:480px){.top .tbtn.kbdbtn{display:none}}
`;
