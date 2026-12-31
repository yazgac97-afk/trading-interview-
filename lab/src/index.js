import {scenes,order,mount,setLang,webgl,L} from './host.js';
import './a.js';import './b.js';import './c.js';import './d.js';import './e.js';
globalThis.QZLAB={mount,setLang,webgl,L,order,info:id=>scenes[id]&&{id,title:scenes[id].title,intro:scenes[id].intro,predict:scenes[id].predict||[]}};
