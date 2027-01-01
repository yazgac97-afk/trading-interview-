export const CSS = `
:root{--hdr:#262b31;--bid:var(--blu);--ask:var(--red);--pos:var(--grn);--neg:var(--red);--fs:13px;--rowh:26px;--bg:#121417;--bg2:#171a1e;--pn:#1c2025;--pn2:#23282e;--bd:#2f353d;--bd2:#3b434d;--tx:#dde2e8;--dim:#8d96a2;--mut:#5d6672;
--acc:#f2a93b;--acc2:#ffcc70;--blu:#4ea3ff;--grn:#2fbf71;--red:#f0524f;--pur:#a98bff;--cy:#3fd0d4;
--mono:'JetBrains Mono','Cascadia Mono',Consolas,'Roboto Mono',monospace;--sans:'Inter','Segoe UI',Roboto,system-ui,sans-serif;--r:2px}
[data-density=comfortable]{--fs:14px;--rowh:32px;--r:5px}
[data-theme=light],[data-theme=tt-light]{--bg:#eef0f3;--bg2:#e6e9ed;--pn:#ffffff;--pn2:#f4f6f8;--bd:#d5dae0;--bd2:#c2c9d1;--tx:#1d232a;--dim:#5b6570;--mut:#97a0aa;--acc:#c77a0a;--acc2:#9a5d00;--blu:#1f6fd1;--grn:#13894f;--red:#cf2f2c;--pur:#6b4fd8;--cy:#0f8c90}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--tx);font:var(--fs)/1.42 var(--sans);-webkit-text-size-adjust:100%}
body{min-height:100vh}button{font:inherit;color:inherit}a{color:var(--blu)}
.mono,.num{font-family:var(--mono);font-variant-numeric:tabular-nums}
.top{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:10px;padding:8px 14px;background:var(--bg2);border-bottom:1px solid var(--bd)}
.logo{font-family:var(--mono);font-weight:700;letter-spacing:.5px;color:var(--acc);cursor:pointer;white-space:nowrap}
.logo b{color:var(--tx);font-weight:500}.logo-ic{width:22px;height:22px;vertical-align:-6px;margin-right:7px;border-radius:5px}.top .sp{flex:1}
.tbtn{background:var(--pn);border:1px solid var(--bd);border-radius:4px;padding:4px 9px;cursor:pointer;font-family:var(--mono);font-size:12px}
.tbtn:hover{border-color:var(--acc)}.tbtn.on{background:var(--acc);color:#111;border-color:var(--acc)}
.wrap{max-width:1180px;margin:0 auto;padding:14px}
h1{font-size:20px;margin:6px 0 2px}h2{font-size:16px;margin:18px 0 8px;font-weight:600}h3{font-size:14px;margin:12px 0 6px}
.sub{color:var(--dim);font-size:13px}
.modh{display:flex;align-items:baseline;gap:10px;margin:22px 0 8px;border-bottom:1px solid var(--bd);padding-bottom:6px}
.modh h2{margin:0;color:var(--acc)}.modh .sub{flex:1}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.tile{background:var(--pn);border:1px solid var(--bd);border-radius:var(--r);padding:12px;cursor:pointer;display:flex;flex-direction:column;gap:6px;transition:border-color .12s,transform .12s;min-height:118px}
.tile:hover{border-color:var(--acc);transform:translateY(-1px)}
.tile .ti{display:flex;align-items:center;gap:8px}.tile .ic{width:30px;height:30px;border-radius:5px;background:var(--pn2);border:1px solid var(--bd2);display:grid;place-items:center;font-family:var(--mono);color:var(--acc);font-size:15px;flex:none}
.tile .tn{font-weight:600}.tile .tb{color:var(--dim);font-size:12.5px;flex:1}
.tile .tf{display:flex;justify-content:space-between;font-family:var(--mono);font-size:11.5px;color:var(--mut)}
.tile .tf .best{color:var(--grn)}
.panel{background:var(--pn);border:1px solid var(--bd);border-radius:var(--r);padding:12px;margin-bottom:10px}
.panel-h{font-family:var(--mono);font-size:11.5px;letter-spacing:1px;text-transform:uppercase;color:var(--dim);margin-bottom:8px}
.lobby{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
@media(max-width:760px){.lobby{grid-template-columns:1fr}}
.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.row.sb{justify-content:space-between}.col{display:flex;flex-direction:column;gap:8px}
.f-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--bd)}
.f-row:last-child{border-bottom:0}.f-row .fl{color:var(--dim);font-size:13px}
.f-row input[type=number]{width:84px}
.seg{display:inline-flex;background:var(--bg2);border:1px solid var(--bd);border-radius:5px;padding:2px;gap:2px;flex-wrap:wrap}
.seg-b{background:none;border:0;padding:5px 10px;border-radius:4px;cursor:pointer;font-size:12.5px;color:var(--dim)}
.seg-b.on{background:var(--acc);color:#111;font-weight:600}.seg.dis{opacity:.55;pointer-events:none}
.btn{background:var(--pn2);border:1px solid var(--bd2);border-radius:5px;padding:8px 14px;cursor:pointer;font-weight:600;font-size:13.5px;transition:background .1s,border-color .1s}
.btn:hover{border-color:var(--acc)}.btn:disabled{opacity:.45;cursor:default}
.btn.pri{background:var(--acc);border-color:var(--acc);color:#141414}.btn.pri:hover{background:var(--acc2)}
.btn.buy{background:rgba(47,191,113,.12);border-color:var(--grn);color:var(--grn)}.btn.sell{background:rgba(240,82,79,.12);border-color:var(--red);color:var(--red)}
.btn.big{padding:12px 20px;font-size:15px}.btn.wide{width:100%}.btn.sm{padding:4px 9px;font-size:12px}
.btn.sel{outline:2px solid var(--acc);outline-offset:1px}
.inp{background:var(--bg2);border:1px solid var(--bd2);color:var(--tx);border-radius:5px;padding:8px 10px;font:14px var(--mono);min-width:0}
.inp:focus{outline:none;border-color:var(--acc)}select.inp{font-family:var(--sans)}
.stat{display:flex;flex-direction:column;align-items:flex-start;min-width:70px}.stat-v{font:600 18px var(--mono)}.stat-l{font-size:11px;color:var(--dim);text-transform:uppercase;letter-spacing:.5px}
.stat.g .stat-v{color:var(--grn)}.stat.r .stat-v{color:var(--red)}.stat.a .stat-v{color:var(--acc)}
.spark{width:100%;height:56px}.spark polyline{fill:none;stroke:var(--acc);stroke-width:2}.spark circle{fill:var(--acc)}.spark text{fill:var(--mut);font-size:11px}
.howto{font-size:13.5px;color:var(--tx)}.howto p{margin:6px 0}.howto ul,.howto ol{margin:4px 0 8px;padding-left:20px}.howto li{margin:3px 0}
.howto .tip{border-left:3px solid var(--acc);padding:6px 10px;background:var(--pn2);margin:8px 0;border-radius:0 4px 4px 0}
.howto .math{font-family:var(--mono);background:var(--bg2);border:1px solid var(--bd);padding:6px 10px;border-radius:4px;margin:6px 0;display:inline-block}
.note{color:var(--dim);font-size:12.5px}.kbd{font-family:var(--mono);font-size:11px;border:1px solid var(--bd2);border-bottom-width:2px;border-radius:3px;padding:0 5px;margin:0 2px;color:var(--dim)}
.gtop{display:flex;align-items:center;gap:10px;margin-bottom:10px}.gtop .gt{font-weight:600}.gtop .sp{flex:1}
.stage{background:var(--pn);border:1px solid var(--bd);border-radius:var(--r);padding:14px;min-height:420px;position:relative}
.center{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center}
.timebar{position:relative;height:18px;background:var(--bg2);border:1px solid var(--bd);border-radius:4px;overflow:hidden;min-width:120px}
.tb-fill{position:absolute;inset:0 auto 0 0;background:var(--blu);opacity:.55;transition:background .2s}.tb-fill.warn{background:var(--red)}
.tb-txt{position:relative;font:11px var(--mono);padding:0 6px;line-height:16px}
.hud{display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:6px 10px;background:var(--bg2);border:1px solid var(--bd);border-radius:5px;margin-bottom:12px;font-family:var(--mono);font-size:12.5px}
.hud b{color:var(--acc);font-weight:600}.hud .sp{flex:1}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--pn2);border:1px solid var(--bd2);padding:8px 14px;border-radius:6px;z-index:99;font-size:13px;transition:opacity .4s}
.toast.good{border-color:var(--grn)}.toast.bad{border-color:var(--red)}.toast.out{opacity:0}
.fl-good{animation:flg .5s}.fl-bad{animation:flb .5s}
@keyframes flg{0%{box-shadow:0 0 0 3px var(--grn)}100%{box-shadow:0 0 0 0 transparent}}@keyframes flb{0%{box-shadow:0 0 0 3px var(--red)}100%{box-shadow:0 0 0 0 transparent}}
.good{color:var(--pos)}.bad{color:var(--neg)}.warn{color:var(--acc)}.dimc{color:var(--dim)}.blue{color:var(--blu)}
.tbl{width:100%;border-collapse:collapse;font-size:12.5px}.tbl th{text-align:left;color:var(--dim);font-weight:500;font-size:11px;text-transform:uppercase;letter-spacing:.4px;border-bottom:1px solid var(--bd2);padding:5px 6px}
.tbl td{border-bottom:1px solid var(--bd);padding:5px 6px;font-family:var(--mono);vertical-align:top}.tbl td:first-child{font-family:var(--sans)}
.tbl.nums td,.tbl.nums th{text-align:right}.tbl.nums td:first-child,.tbl.nums th:first-child{text-align:left}
.res-score{font:700 40px var(--mono);color:var(--acc)}
.card{width:64px;height:90px;border-radius:6px;background:#f7f5ef;color:#1b1b1b;border:1px solid #bbb;position:relative;font-family:var(--mono);flex:none;box-shadow:0 2px 4px rgba(0,0,0,.25)}
.card.red{color:#c3201c}.card .c-tl{position:absolute;left:5px;top:3px;font-size:13px;line-height:1.05;text-align:center;font-weight:700}.card .c-mid{position:absolute;inset:0;display:grid;place-items:center;font-size:30px}
.card .c-val{position:absolute;right:5px;bottom:2px;font-size:10px;color:#777}
.card.back{background:repeating-linear-gradient(45deg,#2a3b55,#2a3b55 6px,#22324a 6px,#22324a 12px);border-color:#4a5d7a}
.card.sm{width:44px;height:62px}.card.sm .c-mid{font-size:20px}.card.sm .c-tl{font-size:11px}
.die{width:52px;height:52px;border-radius:9px;background:#f7f5ef;border:1px solid #bbb;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:7px;gap:2px;flex:none;box-shadow:0 2px 4px rgba(0,0,0,.25)}
.die span{border-radius:50%}.die span.pip{background:#1b1b1b}.die.sm{width:36px;height:36px;padding:5px}
.die.hid{display:grid;place-items:center;background:var(--pn2);border:1px dashed var(--bd2);color:var(--dim);font:700 20px var(--mono);grid-template-columns:1fr;grid-template-rows:1fr}
.cards{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.chips{display:flex;gap:6px;flex-wrap:wrap}.chip{font:11.5px var(--mono);background:var(--bg2);border:1px solid var(--bd);border-radius:12px;padding:2px 9px;color:var(--dim)}
.opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;width:100%;max-width:640px}
.opt{background:var(--pn2);border:1px solid var(--bd2);border-radius:6px;padding:10px;cursor:pointer;font-family:var(--mono);font-size:14px;text-align:center}
.opt:hover{border-color:var(--acc)}.opt.right{border-color:var(--grn);background:rgba(47,191,113,.15)}.opt.wrong{border-color:var(--red);background:rgba(240,82,79,.15)}
.q-big{font:600 26px var(--mono);letter-spacing:.5px}.q-txt{font-size:15.5px;max-width:720px;line-height:1.55}
.back-link{cursor:pointer;color:var(--dim);font-size:13px}.back-link:hover{color:var(--acc)}
.badge{font:11px var(--mono);padding:1px 6px;border-radius:3px;background:var(--pn2);border:1px solid var(--bd);color:var(--dim)}
.badge.g{color:var(--grn);border-color:var(--grn)}.badge.r{color:var(--red);border-color:var(--red)}.badge.a{color:var(--acc);border-color:var(--acc)}
.hr{height:1px;background:var(--bd);margin:10px 0}
.fold{border:1px solid var(--bd);border-radius:5px;margin:6px 0}.fold>summary{cursor:pointer;padding:7px 10px;font-weight:600;font-size:13px;list-style:none}.fold>summary::before{content:'▸ ';color:var(--acc)}.fold[open]>summary::before{content:'▾ '}.fold>div{padding:4px 12px 10px}
.kv{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;font-size:13px}.kv>:nth-child(odd){color:var(--dim)}.kv>:nth-child(even){font-family:var(--mono)}
.big-cta{display:flex;justify-content:center;margin-top:8px}
@media(max-width:520px){.wrap{padding:9px}.stage{padding:9px;min-height:360px}.q-big{font-size:21px}.card{width:50px;height:72px}.card .c-mid{font-size:22px}.die{width:42px;height:42px;padding:5px}.top{padding:6px 9px}.grid{grid-template-columns:1fr 1fr}.tile{min-height:96px;padding:9px}.tile .tb{display:none}}

[data-theme=tt-dark]{--bg:#101215;--bg2:#14171b;--pn:#191C20;--pn2:#20242a;--bd:#363C44;--bd2:#434a54;--tx:#E8EAF0;--dim:#A0A8B5;--mut:#6c7480;--acc:#FFAA00;--acc2:#ffc54d;--blu:#338BFF;--grn:#24C78B;--red:#FF5263;--hdr:#252A30;--bid:#338BFF;--ask:#F04455}
[data-theme=tt-black]{--bg:#000;--bg2:#070707;--pn:#0d0d0d;--pn2:#161616;--bd:#2a2a2a;--bd2:#3a3a3a;--tx:#f2f2f2;--dim:#a6a6a6;--mut:#6b6b6b;--acc:#ffb000;--acc2:#ffd060;--blu:#2e9bff;--grn:#00d26a;--red:#ff3b3b;--hdr:#1a1a1a}
[data-theme=tt-bluegrid]{--bg:#0d1522;--bg2:#111c2c;--pn:#14202f;--pn2:#1b2a3d;--bd:#263a52;--bd2:#33506f;--tx:#dbe6f3;--dim:#8ea3bb;--mut:#5b6f86;--acc:#4fb3ff;--acc2:#8fd0ff;--blu:#4fb3ff;--grn:#2fd08a;--red:#ff5b6b;--hdr:#1a2b42}
[data-theme=tt-bluegrid] body{background-image:linear-gradient(rgba(79,179,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(79,179,255,.06) 1px,transparent 1px);background-size:24px 24px}
[data-theme=tt-slate]{--bg:#1b1f24;--bg2:#21262c;--pn:#272d34;--pn2:#2f363e;--bd:#3c444e;--bd2:#4b5560;--tx:#e3e7eb;--dim:#9ba5af;--mut:#6c7680;--acc:#e8b04a;--acc2:#f3cb7d;--blu:#5aa9e6;--grn:#3cc581;--red:#ee5f5b;--hdr:#323a43}
[data-theme=tt-light]{--hdr:#dde2e8}
.panel-h{margin:-12px -12px 10px;padding:6px 12px;background:var(--hdr,var(--pn2));border-bottom:1px solid var(--bd);border-radius:var(--r) var(--r) 0 0}
.mathi{font-family:var(--mono);background:var(--bg2);padding:0 4px;border-radius:3px}
.ai-fab{position:fixed;right:16px;bottom:30px;z-index:60;width:52px;height:52px;border-radius:50%;border:1px solid var(--acc);background:var(--acc);color:#111;font:700 15px var(--mono);cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.45)}
.ai-panel{position:fixed;right:0;top:0;bottom:0;width:min(440px,100vw);z-index:59;background:var(--pn);border-left:1px solid var(--bd2);display:none;flex-direction:column;box-shadow:-8px 0 30px rgba(0,0,0,.4)}
.ai-panel.on{display:flex}.ai-head{display:flex;align-items:center;gap:8px;padding:8px 10px;background:var(--hdr,var(--pn2));border-bottom:1px solid var(--bd)}.ai-head .sp{flex:1}
.ai-msgs{flex:1;overflow:auto;padding:8px;display:flex;flex-direction:column;gap:8px}
.ai-msg{padding:8px 10px;border-radius:6px;font-size:13.5px;line-height:1.5;max-width:92%;word-wrap:break-word}.ai-msg.user{align-self:flex-end;background:rgba(242,169,59,.14);border:1px solid var(--bd2)}.ai-msg.assistant{align-self:flex-start;background:var(--pn2);border:1px solid var(--bd)}.ai-msg.err{border-color:var(--red)}
.ai-msg code{font-family:var(--mono);font-size:12.5px}.ai-in{padding:8px;border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:6px;padding-bottom:calc(8px + env(safe-area-inset-bottom,0px))}
.rules2{display:grid;grid-template-columns:1fr 1fr;gap:14px}.rules2>div{min-width:0}.rules2 .lang{font:600 11px var(--mono);letter-spacing:1px;color:var(--acc);border-bottom:1px solid var(--bd);margin-bottom:6px;padding-bottom:3px}
@media(max-width:760px){.rules2{grid-template-columns:1fr}}
.modal{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;padding:40px 12px;overflow:auto}.modal>.panel{max-width:1100px;width:100%}

/* ---- terminal workspace ---- */
.ws{display:grid;grid-template-columns:var(--lw,200px) 1fr var(--rw,340px);grid-template-rows:1fr var(--bh,170px);gap:1px;height:calc(100vh - 41px);background:var(--bd)}
.ws>section{background:var(--pn);overflow:auto;min-width:0;min-height:0;position:relative}
.ws .wl{grid-row:1/3}.ws .wb{grid-column:2/4}
.ws.noL{--lw:0px}.ws.noR{--rw:0px}.ws.noB{--bh:0px}
.ws.noL .wl,.ws.noR .wr,.ws.noB .wb{display:none}
.wh{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:6px;height:26px;padding:0 8px;background:var(--hdr,var(--pn2));border-bottom:1px solid var(--bd);font:600 11px var(--mono);letter-spacing:.6px;text-transform:uppercase;color:var(--dim)}
.wh .sp{flex:1}.wh button{background:none;border:0;color:var(--dim);cursor:pointer;font:12px var(--mono);padding:0 3px}.wh button:hover{color:var(--acc)}
.nav{display:flex;flex-direction:column;padding:4px 0}.nav a{display:flex;justify-content:space-between;padding:4px 10px;cursor:pointer;color:var(--tx);text-decoration:none;font-size:12.5px;border-left:2px solid transparent}
.nav a:hover{background:var(--pn2)}.nav a.on{background:var(--pn2);border-left-color:var(--acc);color:var(--acc)}.nav .sep{height:1px;background:var(--bd);margin:4px 0}.nav a .c{color:var(--mut);font:11px var(--mono)}
.grid2{width:100%;border-collapse:collapse;font-size:12px}.grid2 th{position:sticky;top:26px;background:var(--pn2);text-align:right;font:600 10.5px var(--mono);text-transform:uppercase;color:var(--dim);padding:0 6px;height:24px;border-bottom:1px solid var(--bd2);cursor:pointer;white-space:nowrap;user-select:none}
.grid2 th:first-child,.grid2 td:first-child{text-align:left}.grid2 th.sorted{color:var(--acc)}
.grid2 td{height:var(--rowh);padding:0 6px;border-bottom:1px solid var(--bd);text-align:right;font-family:var(--mono);white-space:nowrap}
.grid2 tr{cursor:pointer}.grid2 tbody tr:hover{background:var(--pn2)}.grid2 tr.sel{background:rgba(255,170,0,.10);outline:1px solid var(--acc);outline-offset:-1px}
.grid2 td.nm{font-family:var(--sans);font-weight:600;text-align:left}.grid2 th:nth-child(2),.grid2 th:nth-child(3){text-align:left}.grid2 td .btn.sm{height:20px;min-height:0;padding:0 8px;font-size:11px;line-height:20px}.grid2 td:nth-child(3){text-align:left}.star{color:var(--mut);cursor:pointer}.star.on{color:var(--acc)}
.mini{display:inline-block;width:64px;height:14px;vertical-align:middle}.mini polyline{fill:none;stroke:var(--acc);stroke-width:1.5}
.dt{padding:8px 10px;font-size:12.5px}.dt h2{margin:2px 0 4px;font-size:15px;color:var(--tx)}.dt .kv{font-size:12px}
.tag{display:inline-block;font:10.5px var(--mono);border:1px solid var(--bd2);padding:0 5px;margin:0 3px 3px 0;color:var(--dim)}
.splitter{position:absolute;z-index:3;background:transparent}.splitter:hover{background:var(--acc)}
.pal{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.5);display:flex;justify-content:center;padding-top:12vh}.pal>div{width:min(620px,94vw);background:var(--pn);border:1px solid var(--bd2);max-height:60vh;display:flex;flex-direction:column}
.pal input{border:0;border-bottom:1px solid var(--bd);background:var(--bg2);color:var(--tx);font:15px var(--sans);padding:10px 12px;outline:none}.pal .it{padding:6px 12px;cursor:pointer;display:flex;justify-content:space-between;font-size:13px}.pal .it.on{background:var(--pn2);color:var(--acc)}
.statusbar{position:fixed;left:0;right:0;bottom:0;height:20px;background:var(--hdr,var(--pn2));border-top:1px solid var(--bd);font:11px var(--mono);color:var(--dim);display:flex;gap:14px;align-items:center;padding:0 10px;z-index:30}
.statusbar .dot{width:7px;height:7px;border-radius:50%;background:var(--pos);display:inline-block;margin-right:4px}
.bars{display:flex;align-items:flex-end;gap:2px;height:80px}.bars div{flex:1;background:var(--blu);min-height:1px;opacity:.8}
.numpad{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;max-width:320px;margin:8px auto}.numpad button{height:44px;font:600 17px var(--mono);background:var(--pn2);border:1px solid var(--bd2);color:var(--tx);border-radius:var(--r)}
@media(max-width:900px){.ws{grid-template-columns:1fr;grid-template-rows:auto;height:auto}.ws .wl,.ws .wb{grid-row:auto;grid-column:auto}.ws>section{max-height:none}.ws.noL .wl,.ws.noR .wr,.ws.noB .wb{display:none}}

/* ===== Academy lobby ===== */
.lob{display:grid;grid-template-columns:var(--lw) 1fr var(--rw);grid-template-rows:auto minmax(380px,calc(100vh - 150px - var(--bh))) var(--bh);grid-template-areas:"h h h" "l c r" "b b b";gap:6px;padding:6px 8px 26px;min-height:calc(100vh - 70px)}
.lob.swap{grid-template-columns:var(--rw) 1fr var(--lw);grid-template-areas:"h h h" "r c l" "b b b"}
.lob-head{grid-area:h;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.lob-head h1{margin:0;font-size:18px}.lob-head .dimc{font-size:12px;max-width:60ch}.lob-head .sp{flex:1}
.lob>section{background:var(--pn);border:1px solid var(--bd);border-radius:var(--r);overflow:auto;position:relative;min-width:0}
.lob-l{grid-area:l}.lob-r{grid-area:r}.lob-c{grid-area:c;display:flex;flex-direction:column}.lob-b{grid-area:b}
.lob.noL .lob-l,.lob.noR .lob-r,.lob.noB .lob-b{display:none}
.lob-pad{padding:8px 10px}
.lob-tabs{display:flex;flex-wrap:wrap;gap:0;background:var(--hdr);border-bottom:1px solid var(--bd);position:sticky;top:0;z-index:2}
.lob-tabs button{background:none;border:0;border-right:1px solid var(--bd);color:var(--dim);font:600 11px var(--mono);text-transform:uppercase;letter-spacing:.04em;padding:7px 10px;cursor:pointer}
.lob-tabs button.on{color:var(--acc);background:var(--pn);box-shadow:inset 0 -2px 0 var(--acc)}.lob-tabs button:hover{color:var(--tx)}
.lob-body{padding:10px 12px;overflow:auto;flex:1}
.lob-sp-L{position:absolute;right:0;top:0;bottom:0;width:5px;cursor:col-resize}.lob-sp-R{position:absolute;left:0;top:0;bottom:0;width:5px;cursor:col-resize}.lob-sp-B{position:absolute;left:0;right:0;top:0;height:5px;cursor:row-resize}
.lob .splitter:hover{background:var(--acc);opacity:.4}
.ac-sec{margin:0 0 14px}.ac-h{font:600 11px var(--mono);color:var(--acc);text-transform:uppercase;letter-spacing:.05em;margin:0 0 6px;border-bottom:1px solid var(--bd);padding-bottom:3px}
.rb summary{font-weight:600}.rb-f{margin:4px 0;font-size:13px}.rb-f b{color:var(--dim);font-weight:600}
details.strat>summary{font-weight:700;color:var(--tx)}
.calc-in{display:grid;gap:4px;margin:6px 0 10px}.calc-row{display:grid;grid-template-columns:minmax(160px,240px) 1fr 70px;align-items:center;gap:8px;font-size:13px}.calc-row input[type=range]{width:100%}
.mathd{margin:6px 0;overflow-x:auto;overflow-y:hidden;color:var(--tx)}.mathi .katex{font-size:1.05em}
.katex{color:inherit}
.mbar{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin:4px 0}.mbar span{height:6px;background:var(--bd)}.mbar span.on{background:var(--acc)}
/* tutorial */
.tut-steps{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}.tut-steps button{background:var(--pn2);border:1px solid var(--bd);color:var(--dim);font:11px var(--mono);padding:3px 7px;border-radius:var(--r);cursor:pointer}
.tut-steps button.on{border-color:var(--acc);color:var(--acc)}.tut-steps button.done::before{content:'✓ ';color:var(--pos)}
.tut-box{border:1px solid var(--bd);border-radius:var(--r);padding:10px 12px;background:var(--bg);min-height:220px}.tut-title{font:600 15px var(--sans);margin-bottom:8px;color:var(--acc)}
.tut-note{min-height:20px;margin:6px 0;font-size:13px;color:var(--acc)}.tut-ctrl{gap:6px;flex-wrap:wrap;margin-top:6px}.tut-ctrl .sp{flex:1}
.btn.acc{border-color:var(--acc);color:var(--acc)}
/* demo */
.demo-grid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(220px,1fr);gap:12px;margin:8px 0}.demo-stage{border:1px solid var(--bd);border-radius:var(--r);background:var(--bg);padding:10px;min-height:220px}
.demo-note{font-size:14px;line-height:1.5}.demo-key{min-height:40px;display:flex;gap:8px;align-items:center;margin-bottom:8px}.kbd.big{font-size:20px;padding:4px 12px}
.demo-prog{font:11px var(--mono);color:var(--dim)}.demo-ctrl{gap:6px;flex-wrap:wrap;margin-top:6px}.demo-ctrl .sp{flex:1}
@media(max-width:900px){.demo-grid{grid-template-columns:1fr}}
/* charts */
.grid-charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:10px;margin:10px 0}.chartbox{border:1px solid var(--bd);border-radius:var(--r);padding:6px;background:var(--bg)}
.chartcap{font:11px var(--mono);color:var(--dim);margin-bottom:4px}.chart{width:100%;height:auto;display:block}.chart .ct{font:9px var(--mono);fill:var(--dim)}
/* response conflict */
.rc-box{background:var(--pn);border:1px solid var(--bd);border-radius:var(--r);min-height:96px;display:flex;align-items:center;justify-content:center}
.rc-ch{display:inline-block;transition:opacity .2s}.rc-hl{outline:2px solid var(--acc);outline-offset:3px;border-radius:3px}
.rc-key{min-width:170px;min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center}.rc-mark{outline:2px solid var(--acc);background:var(--hdr)}
.rc-map{font-size:14px;margin:4px 0;text-align:center}.rc-anat{border:1px dashed var(--bd);padding:8px;border-radius:var(--r);margin-bottom:8px}
.ann{position:relative}.ann::after{content:attr(data-n);position:absolute;top:-6px;right:-8px;background:var(--acc);color:#111;font:700 10px var(--mono);border-radius:8px;padding:0 4px}
.ann-list li{margin:3px 0;font-size:13px}
.rc-replays{display:flex;flex-wrap:wrap;gap:8px}.rc-rep{border:1px solid var(--bd);border-radius:var(--r);padding:6px;background:var(--bg);display:flex;flex-direction:column;gap:4px;align-items:center}
.whatif{display:grid;grid-template-columns:minmax(260px,1fr) minmax(240px,1fr);gap:12px;margin:8px 0}.whatif .f-row input[type=range]{width:160px}
@media(max-width:900px){.whatif{grid-template-columns:1fr}}
.sandbox-hint{border-color:var(--acc)}.blotter{margin-top:8px}.rep-round{border-bottom:1px solid var(--bd);padding:6px 0}
.skills{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;margin:6px 0 10px}.skill{background:var(--pn);border:1px solid var(--bd);border-radius:var(--r);padding:8px;text-align:left;color:var(--tx);cursor:pointer}.skill:hover{border-color:var(--acc)}.skill-n{font-weight:600;margin-bottom:4px}
/* focus mode */
body.focus .top,body.focus .statusbar,body.focus .ai-fab{display:none}body.focus .wrap{max-width:1100px}
@media(max-width:900px){.lob,.lob.swap{grid-template-columns:1fr;grid-template-rows:auto;grid-template-areas:"h" "c" "l" "r" "b"}.lob>section{max-height:none}.lob-c{min-height:60vh}.calc-row{grid-template-columns:1fr}}
`;
