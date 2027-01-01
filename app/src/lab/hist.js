// which lesson of the course stands behind a topic
import { byId } from './skills.js'; export const histOf = (id) => byId[id]?.l || null; export const histSec = () => null; export const histKey = (k) => (k.startsWith('s:') ? histOf(k.slice(2)) : null);
