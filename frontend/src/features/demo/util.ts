import { useEffect, useState } from 'react';

import type { Accent } from './demoData';

/** Re-render every `ms` so relative times stay true. */
export function useNow(ms = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return now;
}

export function ago(at: number, now: number): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export const money = (n: number): string => `$${n.toFixed(2)}`;

export const ACCENT_BG: Record<Accent, string> = {
  brand: 'bg-brand',
  accent: 'bg-accent',
  success: 'bg-success',
  info: 'bg-info',
};
export const ACCENTS: Accent[] = ['brand', 'accent', 'success', 'info'];
export const accentBg = (a: Accent): string => ACCENT_BG[a];
