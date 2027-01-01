import { SK } from '../src/lab/skills.js';
import { _signs, symbols } from '../src/lab/signs.js';
import katex from 'katex';
const used=new Set();for(const [k,v] of Object.entries(_signs.T)){if(!SK.find(s=>s.id===k))console.log('no topic',k);for(const p of v.split(' ')){const q=p.slice(p.lastIndexOf('=')+1);used.add(q);if(!_signs.V[q])console.log('no sense',k,q)}}
for(const k in _signs.V)if(!used.has(k))console.log('unused',k);
for(const s of SK){const y=symbols(s);if(!y.length)console.log('none',s.id,s.f);for(const z of y){try{katex.renderToString(z[0],{throwOnError:true})}catch(e){console.log('TEX',s.id,z[0])}}}
