import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, CircleDot, RotateCcw, X } from 'lucide-react';
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { useAuthStore } from '../../lib/stores/authStore';
import { STAGE_ICONS, STAGE_LABELS, STAGE_ORDER } from '../workspace/stageMeta';
import { CtaLink, ENTER_EASE, TextLink, WRAP } from './primitives';

const HEADLINE = 'The AI app builder that ships tested code';
const LEAD_WORDS = 'The AI app builder that ships'.split(' ');
/** What the shipped code has been through; the headline's one word that changes. */
const SHIPS = ['tested', 'deployed', 'verified'];
const GLYPHS = 'abcdefghijklmnopqrstuvwxyz';
const WORD_GAP = 0.07;

/**
 * Hero (dealt: collage). Words on the left five columns; on the right six, a lit frame holding the
 * BuildSmith workspace itself — cut by the frame's right and bottom edges — with one small result
 * card over its lower-left corner. The entrance runs once: the headline rises word by word out of
 * masks, then the lead and actions, while the window settles from 98%. Scrolling away, the layers
 * part: the words lift and fade, the frame sinks and narrows, the card rises — three depths.
 * The window is live: its tabs switch, and the patch can be accepted or rejected.
 */
export function HeroSection(): JSX.Element {
  const token = useAuthStore((s) => s.token);
  const reduced = useReducedMotion() ?? false;
  const lastWordAt = WORD_GAP * (LEAD_WORDS.length + 2);

  const fadeUp = (i: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.52, ease: ENTER_EASE, delay: lastWordAt + 0.35 + i * 0.06 },
        };

  return (
    <section
      id="top"
      aria-labelledby="hero-h"
      className="relative overflow-hidden pb-6 pt-24 lg:h-[100svh] lg:min-h-[44rem] lg:pb-16 lg:pt-[120px]"
    >
      <div className={cn(WRAP, 'relative z-[1] grid gap-10 lg:h-full lg:grid-cols-12 lg:gap-6')}>
        <div className="flex flex-col lg:col-span-5 lg:justify-center lg:pb-12">
          <motion.p
            {...(reduced
              ? {}
              : {
                  initial: { opacity: 0, y: 8 },
                  animate: { opacity: 1, y: 0 },
                  transition: { duration: 0.5, ease: ENTER_EASE },
                })}
            className="mb-5 inline-flex items-center gap-2 text-sm text-fg-muted"
          >
            <span className="relative flex h-2 w-2">
              <span className="relative inline-flex h-2 w-2 rounded-full bg-fg-subtle" />
            </span>
            Six stages, from screenshot to live URL
          </motion.p>

          <h1
            id="hero-h"
            aria-label={HEADLINE}
            className="text-[2.5rem] font-medium leading-[1.02] tracking-[-0.042em] text-fg [text-wrap:balance] sm:text-[3.25rem] lg:text-[clamp(3rem,4.4vw,4rem)]"
          >
            {LEAD_WORDS.map((word, i) => (
              // The space sits between the words: inside an inline-block it would collapse.
              <Fragment key={i}>
                <RiseWord reduced={reduced} delay={i * WORD_GAP}>
                  {word}
                </RiseWord>{' '}
              </Fragment>
            ))}
            <RiseWord reduced={reduced} delay={LEAD_WORDS.length * WORD_GAP}>
              <DecodeWord reduced={reduced} />
            </RiseWord>{' '}
            <RiseWord reduced={reduced} delay={(LEAD_WORDS.length + 1) * WORD_GAP}>
              code
            </RiseWord>
          </h1>

          <motion.p
            {...fadeUp(0)}
            className="mt-6 max-w-[32rem] text-lg leading-[1.6] text-fg-muted lg:text-xl lg:leading-[1.5]"
          >
            Drop in screenshots or a spec. BuildSmith writes the app in a sandbox, runs its tests,
            repairs what fails and deploys it to Vercel and Render. You approve every stage.
          </motion.p>

          <motion.div
            {...fadeUp(1)}
            className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6"
          >
            <CtaLink to={token ? '/dashboard' : '/register'} className="w-full sm:w-auto">
              {token ? 'Open your dashboard' : 'Start a project'}
            </CtaLink>
            <TextLink to="/demo" className="justify-center sm:justify-start">
              Try the demo, no sign‑up
            </TextLink>
          </motion.div>
        </div>

        <div className="relative h-[24rem] origin-top sm:h-[30rem] lg:col-span-6 lg:col-start-7 lg:h-full">
          <motion.div
            {...(reduced
              ? {}
              : {
                  initial: { opacity: 0, scale: 0.98 },
                  animate: { opacity: 1, scale: 1 },
                  transition: { duration: 0.9, ease: ENTER_EASE, delay: 0.15 },
                })}
            className="h-full"
          >
            <LitFrame />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/** One headline word coming into focus: it rises a little out of a blur as it fades in. */
function RiseWord({
  reduced,
  delay,
  children,
}: {
  reduced: boolean;
  delay: number;
  children: ReactNode;
}): JSX.Element {
  return (
    <motion.span
      aria-hidden
      className="inline-block align-top"
      {...(reduced
        ? {}
        : {
            initial: { y: '35%', opacity: 0, filter: 'blur(12px)' },
            animate: { y: 0, opacity: 1, filter: 'blur(0px)' },
            transition: { duration: 0.9, ease: ENTER_EASE, delay },
          })}
    >
      {children}
    </motion.span>
  );
}

/**
 * The word that changes. It decodes through each word once and comes to rest on "tested": the letters shuffle and
 * then lock in from left to right, while its slot glides to the new word's width, so the line
 * never leaves a gap. Under reduced motion it stays on "tested".
 */
function DecodeWord({ reduced }: { reduced: boolean }): JSX.Element {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(SHIPS[0]);
  const [widths, setWidths] = useState<number[]>([]);
  const measure = useRef<Array<HTMLSpanElement | null>>([]);

  useLayoutEffect(() => {
    const read = (): void => setWidths(measure.current.map((el) => el?.offsetWidth ?? 0));
    read();
    void document.fonts?.ready.then(read);
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);

  const done = useRef(false);
  useEffect(() => {
    if (index !== 0) done.current = true;
    if (reduced || (index === 0 && done.current)) return;
    const t = window.setTimeout(
      () => setIndex((i) => (i + 1) % SHIPS.length),
      index === 0 ? 3600 : 2800,
    );
    return () => window.clearTimeout(t);
  }, [index, reduced]);

  useEffect(() => {
    const target = SHIPS[index];
    if (reduced || text === target) return;
    let frame = 0;
    const id = window.setInterval(() => {
      frame += 1;
      const locked = Math.floor(frame / 2);
      setText(
        target
          .split('')
          .map((ch, i) => (i < locked ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(''),
      );
      if (locked >= target.length) {
        window.clearInterval(id);
        setText(target);
      }
    }, 45);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per new word
  }, [index, reduced]);

  return (
    <motion.span
      className="relative inline-block whitespace-nowrap text-brand-text"
      initial={false}
      animate={widths[index] ? { width: widths[index] } : undefined}
      transition={{ duration: 0.45, ease: ENTER_EASE }}
    >
      {text}
      {SHIPS.map((w, i) => (
        <span
          key={w}
          ref={(el) => {
            measure.current[i] = el;
          }}
          className="invisible absolute left-0 top-0"
        >
          {w}
        </span>
      ))}
    </motion.span>
  );
}

/** A quiet frame holding the workspace window, cut by its right and bottom edges. */
function LitFrame(): JSX.Element {
  return (
    <div className="relative h-full overflow-hidden rounded-[20px] border border-edge bg-surface-sunken">
      <div className="absolute bottom-[-2.5rem] left-4 right-[-1.75rem] top-4 sm:left-10 sm:top-10 lg:left-14 lg:top-14">
        <WorkspaceWindow />
      </div>
    </div>
  );
}

const STAGE_STATE: Record<string, 'done' | 'active' | 'idle'> = {
  requirements: 'done',
  design: 'done',
  build: 'done',
  test: 'active',
  deploy: 'idle',
  validate: 'idle',
};

type DiffKind = ' ' | '-' | '+';
const DIFF: Array<{ id: string; n: number; kind: DiffKind; code: string }> = [
  { id: 'a', n: 41, kind: ' ', code: "router.patch('/:id', async (req, res) => {" },
  { id: 'b', n: 42, kind: '-', code: '  const todo = await Todo.findById(id);' },
  { id: 'c', n: 42, kind: '+', code: '  const todo = await Todo.findOne({ _id: id });' },
  { id: 'd', n: 43, kind: '+', code: '  if (!todo) return res.sendStatus(404);' },
  { id: 'e', n: 44, kind: ' ', code: '  todo.done = Boolean(req.body.done);' },
  { id: 'f', n: 45, kind: ' ', code: '  await todo.save();' },
];

const LOG_LINES: Array<[string, string]> = [
  ['repair', 'round 2 · 1 failing test'],
  ['agent', 'reading backend/src/routes/todos.ts'],
  ['agent', 'findById rejects the string id from the e2e fixture'],
  ['patch', '+2 −1 backend/src/routes/todos.ts'],
  ['guard', 'regression check · 18 of 18 still passing'],
  ['guard', 'budget · $0.04 of $2.00 spent'],
];

type Tab = 'results' | 'repair' | 'logs';
const TABS: Tab[] = ['results', 'repair', 'logs'];
type Patch = 'pending' | 'accepted' | 'rejected';

/**
 * The product's own main window, drawn in HTML: a stage rail, then Results / Repair / Logs tabs.
 * The patch is live — accept it and the removed line folds away and the suite turns green; reject
 * it and the agent goes back for another try. "Replay" puts it back.
 */
function WorkspaceWindow(): JSX.Element {
  const [tab, setTab] = useState<Tab>('repair');
  const [patch, setPatch] = useState<Patch>('pending');
  const accepted = patch === 'accepted';

  return (
    <div
      role="group"
      aria-label="Example BuildSmith workspace repairing a failing test"
      className="flex h-full flex-col overflow-hidden rounded-xl border border-edge-strong bg-surface "
    >
      <div className="flex items-center gap-3 border-b border-edge px-4 py-2.5">
        <span className="whitespace-nowrap font-mono text-xs text-fg-subtle">todo-app</span>
        <span className="hidden h-3 w-px bg-edge sm:block" />
        <span className="hidden whitespace-nowrap font-mono text-xs text-fg-muted sm:inline">
          test · repair
        </span>
        <span className="ml-auto flex items-center gap-2 pr-12">
          <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-success/30 bg-success/10 px-2 py-0.5 text-xs text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            sandbox running
          </span>
          <span
            className={cn(
              'hidden rounded-full border px-2 py-0.5 text-xs transition-colors duration-300 md:inline',
              accepted ? 'border-success/30 text-success' : 'border-edge text-fg-muted',
            )}
          >
            {accepted ? 'all passing' : patch === 'rejected' ? 'patch 3 of 5' : 'patch 2 of 5'}
          </span>
        </span>
      </div>

      <div className="flex min-h-0 flex-1">
        <ul
          aria-hidden
          className="hidden w-40 shrink-0 space-y-0.5 border-r border-edge p-2 md:block"
        >
          {STAGE_ORDER.map((stage) => {
            const Icon = STAGE_ICONS[stage];
            const state = STAGE_STATE[stage];
            return (
              <li
                key={stage}
                className={cn(
                  'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px]',
                  state === 'active' ? 'bg-brand/10 text-fg' : 'text-fg-muted',
                )}
              >
                <Icon
                  className={cn(
                    'h-3.5 w-3.5',
                    state === 'active' && 'text-brand-text',
                    state === 'done' && 'text-success',
                  )}
                  strokeWidth={1.75}
                />
                <span className="flex-1">{STAGE_LABELS[stage]}</span>
                {state === 'done' ? (
                  <Check className="h-3 w-3 text-success" strokeWidth={2.5} />
                ) : state === 'active' ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-brand motion-safe:animate-pulse" />
                ) : null}
              </li>
            );
          })}
        </ul>

        <div className="min-w-0 flex-1 p-4 pr-12">
          <div
            role="tablist"
            aria-label="Test views"
            onKeyDown={(e) => {
              const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
              if (!step) return;
              e.preventDefault();
              const next = TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length];
              setTab(next);
              document.getElementById(`hero-tab-${next}`)?.focus();
            }}
            className="flex items-center gap-4 border-b border-edge text-[13px]"
          >
            {TABS.map((t) => (
              <button
                key={t}
                id={`hero-tab-${t}`}
                type="button"
                role="tab"
                aria-selected={tab === t}
                aria-controls="hero-tab-panel"
                tabIndex={tab === t ? 0 : -1}
                onClick={() => setTab(t)}
                className={cn(
                  "relative pb-2 capitalize transition-colors duration-150 after:absolute after:-inset-y-3 after:inset-x-[-6px] after:content-['']",
                  tab === t ? 'font-medium text-fg' : 'text-fg-subtle hover:text-fg',
                )}
              >
                {t}
                {tab === t ? (
                  <motion.span
                    layoutId="hero-window-tab"
                    className="absolute -bottom-px left-0 right-0 h-0.5 rounded-full bg-brand"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                  />
                ) : null}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              id="hero-tab-panel"
              role="tabpanel"
              aria-labelledby={`hero-tab-${tab}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: ENTER_EASE }}
            >
              {tab === 'repair' ? (
                <RepairTab patch={patch} setPatch={setPatch} />
              ) : tab === 'results' ? (
                <ResultsTab accepted={accepted} />
              ) : (
                <LogsTab accepted={accepted} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function RepairTab({
  patch,
  setPatch,
}: {
  patch: Patch;
  setPatch: (p: Patch) => void;
}): JSX.Element {
  const accepted = patch === 'accepted';
  const lines = accepted ? DIFF.filter((l) => l.kind !== '-') : DIFF;
  return (
    <>
      <div
        className={cn(
          'mt-4 overflow-hidden rounded-lg border bg-surface-sunken transition-colors duration-300',
          accepted ? 'border-success/30' : 'border-edge',
        )}
      >
        <div className="flex items-center justify-between border-b border-edge px-3 py-2">
          <span className="font-mono text-xs text-fg-muted">backend/src/routes/todos.ts</span>
          <span className="font-mono text-xs">
            <span className="text-success">+2</span> <span className="text-danger">−1</span>
          </span>
        </div>
        <div className="py-1.5 font-mono text-[12px] leading-[1.7]">
          <AnimatePresence initial={false}>
            {lines.map((line) => (
              <motion.div
                key={line.id}
                layout="position"
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: ENTER_EASE }}
                className={cn(
                  'flex gap-3 whitespace-pre px-3 transition-colors duration-500',
                  line.kind === '+' && (accepted ? 'text-fg' : 'bg-success/10 text-fg'),
                  line.kind === '-' &&
                    'bg-danger/10 text-fg-muted line-through decoration-danger/50',
                  line.kind === ' ' && 'text-fg-subtle',
                  patch === 'rejected' && line.kind !== ' ' && 'opacity-40',
                )}
              >
                <span className="w-5 shrink-0 text-right text-fg-faint">{line.n}</span>
                <span
                  className={cn(
                    'w-2 shrink-0',
                    line.kind === '+' && 'text-success',
                    line.kind === '-' && 'text-danger',
                  )}
                >
                  {accepted ? ' ' : line.kind}
                </span>
                <span className="truncate">{line.code}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <div className="flex h-11 items-center gap-2 border-t border-edge px-3">
          <AnimatePresence mode="wait" initial={false}>
            {patch === 'pending' ? (
              <motion.div
                key="pending"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex flex-1 items-center gap-2"
              >
                <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-fg-muted">
                  <Check className="h-3.5 w-3.5 text-success" strokeWidth={2.5} />
                  No regressions
                </span>
                <button
                  type="button"
                  onClick={() => setPatch('rejected')}
                  className="ml-auto rounded-md border border-edge px-2.5 py-1 text-xs text-fg-muted transition-colors relative after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-[''] hover:border-edge-strong hover:text-fg active:scale-[0.97]"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => setPatch('accepted')}
                  className="whitespace-nowrap rounded-md border border-edge-strong bg-surface-raised px-2.5 py-1 text-xs font-medium text-fg transition-[border-color,transform] relative after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-[''] hover:border-fg/40 active:scale-[0.97]"
                >
                  Accept patch
                </button>
              </motion.div>
            ) : (
              <motion.div
                key={patch}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: ENTER_EASE }}
                className="flex flex-1 items-center gap-2"
              >
                {patch === 'accepted' ? (
                  <span className="flex items-center gap-1.5 text-xs text-success">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    Patch applied · suite green
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs text-warning">
                    <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                    Discarded · the agent tries another fix
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setPatch('pending')}
                  className="ml-auto flex items-center gap-1 rounded-md px-2 py-1 text-xs text-fg-muted transition-colors hover:bg-surface-raised hover:text-fg"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden />
                  Replay
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <ul className="mt-4 space-y-1.5">
        {(
          [
            ['todos.spec.ts', '12 passed', 'text-success'],
            [
              'filter.e2e.ts',
              accepted ? '4 passed' : '1 failing',
              accepted ? 'text-success' : 'text-warning',
            ],
            ['auth.spec.ts', '6 passed', 'text-success'],
          ] as const
        ).map(([file, state, tone]) => (
          <li
            key={file}
            className="flex items-center gap-2.5 rounded-md border border-edge px-3 py-2 text-xs"
          >
            <CircleDot
              className={cn('h-3.5 w-3.5 transition-colors duration-300', tone)}
              strokeWidth={2}
            />
            <span className="font-mono text-fg-muted">{file}</span>
            <span className={cn('ml-auto transition-colors duration-300', tone)}>{state}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function ResultsTab({ accepted }: { accepted: boolean }): JSX.Element {
  const tiles: Array<[string, string, string]> = [
    [accepted ? '22' : '21', 'passed', 'text-success'],
    [accepted ? '0' : '1', 'failing', accepted ? 'text-fg-muted' : 'text-warning'],
    ['2', 'rounds', 'text-fg'],
  ];
  return (
    <div className="mt-4">
      <div className="grid grid-cols-3 gap-2">
        {tiles.map(([n, label, tone]) => (
          <div key={label} className="rounded-lg border border-edge bg-surface-sunken px-3 py-2.5">
            <p className={cn('text-2xl font-medium tabular-nums transition-colors', tone)}>{n}</p>
            <p className="text-xs text-fg-subtle">{label}</p>
          </div>
        ))}
      </div>
      <ul className="mt-3 space-y-1.5">
        {[
          ['Unit · Vitest', '18 of 18'],
          ['End-to-end · Playwright', accepted ? '4 of 4' : '3 of 4'],
          ['Traced to requirements', '6 of 6'],
        ].map(([name, score]) => (
          <li
            key={name}
            className="flex items-center gap-2.5 rounded-md border border-edge px-3 py-2 text-xs"
          >
            <span className="text-fg-muted">{name}</span>
            <span className="ml-auto font-mono text-fg">{score}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LogsTab({ accepted }: { accepted: boolean }): JSX.Element {
  const lines = accepted
    ? [...LOG_LINES, ['suite', '22 passed · 0 failing'] as [string, string]]
    : LOG_LINES;
  return (
    <div className="mt-4 space-y-1.5 rounded-lg border border-edge bg-surface-sunken p-3 font-mono text-[12px] leading-relaxed">
      {lines.map(([tag, text], i) => (
        <p key={i} className="flex gap-2">
          <span
            className={cn(
              'w-14 shrink-0',
              tag === 'guard'
                ? 'text-success'
                : tag === 'patch' || tag === 'suite'
                  ? 'text-brand-text'
                  : 'text-fg-faint',
            )}
          >
            [{tag}]
          </span>
          <span className="truncate text-fg-muted">{text}</span>
        </p>
      ))}
    </div>
  );
}
