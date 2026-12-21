// Personal notes and highlights for questions, lessons and articles. Stored locally (prefs "notes");
// highlights are painted with the CSS Custom Highlight API, so the text itself is never changed.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { loadPrefs, savePrefs, useT } from '../lib/store';

export interface NoteRec { text: string; hl: string[]; title: string; ts: number }
type Notes = Record<string, NoteRec>;
const KEY = 'notes';
export const loadNotes = (): Notes => loadPrefs(KEY, {} as Notes);
const saveNote = (k: string, n: NoteRec) => { const all = loadNotes(); if (!n.text.trim() && !n.hl.length) delete all[k]; else all[k] = n; savePrefs(KEY, all); };

type HL = { highlights?: Map<string, unknown> };
const hlApi = () => (typeof CSS !== 'undefined' && (CSS as unknown as HL).highlights && typeof (window as unknown as { Highlight?: unknown }).Highlight === 'function') ? (CSS as unknown as HL).highlights! : null;

function paint(root: HTMLElement | null, words: string[]) {
  const api = hlApi(); if (!api) return;
  if (!root || !words.length) { api.delete('ti-note'); return; }
  const ranges: Range[] = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const s = n.nodeValue || '';
    for (const w of words) {
      let i = s.indexOf(w);
      while (w && i >= 0) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + w.length); ranges.push(r); i = s.indexOf(w, i + w.length); }
    }
  }
  const H = (window as unknown as { Highlight: new (...r: Range[]) => unknown }).Highlight;
  api.set('ti-note', new H(...ranges));
}

/** Notes box with highlight support. `target` is the element holding the text that can be highlighted. */
export function NotesBox({ id, title, target }: { id: string; title: string; target: RefObject<HTMLElement | null> }) {
  const t = useT();
  const [n, setN] = useState<NoteRec>(() => loadNotes()[id] ?? { text: '', hl: [], title, ts: 0 });
  const [open, setOpen] = useState(() => !!loadNotes()[id]);
  const timer = useRef<number>();
  const cur = useRef(n); cur.current = n;
  // every change goes through here; text edits are saved after a short pause, highlights at once
  const update = (p: Partial<NoteRec>, now = false) => {
    const nn = { ...cur.current, ...p, title, ts: Date.now() }; cur.current = nn; setN(nn);
    window.clearTimeout(timer.current);
    if (now) saveNote(id, nn); else timer.current = window.setTimeout(() => saveNote(id, cur.current), 300);
  };
  useEffect(() => () => { window.clearTimeout(timer.current); saveNote(id, cur.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const id2 = setTimeout(() => paint(target.current, n.hl), 50); return () => clearTimeout(id2); }, [n.hl, target]);
  useEffect(() => () => paint(null, []), []);
  const [hint, setHint] = useState('');
  const addSel = () => {
    const sel = window.getSelection(); const s = sel?.toString().trim();
    // a press with nothing selected used to do nothing at all: say what to do instead
    if (!s || !target.current || !sel?.anchorNode || !target.current.contains(sel.anchorNode)) { setHint(t('Select some text in the page above first, then press again.', 'Önce yukarıdaki metinden bir bölüm seçin, sonra tekrar basın.')); return; }
    if (s.length > 400) { setHint(t('That selection is too long to highlight (400 characters at most).', 'Seçim vurgulamak için çok uzun (en fazla 400 karakter).')); return; }
    setHint('');
    if (!cur.current.hl.includes(s)) update({ hl: [...cur.current.hl, s] }, true);
    sel.removeAllRanges(); setOpen(true);
  };
  return (
    <section className="panel notes-box">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <button className="btn ghost sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? '▾' : '▸'} {t('My notes', 'Notlarım')}{n.text.trim() || n.hl.length ? ` · ${n.hl.length} ${t('highlights', 'vurgu')}` : ''}</button>
        <button className="btn sm" onMouseDown={(e) => e.preventDefault()} onClick={addSel} title={t('Select text above, then click to highlight it', 'Yukarıda bir metin seçin, sonra vurgulamak için tıklayın')}>{t('Highlight selection', 'Seçimi vurgula')}</button>{hint && <span className="faint" role="status" style={{ fontSize: 12.5 }}>{hint}</span>}
      </div>
      {open && <>
        <textarea className="field" rows={4} value={n.text} placeholder={t('Your own notes on this page — saved automatically, only on this device.', 'Bu sayfaya kendi notlarınız — otomatik kaydedilir, yalnızca bu cihazda.')} onChange={(e) => update({ text: e.target.value })} />
        {n.hl.length > 0 && <ul className="hl-list">{n.hl.map((h, i) => <li key={i}><mark>{h}</mark><button className="btn sm ghost" onClick={() => update({ hl: cur.current.hl.filter((_, j) => j !== i) }, true)} aria-label={t('Remove highlight', 'Vurguyu kaldır')}>×</button></li>)}</ul>}
      </>}
    </section>
  );
}
