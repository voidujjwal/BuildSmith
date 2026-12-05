import type { RefObject } from 'react';

import { gsap, motionOK, safeAnimate, SplitText, useGSAP } from '../../lib/gsap';

/**
 * One scroll entrance per section, cast by role rather than by DOM order:
 *
 *  - `data-reveal="lead"`    the heading. Its lines rise out of masks, the furthest move (110%).
 *  - `data-reveal="support"` lead paragraph, lists, buttons. A short rise that overlaps the lead,
 *                            with gaps that shrink as the group goes on, so it reads as one wave.
 *  - `data-reveal="card"`    panels and cards. A longer rise with a hint of scale, last to land.
 *  - `data-reveal="deco"`    dividers, glows, labels. Fade only, no movement.
 *
 * It plays once, when the section's top reaches 72% of the screen, and every inline style it set
 * is cleared on landing so the hover layer (lift, press) owns the transform again. Without motion
 * (tests, reduced motion) nothing is hidden: the section simply renders in place.
 */
export function useSectionReveal(
  scope: RefObject<HTMLElement | null>,
  { start = 'top 72%' }: { start?: string } = {},
): void {
  useGSAP(
    () => {
      const root = scope.current;
      if (!motionOK() || !root) return;
      return safeAnimate('section reveal', () => {
        const q = gsap.utils.selector(root);
        const lead = q('[data-reveal="lead"]');
        const support = q('[data-reveal="support"]');
        const cards = q('[data-reveal="card"]');
        const deco = q('[data-reveal="deco"]');

        const splits = lead.map((el) =>
          SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'reveal-line' }),
        );
        const lines = splits.flatMap((s) => s.lines);

        const tl = gsap.timeline({
          defaults: { ease: 'expo.out' },
          scrollTrigger: { trigger: root, start, once: true },
          onComplete: () => splits.forEach((s) => s.revert()),
        });

        if (lines.length) tl.from(lines, { yPercent: 110, duration: 1, stagger: 0.09 }, 0);
        if (deco.length) {
          tl.from(
            deco,
            { opacity: 0, duration: 0.9, ease: 'power2.out', clearProps: 'opacity' },
            0,
          );
        }
        if (support.length) {
          tl.from(
            support,
            {
              y: 18,
              opacity: 0,
              duration: 0.85,
              stagger: { amount: Math.min(0.45, support.length * 0.08), ease: 'power2.out' },
              clearProps: 'transform,opacity',
            },
            0.12,
          );
        }
        if (cards.length) {
          tl.from(
            cards,
            {
              y: 44,
              scale: 0.98,
              opacity: 0,
              duration: 1.1,
              stagger: { amount: Math.min(0.36, cards.length * 0.12), ease: 'power1.out' },
              clearProps: 'transform,opacity',
            },
            0.22,
          );
        }
      });
    },
    { scope },
  );
}
