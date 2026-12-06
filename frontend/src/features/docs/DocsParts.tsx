import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ChevronDown, FlaskConical, RefreshCw, ScanSearch, Wrench } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

import { cn } from '../../lib/cn';
import { EASE } from '../../lib/motion';
import { ENTER_EASE } from '../landing/primitives';
import type { DocSectionId, LimitGroup } from './docsContent';

/* ------------------------------------------------------------------------------------------------
 * Reading progress: a 2px brand line under the nav that fills as the page is read. Sprung so a
 * fast flick of the wheel glides instead of jumping. Constant motion tied to scroll, so no easing.
 * ---------------------------------------------------------------------------------------------- */
export function ReadingProgress(): JSX.Element {
  const { scrollYProgress } = useScroll();
  const reduced = useReducedMotion() ?? false;
  const sprung = useSpring(scrollYProgress, { stiffness: 220, damping: 32, mass: 0.4 });
  return (
    <motion.div
      aria-hidden
      className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-brand"
      style={{ scaleX: reduced ? scrollYProgress : sprung }}
    />
  );
}

/* ------------------------------------------------------------------------------------------------
 * A number that counts up once when it scrolls into view. Screen readers get the final value
 * straight away; the moving digits are hidden from them. Reduced motion shows the value as is.
 * ---------------------------------------------------------------------------------------------- */
export function CountUp({ value, className }: { value: number; className?: string }): JSX.Element {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -12% 0px' });
  const reduced = useReducedMotion() ?? false;
  const mv = useMotionValue(reduced ? value : 0);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString('en-US'));

  useEffect(() => {
    if (reduced) {
      mv.set(value);
      return;
    }
    if (!inView) return;
    // Bigger numbers get a touch longer so 350 doesn't blur past while 1 snaps in.
    const duration = Math.min(1.4, 0.7 + Math.log10(value + 1) * 0.25);
    const controls = animate(mv, value, { duration, ease: ENTER_EASE });
    return () => controls.stop();
  }, [inView, reduced, value, mv]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{value.toLocaleString('en-US')}</span>
      <motion.span aria-hidden className="tabular-nums">
        {text}
      </motion.span>
    </span>
  );
}

/* ------------------------------------------------------------------------------------------------
 * A group of limits: a header and a grid of tiles. Tiles lift 2px on hover (pointer devices only).
 * ---------------------------------------------------------------------------------------------- */
export function LimitPanel({ group }: { group: LimitGroup }): JSX.Element {
  return (
    <div
      data-reveal="card"
      className="overflow-hidden rounded-2xl border border-edge bg-surface-raised/40"
    >
      <div className="flex flex-col gap-1 border-b border-edge px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 sm:px-6">
        <h3 className="text-lg font-medium tracking-[-0.015em] text-fg">{group.title}</h3>
        <p className="max-w-[30rem] text-sm leading-relaxed text-fg-muted sm:text-right">
          {group.blurb}
        </p>
      </div>
      <ul className="-mb-px -mr-px grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {group.limits.map((limit) => (
          <li
            key={limit.label}
            className={cn(
              'group/tile relative flex min-h-[8.5rem] flex-col justify-between gap-4 border-b border-r border-edge bg-surface-canvas p-5 sm:p-6',
              'transition-[background-color] duration-200 ease-out',
              '[@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-raised',
            )}
          >
            <p className="flex items-baseline gap-1.5 text-fg transition-transform duration-200 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover/tile:-translate-y-0.5">
              <CountUp
                value={limit.value}
                className="text-[2.25rem] font-medium leading-none tracking-[-0.04em] tabular-nums sm:text-[2.75rem]"
              />
              {limit.unit ? (
                <span className="font-mono text-sm text-fg-muted">{limit.unit}</span>
              ) : null}
            </p>
            <div>
              <p className="text-[15px] font-medium leading-snug text-fg">{limit.label}</p>
              {limit.note ? (
                <p className="mt-1 text-[13px] leading-snug text-fg-subtle">{limit.note}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * The repair loop as a ring: run → read the failure → patch → re-run. The ring draws itself in
 * when it scrolls into view, then a single pulse keeps travelling round it (one 6s lap, linear:
 * it's constant motion). The four stations sit on the ring. Reduced motion: the ring is drawn and
 * still.
 * ---------------------------------------------------------------------------------------------- */
const LOOP_STEPS = [
  { label: 'Run the tests', icon: FlaskConical, angle: -90 },
  { label: 'Read the failure', icon: ScanSearch, angle: 0 },
  { label: 'Write a patch', icon: Wrench, angle: 90 },
  { label: 'Re-run everything', icon: RefreshCw, angle: 180 },
];

export function RepairLoop(): JSX.Element {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -20% 0px' });
  const reduced = useReducedMotion() ?? false;
  const R = 132;
  const C = 180;

  return (
    <div ref={ref} className="relative mx-auto aspect-square w-full max-w-[18rem] sm:max-w-[22rem]">
      <svg viewBox="0 0 360 360" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id="loop-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgb(var(--ff-brand))" stopOpacity="0.18" />
            <stop offset="100%" stopColor="rgb(var(--ff-brand))" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r={R + 40} fill="url(#loop-glow)" />
        <circle cx={C} cy={C} r={R} fill="none" stroke="rgb(var(--ff-edge))" strokeWidth="1.5" />
        <motion.circle
          cx={C}
          cy={C}
          r={R}
          fill="none"
          stroke="rgb(var(--ff-brand))"
          strokeWidth="2"
          strokeLinecap="round"
          transform={`rotate(-90 ${C} ${C})`}
          initial={{ pathLength: reduced ? 1 : 0 }}
          animate={{ pathLength: inView || reduced ? 1 : 0 }}
          transition={{ duration: 1.4, ease: ENTER_EASE }}
        />
        {!reduced && inView ? (
          <g
            style={{ transformOrigin: `${C}px ${C}px` }}
            className="animate-[spin_6s_linear_infinite]"
          >
            <circle cx={C} cy={C - R} r="5" fill="rgb(var(--ff-brand))" />
            <circle cx={C} cy={C - R} r="12" fill="rgb(var(--ff-brand))" opacity="0.2" />
          </g>
        ) : null}
      </svg>

      {LOOP_STEPS.map((step, i) => {
        const rad = (step.angle * Math.PI) / 180;
        const x = 50 + (Math.cos(rad) * R * 100) / 360;
        const y = 50 + (Math.sin(rad) * R * 100) / 360;
        const Icon = step.icon;
        return (
          <motion.div
            key={step.label}
            className="absolute h-11 w-11"
            // Centre the icon on the ring. framer owns `transform` here, so the offset goes
            // through it (x/y) rather than a translate class it would overwrite.
            style={{ left: `${x}%`, top: `${y}%`, x: '-50%', y: '-50%' }}
            initial={reduced ? false : { opacity: 0, scale: 0.92 }}
            animate={inView || reduced ? { opacity: 1, scale: 1 } : undefined}
            transition={{ duration: 0.45, ease: ENTER_EASE, delay: 0.35 + i * 0.12 }}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-edge-strong bg-surface-raised text-brand-text shadow-[0_8px_24px_rgb(0_0_0/0.25)]">
              <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden />
            </span>
            {/* Labels sit outside the ring and grow toward the middle, so none leaves the box. */}
            <span
              className={cn(
                'absolute whitespace-nowrap rounded-md bg-surface-canvas px-1.5 py-0.5 text-[12px] font-medium text-fg-muted',
                step.angle === -90 && 'bottom-full left-1/2 mb-2 -translate-x-1/2',
                step.angle === 90 && 'left-1/2 top-full mt-2 -translate-x-1/2',
                step.angle === 0 && 'right-0 top-full mt-2',
                step.angle === 180 && 'left-0 top-full mt-2',
              )}
            >
              {step.label}
            </span>
          </motion.div>
        );
      })}

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="text-[13px] text-fg-subtle">at most</p>
        <p className="mt-1 text-[2.5rem] font-medium leading-none tracking-[-0.04em] text-fg">
          <CountUp value={5} />
        </p>
        <p className="mt-1 text-[13px] text-fg-muted">rounds</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Table of contents with scroll-spy. The highlight slides between items on a spring (shared
 * layoutId), which reads as one object moving rather than two items swapping state.
 * ---------------------------------------------------------------------------------------------- */
export function useActiveSection(ids: string[]): string {
  const [active, setActive] = useState(ids[0] ?? '');
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) seen.set(entry.target.id, entry.isIntersecting);
        const hit = ids.find((id) => seen.get(id));
        if (hit) setActive(hit);
      },
      { rootMargin: '-30% 0px -60% 0px' },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

export function Toc({
  items,
  active,
  onGo,
  layout = 'rail',
}: {
  items: Array<{ id: DocSectionId; label: string }>;
  active: string;
  onGo: (id: DocSectionId) => void;
  layout?: 'rail' | 'chips';
}): JSX.Element {
  const chips = layout === 'chips';
  const chipRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const reduced = useReducedMotion() ?? false;
  // Keep the active chip centred in the phone strip. Scroll the strip itself: scrollIntoView
  // would also nudge the page while the reader is scrolling it.
  useEffect(() => {
    if (!chips) return;
    const el = chipRefs.current[active];
    const strip = el?.closest('ul');
    if (!el || !strip || typeof strip.scrollTo !== 'function') return;
    strip.scrollTo({
      left: el.offsetLeft - strip.clientWidth / 2 + el.offsetWidth / 2,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [active, chips, reduced]);

  return (
    <ul
      className={cn(
        chips
          ? 'flex gap-1 overflow-x-auto px-6 py-2 [scrollbar-width:none] md:px-12 [&::-webkit-scrollbar]:hidden'
          : 'relative flex flex-col gap-0.5 border-l border-edge',
      )}
    >
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <li key={item.id} className={chips ? 'shrink-0' : undefined}>
            <a
              ref={(el) => {
                chipRefs.current[item.id] = el;
              }}
              href={`#${item.id}`}
              aria-current={isActive ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onGo(item.id);
              }}
              className={cn(
                'relative flex items-center text-sm transition-colors duration-150',
                chips ? 'h-9 rounded-full px-3.5' : '-ml-px h-9 pl-4 pr-2',
                isActive ? 'text-fg' : 'text-fg-muted hover:text-fg',
              )}
            >
              {isActive ? (
                <motion.span
                  layoutId={chips ? 'toc-chip' : 'toc-rail'}
                  aria-hidden
                  className={cn(
                    'absolute',
                    chips
                      ? 'inset-0 rounded-full bg-surface-raised ring-1 ring-inset ring-edge'
                      : 'inset-y-1.5 left-0 w-0.5 rounded-full bg-brand',
                  )}
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
                />
              ) : null}
              <span className="relative">{item.label}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------------------------------------
 * FAQ accordion. Height is the one property with no transform equivalent here, so it animates
 * (200ms ease-out); the answer text fades with it. Chevron turns with the same timing.
 * ---------------------------------------------------------------------------------------------- */
export function Faq({ items }: { items: Array<{ q: string; a: string }> }): JSX.Element {
  const [open, setOpen] = useState<number | null>(0);
  const reduced = useReducedMotion() ?? false;
  const baseId = useId();
  return (
    <ul data-reveal="support" className="divide-y divide-edge border-y border-edge">
      {items.map((item, i) => {
        const isOpen = open === i;
        const panelId = `${baseId}-faq-${i}`;
        return (
          <li key={item.q}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="group/faq flex min-h-[64px] w-full items-center justify-between gap-6 py-4 text-left text-[17px] font-medium tracking-[-0.01em] text-fg sm:text-lg"
              >
                {item.q}
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-edge transition-[transform,background-color,border-color] duration-200 ease-out',
                    isOpen
                      ? 'rotate-180 border-brand/40 bg-brand/10 text-brand-text'
                      : 'text-fg-muted',
                    '[@media(hover:hover)_and_(pointer:fine)]:group-hover/faq:border-edge-strong',
                  )}
                >
                  <ChevronDown className="h-4 w-4" aria-hidden />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  id={panelId}
                  key="panel"
                  initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  animate={reduced ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                  exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="overflow-hidden"
                >
                  <p className="max-w-[46rem] pb-6 pr-14 text-[15px] leading-[1.7] text-fg-muted sm:text-base">
                    {item.a}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
