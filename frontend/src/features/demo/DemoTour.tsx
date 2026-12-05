import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { cn } from '../../lib/cn';
import { markSeen, TOUR_STEPS } from './tourSteps';

const PAD = 8;
const GAP = 14;
const CARD_W = 344;

function visibleTarget(names: string[] | undefined): HTMLElement | null {
  for (const name of names ?? []) {
    const el = document.querySelector<HTMLElement>(`[data-tour="${name}"]`);
    if (el && el.getBoundingClientRect().width > 0) return el;
  }
  return null;
}

/**
 * A guided tour of the demo, opened on the first visit and from "Take the tour". It dims the page,
 * cuts a lit window around the part it is talking about and puts a card beside it with what it is
 * and what to do with it. It walks from the dashboard into a sample project. Next and Back (or the
 * arrow keys) move it; Esc or "Skip tour" closes it, and either way it will not open by itself
 * again.
 */
export function DemoTour({ open, onClose }: { open: boolean; onClose: () => void }): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [cardH, setCardH] = useState(240);
  const [view, setView] = useState({ w: 1280, h: 800 });
  const cardRef = useRef<HTMLDivElement | null>(null);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;

  const close = useCallback((): void => {
    markSeen();
    setIndex(0);
    onClose();
  }, [onClose]);

  // Go to the step's page first.
  useEffect(() => {
    if (open && pathname !== step.route) navigate(step.route);
  }, [open, step.route, pathname, navigate]);

  // Find the step's target (it may still be mounting after a route change), bring it into view,
  // then keep the lit window on it through scrolling and resizing.
  useEffect(() => {
    if (!open) return;
    let tries = 0;
    let raf = 0;
    let settle = 0;
    let el: HTMLElement | null = null;
    const measure = (): void => {
      setView({ w: window.innerWidth, h: window.innerHeight });
      setRect(el ? el.getBoundingClientRect() : null);
    };
    const find = (): void => {
      el = visibleTarget(step.target);
      if (!el && step.target && tries < 60 && pathname === step.route) {
        tries += 1;
        raf = window.requestAnimationFrame(find);
        return;
      }
      if (el) el.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
      measure();
      settle = window.setTimeout(measure, reduced ? 0 : 420);
    };
    setRect(null);
    find();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, index, pathname, step.target, step.route, reduced]);

  useLayoutEffect(() => {
    if (cardRef.current) setCardH(cardRef.current.offsetHeight);
  }, [index, open, rect]);

  useEffect(() => {
    if (open) nextRef.current?.focus({ preventScroll: true });
  }, [open, index]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight' && !last) setIndex((i) => i + 1);
      else if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, last, close]);

  // Where the card goes: beside a tall target with room on its right, otherwise below or above it,
  // always inside the screen. Without a target it sits in the middle.
  const w = Math.min(CARD_W, view.w - 32);
  let pos: { top: number; left: number };
  if (!rect) {
    pos = { top: (view.h - cardH) / 2, left: (view.w - w) / 2 };
  } else if (rect.height > view.h * 0.45 && view.w - rect.right > w + GAP + 16) {
    pos = { top: rect.top, left: rect.right + PAD + GAP };
  } else if (rect.height > view.h * 0.45 && rect.left > w + GAP + 16) {
    pos = { top: rect.top, left: rect.left - PAD - GAP - w };
  } else if (view.h - rect.bottom > cardH + GAP + PAD + 16) {
    pos = { top: rect.bottom + PAD + GAP, left: rect.left };
  } else if (rect.top > cardH + GAP + PAD + 16) {
    pos = { top: rect.top - PAD - GAP - cardH, left: rect.left };
  } else {
    pos = { top: view.h - cardH - 24, left: (view.w - w) / 2 };
  }
  pos = {
    top: Math.min(Math.max(16, pos.top), view.h - cardH - 16),
    left: Math.min(Math.max(16, pos.left), view.w - w - 16),
  };

  const spring = reduced
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 260, damping: 30 } as const);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="tour"
          className="fixed inset-0 z-[70]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.2 }}
        >
          {/* Blocks the page behind; the lit window is drawn by the spotlight's huge shadow. */}
          <div className={cn('absolute inset-0', !rect && 'bg-black/60')} />
          {rect ? (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute rounded-[14px] ring-1 ring-brand/70"
              style={{ boxShadow: '0 0 0 9999px rgb(0 0 0 / 0.6)' }}
              initial={false}
              animate={{
                top: rect.top - PAD,
                left: rect.left - PAD,
                width: rect.width + PAD * 2,
                height: rect.height + PAD * 2,
              }}
              transition={spring}
            />
          ) : null}

          <motion.div
            ref={cardRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-tour-title"
            aria-describedby="demo-tour-body"
            className="absolute rounded-2xl border border-edge-strong bg-surface p-5 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)]"
            style={{ width: w }}
            initial={false}
            animate={{ top: pos.top, left: pos.left }}
            transition={spring}
          >
            <div className="flex items-center gap-3">
              <p className="font-mono text-[11px] text-fg-subtle">
                {index + 1} / {TOUR_STEPS.length}
              </p>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-fg/10">
                <motion.div
                  className="h-full origin-left rounded-full bg-brand"
                  initial={false}
                  animate={{ scaleX: (index + 1) / TOUR_STEPS.length }}
                  transition={spring}
                />
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close the tour"
                className="-mr-1.5 rounded-md p-1 text-fg-subtle transition-colors hover:bg-surface-raised hover:text-fg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={index}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                <h2
                  id="demo-tour-title"
                  className="mt-4 text-[17px] font-medium tracking-[-0.015em] text-fg"
                >
                  {step.title}
                </h2>
                <p id="demo-tour-body" className="mt-2 text-sm leading-relaxed text-fg-muted">
                  {step.body}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-5 flex items-center gap-2">
              {last ? (
                <Link
                  to="/register"
                  onClick={markSeen}
                  className="text-sm text-fg-muted underline-offset-4 transition-colors hover:text-fg hover:underline"
                >
                  Create a free account
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={close}
                  className="text-sm text-fg-subtle transition-colors hover:text-fg"
                >
                  Skip tour
                </button>
              )}
              <div className="ml-auto flex items-center gap-2">
                {index > 0 && !last ? (
                  <button
                    type="button"
                    onClick={() => setIndex((i) => i - 1)}
                    className="flex h-9 items-center gap-1.5 rounded-lg border border-edge px-3 text-sm text-fg-muted transition-colors hover:border-edge-strong hover:text-fg"
                  >
                    <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
                    Back
                  </button>
                ) : null}
                <button
                  ref={nextRef}
                  type="button"
                  onClick={() => (last ? close() : setIndex((i) => i + 1))}
                  className="flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-sm font-medium text-fg-inverted transition-colors hover:bg-brand-hover"
                >
                  {index === 0 ? 'Start the tour' : last ? 'Start exploring' : 'Next'}
                  {last ? null : <ArrowRight aria-hidden className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
