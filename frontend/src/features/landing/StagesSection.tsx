import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

import { cn } from '../../lib/cn';
import { gsap, motionOK, safeAnimate, ScrollTrigger, useGSAP } from '../../lib/gsap';
import type { Stage } from '../../lib/types';
import { STAGE_ICONS, STAGE_LABELS, STAGE_ORDER } from '../workspace/stageMeta';
import { ENTER_EASE, Section, SectionHeading } from './primitives';
import { StageArtifact } from './StageArtifacts';

interface StageCopy {
  line: string;
  points: [string, string, string];
}

const COPY: Record<Stage, StageCopy> = {
  requirements: {
    line: 'Your idea becomes a list of requirements you can read, edit and approve before anything is drawn.',
    points: [
      'Drafted from your notes or screenshots',
      'Edit or reject any line',
      'Every test traces back to one',
    ],
  },
  design: {
    line: 'Screenshots or a spec become an editable design. Refine it in conversation until it looks right.',
    points: [
      'Works from screenshots or a spec',
      'Figma or Stitch as the design source',
      'Revisit it at any time',
    ],
  },
  build: {
    line: 'The agent scaffolds and writes the app inside its own sandbox. Every file lands live in the workspace editor.',
    points: [
      'One fixed stack per app',
      'Files stream into the editor',
      'Nothing runs on your machine',
    ],
  },
  test: {
    line: 'Unit and end-to-end suites run in the sandbox. A failure starts the bounded repair loop on its own.',
    points: [
      'Tests are written from requirements',
      'The repair agent cannot edit tests',
      'Stops at its caps and hands back',
    ],
  },
  deploy: {
    line: 'One action ships the frontend and the API to real hosting, wired to a database from an analysed plan.',
    points: ['Frontend to Vercel', 'API to Render', 'Database on MongoDB Atlas'],
  },
  validate: {
    line: 'Playwright checks run against the live URL, so the run ends on evidence instead of a green build.',
    points: [
      'Runs against the deployed URL',
      'Checks the flows you approved',
      'Failures reopen the loop',
    ],
  },
};

const STEPS = STAGE_ORDER.length - 1;
/** Desktop screens tall enough to hold the whole section while it is pinned. */
const PIN_QUERY =
  '(min-width: 1024px) and (min-height: 740px) and (prefers-reduced-motion: no-preference)';

/** New content enters from the side the run is heading to, and the old leaves the other way. */
const panelVariants: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 32 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.42, ease: ENTER_EASE } },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -24,
    transition: { duration: 0.2, ease: 'easeIn' },
  }),
};

/**
 * The six stages. On a desktop screen the section pins and scroll steps through the stages in
 * order, Requirements first, snapping to each one; the tabs and arrow keys jump to the same scroll
 * position. Elsewhere it is a plain tab list. Each stage's artifact assembles itself as it arrives.
 */
export function StagesSection(): JSX.Element {
  const [active, setActive] = useState<Stage>('requirements');
  const [pinned, setPinned] = useState(false);
  const reduced = useReducedMotion() ?? false;
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const activeRef = useRef<Stage>('requirements');
  const jumpTarget = useRef<number | null>(null);
  const prevIndex = useRef(0);

  const index = STAGE_ORDER.indexOf(active);
  const dir = index >= prevIndex.current ? 1 : -1;
  useEffect(() => {
    prevIndex.current = index;
  }, [index]);

  useGSAP(
    () => {
      const root = wrapRef.current;
      if (!motionOK() || !root) return;
      return safeAnimate('stages pin', () => {
        const mm = gsap.matchMedia();
        mm.add(PIN_QUERY, () => {
          const section = root.querySelector('section');
          if (!section) return;
          const st = ScrollTrigger.create({
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.round(window.innerHeight * 0.6 * STEPS)}`,
            pin: true,
            anticipatePin: 1,
            snap: {
              snapTo: 1 / STEPS,
              duration: { min: 0.2, max: 0.5 },
              delay: 0.06,
              ease: 'power2.inOut',
            },
            onUpdate: (self) => {
              const i = Math.round(self.progress * STEPS);
              if (jumpTarget.current !== null) {
                if (i !== jumpTarget.current) return;
                jumpTarget.current = null;
              }
              const stage = STAGE_ORDER[i];
              if (stage !== activeRef.current) {
                activeRef.current = stage;
                setActive(stage);
              }
            },
          });
          triggerRef.current = st;
          setPinned(true);
          return () => {
            triggerRef.current = null;
            setPinned(false);
          };
        });
        return () => mm.revert();
      });
    },
    { scope: wrapRef },
  );

  /** Select a stage. While pinned, scroll to its step so the scroll position and the tab agree. */
  function choose(stage: Stage): void {
    const i = STAGE_ORDER.indexOf(stage);
    activeRef.current = stage;
    setActive(stage);
    const st = triggerRef.current;
    if (!st) return;
    jumpTarget.current = i;
    window.setTimeout(() => {
      if (jumpTarget.current === i) jumpTarget.current = null;
    }, 1400);
    window.scrollTo({
      top: Math.round(st.start + (st.end - st.start) * (i / STEPS)),
      behavior: reduced ? 'auto' : 'smooth',
    });
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>): void {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % STAGE_ORDER.length;
    else if (event.key === 'ArrowLeft')
      next = (index - 1 + STAGE_ORDER.length) % STAGE_ORDER.length;
    else return;
    event.preventDefault();
    choose(STAGE_ORDER[next]);
    tabRefs.current[next]?.focus();
  }

  const copy = COPY[active];

  return (
    <div ref={wrapRef}>
      <Section id="stages" labelledBy="stages-h" className="lg:pb-8 lg:pt-[104px]">
        <SectionHeading
          id="stages-h"
          lead="The run reads left to right, but no stage is mandatory. Start at any one, skip ahead or go back; only deploy needs a build and validate a deploy."
        >
          Six stages, in your order
        </SectionHeading>

        <div
          role="tablist"
          aria-label="Pipeline stages"
          onKeyDown={onKey}
          data-reveal="support"
          className="mt-8 grid grid-cols-3 gap-1 rounded-xl border border-edge bg-surface p-1 sm:grid-cols-6"
        >
          {STAGE_ORDER.map((stage, i) => {
            const Icon = STAGE_ICONS[stage];
            const selected = stage === active;
            const done = i < index;
            return (
              <button
                key={stage}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${stage}`}
                aria-selected={selected}
                aria-controls="stage-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => choose(stage)}
                className={cn(
                  'relative flex h-12 items-center justify-center gap-2 rounded-lg text-sm transition-colors duration-150',
                  selected ? 'text-fg-inverted' : 'text-fg-muted hover:text-fg',
                )}
              >
                {selected ? (
                  <motion.span
                    layoutId="stage-tab-indicator"
                    aria-hidden
                    className="absolute inset-0 rounded-lg bg-brand"
                    transition={
                      reduced ? { duration: 0 } : { type: 'spring', bounce: 0.18, duration: 0.45 }
                    }
                  />
                ) : null}
                <span aria-hidden className="relative hidden h-4 w-4 sm:block">
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      key={done ? 'done' : 'icon'}
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={{ duration: 0.2, ease: ENTER_EASE }}
                      className={cn(
                        'absolute inset-0 flex items-center justify-center',
                        done && 'rounded-full bg-success/15 text-success',
                      )}
                    >
                      {done ? (
                        <Check className="h-3 w-3" strokeWidth={3} />
                      ) : (
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      )}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className="relative font-medium">{STAGE_LABELS[stage]}</span>
              </button>
            );
          })}
        </div>

        <div data-reveal="deco" className="mt-3 flex items-center gap-4">
          <div className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-edge">
            <span
              aria-hidden
              className="absolute inset-0 origin-left rounded-full bg-brand transition-transform duration-500 ease-out"
              style={{ transform: `scaleX(${(index + 1) / STAGE_ORDER.length})` }}
            />
          </div>
          <span className="font-mono text-xs text-fg-subtle">
            {pinned ? 'Scroll to step through' : 'Pick a stage'}
          </span>
        </div>

        <div
          id="stage-panel"
          role="tabpanel"
          aria-labelledby={`tab-${active}`}
          data-reveal="card"
          className="relative mt-5"
        >
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.div
              key={active}
              custom={dir}
              variants={reduced ? undefined : panelVariants}
              initial={reduced ? false : 'enter'}
              animate="center"
              exit={reduced ? undefined : 'exit'}
              className="grid gap-6 lg:h-[clamp(20rem,calc(100svh-24.5rem),25rem)] lg:grid-cols-12"
            >
              <div className="flex flex-col overflow-hidden rounded-2xl border border-edge bg-surface p-6 lg:col-span-5 lg:p-8">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-[1.75rem] font-medium tracking-[-0.025em] text-fg">
                    {STAGE_LABELS[active]}
                  </h3>
                  <p className="font-mono text-sm text-fg-subtle">
                    {String(index + 1).padStart(2, '0')} / 06
                  </p>
                </div>
                <p className="mt-3 text-base leading-[1.65] text-fg-muted">{copy.line}</p>
                <ul className="mt-auto space-y-0 pt-6">
                  {copy.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-center gap-3 border-t border-edge py-3 text-[15px] text-fg"
                    >
                      <ArrowRight
                        aria-hidden
                        className="h-4 w-4 text-brand-text"
                        strokeWidth={1.75}
                      />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative min-h-[20rem] overflow-hidden rounded-2xl border border-edge bg-surface-sunken lg:col-span-7 lg:min-h-0">
                <div
                  aria-hidden
                  className="absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(90% 80% at 100% 0%, rgb(var(--ff-brand) / 0.16), transparent 60%)',
                  }}
                />
                <div
                  aria-hidden
                  className="absolute inset-0 opacity-40"
                  style={{
                    backgroundImage:
                      'radial-gradient(rgb(var(--ff-fg) / 0.12) 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                    maskImage: 'linear-gradient(225deg, black, transparent 60%)',
                    WebkitMaskImage: 'linear-gradient(225deg, black, transparent 60%)',
                  }}
                />
                <div className="relative flex h-full items-center justify-center p-6 lg:p-8">
                  <div className="w-full max-w-[32rem]">
                    <StageArtifact stage={active} />
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </Section>
    </div>
  );
}
