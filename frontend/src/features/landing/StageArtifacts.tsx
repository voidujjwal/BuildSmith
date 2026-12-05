import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import {
  Check,
  FileCode2,
  Globe,
  Loader2,
  MousePointer2,
  RotateCw,
  Search,
  Wrench,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { motionOK } from '../../lib/gsap';
import type { Stage } from '../../lib/types';
import { ENTER_EASE, ToolIcon } from './primitives';

/**
 * One picture per stage, each showing the stage's work as it happens rather than its output as a
 * list: a screenshot read into requirements, a wireframe you wipe into a design, code typing
 * itself, a test grid repairing its red cells, traffic reaching a fresh deploy, and a robot cursor
 * walking the live app. Each runs on a short timeline and loops; under reduced motion each shows
 * its finished frame and holds still.
 */

// ─── Shared timing ──────────────────────────────────────────────────────────────────────────────

/**
 * Steps through a timeline: step `i` lasts `durations[i]` ms, then the next starts; after the last
 * it starts over when `loop` is set. Reduced motion (or tests) parks it on the final step.
 * `durations` must be a module constant so the effect does not restart every render.
 */
function useTimeline(durations: readonly number[], loop = true): number {
  const last = durations.length - 1;
  const [step, setStep] = useState(() => (motionOK() ? 0 : last));
  useEffect(() => {
    if (!motionOK()) return;
    let timer = 0;
    const go = (i: number): void => {
      setStep(i);
      if (i === last && !loop) return;
      timer = window.setTimeout(() => go(i === last ? 0 : i + 1), durations[i]);
    };
    go(0);
    return () => window.clearTimeout(timer);
  }, [durations, last, loop]);
  return step;
}

const SPRING = { type: 'spring', bounce: 0.35, duration: 0.5 } as const;

/** The shadowed card every picture sits on. */
function Card({ className, children }: { className?: string; children: ReactNode }): JSX.Element {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: ENTER_EASE }}
      className={cn(
        'rounded-xl border border-edge-strong bg-surface shadow-[0_24px_60px_-24px_rgb(0_0_0/0.6)]',
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

// ─── 1 · Requirements: a screenshot is read region by region ────────────────────────────────────

const REQ_TIMELINE = [500, 950, 950, 950, 800, 2800] as const;
const REQS = [
  'A user can add a todo with a title',
  'Todos persist across reloads',
  'Completed todos can be filtered out',
];
/** Where the scan beam sits for each region, as a share of the screenshot's height. */
const SCAN_AT = ['4%', '30%', '72%'];

function Region({
  n,
  step,
  className,
  children,
}: {
  n: number;
  step: number;
  className?: string;
  children: ReactNode;
}): JSX.Element {
  const active = step === n;
  const read = step >= n;
  return (
    <div
      className={cn(
        'relative rounded-md p-1.5 ring-1 transition-[box-shadow,background-color] duration-300',
        active ? 'bg-brand/10 ring-brand' : read ? 'ring-brand/30' : 'ring-transparent',
        className,
      )}
    >
      {children}
      <AnimatePresence>
        {read ? (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={SPRING}
            className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-brand font-mono text-[9px] font-semibold text-fg-inverted"
          >
            {n}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function RequirementsArtifact(): JSX.Element {
  const step = useTimeline(REQ_TIMELINE);
  const scanning = step >= 1 && step <= 3;
  return (
    <div
      aria-hidden
      className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-6"
    >
      <motion.div
        initial={{ opacity: 0, rotate: -6, y: 16 }}
        animate={{ opacity: 1, rotate: -3, y: 0 }}
        transition={{ duration: 0.6, ease: ENTER_EASE }}
        className="rounded-xl border border-edge-strong bg-surface p-2 shadow-[0_24px_50px_-24px_rgb(0_0_0/0.7)]"
      >
        <p className="mb-1.5 truncate font-mono text-[10px] text-fg-subtle">screenshot.png</p>
        <div className="relative space-y-2.5 overflow-hidden rounded-md bg-surface-sunken p-2">
          <Region n={1} step={step} className="flex items-center gap-1">
            <span className="h-4 flex-1 rounded border border-edge-strong" />
            <span className="h-4 w-6 rounded bg-fg/25" />
          </Region>
          <Region n={2} step={step} className="space-y-1">
            {[80, 62, 72].map((w) => (
              <span key={w} className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm border border-edge-strong" />
                <span className="h-1.5 rounded-full bg-fg/20" style={{ width: `${w}%` }} />
              </span>
            ))}
          </Region>
          <Region n={3} step={step} className="flex gap-1">
            {['All', 'Active', 'Done'].map((t, i) => (
              <span
                key={t}
                className={cn(
                  'flex-1 rounded px-0.5 py-0.5 text-center text-[8px]',
                  i === 0 ? 'bg-fg/25 text-fg' : 'text-fg-subtle',
                )}
              >
                {t}
              </span>
            ))}
          </Region>
          <motion.span
            className="pointer-events-none absolute inset-x-0 h-10 -translate-y-1/2"
            style={{
              background:
                'linear-gradient(180deg, transparent, rgb(var(--ff-brand) / 0.28), transparent)',
            }}
            animate={{
              top: scanning ? SCAN_AT[step - 1] : '-20%',
              opacity: scanning ? 1 : 0,
            }}
            transition={{ duration: 0.55, ease: ENTER_EASE }}
          >
            <span className="absolute inset-x-0 top-1/2 h-px bg-brand" />
          </motion.span>
        </div>
      </motion.div>

      <div className="space-y-2">
        {REQS.map((label, i) => (
          <div key={label} className="min-h-[2.6rem]">
            <AnimatePresence mode="popLayout" initial={false}>
              {step > i ? (
                <motion.div
                  key="card"
                  initial={{ opacity: 0, x: -18, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  transition={{ duration: 0.4, ease: ENTER_EASE }}
                  className="flex items-start gap-2 rounded-lg border border-edge bg-surface px-2.5 py-2 text-[12.5px] leading-snug text-fg shadow-sm"
                >
                  <span className="mt-px flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand font-mono text-[9px] font-semibold text-fg-inverted">
                    {i + 1}
                  </span>
                  {label}
                </motion.div>
              ) : (
                <motion.div
                  key="slot"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  className="relative h-[2.6rem] overflow-hidden rounded-lg border border-dashed border-edge"
                >
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-fg/[0.05] to-transparent motion-safe:animate-shimmer" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
        <div className="flex h-8 items-center justify-between gap-2">
          <AnimatePresence>
            {step >= 4 ? (
              <motion.span
                key="later"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="truncate text-[11px] text-fg-subtle line-through"
              >
                Share by link · later
              </motion.span>
            ) : null}
          </AnimatePresence>
          <AnimatePresence>
            {step >= 5 ? (
              <motion.span
                key="approve"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={SPRING}
                className="flex shrink-0 items-center gap-1 rounded-md bg-brand px-2.5 py-1.5 text-[11px] font-medium text-fg-inverted"
              >
                <Check className="h-3 w-3" strokeWidth={3} />
                Approve 3
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ─── 2 · Design: wipe the wireframe into the design ─────────────────────────────────────────────

const ACCENTS = ['--ff-brand', '--ff-info', '--ff-success', '--ff-accent'] as const;
const TODOS = ['Plan the week', 'Buy oat milk', 'Call the bank'];

/** The same screen twice: as a wireframe, and as the finished design in the chosen accent. */
function MockScreen({ styled, accent }: { styled: boolean; accent: string }): JSX.Element {
  const acc = `rgb(var(${accent}))`;
  if (!styled) {
    return (
      <div className="flex h-full flex-col gap-2 p-3 font-mono text-[9px] text-fg-subtle">
        <div className="flex items-center justify-between">
          <span className="rounded border border-dashed border-fg-faint px-1.5 py-0.5">title</span>
          <span className="h-4 w-4 rounded-full border border-dashed border-fg-faint" />
        </div>
        <span className="rounded border border-dashed border-fg-faint px-1.5 py-1.5">search</span>
        {TODOS.map((t) => (
          <span
            key={t}
            className="flex items-center gap-1.5 rounded border border-dashed border-fg-faint px-1.5 py-1.5"
          >
            <span className="h-2.5 w-2.5 border border-dashed border-fg-faint" />
            row
          </span>
        ))}
        <span className="mt-auto self-end rounded border border-dashed border-fg-faint px-2 py-1">
          button
        </span>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col gap-2 bg-white p-3 text-[10px] text-zinc-800">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-900">
          <span
            className="h-3 w-3 rounded transition-colors duration-500"
            style={{ background: acc }}
          />
          Todos
        </span>
        <span className="h-4 w-4 rounded-full bg-zinc-200" />
      </div>
      <span className="flex items-center gap-1 rounded-md border border-zinc-200 px-1.5 py-1.5 text-zinc-400">
        <Search className="h-2.5 w-2.5" /> Search
      </span>
      {TODOS.map((t, i) => (
        <span
          key={t}
          className="flex items-center gap-1.5 rounded-md border border-zinc-200 px-1.5 py-1.5"
        >
          <span
            className="flex h-2.5 w-2.5 items-center justify-center rounded-sm border transition-colors duration-500"
            style={i === 1 ? { background: acc, borderColor: acc } : { borderColor: '#d4d4d8' }}
          >
            {i === 1 ? <Check className="h-2 w-2 text-white" strokeWidth={4} /> : null}
          </span>
          <span className={i === 1 ? 'text-zinc-400 line-through' : ''}>{t}</span>
        </span>
      ))}
      <span
        className="mt-auto self-end rounded-md px-2 py-1 text-[9px] font-medium text-white transition-colors duration-500"
        style={{ background: acc }}
      >
        New todo
      </span>
    </div>
  );
}

function DesignArtifact(): JSX.Element {
  const live = motionOK();
  const [accent, setAccent] = useState(0);
  const [touched, setTouched] = useState(false);
  const wipe = useMotionValue(live ? 0 : 58);
  const clip = useTransform(wipe, (v) => `inset(0 ${100 - v}% 0 0)`);
  const handle = useTransform(wipe, (v) => `${v}%`);
  const frame = useRef<HTMLDivElement | null>(null);

  // On arrival the design wipes across the wireframe, then the accent steps through each option once.
  useEffect(() => {
    if (!live) return;
    const controls = animate(wipe, 58, { duration: 1.3, delay: 0.35, ease: ENTER_EASE });
    return () => controls.stop();
  }, [live, wipe]);
  useEffect(() => {
    if (!live || touched) return;
    let shown = 0;
    const t = window.setInterval(() => {
      shown += 1;
      setAccent(shown % ACCENTS.length);
      if (shown >= ACCENTS.length) window.clearInterval(t);
    }, 2400);
    return () => window.clearInterval(t);
  }, [live, touched]);

  function onMove(event: ReactPointerEvent<HTMLDivElement>): void {
    const el = frame.current;
    // A second finger never takes over the wipe from the first.
    if (!el || !event.isPrimary) return;
    const rect = el.getBoundingClientRect();
    const v = ((event.clientX - rect.left) / rect.width) * 100;
    wipe.set(Math.max(4, Math.min(96, v)));
  }

  return (
    <div className="flex items-center justify-center gap-5 sm:gap-8">
      <Card className="p-1.5">
        <input
          type="range"
          min={4}
          max={96}
          defaultValue={58}
          onChange={(e) => wipe.set(Number(e.target.value))}
          aria-label="Compare the wireframe with the design"
          className="peer sr-only"
        />
        <div
          ref={frame}
          onPointerMove={onMove}
          onPointerDown={onMove}
          className="relative h-[15.5rem] w-[11.5rem] cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-[10px] bg-surface-sunken peer-focus-visible:ring-2 peer-focus-visible:ring-brand"
          aria-hidden
        >
          <MockScreen styled={false} accent={ACCENTS[accent]} />
          <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
            <MockScreen styled accent={ACCENTS[accent]} />
          </motion.div>
          <motion.div
            className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-brand"
            style={{ left: handle }}
          >
            <span className="absolute left-1/2 top-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-brand bg-surface font-mono text-[9px] text-brand-text shadow">
              ⇆
            </span>
          </motion.div>
        </div>
      </Card>

      <div className="flex flex-col items-start gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] text-fg-subtle">Accent</p>
          <div className="flex gap-1.5">
            {ACCENTS.map((v, i) => (
              <button
                key={v}
                type="button"
                aria-label={`Accent ${i + 1}`}
                aria-pressed={accent === i}
                onClick={() => {
                  setTouched(true);
                  setAccent(i);
                }}
                className={cn(
                  'h-6 w-6 rounded-full ring-offset-2 ring-offset-surface-sunken transition-[box-shadow,transform] duration-200 hover:scale-110 focus-visible:outline-none',
                  accent === i ? 'ring-2 ring-fg' : 'ring-0',
                )}
                style={{ background: `rgb(var(${v}))` }}
              />
            ))}
          </div>
        </div>
        <div aria-hidden className="rounded-lg border border-edge bg-surface px-3 py-2">
          <p className="text-[26px] font-medium leading-none tracking-[-0.03em] text-fg">Aa</p>
          <p className="mt-1 text-[10px] text-fg-subtle">Schibsted · 16/26</p>
        </div>
        <span aria-hidden className="flex items-center gap-1.5 text-[11px] text-fg-subtle">
          <ToolIcon name="figma" label="Figma" size={12} /> from your Figma
        </span>
      </div>
    </div>
  );
}

// ─── 3 · Build: the code writes itself ──────────────────────────────────────────────────────────

type Tok = [cls: string, text: string];
const TONE: Record<string, string> = {
  k: 'text-[#c792ea]',
  f: 'text-[#82aaff]',
  s: 'text-[#c3e88d]',
  t: 'text-[#f07178]',
  v: 'text-fg',
  p: 'text-fg-muted',
};
const CODE: Tok[][] = [
  [
    ['k', 'export function '],
    ['f', 'TodoList'],
    ['p', '({ todos }) {'],
  ],
  [
    ['k', '  const '],
    ['v', '[filter, setFilter]'],
    ['p', ' = '],
    ['f', 'useState'],
    ['p', '('],
    ['s', "'all'"],
    ['p', ');'],
  ],
  [
    ['k', '  const '],
    ['v', 'shown'],
    ['p', ' = todos.'],
    ['f', 'filter'],
    ['p', '((t) =>'],
  ],
  [
    ['p', '    filter === '],
    ['s', "'done'"],
    ['p', ' ? t.done : true);'],
  ],
  [
    ['k', '  return '],
    ['p', '<'],
    ['t', 'ul'],
    ['p', '>{shown.'],
    ['f', 'map'],
    ['p', '(Row)}</'],
    ['t', 'ul'],
    ['p', '>;'],
  ],
  [['p', '}']],
];
const CODE_LEN = CODE.reduce((n, line) => n + line.reduce((m, [, t]) => m + t.length, 0), 0);
const TREE: Array<[string, string]> = [
  ['App.tsx', '+48'],
  ['TodoList.tsx', '+96'],
  ['todos.ts', '+72'],
  ['Todo.ts', '+31'],
  ['todos.spec.ts', '+64'],
];

function BuildArtifact(): JSX.Element {
  const [typed, setTyped] = useState(() => (motionOK() ? 0 : CODE_LEN));
  useEffect(() => {
    if (!motionOK()) return;
    let n = 0;
    let timer = 0;
    const tick = (): void => {
      n = n >= CODE_LEN ? 0 : Math.min(CODE_LEN, n + 3);
      setTyped(n);
      timer = window.setTimeout(tick, n >= CODE_LEN ? 3200 : n === 3 ? 500 : 34);
    };
    timer = window.setTimeout(tick, 300);
    return () => window.clearTimeout(timer);
  }, []);
  const done = typed >= CODE_LEN;
  const filesDone = Math.floor((typed / CODE_LEN) * TREE.length + (done ? 1 : 0));

  let left = typed;
  return (
    <Card className="w-full overflow-hidden">
      <div aria-hidden className="flex items-center gap-2 border-b border-edge px-3 py-2">
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-2 w-2 rounded-full bg-fg/15" />
          ))}
        </span>
        <span className="rounded-md bg-surface-sunken px-2 py-0.5 font-mono text-[11px] text-fg">
          TodoList.tsx
        </span>
        <span
          className={cn(
            'ml-auto flex items-center gap-1.5 text-[11px]',
            done ? 'text-success' : 'text-brand-text',
          )}
        >
          {done ? (
            <Check className="h-3 w-3" strokeWidth={3} />
          ) : (
            <Loader2 className="h-3 w-3 motion-safe:animate-spin" />
          )}
          {done ? 'compiled' : 'writing'}
        </span>
      </div>
      <div aria-hidden className="grid sm:grid-cols-[8.5rem_minmax(0,1fr)]">
        <ul className="hidden space-y-0.5 border-r border-edge p-2 sm:block">
          {TREE.map(([file, added], i) => (
            <li
              key={file}
              className={cn(
                'flex items-center gap-1.5 rounded px-1.5 py-1 font-mono text-[10.5px] transition-colors duration-300',
                i === 1 ? 'bg-brand/10 text-fg' : i < filesDone ? 'text-fg-muted' : 'text-fg-faint',
              )}
            >
              <FileCode2 className="h-3 w-3 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{file}</span>
              <AnimatePresence>
                {i < filesDone ? (
                  <motion.span
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-success"
                  >
                    {added}
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </li>
          ))}
        </ul>
        <pre className="min-w-0 overflow-hidden px-3 py-2.5 font-mono text-[11px] leading-[1.75]">
          {CODE.map((line, li) => {
            const lineLen = line.reduce((m, [, t]) => m + t.length, 0);
            const start = left;
            left -= lineLen;
            const cursorHere = !done && start > 0 && start <= lineLen;
            return (
              <div key={li} className="flex">
                <span className="w-5 shrink-0 select-none text-fg-faint">{li + 1}</span>
                <span className="min-w-0 whitespace-pre">
                  {(() => {
                    let budget = Math.max(0, start);
                    return line.map(([cls, text], ti) => {
                      const shown = text.slice(0, budget);
                      budget -= shown.length;
                      return shown ? (
                        <span key={ti} className={TONE[cls]}>
                          {shown}
                        </span>
                      ) : null;
                    });
                  })()}
                  {cursorHere ? (
                    <span className="ml-px inline-block h-[1.1em] w-[2px] translate-y-[2px] bg-brand motion-safe:animate-pulse" />
                  ) : null}
                </span>
              </div>
            );
          })}
        </pre>
      </div>
      <div
        aria-hidden
        className="flex items-center gap-2 border-t border-edge bg-surface-sunken px-3 py-1.5 font-mono text-[10.5px] text-fg-subtle"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-success" /> sandbox
        <span className="ml-auto">
          {done ? 'tsc · 0 errors' : `${Math.round((typed / CODE_LEN) * 100)}%`}
        </span>
      </div>
    </Card>
  );
}

// ─── 4 · Test: the grid goes red, then the repair turns it green ────────────────────────────────

const TEST_TIMELINE = [350, 1700, 1700, 2900] as const;
const SUITES = ['unit', 'api', 'e2e'] as const;
const PER_ROW = 8;
const FAILING = new Set([PER_ROW + 2, PER_ROW + 5]);

function TestArtifact(): JSX.Element {
  const phase = useTimeline(TEST_TIMELINE); // 0 queued · 1 run · 2 repair · 3 green
  const total = SUITES.length * PER_ROW;
  const passing = phase === 0 ? 0 : phase === 3 ? total : total - FAILING.size;
  const status =
    phase <= 1
      ? { key: 'run', text: `Running ${total} tests`, tone: 'text-brand-text' }
      : phase === 2
        ? { key: 'fix', text: 'Repair agent patching 2 API tests', tone: 'text-warning' }
        : { key: 'ok', text: 'All green after 1 repair round', tone: 'text-success' };

  return (
    <Card className="w-full p-4">
      <div aria-hidden className="flex items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] text-fg-subtle">test run #4</p>
          <p className="mt-1 text-[2rem] font-medium leading-none tracking-[-0.03em] tabular-nums text-fg">
            <motion.span
              key={passing}
              initial={{ opacity: 0.4, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {passing}
            </motion.span>
            <span className="text-fg-faint"> / {total}</span>
          </p>
        </div>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors duration-300',
            phase === 3
              ? 'bg-success/15 text-success'
              : phase === 2
                ? 'bg-warning/15 text-warning'
                : 'bg-fg/10 text-fg-muted',
          )}
        >
          {phase === 3 ? 'passing' : phase === 2 ? 'repairing' : 'running'}
        </span>
      </div>

      <div aria-hidden className="mt-4 space-y-1.5">
        {SUITES.map((suite, r) => (
          <div key={suite} className="flex items-center gap-2">
            <span className="w-7 shrink-0 font-mono text-[10px] text-fg-subtle">{suite}</span>
            <div className="grid flex-1 grid-cols-8 gap-1.5">
              {Array.from({ length: PER_ROW }, (_, c) => {
                const i = r * PER_ROW + c;
                const fails = FAILING.has(i);
                const state =
                  phase === 0
                    ? 'idle'
                    : fails
                      ? phase === 1
                        ? 'fail'
                        : phase === 2
                          ? 'fix'
                          : 'fixed'
                      : 'pass';
                return (
                  <motion.span
                    key={i}
                    animate={
                      phase === 0 ? { scale: 0.55, opacity: 0.25 } : { scale: 1, opacity: 1 }
                    }
                    transition={{
                      duration: 0.35,
                      ease: ENTER_EASE,
                      delay: phase === 1 ? (r + c) * 0.05 : 0,
                    }}
                    className={cn(
                      'relative flex h-6 items-center justify-center rounded-md transition-colors duration-300',
                      state === 'idle' && 'bg-fg/10',
                      state === 'pass' && 'bg-success/70',
                      state === 'fail' && 'bg-danger',
                      state === 'fix' && 'bg-warning',
                      state === 'fixed' &&
                        'bg-success ring-2 ring-success/40 ring-offset-1 ring-offset-surface',
                    )}
                  >
                    {state === 'fix' ? (
                      <motion.span
                        initial={{ rotate: -30, scale: 0 }}
                        animate={{ rotate: [0, -25, 0], scale: 1 }}
                        transition={{ rotate: { repeat: Infinity, duration: 0.6 }, scale: SPRING }}
                      >
                        <Wrench className="h-3 w-3 text-fg-inverted" strokeWidth={2.5} />
                      </motion.span>
                    ) : state === 'fail' ? (
                      <span className="font-mono text-[10px] font-bold text-white">×</span>
                    ) : null}
                  </motion.span>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div aria-hidden className="mt-4 flex h-5 items-center overflow-hidden text-xs">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={status.key}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
            transition={{ duration: 0.3, ease: ENTER_EASE }}
            className={cn('flex items-center gap-1.5 whitespace-nowrap', status.tone)}
          >
            {phase === 3 ? (
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
            ) : phase === 2 ? (
              <Wrench className="h-3.5 w-3.5" />
            ) : (
              <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" />
            )}
            {status.text}
          </motion.span>
        </AnimatePresence>
        <span className="ml-auto hidden font-mono text-[10px] text-fg-faint sm:inline">
          vitest · playwright
        </span>
      </div>
    </Card>
  );
}

// ─── 5 · Deploy: the stack comes up, then traffic flows in ──────────────────────────────────────

const DEPLOY_TIMELINE = [400, 1000, 1000, 1000, 3800] as const;
/** Left to right is the path of a request; they come up right to left, data first. */
const NODES = [
  { id: 'users', role: 'Users', host: 'anywhere', icon: null, ink: false, upAt: 4 },
  { id: 'vercel', role: 'Frontend', host: 'Vercel', icon: 'vercel', ink: true, upAt: 4 },
  { id: 'render', role: 'API', host: 'Render', icon: 'render', ink: true, upAt: 3 },
  { id: 'mongodb', role: 'Data', host: 'Atlas', icon: 'mongodb', ink: false, upAt: 2 },
] as const;
const DEPLOY_LOG = [
  'reading the plan',
  'atlas · cluster ready',
  'render · api healthy',
  'vercel · frontend built',
  'live at todo-app.example',
];

function DeployArtifact(): JSX.Element {
  const step = useTimeline(DEPLOY_TIMELINE);
  const flowing = step >= 4;
  return (
    <div aria-hidden className="space-y-5">
      <div className="flex justify-center">
        <motion.span
          animate={{ scale: flowing ? 1 : 0.94, opacity: flowing ? 1 : 0.55 }}
          transition={SPRING}
          className={cn(
            'flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[12px] transition-colors duration-300',
            flowing
              ? 'border-success/40 bg-success/10 text-fg'
              : 'border-edge bg-surface text-fg-subtle',
          )}
        >
          <span className="relative flex h-2 w-2">
            {flowing ? (
              <span className="absolute inline-flex h-full w-full rounded-full bg-success/60 motion-safe:animate-ping" />
            ) : null}
            <span
              className={cn(
                'relative inline-flex h-2 w-2 rounded-full',
                flowing ? 'bg-success' : 'bg-fg-faint',
              )}
            />
          </span>
          {flowing ? 'https://todo-app.example' : 'provisioning…'}
        </motion.span>
      </div>

      <div className="flex items-start">
        {NODES.map((node, i) => {
          const up = step >= node.upAt;
          const coming = !up && step === node.upAt - 1 && node.id !== 'users';
          return (
            <div key={node.id} className="contents">
              <div className="flex w-[4.25rem] shrink-0 flex-col items-center gap-1.5 text-center sm:w-[5rem]">
                <motion.span
                  animate={{ scale: up ? 1 : 0.9 }}
                  transition={SPRING}
                  className={cn(
                    'relative flex h-12 w-12 items-center justify-center rounded-2xl border bg-surface transition-[border-color,box-shadow] duration-300 sm:h-14 sm:w-14',
                    up
                      ? 'border-success/50 shadow-[0_0_0_4px_rgb(var(--ff-success)/0.12)]'
                      : 'border-edge',
                  )}
                >
                  {coming ? (
                    <span className="absolute -inset-px rounded-2xl border-2 border-transparent border-t-brand motion-safe:animate-spin" />
                  ) : null}
                  {node.icon ? (
                    <ToolIcon name={node.icon} label={node.host} size={20} ink={node.ink} />
                  ) : (
                    <Globe
                      className={cn('h-5 w-5', up ? 'text-success' : 'text-fg-subtle')}
                      strokeWidth={1.75}
                    />
                  )}
                </motion.span>
                <span className="text-[11px] font-medium text-fg">{node.role}</span>
                <span
                  className={cn(
                    'text-[10px]',
                    up ? 'text-success' : coming ? 'text-brand-text' : 'text-fg-faint',
                  )}
                >
                  {up
                    ? node.id === 'users'
                      ? 'visiting'
                      : 'live'
                    : coming
                      ? 'deploying'
                      : node.host}
                </span>
              </div>
              {i < NODES.length - 1 ? (
                <div className="relative mt-6 h-[2px] min-w-[0.75rem] flex-1 overflow-hidden rounded-full bg-edge-strong sm:mt-7">
                  <motion.span
                    className="absolute inset-0 origin-left bg-success/60"
                    animate={{ scaleX: step >= NODES[i + 1].upAt && step >= node.upAt ? 1 : 0 }}
                    transition={{ duration: 0.45, ease: ENTER_EASE }}
                  />
                  {flowing
                    ? [0, 1].map((k) => (
                        <motion.span
                          key={k}
                          className="absolute top-0 h-full w-5 rounded-full bg-gradient-to-r from-transparent via-white to-transparent"
                          initial={{ left: '-30%' }}
                          animate={{ left: '120%' }}
                          transition={{
                            duration: 1.1,
                            repeat: Infinity,
                            ease: 'linear',
                            delay: i * 0.25 + k * 0.55,
                          }}
                        />
                      ))
                    : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="flex h-6 items-center justify-center overflow-hidden font-mono text-[11px]">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={step}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
            transition={{ duration: 0.28, ease: ENTER_EASE }}
            className={flowing ? 'text-success' : 'text-fg-muted'}
          >
            {DEPLOY_LOG[step]}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── 6 · Validate: a robot cursor walks the live app ────────────────────────────────────────────

/** 0 arrive · 1 to input · 2 type · 3 add · 4 reload · 5 filter · 6 hold. */
const VALIDATE_TIMELINE = [500, 650, 1100, 850, 1100, 950, 2800] as const;
const NEW_TODO = 'Buy oat milk';
const VCHECKS = [
  { label: 'Create a todo', at: 3 },
  { label: 'Survives a reload', at: 4 },
  { label: 'Filter hides done', at: 5 },
];
type Target = 'input' | 'add' | 'reload' | 'active';
const AIM: Record<number, Target | null> = {
  0: null,
  1: 'input',
  2: 'input',
  3: 'add',
  4: 'reload',
  5: 'active',
  6: 'active',
};

function ValidateArtifact(): JSX.Element {
  const step = useTimeline(VALIDATE_TIMELINE);
  const live = motionOK();
  const root = useRef<HTMLDivElement | null>(null);
  const refs = useRef<Partial<Record<Target, HTMLElement | null>>>({});
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [typed, setTyped] = useState(live ? '' : NEW_TODO);

  // Aim the cursor at the middle of whatever this step clicks.
  useLayoutEffect(() => {
    const box = root.current;
    const aim = AIM[step];
    if (!box) return;
    if (!aim) {
      setCursor({ x: box.clientWidth * 0.78, y: box.clientHeight * 0.88 });
      return;
    }
    const el = refs.current[aim];
    if (!el) return;
    const a = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    setCursor({ x: a.left - b.left + a.width * 0.55, y: a.top - b.top + a.height * 0.6 });
  }, [step]);

  // Type the new todo during step 2; clear it once it has been added.
  useEffect(() => {
    if (!live) return;
    if (step < 2) {
      setTyped('');
      return;
    }
    if (step !== 2) return;
    let n = 0;
    const t = window.setInterval(() => {
      n += 1;
      setTyped(NEW_TODO.slice(0, n));
      if (n >= NEW_TODO.length) window.clearInterval(t);
    }, 70);
    return () => window.clearInterval(t);
  }, [step, live]);

  const added = step >= 3;
  const filtered = step >= 5;
  const clicking = step === 3 || step === 4 || step === 5;
  const items = [
    { t: 'Plan the week', done: true },
    { t: 'Call the bank', done: false },
    ...(added ? [{ t: NEW_TODO, done: false }] : []),
  ].filter((i) => !(filtered && i.done));

  return (
    <div aria-hidden className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_9.5rem]">
      <Card className="w-full overflow-hidden">
        <div ref={root} className="relative">
          <div className="flex items-center gap-2 border-b border-edge px-3 py-2">
            <span
              ref={(el) => {
                refs.current.reload = el;
              }}
              className="flex"
            >
              <RotateCw
                className={cn(
                  'h-3.5 w-3.5 text-fg-subtle transition-transform duration-700',
                  step >= 4 && 'rotate-[360deg]',
                )}
              />
            </span>
            <span className="flex-1 truncate rounded-md bg-surface-sunken px-2 py-0.5 font-mono text-[11px] text-fg-muted">
              todo-app.example
            </span>
            <ToolIcon name="playwright" label="Playwright" size={14} />
          </div>

          <motion.div
            key={step >= 4 ? 'reloaded' : 'first'}
            initial={step === 4 ? { opacity: 0.2 } : false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45 }}
            className="space-y-2 bg-white p-3 text-[11px] text-zinc-800"
          >
            <div className="flex gap-1.5">
              <span
                ref={(el) => {
                  refs.current.input = el;
                }}
                className={cn(
                  'flex h-7 flex-1 items-center rounded-md border px-2 transition-colors',
                  step === 2 ? 'border-zinc-500' : 'border-zinc-200',
                )}
              >
                {step === 2 ? (
                  <>
                    {typed}
                    <span className="ml-px inline-block h-3 w-px bg-zinc-800 motion-safe:animate-pulse" />
                  </>
                ) : (
                  <span className="text-zinc-400">What needs doing?</span>
                )}
              </span>
              <span
                ref={(el) => {
                  refs.current.add = el;
                }}
                className="flex h-7 items-center rounded-md bg-zinc-900 px-2.5 text-[10.5px] font-medium text-white"
              >
                Add
              </span>
            </div>
            <ul className="min-h-[5.6rem] space-y-1">
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.li
                    key={item.t}
                    layout
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 12, transition: { duration: 0.2 } }}
                    transition={{ duration: 0.3, ease: ENTER_EASE }}
                    className={cn(
                      'flex items-center gap-1.5 rounded-md border px-2 py-1.5',
                      item.t === NEW_TODO ? 'border-emerald-300 bg-emerald-50' : 'border-zinc-200',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-3 w-3 items-center justify-center rounded-sm border',
                        item.done ? 'border-zinc-800 bg-zinc-800' : 'border-zinc-300',
                      )}
                    >
                      {item.done ? <Check className="h-2 w-2 text-white" strokeWidth={4} /> : null}
                    </span>
                    <span className={item.done ? 'text-zinc-400 line-through' : ''}>{item.t}</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <div className="flex gap-1">
              {(['All', 'Active', 'Done'] as const).map((t) => (
                <span
                  key={t}
                  ref={(el) => {
                    if (t === 'Active') refs.current.active = el;
                  }}
                  className={cn(
                    'rounded px-2 py-0.5 text-[10px] transition-colors',
                    (filtered ? t === 'Active' : t === 'All')
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-500',
                  )}
                >
                  {t}
                </span>
              ))}
            </div>
          </motion.div>

          {live ? (
            <motion.div
              className="pointer-events-none absolute left-0 top-0 z-10"
              initial={false}
              animate={{ x: cursor.x, y: cursor.y }}
              transition={{ type: 'spring', stiffness: 170, damping: 22 }}
            >
              <AnimatePresence>
                {clicking ? (
                  <motion.span
                    key={step}
                    className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-brand/50"
                    initial={{ scale: 0, opacity: 0.9 }}
                    animate={{ scale: 1.8, opacity: 0 }}
                    transition={{ duration: 0.55, delay: 0.35 }}
                  />
                ) : null}
              </AnimatePresence>
              <MousePointer2 className="h-4 w-4 fill-brand text-zinc-900" strokeWidth={1.5} />
              <span className="ml-3 rounded bg-brand px-1 py-px font-mono text-[8px] font-medium text-fg-inverted">
                bot
              </span>
            </motion.div>
          ) : null}
        </div>
      </Card>

      <ul className="space-y-2">
        {VCHECKS.map((c) => {
          const ok = step >= c.at;
          const running = step === c.at - 1 || (c.at === 3 && step === 2);
          return (
            <li
              key={c.label}
              className={cn(
                'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[12px] transition-colors duration-300',
                ok
                  ? 'border-success/30 bg-success/[0.07] text-fg'
                  : 'border-edge bg-surface text-fg-subtle',
              )}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                {ok ? (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={SPRING}>
                    <Check className="h-4 w-4 text-success" strokeWidth={2.5} />
                  </motion.span>
                ) : running ? (
                  <Loader2 className="h-3.5 w-3.5 text-brand-text motion-safe:animate-spin" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-fg-faint" />
                )}
              </span>
              {c.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const ARTIFACTS: Record<Stage, () => JSX.Element> = {
  requirements: RequirementsArtifact,
  design: DesignArtifact,
  build: BuildArtifact,
  test: TestArtifact,
  deploy: DeployArtifact,
  validate: ValidateArtifact,
};

/** The picture for one stage. */
export function StageArtifact({ stage }: { stage: Stage }): JSX.Element {
  const Body = ARTIFACTS[stage];
  return <Body />;
}
