globalThis.QZF=x=>String(x).replace(/[İIı]/g,"i").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i"),String.prototype.qzl=function(){return QZF(this)},
/* marks the words of a search, also when only the accents differ */
globalThis.QZHL=(d,t,a)=>{let f=QZF(d);if(f.length!==d.length)return a(d);let m=[];for(const w of t){if(w)for(let i=f.indexOf(w);i>=0;i=f.indexOf(w,i+w.length))for(let j=0;j<w.length;j++)m[i+j]=1}let o="",on=!1;for(let i=0;i<d.length;i++){if(!!m[i]!==on){o+=on?"</mark>":"<mark>";on=!on}o+=a(d[i])}return on?o+"</mark>":o},
/* Charts: every text goes through QZC. The dictionary holds the texts with # for each number; Turkish endings after a number follow its last spoken word. */
globalThis.QZD=/*@CHARTS@*/{},globalThis.QZE=(n,s,p)=>{let w,x=n.replace(/[−,-]/g,""),[a,b]=x.split("."),d=b?.replace(/^0+(?=\d)/,"")||a,T=["on","yirmi","otuz","kırk","elli","altmış","yetmiş","seksen","doksan"],O=["sıfır","bir","iki","üç","dört","beş","altı","yedi","sekiz","dokuz"];
w=/^0*$/.test(d)?"sıfır":/0{9}$/.test(d)?"milyar":/0{6}$/.test(d)?"milyon":/000$/.test(d)?"bin":/00$/.test(d)?"yüz":/0$/.test(d)?T[+d.at(-2)-1]:O[+d.at(-1)];
let v=w.match(/[aeıioöuü](?=[^aeıioöuü]*$)/)[0],V=/[aeıioöuü]$/.test(w),I={a:"ı",ı:"ı",e:"i",i:"i",o:"u",u:"u",ö:"ü",ü:"ü"}[v],A=/[aıou]/.test(v)?"a":"e",D=/[çfhkpsşt]$/.test(w)?"t":"d";
return/^[ny]?[iıuü]n$/.test(s)?(V?"n":"")+I+"n":/^(y|s)?[iıuü]$/.test(s)?(V?p?"s":"y":"")+I:/^y?[ea]$/.test(s)?(V?"y":"")+A:/^[dt][ea]$/.test(s)?D+A:/^[dt][ea]n$/.test(s)?D+A+"n":/^s?[iıuü]n[iıuü]$/.test(s)?(V?"s":"")+I+"n"+I:s},
globalThis.QZC=x=>{if(QZLANG!=="tr"||typeof x!=="string")return x;let m=x.match(/^(\s*)([^]*?)(\s*)$/),t=m[2].replace(/\s+/g," "),k=[],q=t.replace(/[−-]?\d[\d,]*(?:\.\d+)?/g,n=>(k.push(n),"#")),r=QZD[q];if(r===void 0)return x;let i=0;
return m[1]+r.replace(/(%?)(?:#|\{(\d)\})(?:’([a-zıüöç]+))?/g,(_,p,j,s)=>{let n=k[j?j-1:i++]??"";return p+n+(s?"’"+QZE(n,s,p):"")})+m[3]},
globalThis.QZH=h=>QZLANG!=="tr"||!h?h:h.replace(/>([^<>]*[A-Za-z][^<>]*)</g,(_,t)=>">"+QZC(t.replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&#39;/g,"'")).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")+"<"),
/* The picture stories of the formulas, in Turkish word order */
globalThis.QZPP=/*@PICT@*/{},globalThis.QZPT=x=>QZLANG!=="tr"?x:({" with its twin":" ve ikizi"," with a top hat":" (şapkalı)","a cave":"bir mağara","the root":"kök"})[x]??QZPP[x]??x,
globalThis.QZQ0=(e,t)=>{let R=/^(=|\\approx|\\propto|\\ge)$/,a=e.findIndex(l=>R.test(l.trim()));if(a<1)return null;let n=0,J=l=>l.length<2?l.join(""):l.slice(0,-1).join(", ")+" ve "+l.at(-1),
one=u=>{let d=Hu(u,t);if(!d.length)return`⟦${u}⟧`;n+=d.length;let w=d.findIndex(x=>x.cave),k=x=>`<b>${x.p}</b>`;return w<0?J(d.map(k)):J([...d.slice(0,w).map(k),`içinde ${J(d.slice(w+1).map(k))||"bir şey"} olan bir mağara`])},
s=l=>{let P=[[]],O=[];for(let u of l){let c=u.trim();if(c==="("||c===")")continue;if(/^([+\-/]|\\to|\\pm)$/.test(c)){O.push(c);P.push([]);continue}P.at(-1).push(one(u))}let h=J(P[0]);O.forEach((o,i)=>{let y=J(P[i+1]);h=o==="/"?h+"; altında "+y:o==="+"?(h?h+", artı ":"")+y:o==="-"?(h?h+", eksi ":"eksi ")+y:o==="\\to"?h+"; dönüşür: "+y:h+", artı ya da eksi "+y});return h},
r=s(e.slice(0,a)),o=s(e.slice(a+1)),i={"\\approx":"neredeyse dengede","\\propto":"ikisi birlikte büyür","\\ge":"sol kefe asla daha hafif değildir"}[e[a].trim()];return n<2||n>8?null:[r,o,i]},
/* Puts the Turkish lessons in place before anything reads them. The walk is the same as in tools/walk.py. */
/[?&]emb=1/.test(location.search)&&(Storage.prototype.setItem=()=>{},globalThis.TMAndroid=void 0),
globalThis.QZLANG=(()=>{let m=/[?&]lang=(tr|en)/.exec(location.search);if(m)return m[1];let g="en";try{let e=localStorage.getItem("quantum-zero-1");!e&&globalThis.tmDesk&&(e=globalThis.tmDesk.load());g=e&&JSON.parse(e).set?.lang||(/^tr/i.test(navigator.language)?"tr":"en")}catch{}
const UI=new Set(["Formula","Key idea","Common mistake","Learn it by heart","Where you meet it","Memory hook"]),SK=new Set(["t","k","l","id","n","al","v","i","a","lab","set","any","near","wi","lv"]),
walk=(o,f)=>{if(Array.isArray(o))o.forEach((v,i)=>typeof v==="string"?f(o,i,v):v&&typeof v==="object"&&walk(v,f));else if(o){let t=o.t;if(t==="math"||t==="tiles")return;for(const k of Object.keys(o)){let v=o[k];if(SK.has(k)&&!(k==="i"&&Array.isArray(v)))continue;if(typeof v==="string"){if(!(k==="title"&&UI.has(v)))f(o,k,v)}else if(t==="memo"&&k==="rows")v.forEach(r=>f(r,1,r[1]));else if(v&&typeof v==="object")walk(v,f)}}};
globalThis.QZEN={};const tr=Xo.tr||{l:{},b:{}};globalThis.QZTRN=new Set(Object.keys(tr.l));
for(const b of Xo.books)for(const s of b.sections)for(const l of s.lessons)QZEN[l.id]=l.title;
if(g==="tr"){for(const b of Xo.books){let t=tr.b[b.id];t&&([b.title,b.desc[0],b.desc[1]]=t);b.sections.forEach((s,i)=>{let t=tr.b[b.id+":"+i];t&&([s.title,s.sum]=t);for(const l of s.lessons){let q=tr.l[l.id];if(!q)continue;let n=0,p={};for(const k of["title","sum","b","ex","quiz"])k in l&&(p[k]=l[k]);walk(p,(o,k)=>{let y=q[n++];if(y!=null)o[k]=y});l.title=p.title;l.sum=p.sum}})}
for(const b of Xo.books)tr.v?.[b.id]&&(b.vals=tr.v[b.id]);
if(tr.books){let n=0,q=tr.books;for(const b of Xo.books){if(tr.b[b.id])continue;b.title=q[n++];b.desc=[q[n++],q[n++]];for(const s of b.sections){if(tr.b[b.id+":"+b.sections.indexOf(s)])continue;s.title=q[n++];s.sum=q[n++]}}}
if(tr.symbols)Xo.symbols.forEach((s,i)=>{let r=tr.symbols[i]?.split(" | ");r&&([s.g,s.say,s.x,s.p]=r.map((x,j)=>x||[s.g,s.say,s.x,s.p][j]))})}
delete Xo.tr;return g})()
