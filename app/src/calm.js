// The calm frame of 1.20: seven menu entries, tabs inside a group, a bar at the bottom of the phone, one red button, darker small print, monospace for numbers only.
export const CALM_CSS = `
[data-theme=tradermath]{--mut:#726964}
.simple :is(.si,.pill,.howb,.txtb,.pbtn,.st-go,.st-prac,.st-lv,.crumb,.ai-tr,.lgp button,.lb-more summary,.hchip){font-family:var(--sans);letter-spacing:0}.lb-tab,.tbl th{font-family:var(--sans)!important}
.simple :is(.pbtn.pri2,.st-go).npr{background:var(--pn2);border-color:var(--bd2);color:var(--tx)}.simple :is(.pbtn.pri2,.st-go).npr:hover{border-color:var(--acc);background:var(--pn2)}
.lb-ans .lb-u,.lb-ans .dimc{position:relative;z-index:1;pointer-events:none;white-space:nowrap;flex:none}
/* only the question */
.inq .main>:not(.qz-p):not(.qz-c),.inq .main .qz-p>:not(.qz-p):not(.qz-c){display:none!important}
.inq .bnav{display:none!important}
.q-st{border:1px solid var(--bd);border-radius:12px;padding:0 16px}.q-st>summary{cursor:pointer;display:flex;align-items:center;min-height:46px;font-weight:500;font-size:15px;list-style:none}.q-st>summary::-webkit-details-marker{display:none}.q-st>summary::after{content:'+';margin-left:auto;font:400 20px var(--mono);color:var(--dim)}.q-st[open]>summary::after{content:'–'}.q-st[open]{padding-bottom:14px}.q-sb{display:flex;flex-direction:column;gap:12px;min-width:0}.q-sb>*{min-width:0;margin:0!important}
.q-why{margin:0;font-size:16.5px;line-height:1.55}
.qe .lb-big{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}.qe-w b{font-size:19px!important;line-height:1.3;display:block;padding-top:5px}
/* bar over the page */
.bk-on .ph .crumb,.bk-on .crumb.up{display:none!important}
.pgb{margin-bottom:-14px}.pgb .pg-m{min-width:44px;justify-content:center;font-size:20px;line-height:1;padding:0 10px}.pg-w{position:relative}.pg-pop{position:absolute;right:0;top:46px;z-index:45;min-width:240px;background:var(--pn);border:1px solid var(--bd2);border-radius:14px;box-shadow:0 10px 34px #0003;padding:6px;display:grid}.pg-pop[hidden]{display:none}.pgb .pg-pop button{border:0;border-radius:10px;background:transparent;justify-content:flex-start;min-height:46px;font-size:15px;padding:0 14px!important}.pgb .pg-pop button:hover{background:var(--pn2);color:var(--tx)}
.gtb{display:flex;gap:4px;max-width:1180px;margin:0 auto;padding:18px 32px 0;overflow-x:auto;scrollbar-width:none}.gtb::-webkit-scrollbar{display:none}.gtb a{flex:none;display:inline-flex;align-items:center;min-height:42px;padding:0 14px;border-bottom:3px solid transparent;color:var(--dim);text-decoration:none;font:500 15px var(--sans);white-space:nowrap}.gtb a:hover{color:var(--tx)}.gtb a.on{color:var(--tx);border-color:var(--acc)}.gtb+.sw{padding-top:26px}.gtb+.mbar{margin-top:14px}
.pgb+.gtb{padding-top:22px}
/* group page */
.gp-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px}.gp-g>a{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:18px 20px!important;margin:0!important;text-decoration:none;color:var(--tx)}.gp-g>a:hover{border-color:var(--acc)}.gp-g>a>.ic{width:24px;height:24px;color:var(--acc);grid-row:1/3}.gp-g b{font-weight:600;font-size:17px}.gp-g span.d{grid-column:2/4;color:var(--dim);font-size:14.5px;line-height:1.45}
.sdot{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--dim);white-space:nowrap}.sdot::before{content:'';width:9px;height:9px;border-radius:50%;border:1.5px solid var(--bd2);box-sizing:border-box}.sdot.work::before{background:var(--gold,#c9862b);border-color:transparent}.sdot.ok::before{background:var(--pos);border-color:transparent}
/* phone bar */
.bnav{display:none}.sm-h{border:0;background:transparent;color:var(--tx);width:44px;height:44px;display:grid;place-items:center;cursor:pointer;border-radius:10px}.sm-h .ic{width:22px;height:22px}.sm-h[aria-label] .t{font:700 14px var(--sans)}
@media(min-width:901px) and (max-width:1640px){.simple .main{padding-right:52px!important}}
@media(max-width:900px){
 .bnav{position:fixed;inset:auto 0 0 0;z-index:48;display:grid;grid-template-columns:repeat(5,1fr);background:var(--pn);border-top:1px solid var(--bd);padding-bottom:env(safe-area-inset-bottom,0px)}
 .bnav a,.bnav .sm-menu{all:unset;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:60px;min-width:0;color:var(--dim);font:500 12px var(--sans);cursor:pointer;-webkit-tap-highlight-color:transparent;text-align:center;white-space:nowrap}.bnav .ic{width:22px;height:22px}.bnav .on{color:var(--acc)}.bnav a:focus-visible,.bnav .sm-menu:focus-visible{outline:2px solid var(--acc);outline-offset:-3px;border-radius:10px}
 .kp-on .bnav,.sd-open .bnav{display:none}
 .simple .main{padding-bottom:calc(84px + env(safe-area-inset-bottom,0px))!important}.inq .main{padding-bottom:24px!important}
 .lgp.side-l{display:none!important} .ai-bub,.kc-bub{display:none!important}.sm-top .st-logo{flex:1;min-width:0}
 .pgb{margin-bottom:-10px}.gtb{padding:10px 10px 0}.pgb+.gtb{padding-top:14px}.gtb+.sw{padding-top:18px}
 .no-bub .sm-chat,.no-calc .sm-calc{display:none}
}
@media(max-width:620px){.lb-acts{gap:8px}.gp-g>a{padding:14px 16px!important}.simple .mm .pt-now .lb-acts{display:grid;grid-template-columns:1fr 1fr}.simple .mm .pt-now .lb-acts>.pri2:not(.npr){grid-column:1/-1}.simple .mm .pt-now .lb-acts .txtb{justify-content:center}}
@media(hover:none) and (max-width:900px){.lb-help{gap:4px 22px}}
`;
export const CALM2 = `
.simple a:is(.pbtn,.pill){display:inline-flex;align-items:center;justify-content:center;text-decoration:none;box-sizing:border-box}.simple a:is(.pbtn,.pill):hover{text-decoration:none}
.sm3,.bk-se,.inp[type=search]{font-family:var(--sans)!important}.sm3{font-size:14px;line-height:1.5}
.td-gl{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px}.td-gl button{display:grid;gap:4px;text-align:left;padding:14px 16px;border:1.5px solid var(--bd2);border-radius:14px;background:var(--pn);color:var(--tx);font:400 14px/1.45 var(--sans);cursor:pointer}.td-gl b{font-weight:600;font-size:16px}.td-gl small{font-size:14px;color:var(--dim)}.td-gl button:hover,.td-gl .on{border-color:var(--acc)}.td-gl .on b{color:var(--acc)}.td-g .txtb{padding-left:0!important}.tdy .td-go{min-width:150px;min-height:54px;font-size:17px}.td-m{max-width:460px}

.g4{display:grid;grid-template-columns:repeat(4,1fr)}.qe-w b{display:block}.me-c li>div:has(>.katex),.sm-b li>div:has(>.katex){overflow-x:auto;overflow-y:hidden;max-width:100%}.gp>.pc{margin-bottom:14px}.af-f .mathi,.af-f .katex{background:transparent!important;padding:0!important}
.rl-s{display:block!important;padding:0 20px!important;margin-top:10px}.rl-s>summary{cursor:pointer;display:flex;align-items:center;gap:12px;min-height:58px;list-style:none;font-size:17px}.rl-s>summary::-webkit-details-marker{display:none}.rl-s>summary b{font-weight:500}.rl-s>summary small{color:var(--dim);font-size:14px}.rl-s>summary::after{content:'+';margin-left:auto;font:400 22px var(--mono);color:var(--dim)}.rl-s[open]>summary::after{content:'–'}.rl-s[open]{padding-bottom:14px!important}
.pp-pt{margin-bottom:0!important}.pp-hd{color:var(--dim)}.pp-foot{display:grid;gap:10px;min-width:0}.pp-seat{min-width:0}.pp-sn{min-width:0}.pp-sn b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.inq .pp-tab .pp-seat{padding:8px 12px}.inq .pp-tab .pp-mid{padding:12px 16px}.inq .pp-tab .pp-mid .pk{--k:.8}.inq .pp-tab .pp-me{padding:8px 14px}.inq .pp-tab .pp-me .pk{--k:.78}.inq .pp-tab.pp-tab{gap:10px!important}
.ar-hi:empty{display:none}.q-l{margin-left:auto!important;min-height:26px!important;padding:0!important}.lb-tag{align-items:center}
.qr-w{text-align:center;margin:-14px 0 24px;color:var(--dim)}.qr-w b{color:var(--tx);font-weight:600}
/* one card, one width, one size of type for a question */
.lb-m{font-family:var(--sans);font-variant-numeric:tabular-nums}.lb-in::placeholder{font-family:var(--sans);font-size:17px;font-weight:400}
.inq .main{padding-bottom:20px!important}.inq .main .qz-c{max-width:760px!important;margin-left:auto!important;margin-right:auto!important;width:100%;box-sizing:border-box}.inq .main .qz-c.pp-tab{max-width:900px!important}.inq .main>.qz-p{padding-top:26px;max-width:none}
.inq .main>.qz-c:has(>.lb-top){margin-top:26px!important}.inq .main>.sw.qz-c{max-width:760px!important}
.inq .qz-c:not(.pc):has(>.lb-top){border:1px solid var(--bd);border-radius:16px;background:var(--pn);padding:16px 26px 24px!important}.inq .qz-c:not(.pc):has(>.lb-top)>.pc,.inq .qz-c:not(.pc):has(>.lb-top)>.lb-body>.pc{border:0!important;background:transparent!important;box-shadow:none!important;padding:0!important;margin:0!important;border-radius:0}
.inq .qz-c .lb-top{margin-bottom:16px}.inq .qz-c .lb-top .q-x{padding-left:0!important}
.inq .qz-c :is(p,h2).lb-qt{font:400 22px/1.4 var(--sans)!important;margin:0}.inq .qz-c .pp-x{font-size:17px}.inq .sq-l{font-size:17px}.inq .pp-ask{font-size:15px}
.cr-top{flex-wrap:wrap}.cr-top .cr-lvs{min-width:160px}
@media(max-width:700px){.inq .main>.qz-p{padding-left:12px;padding-right:12px;padding-top:12px}.inq .main>.qz-c:has(>.lb-top){margin:12px 12px 0!important;width:auto}.inq .qz-c:not(.pc):has(>.lb-top){padding:10px 16px 18px!important}.inq .qz-c :is(p,h2).lb-qt{font-size:19px!important}.pp-hd,.cr-bar .cr-top a.pill,.cr-bar .cr-top .lb-m{display:none}.cr-top .cr-lvs{min-width:0;flex:1 1 120px}.pp-pt{flex-wrap:nowrap!important}.pp-pt .lb-m+.lb-m,.pp-pt .pp-ai{display:none}.pp-pt .q-x,.pp-pt .lb-m{white-space:nowrap}.qe .lb-big{grid-template-columns:1fr 1fr}.qe-w{grid-column:1/-1}.simple .g4{grid-template-columns:1fr 1fr}.g4 .st-lv{min-height:44px}}
@media(max-width:900px){.pgb,.pgb:has(+ * .crumb),.pgb:has(+.cr){margin-bottom:-8px}.pgb+.sw{padding-top:22px}}
@media(max-width:700px){.inq .pp-tab .pp-foot{position:sticky;bottom:0;background:var(--pn);padding:10px 0 calc(8px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--bd);z-index:3}.inq .pp-tab .pp-seat{flex:1 1 0;min-width:0;padding:6px 8px;gap:3px}.inq .pp-tab .pp-seat small{font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.inq .pp-tab .pp-seat .pp-cs{min-height:0}.inq .pp-tab .pp-cs.xs .pk{--k:.26}.inq .pp-tab .pp-mid{padding:8px 10px}.inq .pp-tab .pp-mid .pk{--k:.5}.inq .pp-tab .pp-me .pk{--k:.56}.inq .pp-tab .pp-pot b{font-size:22px}.inq .pp-tab .pp-ev{padding:8px 12px;gap:4px 14px}.inq .pp-tab .pp-ev b{font-size:19px;line-height:1.25}.inq .pp-tab .pp-ev small{font-size:12px}.inq .pp-tab .pp-ev p{font-size:14px;line-height:1.35}.inq .pp-tab.pp-tab{gap:8px!important;padding:10px 14px 0}.inq .pp-tab .pp-sz{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;gap:6px}.inq .pp-tab .pp-sz .cg-nin{flex:none;flex-wrap:nowrap}.pp-sz .sm3{display:none}.inq .pp-foot p.sm3{display:none}}
`;
