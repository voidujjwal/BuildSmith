import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { Check, CircleDot, Pause, Play, RotateCcw, Wrench, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

import { cn } from '../../lib/cn';
import { useAuthStore } from '../../lib/stores/authStore';
import { STAGE_ICONS, STAGE_LABELS, STAGE_ORDER } from '../workspace/stageMeta';
import { CtaLink, ENTER_EASE, TextLink, ToolIcon, WRAP } from './primitives';

const HEADLINE = 'The AI app builder that ships tested code';
/** The headline's one moving word: what the shipped code has been through. */
const SHIPS = ['tested', 'repaired', 'deployed', 'verified'];
const LEAD_WORDS = 'The AI app builder that ships'.split(' ');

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
  const lastWordAt = 0.03 * (LEAD_WORDS.length + 1);

  // The chips drift a little with the pointer, at different depths.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const mx = useSpring(px, { stiffness: 60, damping: 18 });
  const my = useSpring(py, { stiffness: 60, damping: 18 });
  function onPointerMove(event: ReactPointerEvent<HTMLElement>): void {
    if (reduced || event.pointerType !== 'mouse') return;
    px.set(event.clientX / window.innerWidth - 0.5);
    py.set(event.clientY / window.innerHeight - 0.5);
  }

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const frameY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const frameScale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  const cardY = useTransform(scrollYProgress, [0, 1], [0, -70]);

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
      ref={heroRef}
      id="top"
      aria-labelledby="hero-h"
      onPointerMove={onPointerMove}
      className="relative overflow-hidden pb-6 pt-24 lg:h-[100svh] lg:min-h-[44rem] lg:pb-16 lg:pt-[120px]"
    >
      <HeroGround />
      <div className={cn(WRAP, 'relative z-[1] grid gap-10 lg:h-full lg:grid-cols-12 lg:gap-6')}>
        <motion.div
          style={reduced ? undefined : { y: textY, opacity: textOpacity }}
          className="flex flex-col lg:col-span-5"
        >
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
            {LEAD_WORDS.map((word, i) => (
              // The space sits between the masks: inside an inline-block it would collapse.
              <Fragment key={i}>
                <span aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-top">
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
                  </motion.span>
                </span>{' '}
              </Fragment>
            ))}
            <WordRotator reduced={reduced} delay={LEAD_WORDS.length * 0.03} />{' '}
            <span aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-top">
              <motion.span
                className="inline-block"
                {...(reduced
                  ? {}
                  : {
                      initial: { y: '110%' },
                      animate: { y: 0 },
                      transition: { duration: 0.7, ease: ENTER_EASE, delay: lastWordAt },
                    })}
              >
                code
              </motion.span>
            </span>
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
              <span className="relative mr-2 inline-flex h-2 w-2 align-middle">
                <span className="absolute inline-flex h-full w-full rounded-full bg-brand/60 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
              </span>
              Try the live demo
            </TextLink>
          </motion.div>

          <motion.p {...fadeUp(2)} className="mt-6 text-sm leading-relaxed text-fg-subtle">
            No sign-up for the demo. Every repair loop stops at a cap: iterations, budget, no
            progress or a regression.
          </motion.p>
        </motion.div>

        <motion.div
          style={reduced ? undefined : { y: frameY, scale: frameScale }}
          className="relative h-[24rem] origin-top sm:h-[30rem] lg:col-span-6 lg:col-start-7 lg:h-full"
        >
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
            <LitFrame cardY={reduced ? undefined : cardY} />
          </motion.div>
          <FloatChip mx={mx} my={my} depth={-26} delay={1.1} className="-left-8 top-[14%]">
            <Check aria-hidden className="h-3.5 w-3.5 text-success" strokeWidth={2.5} />
            <span className="font-medium text-fg">18 / 18</span>
            <span className="text-fg-subtle">tests passing</span>
          </FloatChip>
          <FloatChip mx={mx} my={my} depth={34} delay={1.3} float={-2} className="-top-4 right-10">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-success/60 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
            </span>
            <ToolIcon name="vercel" label="Vercel" size={12} ink />
            <span className="font-mono text-fg">todo-app.example</span>
          </FloatChip>
          <FloatChip
            mx={mx}
            my={my}
            depth={18}
            delay={1.5}
            float={-4}
            className="-right-3 bottom-[9%]"
          >
            <span className="text-fg-subtle">budget</span>
            <span className="font-mono text-fg">$0.04 / $2.00</span>
            <span className="h-1 w-10 overflow-hidden rounded-full bg-fg/10">
              <span className="block h-full w-[8%] rounded-full bg-brand" />
            </span>
          </FloatChip>
        </motion.div>
      </div>
    </section>
  );
}

/**
 * Behind the whole hero: two pools of light drifting slowly, and a floor grid in perspective that
 * slides toward the viewer. Under reduced motion both hold still.
 */
function HeroGround(): JSX.Element {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -left-[12%] -top-[25%] h-[38rem] w-[38rem] rounded-full bg-brand/20 blur-[120px] motion-safe:animate-aurora" />
      <div className="absolute -right-[10%] top-[5%] h-[30rem] w-[30rem] rounded-full bg-accent/15 blur-[120px] [animation-delay:-9s] [animation-direction:alternate-reverse] motion-safe:animate-aurora" />
      <div className="absolute inset-x-0 bottom-0 h-[55%] [perspective:700px]">
        <div
          className="absolute -bottom-[10%] -left-1/2 -right-1/2 top-0 origin-bottom [transform:rotateX(64deg)] motion-safe:animate-grid-flow"
          style={{
            backgroundImage:
              'linear-gradient(rgb(var(--ff-fg) / 0.07) 1px, transparent 1px), linear-gradient(90deg, rgb(var(--ff-fg) / 0.07) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage: 'linear-gradient(to top, black 5%, transparent 80%)',
            WebkitMaskImage: 'linear-gradient(to top, black 5%, transparent 80%)',
          }}
        />
      </div>
    </div>
  );
}

/**
 * The headline's moving word. It rises with the rest of the headline, an underline draws under it,
 * then every 2.4s the word rolls up to the next. The slot is as wide as the widest word, so the
 * headline never reflows. Under reduced motion it stays on "tested".
 */
function WordRotator({ reduced, delay }: { reduced: boolean; delay: number }): JSX.Element {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return;
    let interval = 0;
    const start = window.setTimeout(
      () => {
        interval = window.setInterval(() => setI((v) => (v + 1) % SHIPS.length), 2400);
      },
      delay * 1000 + 1600,
    );
    return () => {
      window.clearTimeout(start);
      window.clearInterval(interval);
    };
  }, [reduced, delay]);

  return (
    <span aria-hidden className="relative inline-grid overflow-hidden pb-[0.14em] align-top">
      {SHIPS.map((w) => (
        <span key={w} className="invisible col-start-1 row-start-1">
          {w}
        </span>
      ))}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={SHIPS[i]}
          className="col-start-1 row-start-1 bg-gradient-to-r from-brand via-[#ffc49b] to-brand bg-clip-text text-transparent"
          initial={reduced ? false : { y: i === 0 && !reduced ? '110%' : '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.6, ease: ENTER_EASE, delay: i === 0 ? delay : 0 }}
        >
          {SHIPS[i]}
        </motion.span>
      </AnimatePresence>
      <motion.span
        className="pointer-events-none absolute bottom-[0.02em] left-0 h-[0.07em] w-[88%] origin-left rounded-full bg-gradient-to-r from-brand to-brand/20"
        initial={reduced ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.8, ease: ENTER_EASE, delay: delay + 0.7 }}
      />
    </span>
  );
}

/** A small status chip floating over the frame's edge, drifting with the pointer at its depth. */
function FloatChip({
  mx,
  my,
  depth,
  delay,
  float = 0,
  className,
  children,
}: {
  mx: MotionValue<number>;
  my: MotionValue<number>;
  depth: number;
  delay: number;
  float?: number;
  className?: string;
  children: ReactNode;
}): JSX.Element {
  const x = useTransform(mx, (v) => v * depth);
  const y = useTransform(my, (v) => v * depth);
  return (
    <motion.div
      aria-hidden
      style={{ x, y }}
      className={cn('pointer-events-none absolute z-[2] hidden lg:block', className)}
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', bounce: 0.4, duration: 0.7, delay }}
      >
        <div
          className="flex items-center gap-2 whitespace-nowrap rounded-xl border border-edge-strong bg-surface/85 px-3 py-2 text-xs shadow-[0_18px_40px_-18px_rgb(0_0_0/0.7)] backdrop-blur-md motion-safe:animate-float"
          style={{ animationDelay: `${float}s` }}
        >
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}

/**
 * The lit ground: a warm pool of brand light from the top left over a fine dot field, and a second,
 * smaller pool that follows the pointer across the frame.
 */
function LitFrame({ cardY }: { cardY?: MotionValue<number> }): JSX.Element {
  const ref = useRef<HTMLDivElement | null>(null);
  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>): void {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    el.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
  }
  return (
    <div
      ref={ref}
      onPointerMove={onPointerMove}
      className="group/frame relative h-full overflow-hidden rounded-[20px] border border-edge bg-surface-sunken"
    >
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
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/frame:opacity-100"
        style={{
          background:
            'radial-gradient(320px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgb(var(--ff-brand) / 0.2), transparent 70%)',
        }}
      />
      {/* The window runs past the frame's right and bottom edges; the frame cuts it there. */}
      <div className="absolute bottom-[-2.5rem] left-4 right-[-1.75rem] top-4 sm:left-10 sm:top-10 lg:left-16 lg:top-16">
        <WorkspaceWindow />
      </div>
      <motion.div
        style={cardY ? { y: cardY } : undefined}
        className="absolute bottom-6 left-6 hidden w-[300px] sm:block lg:bottom-8 lg:left-8"
      >
        <RepairLoopCard />
      </motion.div>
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
          <span
            className={cn(
              'hidden rounded-full border px-2 py-0.5 text-xs transition-colors duration-300 md:inline',
              accepted ? 'border-success/30 text-success' : 'border-edge text-fg-muted',
            )}
          >
            {accepted ? 'converged' : patch === 'rejected' ? 'patch 3 of 5' : 'patch 2 of 5'}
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
            className="flex items-center gap-4 border-b border-edge text-[13px]"
          >
            {(['results', 'repair', 'logs'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn(
                  'relative pb-2 capitalize transition-colors duration-150',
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
                  className="ml-auto rounded-md border border-edge px-2.5 py-1 text-xs text-fg-muted transition-colors hover:border-edge-strong hover:text-fg active:scale-[0.97]"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => setPatch('accepted')}
                  className="whitespace-nowrap rounded-md bg-brand px-2.5 py-1 text-xs font-medium text-fg-inverted transition-[background-color,transform] hover:bg-brand-hover active:scale-[0.97]"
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
    ? [...LOG_LINES, ['suite', '22 passed · 0 failing · converged'] as [string, string]]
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
