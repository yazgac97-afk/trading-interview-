// Practice mode (3.4.3): available in every game. No time limits on your answers and decisions (the countdowns stop
// and nothing is auto-submitted), real-time games get a Pause button, and the results are stored with a
// "Practice · " label so they never enter Best, Top Scores or the leaderboards. Switched per game; the choice is kept.
import { createContext, useContext } from 'react';

export const PracticeCtx = createContext(false);
export const usePractice = () => useContext(PracticeCtx);
export const PRACTICE_TAG = 'Practice · ';
export const isPracticeLabel = (label: string) => label.includes(PRACTICE_TAG);
const key = (id: string) => `spreaddesk.v1.practice.${id}`;
export function loadPractice(id: string): boolean { try { return localStorage.getItem(key(id)) === '1'; } catch { return false; } }
export function savePractice(id: string, on: boolean) { try { localStorage.setItem(key(id), on ? '1' : '0'); } catch { /* storage full or blocked: the switch still works for this session */ } }
