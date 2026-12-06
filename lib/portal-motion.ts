/** Pure vertical-scroll maths. No wheel interception, time-based scroll or X axis. */
export function clampProgress(value: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

export function portalScrollProgress(top: number, height: number, viewportHeight: number, passThrough = false): number {
  return clampProgress((viewportHeight - top) / Math.max(1, height + (passThrough ? viewportHeight : 0)));
}

/** Reveal begins while the section enters, not after a blank pinned viewport. */
export function portalCardRange(index: number): [number, number] {
  const start = 0.12 + Math.max(0, Math.min(7, index)) * 0.055;
  return [start, start + 0.28];
}

// Full-bleed images plus readable captions need enough room for two rows.
// Short windows keep vertical in-flow reveals instead of clipping the pictures/copy.
export const PORTAL_PIN_QUERY = '(min-width: 1024px) and (min-height: 900px) and (prefers-reduced-motion: no-preference)';
export const PORTAL_MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
