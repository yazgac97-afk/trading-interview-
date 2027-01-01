// The topics: chapters in learning order, each with generated questions.
import { SK, byId } from './dsl.js';
import './q/q1.js'; import './q/q2.js'; import './q/q3.js'; import './q/q4.js'; import './q/q5.js'; import './q/q6.js';
export const AC = [
  ['num', ['Numbers and units', 'Sayılar ve birimler']], ['cal', ['Waves and change', 'Dalga ve değişim']], ['lin', ['Arrows and machines', 'Oklar ve makineler']], ['prb', ['Chance', 'Olasılık']], ['cls', ['Motion, energy, waves', 'Hareket, enerji, dalga']], ['old', ['Light in portions', 'Porsiyonlu ışık']],
  ['wav', ['The wave function', 'Dalga fonksiyonu']], ['wel', ['Boxes, springs, walls', 'Kutular, yaylar, duvarlar']], ['spn', ['Spin and qubits', 'Spin ve kübit']], ['atm', ['The atom', 'Atom']], ['par', ['Nucleus and particles', 'Çekirdek ve parçacıklar']], ['cos', ['Space, time, gravity', 'Uzay, zaman, kütleçekim']],
];
export const OF = Object.fromEntries(AC.map(([id]) => [id, SK.filter((s) => s.ac === id).sort((a, b) => a.lv - b.lv)]));
export { SK, byId }; export { make, P, n } from './dsl.js';
