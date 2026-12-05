import type { RefObject } from 'react';

import { gsap, motionOK, safeAnimate, SplitText, useGSAP } from '../../lib/gsap';

/**
 * One scroll entrance per section, cast by role rather than by DOM order:
 *
 *  - `data-reveal="lead"`    the heading. Its words rise out of masks with a slight turn that
 *                            settles, one after another, so the line reads as a wave.
 *  - `data-reveal="words"`   the lead paragraph. Tied to scroll: each word brightens from faint
 *                            to full in reading order as the paragraph crosses the screen.
 *  - `data-reveal="support"` lists, buttons: an 8px lift and fade just after the heading.
 *  - `data-reveal="card"`    panels and cards: fade only, no movement.
 *  - `data-reveal="deco"`    dividers and labels: fade only.
 *
 * The entrance plays once, when the section's top reaches 72% of the screen; the split text is
 * put back afterwards so the markup is plain again. Without motion (tests, reduced motion) nothing
 * is hidden: the section simply renders in place.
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
        const words = q('[data-reveal="words"]');
        const support = q('[data-reveal="support"]');
        const cards = q('[data-reveal="card"]');
        const deco = q('[data-reveal="deco"]');

        const leadSplits = lead.map((el) =>
          SplitText.create(el, { type: 'words', mask: 'words', wordsClass: 'reveal-word' }),
        );
        const tl = gsap.timeline({
          defaults: { ease: 'power2.out', clearProps: 'transform,opacity' },
          scrollTrigger: { trigger: root, start, once: true },
          onComplete: () => leadSplits.forEach((s) => s.revert()),
        });
        const leadWords = leadSplits.flatMap((s) => s.words);
        if (leadWords.length) {
          tl.from(
            leadWords,
            {
              yPercent: 110,
              rotate: 6,
              transformOrigin: '0% 100%',
              duration: 0.9,
              ease: 'expo.out',
              stagger: 0.05,
            },
            0,
          );
        }
        if (support.length)
          tl.from(support, { y: 8, opacity: 0, duration: 0.7, stagger: 0.05 }, 0.25);
        if (cards.length || deco.length) {
          tl.from([...cards, ...deco], { opacity: 0, duration: 0.8, stagger: 0.06 }, 0.3);
        }

        // Lead paragraphs read themselves in as you scroll: scrubbed, nothing moves.
        const wordSplits = words.map((el) => SplitText.create(el, { type: 'words' }));
        wordSplits.forEach((split, i) => {
          gsap.fromTo(
            split.words,
            { opacity: 0.18 },
            {
              opacity: 1,
              ease: 'none',
              stagger: 0.1,
              scrollTrigger: {
                trigger: words[i],
                start: 'top 88%',
                end: 'bottom 58%',
                scrub: true,
              },
            },
          );
        });
        return () => wordSplits.forEach((s) => s.revert());
      });
    },
    { scope },
  );
}
