import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import {
  Check,
  FileCode2,
  Gauge,
  Loader2,
  RotateCcw,
  ShieldCheck,
  TrendingDown,
  UserRound,
  Wallet,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '../../lib/cn';
import { gsap, motionOK, safeAnimate, ScrollTrigger, useGSAP } from '../../lib/gsap';
import { fitsPhone, PHONE_PIN_TOP, PIN_DESK, PIN_PHONE } from './pin';
import { ENTER_EASE, Section } from './primitives';

/**
 * The repair loop told as one run, step by step. Round 1 fixes two of three failing tests; round 2
 * tries again and changes nothing, so the "no progress" guard trips and the run comes back to you
 * with a summary instead of burning more rounds. Scroll moves through the steps: on a desktop
 * screen the whole section pins, on a phone the step track and window pin under the header (the
 * code pane is desktop only there). Where nothing can pin it plays by itself while in view. The
 * step track jumps.
 */

const STEPS = [
  { round: 1, label: 'Run the suite', short: 'Run' },
  { round: 1, label: 'Write a patch', short: 'Patch' },
  { round: 1, label: 'Re-run', short: 'Re-run' },
  { round: 2, label: 'Try again', short: 'Patch' },
  { round: 2, label: 'Re-run', short: 'Re-run' },
  { round: 0, label: 'Hand back', short: 'You' },
] as const;
const LAST = STEPS.length - 1;
const AUTOPLAY_MS = [2400, 2600, 2200, 2600, 2200, 4200];

export function RepairSection(): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  const [step, setStep] = useState(() => (motionOK() ? 0 : LAST));
  const [pinned, setPinned] = useState(false);
  const [manual, setManual] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const windowRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const stepRef = useRef(step);
  const inView = useInView(windowRef, { amount: 0.4 });

  useGSAP(
    () => {
      const root = wrapRef.current;
      if (!motionOK() || !root) return;
      return safeAnimate('repair pin', () => {
        const mm = gsap.matchMedia();
        mm.add({ desk: PIN_DESK, phone: PIN_PHONE }, (ctx) => {
          const desk = Boolean(ctx.conditions?.desk);
          const target = desk ? root.querySelector('section') : pinRef.current;
          if (!target || (!desk && !fitsPhone(target))) return;
          const st = ScrollTrigger.create({
            trigger: target,
            start: desk ? 'top top' : `top ${PHONE_PIN_TOP}px`,
            end: () => `+=${Math.round(window.innerHeight * 0.42 * LAST)}`,
            pin: true,
            anticipatePin: 1,
            snap: {
              snapTo: 1 / LAST,
              duration: { min: 0.2, max: 0.5 },
              delay: 0.18,
              ease: 'power2.inOut',
            },
            onUpdate: (self) => {
              const i = Math.round(self.progress * LAST);
              if (i !== stepRef.current) {
                stepRef.current = i;
                setStep(i);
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

  // Not pinned: play the run once by itself while it is on screen, until someone picks a step.
  useEffect(() => {
    if (pinned || manual || !inView || step === LAST || !motionOK()) return;
    const t = window.setTimeout(() => {
      const next = step + 1;
      stepRef.current = next;
      setStep(next);
    }, AUTOPLAY_MS[step]);
    return () => window.clearTimeout(t);
  }, [pinned, manual, inView, step]);

  function choose(i: number): void {
    stepRef.current = i;
    setStep(i);
    const st = triggerRef.current;
    if (!st) {
      setManual(true);
      return;
    }
    window.scrollTo({
      top: Math.round(st.start + (st.end - st.start) * (i / LAST)),
      behavior: reduced ? 'auto' : 'smooth',
    });
  }

  return (
    <div ref={wrapRef}>
      <Section id="repair" labelledBy="repair-h" className="bg-surface lg:pb-8 lg:pt-[104px]">
        <div className="grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-6">
          <h2
            id="repair-h"
            data-reveal="lead"
            className="text-[1.875rem] font-medium leading-[1.08] tracking-[-0.03em] text-fg sm:text-[2.5rem] lg:col-span-6 lg:text-[3rem]"
          >
            A repair loop that knows when to stop
          </h2>
          <p
            data-reveal="words"
            className="text-base leading-[1.65] text-fg-muted sm:text-lg lg:col-span-5 lg:col-start-8"
          >
            Failing tests go to a repair agent. It patches the app and runs the tests again. If it
            stops making progress or reaches a limit, it stops and hands the run back to you.
          </p>
        </div>

        <div ref={pinRef}>
          <StepTrack step={step} onPick={choose} pinned={pinned} />

          <div
            ref={windowRef}
            data-reveal="card"
            className="relative mt-4 overflow-hidden rounded-2xl border border-edge bg-surface-sunken"
          >
            <div className="relative grid grid-cols-1 lg:h-[clamp(17rem,calc(100svh-29rem),26rem)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              <Editor step={step} />
              <Tests step={step} />
              <HandBack show={step === LAST} />
            </div>
            <Guards step={step} />
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {pinned || manual ? `Step ${step + 1} of ${STEPS.length}: ${STEPS[step].label}.` : ''}
        </p>
      </Section>
    </div>
  );
}

// ─── Step track ─────────────────────────────────────────────────────────────────────────────────

function StepTrack({
  step,
  onPick,
  pinned,
}: {
  step: number;
  onPick: (i: number) => void;
  pinned: boolean;
}): JSX.Element {
  return (
    <div data-reveal="support" className="mt-8">
      <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-fg-subtle">
        <span>{STEPS[step].round ? `round ${STEPS[step].round} of 5` : 'loop stopped'}</span>
        <span>
          {pinned ? (
            <span className="flex items-center gap-3">
              <span className="hidden sm:inline">Scroll to step through</span>
              <a
                href="#ship"
                className="-my-2 py-2 text-fg-muted underline-offset-4 transition-colors hover:text-fg hover:underline"
              >
                Skip to deploy
              </a>
            </span>
          ) : (
            <span className="hidden sm:inline">Pick a step</span>
          )}
        </span>
      </div>
      <ol className="grid grid-cols-6 gap-1.5">
        {STEPS.map((s, i) => {
          const done = i < step;
          const current = i === step;
          const end = i === LAST;
          return (
            <li key={i}>
              <button
                type="button"
                aria-current={current ? 'step' : undefined}
                aria-label={`Step ${i + 1}: ${s.label}`}
                onClick={() => onPick(i)}
                className="group -my-2 block w-full py-2 text-left"
              >
                <span className="relative block h-1.5 overflow-hidden rounded-full bg-fg/10">
                  <motion.span
                    className={cn(
                      'absolute inset-0 origin-left rounded-full',
                      end && (current || done) ? 'bg-warning' : 'bg-brand',
                    )}
                    initial={false}
                    animate={{ scaleX: done || current ? 1 : 0 }}
                    transition={{ duration: 0.45, ease: ENTER_EASE }}
                  />
                </span>
                <span
                  className={cn(
                    'mt-2 block truncate text-[11px] transition-colors sm:text-xs',
                    current
                      ? end
                        ? 'text-warning'
                        : 'text-fg'
                      : 'text-fg-subtle group-hover:text-fg-muted',
                  )}
                >
                  <span className="sm:hidden">{s.short}</span>
                  <span className="hidden sm:inline">{s.label}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ─── Editor ─────────────────────────────────────────────────────────────────────────────────────

type Kind = ' ' | '-' | '+';
interface Line {
  id: string;
  n: number | '';
  kind: Kind;
  code: string;
  /** The first step it shows at, and the step it is gone from. */
  from: number;
  until?: number;
  /** Step at which a "-" line is struck (before that it is a plain line). */
  strikeAt?: number;
}
const LINES: Line[] = [
  { id: 'a', n: 41, kind: ' ', code: "router.patch('/:id', async (req, res) => {", from: 0 },
  {
    id: 'b',
    n: 42,
    kind: '-',
    code: '  const todo = await Todo.findById(req.params.id);',
    from: 0,
    strikeAt: 1,
  },
  {
    id: 'c',
    n: 42,
    kind: '+',
    code: '  const todo = await Todo.findOne({ _id: req.params.id });',
    from: 1,
  },
  { id: 'd', n: 43, kind: '+', code: '  if (!todo) return res.sendStatus(404);', from: 1 },
  {
    id: 'e',
    n: 44,
    kind: '-',
    code: '  todo.done = Boolean(req.body.done);',
    from: 0,
    strikeAt: 3,
  },
  { id: 'f', n: 44, kind: '+', code: "  todo.done = req.body.done !== 'false';", from: 3 },
  { id: 'g', n: 45, kind: ' ', code: '  await todo.save();', from: 0 },
  { id: 'h', n: 46, kind: ' ', code: '  res.json(todo);', from: 0 },
];

const EDITOR_STATUS = [
  { text: 'reading the failures', tone: 'text-fg-muted', spin: true },
  { text: 'round 1 patch · +2 −1', tone: 'text-brand-text', spin: true },
  { text: 'round 1 patch applied', tone: 'text-success', spin: false },
  { text: 'round 2 patch · +1 −1', tone: 'text-brand-text', spin: true },
  { text: 'round 2 patch changed nothing', tone: 'text-warning', spin: false },
  { text: 'kept for your review', tone: 'text-fg-muted', spin: false },
];

function Editor({ step }: { step: number }): JSX.Element {
  const status = EDITOR_STATUS[step];
  const writing = step === 1 || step === 3;
  return (
    <div
      aria-hidden
      className="hidden min-h-[15rem] min-w-0 flex-col border-edge lg:flex lg:border-r"
    >
      <div className="flex items-center gap-2 border-b border-edge px-4 py-2.5">
        <FileCode2 className="h-3.5 w-3.5 text-fg-subtle" />
        <span className="truncate font-mono text-[12px] text-fg">backend/src/routes/todos.ts</span>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={step}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: ENTER_EASE }}
            className={cn(
              'ml-auto hidden items-center gap-1.5 whitespace-nowrap text-[11px] sm:flex',
              status.tone,
            )}
          >
            {status.spin ? <Loader2 className="h-3 w-3 motion-safe:animate-spin" /> : null}
            {status.text}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="relative flex-1 overflow-hidden py-2 font-mono text-[12px] leading-[1.9]">
        {/* While reading, a highlight sweeps the lines the failures point at. */}
        {step === 0 && motionOK() ? (
          <motion.span
            className="absolute inset-x-0 h-[1.9em] bg-brand/10"
            initial={{ top: '0.5rem' }}
            animate={{ top: ['0.5rem', '3.4rem', '8.9rem', '0.5rem'] }}
            transition={{ duration: 2.4, ease: 'easeInOut', repeat: Infinity }}
          />
        ) : null}
        <AnimatePresence initial={false}>
          {LINES.filter((l) => step >= l.from && (l.until === undefined || step < l.until)).map(
            (l, idx) => {
              const struck = l.kind === '-' && l.strikeAt !== undefined && step >= l.strikeAt;
              const added = l.kind === '+';
              const fresh = added && step === l.from && writing;
              return (
                <motion.div
                  key={l.id}
                  layout="position"
                  initial={added ? { opacity: 0, height: 0 } : false}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{
                    duration: 0.35,
                    ease: ENTER_EASE,
                    delay: added ? 0.25 + idx * 0.04 : 0,
                  }}
                  className={cn(
                    'relative flex whitespace-pre px-4 transition-colors duration-300',
                    struck && 'bg-danger/10',
                    added && 'bg-success/10',
                  )}
                >
                  <span className="w-7 shrink-0 select-none text-fg-faint">{l.n}</span>
                  <span
                    className={cn(
                      'w-4 shrink-0 select-none',
                      struck ? 'text-danger' : added ? 'text-success' : 'text-transparent',
                    )}
                  >
                    {struck ? '−' : added ? '+' : ' '}
                  </span>
                  <span className="relative min-w-0 overflow-hidden text-ellipsis">
                    {fresh && motionOK() ? (
                      <motion.span
                        className="inline-block"
                        initial={{ clipPath: 'inset(0 100% 0 0)' }}
                        animate={{ clipPath: 'inset(0 0% 0 0)' }}
                        transition={{ duration: 0.9, ease: 'linear', delay: 0.35 + idx * 0.15 }}
                      >
                        {l.code}
                      </motion.span>
                    ) : (
                      <span
                        className={cn(
                          struck
                            ? 'text-fg-subtle line-through'
                            : added
                              ? 'text-fg'
                              : 'text-fg-muted',
                        )}
                      >
                        {l.code}
                      </span>
                    )}
                  </span>
                </motion.div>
              );
            },
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Tests ──────────────────────────────────────────────────────────────────────────────────────

type TState = 'pass' | 'fail' | 'fixed' | 'patching' | 'stuck';
const TESTS: Array<{ name: string; states: TState[]; note?: string[] }> = [
  { name: 'creates a todo', states: ['pass', 'pass', 'pass', 'pass', 'pass', 'pass'] },
  {
    name: 'PATCH /todos/:id updates done',
    states: ['fail', 'patching', 'fixed', 'fixed', 'fixed', 'fixed'],
    note: ['CastError at findById'],
  },
  {
    name: 'returns 404 for an unknown id',
    states: ['fail', 'patching', 'fixed', 'fixed', 'fixed', 'fixed'],
  },
  {
    name: "treats 'false' as not done",
    states: ['fail', 'fail', 'fail', 'patching', 'stuck', 'stuck'],
  },
  { name: 'survives a reload', states: ['pass', 'pass', 'pass', 'pass', 'pass', 'pass'] },
];

function Tests({ step }: { step: number }): JSX.Element {
  const failing = TESTS.filter((t) =>
    ['fail', 'patching', 'stuck'].includes(t.states[step]),
  ).length;
  return (
    <div aria-hidden className="flex min-w-0 flex-col">
      <div className="flex items-center gap-2 border-b border-edge px-4 py-2.5 text-[12px]">
        <span className="font-mono text-fg">todos.spec.ts</span>
        <span className="ml-auto flex items-center gap-3 font-mono">
          <span className="text-success">{17 + TESTS.length - failing} passing</span>
          <motion.span
            key={failing}
            initial={{ scale: 1.35 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', bounce: 0.5, duration: 0.5 }}
            className={failing ? 'text-danger' : 'text-fg-subtle'}
          >
            {failing} failing
          </motion.span>
        </span>
      </div>
      <ul className="flex-1 space-y-1.5 p-3">
        {TESTS.map((t) => {
          const s = t.states[step];
          return (
            <motion.li
              key={t.name}
              animate={s === 'stuck' && step === 4 ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
              transition={{ duration: 0.45, delay: 0.3 }}
              className={cn(
                'flex items-center gap-2.5 rounded-lg border px-3 py-2 text-[12.5px] transition-colors duration-300',
                s === 'fail' && 'border-danger/30 bg-danger/[0.06]',
                s === 'stuck' && 'border-warning/40 bg-warning/[0.07]',
                s === 'patching' && 'border-brand/30 bg-brand/[0.05]',
                s === 'fixed' && 'border-success/30 bg-success/[0.06]',
                s === 'pass' && 'border-edge bg-surface',
              )}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={s}
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0 }}
                    transition={{ type: 'spring', bounce: 0.5, duration: 0.4 }}
                    className="flex"
                  >
                    {s === 'patching' ? (
                      <Loader2 className="h-3.5 w-3.5 text-brand-text motion-safe:animate-spin" />
                    ) : s === 'fail' ? (
                      <X className="h-4 w-4 text-danger" strokeWidth={2.5} />
                    ) : s === 'stuck' ? (
                      <RotateCcw className="h-3.5 w-3.5 text-warning" strokeWidth={2.25} />
                    ) : (
                      <Check className="h-4 w-4 text-success" strokeWidth={2.5} />
                    )}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span
                className={cn(
                  'min-w-0 flex-1 truncate',
                  s === 'pass' ? 'text-fg-muted' : 'text-fg',
                )}
              >
                {t.name}
              </span>
              <span
                className={cn(
                  'shrink-0 font-mono text-[11px]',
                  s === 'fail' && 'text-danger',
                  s === 'stuck' && 'text-warning',
                  s === 'patching' && 'text-brand-text',
                  s === 'fixed' && 'text-success',
                  s === 'pass' && 'text-fg-faint',
                )}
              >
                {s === 'pass'
                  ? 'pass'
                  : s === 'fixed'
                    ? 'fixed'
                    : s === 'patching'
                      ? 'patching'
                      : s === 'stuck'
                        ? 'still failing'
                        : 'fail'}
              </span>
            </motion.li>
          );
        })}
        <li className="px-3 pt-1 font-mono text-[11px] text-fg-subtle">+ 17 more passing</li>
      </ul>
    </div>
  );
}

// ─── Hand back ──────────────────────────────────────────────────────────────────────────────────

function HandBack({ show }: { show: boolean }): JSX.Element {
  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          key="handback"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          className="absolute inset-0 z-10 flex items-center justify-center bg-surface-sunken/70 p-4 backdrop-blur-[3px]"
        >
          <motion.div
            initial={{ y: 28, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 12, opacity: 0 }}
            transition={{ type: 'spring', bounce: 0.3, duration: 0.6, delay: 0.1 }}
            className="w-full max-w-[26rem] rounded-2xl border border-warning/40 bg-surface p-5 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.8)]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-warning/40 bg-warning/10 text-warning">
                <UserRound className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <div>
                <p className="text-[15px] font-medium text-fg">Handed back to you</p>
                <p className="text-xs text-warning">Stopped by the no-progress guard</p>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-fg-muted">
              Two of three failures fixed in two rounds. Round 2 changed nothing, so the loop
              stopped instead of guessing again.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
              {['2 fixed', '1 needs you', '2 rounds', '$0.04 spent'].map((c, i) => (
                <motion.span
                  key={c}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 + i * 0.06, duration: 0.3 }}
                  className="rounded-full border border-edge bg-surface-sunken px-2.5 py-1 font-mono text-fg-muted"
                >
                  {c}
                </motion.span>
              ))}
            </div>
            <div aria-hidden className="mt-4 flex gap-2">
              <span className="rounded-md border border-edge-strong bg-surface-raised px-3 py-1.5 text-xs font-medium text-fg">
                Review the patch
              </span>
              <span className="rounded-md border border-edge px-3 py-1.5 text-xs text-fg-muted">
                Edit the requirement
              </span>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

// ─── Guards ─────────────────────────────────────────────────────────────────────────────────────

type GState = 'wait' | 'ok' | 'trip';
function guardRows(
  step: number,
): Array<{ name: string; icon: LucideIcon; value: string; state: GState }> {
  const round = step >= 3 ? 2 : 1;
  return [
    {
      name: 'Regression',
      icon: ShieldCheck,
      value: step >= 2 ? 'none broken' : 'watching',
      state: step >= 2 ? 'ok' : 'wait',
    },
    {
      name: 'No progress',
      icon: TrendingDown,
      value: step >= 4 ? '1 → 1 · tripped' : step >= 2 ? '3 → 1' : 'watching',
      state: step >= 4 ? 'trip' : step >= 2 ? 'ok' : 'wait',
    },
    {
      name: 'Iteration cap',
      icon: Gauge,
      value: `${round} / 5`,
      state: step >= 2 ? 'ok' : 'wait',
    },
    {
      name: 'Budget cap',
      icon: Wallet,
      value: `$${(step >= 3 ? 0.04 : step >= 1 ? 0.02 : 0).toFixed(2)} / $2.00`,
      state: step >= 1 ? 'ok' : 'wait',
    },
  ];
}

function Guards({ step }: { step: number }): JSX.Element {
  return (
    <div className="relative grid grid-cols-2 gap-px border-t border-edge bg-edge sm:grid-cols-4">
      {guardRows(step).map((g) => {
        const Icon = g.icon;
        return (
          <div
            key={g.name}
            className={cn(
              'flex items-center gap-2.5 bg-surface-sunken px-4 py-3 transition-colors duration-500',
              g.state === 'trip' && 'bg-warning/[0.08]',
            )}
          >
            <motion.span
              key={`${g.name}-${g.state}`}
              initial={g.state === 'wait' ? false : { scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', bounce: 0.55, duration: 0.5 }}
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border',
                g.state === 'ok' && 'border-success/40 bg-success/10 text-success',
                g.state === 'trip' && 'border-warning/50 bg-warning/15 text-warning',
                g.state === 'wait' && 'border-edge bg-surface text-fg-subtle',
              )}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={2} />
            </motion.span>
            <span className="min-w-0">
              <span
                className={cn(
                  'block text-xs font-medium',
                  g.state === 'trip' ? 'text-warning' : 'text-fg',
                )}
              >
                {g.name}
              </span>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={g.value}
                  initial={{ y: 8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -8, opacity: 0 }}
                  transition={{ duration: 0.25, ease: ENTER_EASE }}
                  className={cn(
                    'block truncate font-mono text-[11px]',
                    g.state === 'trip'
                      ? 'text-warning'
                      : g.state === 'ok'
                        ? 'text-fg-muted'
                        : 'text-fg-faint',
                  )}
                >
                  {g.value}
                </motion.span>
              </AnimatePresence>
            </span>
          </div>
        );
      })}
    </div>
  );
}
