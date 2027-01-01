// "Why is it true?" and a picture that stays, for every topic.
import { W } from './whytxt.js'; export const WHY = {}, CHECK = {}; for (const l of W.trim().split('\n')) { const x = l.split('|'); WHY[x[0]] = { w: [x[1], x[2]], e: [x[3], x[4]], c: [] }; CHECK[x[0]] = [x[5], x[6]]; }
