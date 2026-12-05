import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CircleDollarSign,
  FolderKanban,
  Globe,
  ListChecks,
  Plus,
  RotateCcw,
  Wrench,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, PointerEvent as ReactPointerEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { Badge, Button, Modal } from '../../components/ui';
import { cn } from '../../lib/cn';
import {
  STAGE_ICONS,
  STAGE_LABELS,
  STAGE_ORDER,
  STATUS_LABELS,
  STATUS_TONES,
} from '../workspace/stageMeta';
import type { DemoProject } from './demoData';
import { useDemoStore } from './demoStore';
import { CountUp, PipelineBar } from './parts';
import { ago, money, useNow } from './util';

const IDEAS = ['Recipe finder', 'Booking portal', 'Habit journal', 'Invoice tracker'];

const grid: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } };
const cardV: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
};

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Working late';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DemoDashboard(): JSX.Element {
  const projects = useDemoStore((s) => s.projects);
  const create = useDemoStore((s) => s.create);
  const reset = useDemoStore((s) => s.reset);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  // A name typed into the composer waits here while the demo explains what it can and cannot do.
  const [pending, setPending] = useState<string | null>(null);
  const reduced = useReducedMotion() ?? false;
  const now = useNow();

  // The sidebar's "New project" lands here with ?new and puts the cursor in the composer.
  useEffect(() => {
    if (params.has('new')) {
      inputRef.current?.focus();
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const live = projects.filter((p) => p.statuses.validate === 'complete').length;
  const needsYou = projects.filter(
    (p) =>
      STAGE_ORDER.some((s) => p.statuses[s] === 'awaiting_user') || p.sim.test?.phase === 'repair',
  ).length;
  const stagesDone = projects.reduce(
    (n, p) => n + STAGE_ORDER.filter((s) => p.statuses[s] === 'complete').length,
    0,
  );
  const spend = projects.reduce((n, p) => n + p.spend, 0);

  function open(id: string): void {
    navigate(`/demo/${id}`);
  }

  function submit(event: FormEvent): void {
    event.preventDefault();
    if (!name.trim()) return;
    setPending(name.trim());
  }

  function runSample(): void {
    if (!pending) return;
    const id = create(pending);
    setPending(null);
    setName('');
    open(id);
  }

  const activity = projects
    .flatMap((p) => p.messages.filter((m) => m.role === 'agent').map((m) => ({ ...m, project: p })))
    .sort((a, b) => b.at - a.at)
    .slice(0, 7);

  return (
    <div className="mx-auto max-w-[1400px] space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-fg-subtle">Demo workspace</p>
          <h1 className="mt-1 text-[1.75rem] font-medium tracking-[-0.03em] text-fg sm:text-[2rem]">
            {greeting()}. Pick a run to look inside.
          </h1>
          <p className="mt-1 text-sm text-fg-muted">
            {projects.length} projects · {live} live · {needsYou} waiting for you
          </p>
        </div>
        <Button variant="ghost" onClick={reset} title="Put every sample project back to the start">
          <RotateCcw aria-hidden className="h-3.5 w-3.5" />
          Reset demo
        </Button>
      </header>

      <motion.div
        variants={grid}
        initial={reduced ? false : 'hidden'}
        animate="visible"
        data-tour="stats"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <Stat icon={FolderKanban} label="Projects" value={projects.length} />
        <Stat icon={Globe} label="Live and verified" value={live} tone="text-success" />
        <Stat
          icon={ListChecks}
          label="Stages complete"
          value={stagesDone}
          suffix={` / ${projects.length * 6}`}
        />
        <Stat icon={CircleDollarSign} label="Model spend" value={spend} format={money} />
      </motion.div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <form
            data-tour="composer"
            onSubmit={submit}
            className="rounded-2xl border border-edge bg-surface p-2 shadow-[0_18px_50px_-34px_rgb(0_0_0/0.6)] transition-[border-color,box-shadow] focus-within:border-brand/50 focus-within:shadow-[0_0_0_4px_rgb(var(--ff-brand)/0.12)]"
          >
            <div className="flex items-center gap-2">
              <label htmlFor="demo-new-project" className="sr-only">
                Name a new app
              </label>
              <input
                id="demo-new-project"
                ref={inputRef}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name your next app, then press Enter"
                className="h-11 min-w-0 flex-1 bg-transparent px-3 text-[15px] text-fg outline-none placeholder:text-fg-faint"
              />
              <Button type="submit" size="lg" disabled={!name.trim()} data-testid="demo-create">
                Create project
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5 px-2 pb-1 pt-2">
              {IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setName(idea)}
                  className="rounded-full border border-edge px-2.5 py-1 text-xs text-fg-muted transition-colors hover:border-brand/40 hover:text-fg"
                >
                  {idea}
                </button>
              ))}
            </div>
          </form>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-medium text-fg">Projects</h2>
              <span className="text-xs text-fg-subtle">Runs keep going while you look around</span>
            </div>
            <motion.ul
              variants={grid}
              initial={reduced ? false : 'hidden'}
              animate="visible"
              data-tour="cards"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <AnimatePresence initial={false}>
                {projects.map((p) => (
                  <motion.li key={p.id} layout variants={cardV}>
                    <ProjectCard project={p} now={now} onOpen={() => open(p.id)} />
                  </motion.li>
                ))}
              </AnimatePresence>
              <motion.li variants={cardV}>
                <button
                  type="button"
                  onClick={() => inputRef.current?.focus()}
                  className="group flex h-full min-h-[11rem] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-edge-strong text-sm text-fg-muted transition-colors hover:border-brand/50 hover:text-fg"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-edge bg-surface transition-transform duration-200 group-hover:rotate-90">
                    <Plus aria-hidden className="h-4 w-4" />
                  </span>
                  New project
                </button>
              </motion.li>
            </motion.ul>
          </div>
        </div>

        <aside className="space-y-4">
          <section data-tour="activity" className="rounded-2xl border border-edge bg-surface">
            <header className="flex items-center gap-2 border-b border-edge px-4 py-3">
              <Activity aria-hidden className="h-4 w-4 text-fg-subtle" />
              <h2 className="text-sm font-medium text-fg">Activity</h2>
              <span className="ml-auto flex items-center gap-1.5 text-xs text-success">
                <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                live
              </span>
            </header>
            <ul className="divide-y divide-edge" aria-live="polite">
              <AnimatePresence initial={false}>
                {activity.map((m) => {
                  const Icon = m.stage ? STAGE_ICONS[m.stage] : Activity;
                  return (
                    <motion.li
                      key={m.id}
                      layout
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <button
                        type="button"
                        onClick={() => open(m.project.id)}
                        className="flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-raised"
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-edge bg-surface-sunken text-fg-subtle">
                          <Icon aria-hidden className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2 text-xs">
                            <span className="font-medium text-fg">{m.project.name}</span>
                            <span className="text-fg-faint">{ago(m.at, now)}</span>
                          </span>
                          <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-fg-muted">
                            {m.text}
                          </span>
                        </span>
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </section>

          <section data-tour="try" className="rounded-2xl border border-edge bg-surface p-4">
            <h2 className="text-sm font-medium text-fg">Things to try</h2>
            <ul className="mt-3 space-y-2">
              {(
                [
                  [
                    Wrench,
                    'Accept the repair patch',
                    'Recipe finder is mid-test with two failures.',
                    'recipe-finder',
                  ],
                  [
                    Zap,
                    'Turn on Autopilot',
                    'Watch Habit journal run all six stages.',
                    'habit-journal',
                  ],
                  [Globe, 'Preview a live app', 'Todo app is deployed and verified.', 'todo-app'],
                ] as const
              ).map(([Icon, title, body, id]) => (
                <li key={title}>
                  <button
                    type="button"
                    onClick={() => open(id)}
                    disabled={!projects.some((p) => p.id === id)}
                    className="group flex w-full items-start gap-3 rounded-xl border border-edge p-3 text-left transition-[border-color,transform] hover:border-brand/40 disabled:opacity-50 [@media(hover:hover)]:hover:-translate-y-px"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand-text">
                      <Icon aria-hidden className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-fg">{title}</span>
                      <span className="block text-xs text-fg-muted">{body}</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="mt-1 h-4 w-4 text-fg-faint transition-transform group-hover:translate-x-0.5 group-hover:text-fg"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        title="This is only a demo"
        description="The demo runs sample projects. It can't build your own app."
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={runSample} className="whitespace-nowrap">
              Try it as a sample run
            </Button>
            <Link
              to="/register"
              className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-brand px-3.5 text-sm font-medium text-fg-inverted transition-colors hover:bg-brand-hover"
            >
              Create a free account
              <ArrowRight aria-hidden className="h-3.5 w-3.5" />
            </Link>
          </div>
        }
      >
        <div className="space-y-3 text-sm leading-relaxed text-fg-muted">
          <p>
            <span className="font-medium text-fg">“{pending}”</span> won't really be built here.
            Nothing in the demo is saved, and a new name only gets a simulated run with placeholder
            requirements.
          </p>
          <p>
            To build it for real, from your own screenshots or spec, with tests that run and hosting
            you own, create a free account. It takes under a minute.
          </p>
        </div>
      </Modal>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  suffix,
  format,
  tone,
}: {
  icon: typeof Globe;
  label: string;
  value: number;
  suffix?: string;
  format?: (n: number) => string;
  tone?: string;
}): JSX.Element {
  return (
    <motion.div variants={cardV} className="rounded-2xl border border-edge bg-surface p-4">
      <div className="flex items-center gap-2 text-xs text-fg-subtle">
        <Icon aria-hidden className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className={cn('mt-2 text-2xl font-medium tracking-[-0.02em] text-fg', tone)}>
        <CountUp value={value} format={format} />
        {suffix ? <span className="text-base text-fg-subtle">{suffix}</span> : null}
      </p>
    </motion.div>
  );
}

function ProjectCard({
  project,
  now,
  onOpen,
}: {
  project: DemoProject;
  now: number;
  onOpen: () => void;
}): JSX.Element {
  const ref = useRef<HTMLButtonElement | null>(null);
  const current =
    STAGE_ORDER.find((s) => project.statuses[s] === 'in_progress') ??
    STAGE_ORDER.find((s) => project.statuses[s] === 'awaiting_user') ??
    project.active;
  const status = project.statuses[current];
  const waiting = project.sim.test?.phase === 'repair' && project.statuses.test === 'in_progress';
  const Icon = STAGE_ICONS[current];

  function onPointerMove(event: ReactPointerEvent<HTMLButtonElement>): void {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    el.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
  }

  return (
    <button
      ref={ref}
      type="button"
      onClick={onOpen}
      onPointerMove={onPointerMove}
      data-testid={`demo-project-${project.id}`}
      className="group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-edge bg-surface p-5 text-left transition-[transform,border-color,box-shadow] duration-200 hover:border-edge-strong hover:shadow-[0_24px_50px_-30px_rgb(0_0_0/0.6)] [@media(hover:hover)]:hover:-translate-y-0.5"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(240px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgb(var(--ff-brand) / 0.08), transparent 70%)',
        }}
      />
      <span className="relative flex items-start gap-3">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-medium text-fg">{project.name}</span>
          <span className="mt-0.5 block truncate text-sm text-fg-muted">{project.blurb}</span>
        </span>
        <ArrowUpRight
          aria-hidden
          className="h-4 w-4 shrink-0 -translate-x-1 translate-y-1 text-fg-faint opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:text-fg group-hover:opacity-100"
        />
      </span>

      <PipelineBar statuses={project.statuses} className="relative mt-5" />

      <span className="relative mt-3 flex items-center gap-2 text-sm">
        <Icon aria-hidden className="h-4 w-4 text-fg-subtle" strokeWidth={1.75} />
        <span className="text-fg">{STAGE_LABELS[current]}</span>
        <Badge tone={waiting ? 'warning' : STATUS_TONES[status]}>
          {waiting ? 'Patch to review' : STATUS_LABELS[status]}
        </Badge>
      </span>

      <span className="relative mt-auto flex items-center gap-3 pt-5 text-xs text-fg-subtle">
        {project.liveUrl ? (
          <span className="flex min-w-0 items-center gap-1.5 text-success">
            <Globe aria-hidden className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{project.liveUrl.replace('https://', '')}</span>
          </span>
        ) : (
          <span>Not deployed</span>
        )}
        <span className="ml-auto shrink-0">{money(project.spend)}</span>
        <span aria-hidden>·</span>
        <span className="shrink-0">{ago(project.updatedAt, now)}</span>
      </span>
    </button>
  );
}
