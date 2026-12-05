import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useEffect, useState } from 'react';

import { motionOK } from '../../lib/gsap';

type Mode = 'idle' | 'link' | 'text' | 'hidden';

const SIZE: Record<Mode, number> = { idle: 28, link: 52, text: 120, hidden: 28 };
const FINE = '(hover: hover) and (pointer: fine)';

/**
 * A quiet cursor companion for the landing page, on mouse devices only. A small dot sits on the
 * pointer and a ring trails it on a spring. Over a link or button the ring opens up around it; over
 * a big heading it swells into a disc that inverts the letters beneath it (difference blend), so
 * reading a headline feels like moving a lens across it. Pressing squeezes it. The system cursor
 * stays visible; this only adds to it. Off under reduced motion, touch and tests.
 */
export function Cursor(): JSX.Element | null {
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<Mode>('hidden');
  const [down, setDown] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 420, damping: 36, mass: 0.6 });
  const ry = useSpring(y, { stiffness: 420, damping: 36, mass: 0.6 });

  useEffect(() => {
    const media = window.matchMedia(FINE);
    const update = (): void => setEnabled(media.matches && motionOK());
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const onMove = (e: PointerEvent): void => {
      if (e.pointerType !== 'mouse') return;
      x.set(e.clientX);
      y.set(e.clientY);
      const t = e.target instanceof Element ? e.target : null;
      if (t?.closest('a, button, [role="tab"], input, label')) setMode('link');
      else if (t?.closest('h1, h2, [data-cursor="text"]')) setMode('text');
      else setMode('idle');
    };
    const onLeave = (): void => setMode('hidden');
    const onDown = (): void => setDown(true);
    const onUp = (): void => setDown(false);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  const size = SIZE[mode];
  const text = mode === 'text';
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60] mix-blend-difference">
      <motion.div
        className="absolute left-0 top-0 rounded-full border border-white"
        style={{ x: rx, y: ry, translateX: '-50%', translateY: '-50%' }}
        animate={{
          width: size,
          height: size,
          opacity: mode === 'hidden' ? 0 : 1,
          backgroundColor: text ? 'rgb(255 255 255 / 1)' : 'rgb(255 255 255 / 0)',
          borderColor: mode === 'link' ? 'rgb(255 255 255 / 0.9)' : 'rgb(255 255 255 / 0.45)',
          scale: down ? 0.82 : 1,
        }}
        transition={{ type: 'spring', stiffness: 380, damping: 30, mass: 0.6 }}
      />
      <motion.div
        className="absolute left-0 top-0 h-1.5 w-1.5 rounded-full bg-white"
        style={{ x, y, translateX: '-50%', translateY: '-50%' }}
        animate={{ opacity: mode === 'idle' ? 1 : 0, scale: mode === 'idle' ? 1 : 0 }}
        transition={{ duration: 0.15 }}
      />
    </div>
  );
}
