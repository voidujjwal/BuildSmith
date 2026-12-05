import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, CircleDot, Pause, Play, Wrench } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { cn } from '../../lib/cn';
import { useAuthStore } from '../../lib/stores/authStore';
import { STAGE_ICONS, STAGE_LABELS, STAGE_ORDER } from '../workspace/stageMeta';
import { CtaLink, ENTER_EASE, TextLink, WRAP } from './primitives';
import { scrollToId } from './scroll';

const HEADLINE = 'The AI app builder that ships tested code';

/**
 * Hero (dealt: collage). Words on the left five columns; on the right six, a lit frame holding the
 * BuildSmith workspace itself — cut by the frame's right and bottom edges — with one small result
 * card over its lower-left corner. The entrance runs once: the headline rises word by word out of
 * masks, then the lead and actions, while the window settles from 98%.
 */
export function HeroSection(): JSX.Element {
  const token = useAuthStore((s) => s.token);
  const reduced = useReducedMotion() ?? false;
  const words = HEADLINE.split(' ');
  const lastWordAt = 0.03 * (words.length - 1);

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
        <div className="flex flex-col lg:col-span-5">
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
              <span className="absolute inline-flex h-full w-full rounded-full bg-success/60 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
            </span>
            Six stages, from screenshot to live URL
          </motion.p>

          <h1
            id="hero-h"
            aria-label={HEADLINE}
            className="text-[2.5rem] font-medium leading-[1.02] tracking-[-0.042em] text-fg [text-wrap:balance] sm:text-[3.25rem] lg:text-[clamp(3rem,4.4vw,4rem)]"
          >
            {words.map((word, i) => (
              <span
                key={i}
                aria-hidden
                className="inline-block overflow-hidden pb-[0.08em] align-top"
              >
                <motion.span
                  className="inline-block"
                  {...(reduced
                    ? {}
                    : {
                        initial: { y: '110%' },
                        animate: { y: 0 },
                        transition: { duration: 0.7, ease: ENTER_EASE, delay: i * 0.03 },
                      })}
                >
                  {word}
                  {i < words.length - 1 ? ' ' : ''}
                </motion.span>
              </span>
            ))}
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
            <TextLink
              href="#stages"
              onClick={(e) => {
                e.preventDefault();
                scrollToId('stages', reduced);
              }}
              className="justify-center sm:justify-start"
            >
              See the six stages
            </TextLink>
          </motion.div>

          <motion.p {...fadeUp(2)} className="mt-6 text-sm leading-relaxed text-fg-subtle">
            Every repair loop stops at a cap: iterations, budget, no progress or a regression.
          </motion.p>
        </div>

        <motion.div
          {...(reduced
            ? {}
            : {
                initial: { opacity: 0, scale: 0.98 },
                animate: { opacity: 1, scale: 1 },
                transition: { duration: 0.9, ease: ENTER_EASE, delay: 0.15 },
              })}
          className="relative h-[22rem] sm:h-[30rem] lg:col-span-6 lg:col-start-7 lg:h-full"
        >
          <LitFrame />
        </motion.div>
      </div>
    </section>
  );
}

/** The lit ground: a warm pool of brand light from the top left over a fine dot field. */
function LitFrame(): JSX.Element {
  return (
    <div className="relative h-full overflow-hidden rounded-[20px] border border-edge bg-surface-sunken">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 90% at 0% 0%, rgb(var(--ff-brand) / 0.28), transparent 55%), radial-gradient(80% 70% at 100% 100%, rgb(var(--ff-accent) / 0.14), transparent 60%)',
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage: 'radial-gradient(rgb(var(--ff-fg) / 0.12) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
          maskImage: 'linear-gradient(135deg, black, transparent 75%)',
          WebkitMaskImage: 'linear-gradient(135deg, black, transparent 75%)',
        }}
      />
      {/* The window runs past the frame's right and bottom edges; the frame cuts it there. */}
      <div className="absolute bottom-[-2.5rem] left-4 right-[-1.75rem] top-4 sm:left-10 sm:top-10 lg:left-16 lg:top-16">
        <WorkspaceWindow />
      </div>
      <div className="absolute bottom-6 left-6 hidden w-[300px] sm:block lg:bottom-8 lg:left-8">
        <RepairLoopCard />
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

const DIFF: Array<{ n: number; kind: ' ' | '-' | '+'; code: string }> = [
  { n: 41, kind: ' ', code: "router.patch('/:id', async (req, res) => {" },
  { n: 42, kind: '-', code: '  const todo = await Todo.findById(id);' },
  { n: 42, kind: '+', code: '  const todo = await Todo.findOne({ _id: id });' },
  { n: 43, kind: '+', code: '  if (!todo) return res.sendStatus(404);' },
  { n: 44, kind: ' ', code: '  todo.done = Boolean(req.body.done);' },
  { n: 45, kind: ' ', code: '  await todo.save();' },
];

/** The product's own main window, drawn in HTML: stage rail, a repair diff and its test list. */
function WorkspaceWindow(): JSX.Element {
  return (
    <div
      aria-hidden
      className="flex h-full flex-col overflow-hidden rounded-xl border border-edge-strong bg-surface shadow-[0_30px_80px_-20px_rgb(0_0_0/0.55)]"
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
          <span className="hidden rounded-full border border-edge px-2 py-0.5 text-xs text-fg-muted md:inline">
            patch 2 of 5
          </span>
        </span>
      </div>

      <div className="flex min-h-0 flex-1">
        <ul className="hidden w-40 shrink-0 space-y-0.5 border-r border-edge p-2 md:block">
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
          <div className="flex items-center gap-4 border-b border-edge pb-2 text-[13px]">
            <span className="text-fg-subtle">Results</span>
            <span className="relative font-medium text-fg">
              Repair
              <span className="absolute -bottom-[9px] left-0 right-0 h-0.5 rounded-full bg-brand" />
            </span>
            <span className="text-fg-subtle">Logs</span>
          </div>

          <div className="mt-4 overflow-hidden rounded-lg border border-edge bg-surface-sunken">
            <div className="flex items-center justify-between border-b border-edge px-3 py-2">
              <span className="font-mono text-xs text-fg-muted">backend/src/routes/todos.ts</span>
              <span className="font-mono text-xs">
                <span className="text-success">+2</span> <span className="text-danger">−1</span>
              </span>
            </div>
            <div className="py-1.5 font-mono text-[12px] leading-[1.7]">
              {DIFF.map((line, i) => (
                <div
                  key={i}
                  className={cn(
                    'flex gap-3 whitespace-pre px-3',
                    line.kind === '+' && 'bg-success/10 text-fg',
                    line.kind === '-' &&
                      'bg-danger/10 text-fg-muted line-through decoration-danger/50',
                    line.kind === ' ' && 'text-fg-subtle',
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
                    {line.kind}
                  </span>
                  <span className="truncate">{line.code}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 border-t border-edge px-3 py-2">
              <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-fg-muted">
                <Check className="h-3.5 w-3.5 text-success" strokeWidth={2.5} />
                No regressions
              </span>
              <span className="ml-auto rounded-md border border-edge px-2.5 py-1 text-xs text-fg-muted">
                Reject
              </span>
              <span className="whitespace-nowrap rounded-md bg-brand px-2.5 py-1 text-xs font-medium text-fg-inverted">
                Accept patch
              </span>
            </div>
          </div>

          <ul className="mt-4 space-y-1.5">
            {[
              ['todos.spec.ts', '12 passed', 'text-success'],
              ['filter.e2e.ts', 'repaired', 'text-warning'],
              ['auth.spec.ts', '6 passed', 'text-success'],
            ].map(([file, state, tone]) => (
              <li
                key={file}
                className="flex items-center gap-2.5 rounded-md border border-edge px-3 py-2 text-xs"
              >
                <CircleDot className={cn('h-3.5 w-3.5', tone)} strokeWidth={2} />
                <span className="font-mono text-fg-muted">{file}</span>
                <span className={cn('ml-auto', tone)}>{state}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

const LOOP_STEPS = [
  { label: 'Run tests', detail: '3 failing' },
  { label: 'Apply patch', detail: 'todos.ts' },
  { label: 'Re-run suite', detail: '0 failing' },
] as const;

/**
 * The one result card. It shows the finished run first, holds, then replays its three steps 0.7s
 * apart and holds again (~3.9s a cycle). Pointer entry restarts it; the disc pauses it. Under
 * reduced motion it stays on the finished frame.
 */
function RepairLoopCard(): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  const [shown, setShown] = useState<number>(LOOP_STEPS.length);
  const [paused, setPaused] = useState(false);
  const timers = useRef<number[]>([]);

  const clear = (): void => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const run = useCallback((): void => {
    clear();
    setShown(LOOP_STEPS.length);
    const at = (ms: number, fn: () => void): void => {
      timers.current.push(window.setTimeout(fn, ms));
    };
    at(1800, () => setShown(0));
    LOOP_STEPS.forEach((_, i) => at(2100 + i * 700, () => setShown(i + 1)));
    at(2100 + LOOP_STEPS.length * 700 + 1200, run);
  }, []);

  useEffect(() => {
    if (reduced || paused) {
      clear();
      setShown(LOOP_STEPS.length);
      return clear;
    }
    run();
    return clear;
  }, [reduced, paused, run]);

  const converged = shown === LOOP_STEPS.length;

  return (
    <div
      onPointerEnter={() => {
        if (!reduced && !paused) run();
      }}
      className="relative rounded-xl border border-edge-strong bg-surface-overlay p-4 shadow-[0_20px_50px_-12px_rgb(0_0_0/0.5)]"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/15 text-brand-text">
          <Wrench className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
        </span>
        <span className="text-sm font-medium text-fg">Repair loop</span>
        <span
          className={cn(
            'ml-auto rounded-full px-2 py-0.5 text-xs transition-colors duration-300',
            converged ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning',
          )}
        >
          {converged ? 'converged' : 'running'}
        </span>
      </div>
      <ol className="mt-3 space-y-1.5" aria-label="Example repair run">
        {LOOP_STEPS.map((step, i) => (
          <li key={step.label} className="flex h-7 items-center gap-2.5 text-[13px]">
            <AnimatePresence initial={false} mode="wait">
              {i < shown ? (
                <motion.span
                  key="done"
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16, ease: ENTER_EASE }}
                  className="flex h-4 w-4 items-center justify-center rounded-full bg-success text-fg-inverted"
                >
                  <Check className="h-2.5 w-2.5" strokeWidth={3.5} aria-hidden />
                </motion.span>
              ) : (
                <motion.span
                  key="todo"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-4 w-4 rounded-full border border-edge-strong"
                />
              )}
            </AnimatePresence>
            <span className={cn('transition-colors', i < shown ? 'text-fg' : 'text-fg-subtle')}>
              {step.label}
            </span>
            <span className="ml-auto font-mono text-xs text-fg-subtle">
              {i < shown ? step.detail : '…'}
            </span>
          </li>
        ))}
      </ol>
      {!reduced ? (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play the repair loop' : 'Pause the repair loop'}
          className="absolute -bottom-3 -right-3 flex h-7 w-7 items-center justify-center rounded-full border border-edge-strong bg-surface text-fg-muted transition-colors hover:text-fg"
        >
          {paused ? (
            <Play className="h-3 w-3" aria-hidden />
          ) : (
            <Pause className="h-3 w-3" aria-hidden />
          )}
        </button>
      ) : null}
    </div>
  );
}
