import { useRef } from 'react';

import { gsap, motionOK, safeAnimate, useGSAP } from '../../lib/gsap';
import { WRAP } from './primitives';
import { useSectionReveal } from './reveal';

const STATEMENT = ['Tests are', 'the oracle.'];

/**
 * The page's dealt moment (letters-assemble). A short statement set very large; as it rises through
 * the screen its letters fly in from scattered, turned positions, one after another, and the line is
 * whole before it reaches the middle. Scrubbed against native scroll inside its own section — no
 * pinning, nothing held. Without motion it is simply the statement.
 */
export function OracleMoment(): JSX.Element {
  const scope = useRef<HTMLElement | null>(null);
  useSectionReveal(scope, { start: 'top 40%' });

  useGSAP(
    () => {
      if (!motionOK() || !scope.current) return;
      return safeAnimate('oracle letters', () => {
        const letters = gsap.utils.toArray<HTMLElement>('[data-letter]', scope.current);
        const rand = gsap.utils.random;
        gsap.fromTo(
          letters,
          {
            x: () => rand(-160, 160),
            y: () => rand(-120, 120),
            rotation: () => rand(-50, 50),
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            rotation: 0,
            opacity: 1,
            ease: 'power3.out',
            stagger: { each: 0.035, from: 'start' },
            scrollTrigger: {
              trigger: '[data-statement]',
              start: 'top 92%',
              end: 'center 58%',
              scrub: 0.6,
            },
          },
        );
      });
    },
    { scope },
  );

  return (
    <section
      ref={scope}
      id="oracle"
      aria-labelledby="oracle-h"
      data-moment="letters-assemble"
      className="relative flex items-start lg:min-h-[100svh] overflow-hidden pb-16 pt-24 lg:pt-[120px]"
    >
      <div className={WRAP}>
        <h2
          id="oracle-h"
          data-statement
          aria-label={STATEMENT.join(' ')}
          className="text-[clamp(3.25rem,11vw,10rem)] font-medium leading-[0.92] tracking-[-0.05em] text-fg"
        >
          {STATEMENT.map((line, li) => (
            <span key={line} aria-hidden className={li === 1 ? 'block text-brand-text' : 'block'}>
              {line.split('').map((ch, i) =>
                ch === ' ' ? (
                  <span key={i}>{' '}</span>
                ) : (
                  <span key={i} data-letter className="inline-block will-change-transform">
                    {ch}
                  </span>
                ),
              )}
            </span>
          ))}
        </h2>

        <div className="mt-14 grid gap-6 border-t border-edge pt-8 lg:grid-cols-12">
          <p data-reveal="support" className="text-lg leading-[1.6] text-fg-muted lg:col-span-5">
            The tests decide when the app is done. They are written from the requirements you
            approved, and the repair agent can change your app but never the tests, so passing means
            the app does what you asked.
          </p>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-3 text-[15px] text-fg lg:col-span-6 lg:col-start-7">
            {[
              'Unit suites with Vitest and Jest',
              'End-to-end with Playwright',
              'Traced to each requirement',
              'Read-only to the agent',
            ].map((item) => (
              <li key={item} data-reveal="support" className="flex items-start gap-2.5">
                <span
                  className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                  aria-hidden
                />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
