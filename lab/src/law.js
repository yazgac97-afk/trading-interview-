/* a reading as a number and its unit; what is no single number stays text */
export const number=x=>{if(typeof x==='number')return[isFinite(x)?+x.toPrecision(6):'∞',''];if(typeof x!=='string')return[x,''];let m=/^\s*(-?\d+(?:[.,]\d+)?)(?:×10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?(?:\s*(%|°|[^\d\s|\/+=(∠][^\d|\/+=(∠]*))?\s*(?:[≥≤].*)?$/.exec(x.replace(/−/g,'-'));if(!m||/[⟩]/.test(x))return[x,''];let e=m[2]?+[...m[2]].map(c=>'⁻⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).map(i=>i?i-1:'-').join(''):0;return[+(+m[1].replace(',','.')*10**e).toPrecision(10),(m[3]||'').trim()]};
/* the law behind the points. The simplest form that goes through them wins; else the closest one, marked as only close */
const FORMS=[['x',x=>x,'x'],['x2',x=>x*x,'x²'],['1/x',x=>1/x,'/ x'],['1/x2',x=>1/(x*x),'/ x²'],['sqrt',x=>Math.sqrt(x),'√x']];
export const fit=g=>{if(g.length<3||new Set(g.map(x=>x[0])).size<3)return null;let my=g.reduce((a,x)=>a+x[1],0)/g.length,all=g.reduce((a,x)=>a+(x[1]-my)**2,0);if(!all)return null;
 let ls=q=>{let n=q.length,mx=q.reduce((a,x)=>a+x[0],0)/n,m=q.reduce((a,x)=>a+x[1],0)/n,sxx=0,sxy=0;for(const[x,y]of q){sxx+=(x-mx)**2;sxy+=(x-mx)*(y-m)}let b=sxx?sxy/sxx:0;return{a:m-b*mx,b}},r2=f=>1-g.reduce((a,[x,y])=>a+(y-f(x))**2,0)/all,R=[];
 for(const[k,h,t]of FORMS){if(g.some(x=>!isFinite(h(x[0]))))continue;let l=ls(g.map(x=>[h(x[0]),x[1]])),f=x=>l.a+l.b*h(x);R.push({k,t,...l,f,r:r2(f)})}
 if(g.every(x=>x[0]>0&&x[1]>0)){let p=ls(g.map(x=>[Math.log(x[0]),Math.log(x[1])])),f=x=>Math.exp(p.a)*x**p.b;R.push({k:'p',a:Math.exp(p.a),p:p.b,f,r:r2(f)})}
 let near=(p,m)=>Math.abs(p*m-Math.round(p*m))<.015*m,sure=R.find(x=>x.r>.9995&&(x.k!=='p'||near(x.p,2)||near(x.p,3)));if(sure)return{...sure,sure:true};let b=R.reduce((a,x)=>x.r>a.r?x:a);return b.r<.9?{k:'n'}:b};
