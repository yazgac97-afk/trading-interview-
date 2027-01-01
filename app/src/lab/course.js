// The lessons as data: books, sections, lessons in both languages, intuition lines, symbols, names of the 3D scenes.
import { S } from '../core.js'; import C from '../data/course.json';
export const BOOKS = C.b, SYM = C.sy, SCN = C.scn; const i = () => (S.lang === 'tr' ? 1 : 0);
export const LIDS = BOOKS.flatMap((b) => b.s.flatMap((s) => s.l)); export const has = (id) => !!C.l[id];
export const les = (id) => C.l[id]?.[i()]; export const both = (id) => C.l[id]; export const intu = (id) => C.in[id]?.[i()] || [];
export const bookOf = (id) => BOOKS.find((b) => b.id === id.split('-')[0]); export const secOfL = (id) => bookOf(id)?.s.find((s) => s.l.includes(id));
export const titleOf = (id) => [C.l[id][0].title, C.l[id][1].title];
// scenes of a lesson: [[id, set]…]
export const scenes = (id) => C.l[id][0].b.filter((x) => x.t === 'lab').map((x) => [x.lab, x.set || {}]);
// every quiz question of a lesson with its place: old progress is stored by this place
export const quiz = (id) => C.l[id][0].quiz.map((q, k) => ({ q: [q, C.l[id][1].quiz[k]], k }));
// "x ⟦tex⟧ y" → plain words with $…$ for the text renderer
export const md = (t) => String(t).replace(/⟦(.*?)⟧/gs, (m, x) => `$${x}$`);
