// Notes per topic for hints, check and recall: built from the topic itself and from whytxt.js
import { SK } from './skills.js'; import { WHY, CHECK } from './why.js'; import { ltx } from './mx.js';
export const DEEP = {}; for (const s of SK) DEEP[s.id] = { a: [`What does this ask for: ${s.n[0].toLowerCase()}? Which numbers do you have?`, `Soru neyi istiyor: ${s.n[1]}? Elinde hangi sayılar var?`], o: WHY[s.id].e, c: CHECK[s.id], r: [...(s.f ? [[s.n, s.f]] : []), [['In your head', 'Kafadan'], s.m]], f: () => ltx(s.f) };
export const RULES = []; export const rulesOf = () => [];
