// Zoom in / out for the whole app (3.3.6, menu entries 3.3.8).
// Desktop: the window's own Chromium zoom through the Electron shell (50–300%), so the layout adapts like a browser zoom.
// Phone / browser: the existing "Interface scale" setting (Appearance page, 80–150%), which uses CSS zoom on <html>.
import { useEffect, useState } from 'react';
import { desktop } from './persist';
import { setUi, useUi } from './ui';

export type ZoomOp = 'in' | 'out' | 'reset';
export const SCALES = [0.8, 0.9, 1, 1.1, 1.25, 1.5];
// CSS zoom does not change what the layout's width rules see, so on wider phone screens (Z Fold open) 150% would push
// the page sideways; there the steps stop at 125% (two-finger pinch still zooms further on the phone).
const maxScale = () => (typeof window !== 'undefined' && window.innerWidth > 600 ? 1.25 : 1.5);

export function zoom(op: ZoomOp) {
  const d = desktop();
  if (d?.zoom) { void d.zoom(op); return; }
  setUi((u) => {
    const s = u.type.scale;
    const top = maxScale();
    const n = op === 'reset' ? 1 : op === 'in' ? Math.min(top, SCALES.find((v) => v > s + 1e-3) ?? top) : ([...SCALES].reverse().find((v) => v < s - 1e-3) ?? SCALES[0]);
    return { type: { ...u.type, scale: n } };
  });
}

/** Current zoom level and its limits. */
export function useZoom(): { z: number; min: number; max: number } {
  const ui = useUi(); const d = desktop();
  const [dz, setDz] = useState(1);
  useEffect(() => { if (!d?.zoom) return; void d.zoom('get').then(setDz); return d.onZoom?.(setDz); }, [d]);
  return d?.zoom ? { z: dz, min: 0.5, max: 3 } : { z: ui.type.scale, min: SCALES[0], max: maxScale() };
}
