import { AnimatePresence, motion, useInView } from 'framer-motion';
import { Check, Loader2, Lock, MousePointer2, Pause, Play, RotateCw } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { cn } from '../../lib/cn';
import { motionOK } from '../../lib/gsap';
import { ENTER_EASE, Section, SectionHeading, ToolIcon } from './primitives';

/**
 * Sandbox in, live URL out, told as one run: the sandbox installs, tests and builds; the build
 * leaves as a packet along the wire; the three hosts come up one by one; a second packet carries
 * the address to a browser, where the page renders and Playwright clicks through the approved
 * flows until every check is green. It loops while on screen; each station's caption jumps to it.
 * On a phone the run shows one station at a time (see `PhoneRun`).
 */

type Station = 0 | 1 | 2;
const BEATS: Array<{ ms: number; station: Station }> = [
  { ms: 600, station: 0 }, // 0  install
  { ms: 600, station: 0 }, // 1  installed, test
  { ms: 700, station: 0 }, // 2  passed, build
  { ms: 700, station: 0 }, // 3  built
  { ms: 950, station: 1 }, // 4  packet → hosts
  { ms: 650, station: 1 }, // 5  web deploying
  { ms: 650, station: 1 }, // 6  web live, api deploying
  { ms: 650, station: 1 }, // 7  api live, db deploying
  { ms: 700, station: 1 }, // 8  all live, wired
  { ms: 950, station: 2 }, // 9  packet → browser
  { ms: 1000, station: 2 }, // 10 address types
  { ms: 800, station: 2 }, // 11 page renders
  { ms: 700, station: 2 }, // 12 check 1
  { ms: 700, station: 2 }, // 13 check 2
  { ms: 700, station: 2 }, // 14 check 3
  { ms: 3000, station: 2 }, // 15 live, hold
];
const LAST = BEATS.length - 1;
const FIRST_BEAT: Record<Station, number> = { 0: 0, 1: 4, 2: 9 };

const STATIONS = [
  {
    title: 'A sandbox per project',
    body: 'Each project gets an isolated Docker container with Node, pnpm, Playwright and a test database.',
  },
  {
    title: 'Deploy to hosting you own',
    body: 'An analysed plan sends the frontend to Vercel, the API to Render and the data to MongoDB Atlas, then wires them together.',
  },
  {
    title: 'Checked on the live URL',
    body: 'Playwright runs the flows you approved against the deployed address. A failure reopens the loop.',
  },
];

const WIDE = '(min-width: 1024px)';
function useWide(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(WIDE);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}

export function ShipSection(): JSX.Element {
  const [beat, setBeat] = useState(() => (motionOK() ? 0 : LAST));
  const [paused, setPaused] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(stageRef, { amount: 0.35 });
  const wide = useWide();
  const station = BEATS[beat].station;

  useEffect(() => {
    if (paused || !inView || !motionOK()) return;
    const t = window.setTimeout(() => setBeat((b) => (b >= LAST ? 0 : b + 1)), BEATS[beat].ms);
    return () => window.clearTimeout(t);
  }, [beat, paused, inView]);

  return (
    <Section id="ship" labelledBy="ship-h">
      <SectionHeading
        id="ship-h"
        lead="Generated code never runs on your machine or inside BuildSmith itself. It runs in its own container, ships to hosting you own, and is checked where your users will meet it."
      >
        Sandbox in, live URL out
      </SectionHeading>

      <div
        ref={stageRef}
        data-reveal="card"
        className="relative mt-12 overflow-hidden rounded-3xl border border-edge bg-surface-sunken p-4 sm:p-6 lg:p-8"
      >
        <div className="relative mb-5 flex items-center gap-3 font-mono text-[11px] text-fg-subtle">
          <span className="flex items-center gap-2">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                beat === LAST ? 'bg-success' : 'bg-brand motion-safe:animate-pulse',
              )}
            />
            {beat === LAST
              ? 'todo-app is live'
              : `shipping todo-app · ${['build', 'deploy', 'verify'][station]}`}
          </span>
          {motionOK() ? (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play the run' : 'Pause the run'}
              className="relative ml-auto flex items-center gap-1.5 rounded-md border border-edge bg-surface px-2 py-1 text-fg-muted transition-colors after:absolute after:-inset-3 after:content-[''] hover:text-fg"
            >
              {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              {paused ? 'play' : 'pause'}
            </button>
          ) : null}
        </div>

        {wide ? (
          <div className="relative grid grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)_3rem_minmax(0,1fr)] items-start">
            <StationCol i={0} station={station} onPick={() => setBeat(FIRST_BEAT[0])}>
              <Sandbox beat={beat} />
            </StationCol>
            <Wire sending={beat === 4} done={beat > 4} />
            <StationCol i={1} station={station} onPick={() => setBeat(FIRST_BEAT[1])}>
              <Hosts beat={beat} />
            </StationCol>
            <Wire sending={beat === 9} done={beat > 9} />
            <StationCol i={2} station={station} onPick={() => setBeat(FIRST_BEAT[2])}>
              <Browser beat={beat} />
            </StationCol>
          </div>
        ) : (
          <PhoneRun beat={beat} station={station} onPick={(i) => setBeat(FIRST_BEAT[i])} />
        )}
      </div>
    </Section>
  );
}

// ─── Phone run ──────────────────────────────────────────────────────────────────────────────────

/**
 * On a phone the three stations would stack into a very long column, so the run shows one at a
 * time: a three-part track on top fills as the run moves, and each station slides in from the right
 * as the previous one hands over. Tapping a part of the track jumps to that station.
 */
function PhoneRun({
  beat,
  station,
  onPick,
}: {
  beat: number;
  station: Station;
  onPick: (i: Station) => void;
}): JSX.Element {
  const views = [
    <Sandbox key={0} beat={beat} />,
    <Hosts key={1} beat={beat} />,
    <Browser key={2} beat={beat} />,
  ];
  return (
    <div>
      <ol className="mb-4 grid grid-cols-3 gap-2">
        {STATIONS.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              onClick={() => onPick(i as Station)}
              aria-current={i === station ? 'step' : undefined}
              aria-label={`Step ${i + 1}: ${s.title}`}
              className="-my-3 block w-full py-3"
            >
              <span className="relative block h-1 overflow-hidden rounded-full bg-fg/10">
                <motion.span
                  className="absolute inset-0 origin-left rounded-full bg-brand"
                  initial={false}
                  animate={{ scaleX: i < station ? 1 : i === station ? 0.5 : 0 }}
                  transition={{ duration: 0.6, ease: ENTER_EASE }}
                />
              </span>
            </button>
          </li>
        ))}
      </ol>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={station}
          initial={motionOK() ? { opacity: 0, x: 24 } : false}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16, transition: { duration: 0.2, ease: 'easeIn' } }}
          transition={{ duration: 0.45, ease: ENTER_EASE }}
        >
          <div className="relative h-60 overflow-hidden rounded-2xl border border-fg/30 bg-surface">
            {views[station]}
          </div>
          <p className="mt-4 font-mono text-[11px] text-brand-text">0{station + 1}</p>
          <p className="mt-1 text-lg font-medium tracking-[-0.015em] text-fg">
            {STATIONS[station].title}
          </p>
          <p className="mt-1 min-h-[4.8em] text-[14.5px] leading-[1.6] text-fg-muted">
            {STATIONS[station].body}
          </p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ─── Layout pieces ──────────────────────────────────────────────────────────────────────────────

function StationCol({
  i,
  station,
  onPick,
  children,
}: {
  i: Station;
  station: Station;
  onPick: () => void;
  children: React.ReactNode;
}): JSX.Element {
  const active = i === station;
  const s = STATIONS[i];
  return (
    <div className="min-w-0">
      <motion.div
        animate={{ scale: active ? 1 : 0.985 }}
        transition={{ duration: 0.5, ease: ENTER_EASE }}
        className={cn(
          'relative h-60 overflow-hidden rounded-2xl border bg-surface transition-[border-color,box-shadow] duration-500',
          active ? 'border-fg/30' : 'border-edge-strong',
        )}
      >
        {children}
      </motion.div>
      <button type="button" onClick={onPick} className="group mt-4 block w-full text-left">
        <span className="flex items-center gap-2 font-mono text-[11px]">
          <span className={cn('transition-colors', active ? 'text-brand-text' : 'text-fg-faint')}>
            0{i + 1}
          </span>
          <span className="relative h-px flex-1 overflow-hidden bg-fg/10">
            <motion.span
              className="absolute inset-0 origin-left bg-brand"
              initial={false}
              animate={{ scaleX: i < station ? 1 : active ? 0.5 : 0 }}
              transition={{ duration: 0.6, ease: ENTER_EASE }}
            />
          </span>
        </span>
        <span
          className={cn(
            'mt-2 block text-lg font-medium tracking-[-0.015em] transition-colors',
            active ? 'text-fg' : 'text-fg-muted group-hover:text-fg',
          )}
        >
          {s.title}
        </span>
        <span className="mt-1 block text-[14.5px] leading-[1.6] text-fg-muted">{s.body}</span>
      </button>
    </div>
  );
}

/** The wire between two stations; a packet with a short tail runs along it while sending. */
function Wire({ sending, done }: { sending: boolean; done: boolean }): JSX.Element {
  return (
    <div aria-hidden className="relative h-60">
      <span className="absolute inset-x-0 top-1/2 h-px bg-fg/10">
        <motion.span
          className="absolute inset-0 origin-left bg-brand"
          initial={false}
          animate={{ scaleX: done ? 1 : 0 }}
          transition={{ duration: done ? 0.3 : 0.2 }}
        />
      </span>
      {sending && motionOK() ? (
        <motion.span
          className="absolute top-1/2 flex -translate-y-1/2 items-center justify-center"
          initial={{ left: '-10%' }}
          animate={{ left: '90%' }}
          transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
        >
          <span className="absolute right-1 h-0.5 w-10 rounded-full bg-gradient-to-r from-transparent to-brand/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-brand" />
        </motion.span>
      ) : null}
    </div>
  );
}

// ─── 01 Sandbox ─────────────────────────────────────────────────────────────────────────────────

const TERMINAL: Array<{ text: string; kind: 'cmd' | 'out' | 'ok' }> = [
  { text: 'pnpm install', kind: 'cmd' },
  { text: '+412 packages · 6.1s', kind: 'out' },
  { text: 'pnpm test', kind: 'cmd' },
  { text: '✓ 22 passed · 0 failed', kind: 'ok' },
  { text: 'pnpm build', kind: 'cmd' },
  { text: 'dist/ ready · 182 kB', kind: 'ok' },
];
const LINES_AT = [1, 3, 5, 6];

function Sandbox({ beat }: { beat: number }): JSX.Element {
  const shown = LINES_AT[Math.min(beat, 3)];
  const working = beat < 3;
  return (
    <div aria-hidden className="flex h-full flex-col font-mono text-[12px]">
      <div className="flex items-center gap-2 border-b border-edge px-3.5 py-2.5">
        <ToolIcon name="docker" label="Docker" size={16} />
        <span className="text-fg-muted">sandbox · todo-app</span>
        <span className="ml-auto flex items-center gap-1.5 text-[10.5px] text-success">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          isolated
        </span>
      </div>
      <div className="flex-1 space-y-1.5 overflow-hidden p-3.5">
        <AnimatePresence initial={false}>
          {TERMINAL.slice(0, shown).map((l) => (
            <motion.p
              key={l.text}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: ENTER_EASE }}
              className={cn(
                'truncate',
                l.kind === 'cmd' ? 'text-fg' : l.kind === 'ok' ? 'text-success' : 'text-fg-subtle',
              )}
            >
              {l.kind === 'cmd' ? <span className="text-brand-text">$ </span> : null}
              {l.text}
            </motion.p>
          ))}
        </AnimatePresence>
        {working ? (
          <span className="inline-block h-3.5 w-1.5 translate-y-0.5 bg-fg/70 motion-safe:animate-pulse" />
        ) : null}
      </div>
      {/* The build, boxed and ready to leave. */}
      <div className="flex items-center gap-2 border-t border-edge px-3.5 py-2 text-[11px]">
        <span className="text-fg-subtle">artifact</span>
        <motion.span
          animate={beat === 3 ? { scale: [1, 1.12, 1] } : { scale: 1 }}
          transition={{ duration: 0.5 }}
          className={cn(
            'ml-auto rounded-md border px-2 py-0.5 transition-colors duration-300',
            beat >= 3 ? 'border-brand/40 bg-brand/10 text-brand-text' : 'border-edge text-fg-faint',
          )}
        >
          {beat >= 4 ? 'sent →' : beat >= 3 ? 'build ready' : 'building…'}
        </motion.span>
      </div>
    </div>
  );
}

// ─── 02 Hosts ───────────────────────────────────────────────────────────────────────────────────

const HOSTS: Array<{ icon: string; name: string; role: string; ink: boolean }> = [
  { icon: 'vercel', name: 'Vercel', role: 'web', ink: true },
  { icon: 'render', name: 'Render', role: 'api', ink: true },
  { icon: 'mongodb', name: 'MongoDB Atlas', role: 'data', ink: false },
];

function Hosts({ beat }: { beat: number }): JSX.Element {
  // Host i deploys at beat 5 + i and is live from beat 6 + i.
  const state = (i: number): 'queued' | 'deploying' | 'live' =>
    beat >= 6 + i ? 'live' : beat === 5 + i ? 'deploying' : 'queued';
  const wired = beat >= 8;
  return (
    <div aria-hidden className="relative flex h-full flex-col justify-center gap-2 p-3.5">
      {/* The spine that wires the three together once all are up. */}
      <span className="absolute bottom-[22%] left-[2.15rem] top-[22%] w-px bg-fg/10">
        <motion.span
          className="absolute inset-0 origin-top bg-success/70"
          initial={false}
          animate={{ scaleY: wired ? 1 : 0 }}
          transition={{ duration: 0.5, ease: ENTER_EASE }}
        />
      </span>
      {HOSTS.map((h, i) => {
        const s = state(i);
        return (
          <motion.div
            key={h.icon}
            animate={s === 'live' && beat === 6 + i ? { y: [0, -3, 0] } : { y: 0 }}
            transition={{ duration: 0.35 }}
            className={cn(
              'relative flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors duration-300',
              s === 'deploying'
                ? 'border-brand/40 bg-brand/[0.06]'
                : s === 'live'
                  ? 'border-success/30 bg-surface'
                  : 'border-edge bg-surface-sunken',
            )}
          >
            <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-edge bg-surface-sunken">
              <ToolIcon name={h.icon} label={h.name} size={18} ink={h.ink} />
              {s === 'live' && beat === 6 + i && motionOK() ? (
                <motion.span
                  className="absolute inset-0 rounded-lg border border-success"
                  initial={{ scale: 1, opacity: 0.9 }}
                  animate={{ scale: 1.7, opacity: 0 }}
                  transition={{ duration: 0.7 }}
                />
              ) : null}
            </span>
            <span className="min-w-0 truncate text-sm text-fg">{h.name}</span>
            <span className="hidden font-mono text-[11px] text-fg-subtle xl:inline">{h.role}</span>
            <span
              className={cn(
                'ml-auto flex shrink-0 items-center gap-1.5 text-xs',
                s === 'live'
                  ? 'text-success'
                  : s === 'deploying'
                    ? 'text-brand-text'
                    : 'text-fg-faint',
              )}
            >
              {s === 'deploying' ? (
                <Loader2 className="h-3 w-3 motion-safe:animate-spin" />
              ) : (
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    s === 'live' ? 'bg-success' : 'bg-fg-faint',
                  )}
                />
              )}
              {s}
            </span>
          </motion.div>
        );
      })}
      <AnimatePresence>
        {wired ? (
          <motion.span
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-0.5 text-center font-mono text-[10.5px] text-fg-subtle"
          >
            env wired · CORS set · health ok
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

// ─── 03 Browser ─────────────────────────────────────────────────────────────────────────────────

const URL_TEXT = 'todo-app.example';
const CHECKS = ['URL responds', 'Create a todo', 'Survives reload'];
/** Where the Playwright cursor sits for each check, as % of the page area. */
const CURSOR = [
  { left: '78%', top: '18%' },
  { left: '30%', top: '58%' },
  { left: '88%', top: '-14%' },
];

function Browser({ beat }: { beat: number }): JSX.Element {
  const typing = beat === 10;
  const url = beat >= 11 ? URL_TEXT : beat === 10 ? URL_TEXT : '';
  const rendered = beat >= 11;
  const passed = Math.max(0, Math.min(3, beat - 11));
  const checking = beat >= 12 && beat <= 14 ? beat - 12 : -1;
  const added = beat >= 13;
  const live = beat === LAST;

  return (
    <div aria-hidden className="flex h-full flex-col text-[12px]">
      <div className="flex items-center gap-2 border-b border-edge px-3 py-2">
        <span className="flex gap-1">
          <span className="h-2 w-2 rounded-full bg-fg/15" />
          <span className="h-2 w-2 rounded-full bg-fg/15" />
          <span className="h-2 w-2 rounded-full bg-fg/15" />
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md bg-surface-sunken px-2 py-1 font-mono text-[11px]">
          <Lock className={cn('h-3 w-3 shrink-0', url ? 'text-success' : 'text-fg-faint')} />
          <span className="truncate text-fg-muted">
            {typing && motionOK() ? (
              <motion.span
                className="inline-block"
                initial={{ clipPath: 'inset(0 100% 0 0)' }}
                animate={{ clipPath: 'inset(0 0% 0 0)' }}
                transition={{ duration: 0.8, ease: 'linear' }}
              >
                {URL_TEXT}
              </motion.span>
            ) : (
              url || <span className="text-fg-faint">waiting for deploy…</span>
            )}
          </span>
        </span>
        <motion.span
          animate={beat === 14 ? { rotate: 360 } : { rotate: 0 }}
          transition={{ duration: 0.6, ease: ENTER_EASE }}
          className="flex text-fg-subtle"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </motion.span>
      </div>

      <div className="relative flex-1 overflow-visible px-3.5 py-3">
        {rendered ? (
          <motion.div
            key="page"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: beat === 14 ? [1, 0.3, 1] : 1, y: 0 }}
            transition={{ duration: beat === 14 ? 0.6 : 0.4, ease: ENTER_EASE }}
          >
            <p className="text-[13px] font-medium text-fg">My todos</p>
            <div className="mt-2 flex gap-1.5">
              <span className="flex-1 truncate rounded-md border border-edge bg-surface-sunken px-2 py-1 text-fg-subtle">
                {added ? 'Add a todo' : 'Buy oat milk'}
              </span>
              <span className="rounded-md bg-brand px-2 py-1 text-[11px] font-medium text-fg-inverted">
                Add
              </span>
            </div>
            <ul className="mt-2 space-y-1">
              <AnimatePresence initial={false}>
                {added ? (
                  <motion.li
                    key="new"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="flex items-center gap-2 text-fg"
                  >
                    <span className="h-3 w-3 rounded border border-edge-strong" />
                    Buy oat milk
                  </motion.li>
                ) : null}
              </AnimatePresence>
              <li className="flex items-center gap-2 text-fg-subtle">
                <span className="flex h-3 w-3 items-center justify-center rounded bg-success/20 text-success">
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
                <span className="line-through">Book the venue</span>
              </li>
            </ul>
          </motion.div>
        ) : (
          <div className="space-y-2">
            {[60, 90, 75].map((w) => (
              <span
                key={w}
                className="block h-3 animate-pulse rounded bg-fg/[0.06]"
                style={{ width: `${w}%` }}
              />
            ))}
          </div>
        )}

        {checking >= 0 && motionOK() ? (
          <motion.span
            className="pointer-events-none absolute z-10 text-fg drop-shadow-[0_2px_4px_rgb(0_0_0/0.6)]"
            initial={false}
            animate={{ left: CURSOR[checking].left, top: CURSOR[checking].top }}
            transition={{ duration: 0.45, ease: ENTER_EASE }}
          >
            <MousePointer2 className="h-4 w-4 fill-fg" />
            <motion.span
              key={checking}
              className="absolute -left-1.5 -top-1.5 h-7 w-7 rounded-full border border-brand"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [0.3, 1.2], opacity: [0, 1, 0] }}
              transition={{ duration: 0.5, delay: 0.4 }}
            />
          </motion.span>
        ) : null}
      </div>

      <div className="flex items-center gap-2 border-t border-edge px-3 py-2">
        <ToolIcon name="playwright" label="Playwright" size={14} />
        <span className="flex gap-1">
          {CHECKS.map((c, i) => (
            <span
              key={c}
              title={c}
              className={cn(
                'flex h-4 w-4 items-center justify-center rounded-full transition-colors duration-300',
                i < passed
                  ? 'bg-success/20 text-success'
                  : i === checking
                    ? 'bg-brand/15 text-brand-text'
                    : 'bg-fg/[0.06] text-fg-faint',
              )}
            >
              {i < passed ? (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', bounce: 0.55, duration: 0.4 }}
                  className="flex"
                >
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </motion.span>
              ) : i === checking ? (
                <Loader2 className="h-2.5 w-2.5 motion-safe:animate-spin" />
              ) : null}
            </span>
          ))}
        </span>
        <span className="min-w-0 truncate font-mono text-[10.5px] text-fg-subtle">
          {checking >= 0 ? CHECKS[checking] : passed === 3 ? 'all flows pass' : 'checks queued'}
        </span>
        <AnimatePresence>
          {live ? (
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', bounce: 0.5, duration: 0.5 }}
              className="ml-auto flex shrink-0 items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10.5px] font-medium text-success"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
              Live
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
