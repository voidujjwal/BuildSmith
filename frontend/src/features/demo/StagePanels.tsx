import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CircleDashed,
  ExternalLink,
  FileCode2,
  Globe,
  Loader2,
  Lock,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

import { Badge, Button } from '../../components/ui';
import { cn } from '../../lib/cn';
import type { Stage, StageStatus } from '../../lib/types';
import { ToolIcon } from '../landing/primitives';
import {
  STAGE_ICONS,
  STAGE_LABELS,
  STAGE_ORDER,
  STATUS_LABELS,
  STATUS_TONES,
  nextStage,
  prereqUnmet,
} from '../workspace/stageMeta';
import {
  BUILD_FILES,
  DEPLOY_STATES,
  DEPLOY_TARGETS,
  LIVE_CHECKS,
  TESTS,
  type DemoProject,
  type Screen,
} from './demoData';
import { diffFor, useDemoStore } from './demoStore';
import { AppPreview, Skeleton } from './parts';
import { ACCENTS, accentBg, money } from './util';

const EASE = [0.22, 1, 0.36, 1] as const;

const BLURB: Record<Stage, string> = {
  requirements: 'What the app must do, in lines you can read, edit and approve.',
  design: 'Three screens drawn from your notes. Change the look, then approve.',
  build: 'The agent writes the app inside its own sandbox, file by file.',
  test: 'Unit, API and end-to-end suites. Failures go to the bounded repair loop.',
  deploy: 'Data to MongoDB Atlas, API to Render, frontend to Vercel.',
  validate: 'Playwright checks the flows you approved on the live URL.',
};

/** One stage of the open project: its header and actions, then its body for the current status. */
export function StagePanel({ project }: { project: DemoProject }): JSX.Element {
  const stage = project.active;
  const status = project.statuses[stage];
  const locked = status !== 'complete' ? prereqUnmet(stage, project.statuses) : null;
  const reduced = useReducedMotion() ?? false;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={stage}
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduced ? undefined : { opacity: 0, y: -6 }}
        transition={{ duration: 0.2, ease: EASE }}
        className="flex min-h-full flex-col"
      >
        <StageHeader project={project} stage={stage} status={status} locked={Boolean(locked)} />
        <div className="mt-6 flex-1">
          {locked ? (
            <LockedBody project={project} stage={stage} prereq={locked} />
          ) : status === 'empty' ? (
            <NotStartedBody project={project} stage={stage} />
          ) : status === 'skipped' ? (
            <SkippedBody project={project} stage={stage} />
          ) : (
            <StageBody project={project} stage={stage} />
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function StageBody({ project, stage }: { project: DemoProject; stage: Stage }): JSX.Element {
  switch (stage) {
    case 'requirements':
      return <RequirementsBody project={project} />;
    case 'design':
      return <DesignBody project={project} />;
    case 'build':
      return <BuildBody project={project} />;
    case 'test':
      return <TestBody project={project} />;
    case 'deploy':
      return <DeployBody project={project} />;
    case 'validate':
      return <ValidateBody project={project} />;
  }
}

// ─── Header ─────────────────────────────────────────────────────────────────────────────────────

function StageHeader({
  project,
  stage,
  status,
  locked,
}: {
  project: DemoProject;
  stage: Stage;
  status: StageStatus;
  locked: boolean;
}): JSX.Element {
  const Icon = STAGE_ICONS[stage];
  const approve = useDemoStore((s) => s.approve);
  const refine = useDemoStore((s) => s.refine);
  const start = useDemoStore((s) => s.start);
  const select = useDemoStore((s) => s.select);
  const next = nextStage(stage);
  const selected = project.requirements.filter((r) => r.on).length;

  const approveLabel =
    stage === 'requirements'
      ? `Approve ${selected} requirement${selected === 1 ? '' : 's'}`
      : stage === 'test'
        ? 'Approve and deploy'
        : next
          ? `Approve, go to ${STAGE_LABELS[next]}`
          : 'Approve';

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
            status === 'complete'
              ? 'border-success/40 bg-success/10 text-success'
              : status === 'in_progress'
                ? 'border-brand/50 bg-brand/10 text-brand-text'
                : status === 'awaiting_user' || status === 'stale'
                  ? 'border-warning/50 bg-warning/10 text-warning'
                  : 'border-edge bg-surface-sunken text-fg-subtle',
          )}
        >
          <Icon aria-hidden className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-xs text-fg-subtle">
            Stage {STAGE_ORDER.indexOf(stage) + 1} of 6
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-medium tracking-[-0.02em] text-fg">
              {STAGE_LABELS[stage]}
            </h2>
            {locked ? (
              <Badge>Locked</Badge>
            ) : (
              <Badge tone={STATUS_TONES[status]}>
                {status === 'in_progress' ? (
                  <Loader2 aria-hidden className="mr-1 h-3 w-3 motion-safe:animate-spin" />
                ) : null}
                {STATUS_LABELS[status]}
              </Badge>
            )}
          </div>
          <p className="mt-1 max-w-[34rem] text-sm text-fg-muted">{BLURB[stage]}</p>
        </div>
      </div>

      {!locked ? (
        <div className="flex flex-wrap items-center gap-2">
          {status === 'awaiting_user' ? (
            <>
              <Button variant="ghost" onClick={() => refine(project.id, stage)}>
                <RotateCcw aria-hidden className="h-3.5 w-3.5" />
                Redo
              </Button>
              <Button
                onClick={() => approve(project.id, stage)}
                disabled={stage === 'requirements' && selected === 0}
                data-testid="demo-approve"
              >
                <Check aria-hidden className="h-4 w-4" strokeWidth={2.5} />
                {approveLabel}
              </Button>
            </>
          ) : status === 'complete' || status === 'stale' ? (
            <>
              <Button variant="ghost" onClick={() => refine(project.id, stage)}>
                <RotateCcw aria-hidden className="h-3.5 w-3.5" />
                Run again
              </Button>
              {next ? (
                <Button
                  variant="secondary"
                  onClick={() =>
                    project.statuses[next] === 'empty' && !prereqUnmet(next, project.statuses)
                      ? start(project.id, next)
                      : select(project.id, next)
                  }
                >
                  {STAGE_LABELS[next]}
                  <ArrowRight aria-hidden className="h-3.5 w-3.5" />
                </Button>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// ─── Empty, skipped, locked ─────────────────────────────────────────────────────────────────────

function Centered({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="flex min-h-[22rem] flex-col items-center justify-center rounded-xl border border-dashed border-edge-strong bg-surface-sunken/50 p-8 text-center">
      {children}
    </div>
  );
}

function NotStartedBody({ project, stage }: { project: DemoProject; stage: Stage }): JSX.Element {
  const start = useDemoStore((s) => s.start);
  const skip = useDemoStore((s) => s.skip);
  const Icon = STAGE_ICONS[stage];
  return (
    <Centered>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-edge bg-surface text-fg-muted">
        <Icon aria-hidden className="h-5 w-5" strokeWidth={1.75} />
      </span>
      <p className="mt-4 text-lg font-medium text-fg">{STAGE_LABELS[stage]} has not started</p>
      <p className="mt-1 max-w-sm text-sm text-fg-muted">{BLURB[stage]}</p>
      <div className="mt-6 flex gap-2">
        <Button variant="ghost" onClick={() => skip(project.id, stage)}>
          <SkipForward aria-hidden className="h-3.5 w-3.5" />
          Skip
        </Button>
        <Button onClick={() => start(project.id, stage)} data-testid="demo-start">
          <Play aria-hidden className="h-3.5 w-3.5" />
          Start {STAGE_LABELS[stage].toLowerCase()}
        </Button>
      </div>
    </Centered>
  );
}

function SkippedBody({ project, stage }: { project: DemoProject; stage: Stage }): JSX.Element {
  const unskip = useDemoStore((s) => s.unskip);
  return (
    <Centered>
      <SkipForward aria-hidden className="h-6 w-6 text-fg-subtle" />
      <p className="mt-4 text-lg font-medium text-fg">{STAGE_LABELS[stage]} is skipped</p>
      <p className="mt-1 max-w-sm text-sm text-fg-muted">
        No stage is mandatory. Bring it back and it returns to where it was.
      </p>
      <Button className="mt-6" variant="secondary" onClick={() => unskip(project.id, stage)}>
        <RotateCcw aria-hidden className="h-3.5 w-3.5" />
        Un-skip
      </Button>
    </Centered>
  );
}

function LockedBody({
  project,
  stage,
  prereq,
}: {
  project: DemoProject;
  stage: Stage;
  prereq: Stage;
}): JSX.Element {
  const select = useDemoStore((s) => s.select);
  return (
    <Centered>
      <Lock aria-hidden className="h-6 w-6 text-fg-subtle" />
      <p className="mt-4 text-lg font-medium text-fg">
        {STAGE_LABELS[stage]} needs a finished {STAGE_LABELS[prereq].toLowerCase()}
      </p>
      <p className="mt-1 max-w-sm text-sm text-fg-muted">
        Every other stage can run in any order. Only deploy needs a build, and validate a deploy.
      </p>
      <Button className="mt-6" variant="secondary" onClick={() => select(project.id, prereq)}>
        Go to {STAGE_LABELS[prereq]}
        <ArrowRight aria-hidden className="h-3.5 w-3.5" />
      </Button>
    </Centered>
  );
}

// ─── Requirements ───────────────────────────────────────────────────────────────────────────────

function RequirementsBody({ project }: { project: DemoProject }): JSX.Element {
  const toggle = useDemoStore((s) => s.toggleRequirement);
  const add = useDemoStore((s) => s.addRequirement);
  const [draft, setDraft] = useState('');
  const status = project.statuses.requirements;
  const sim = project.sim.requirements;
  const drafting = status === 'in_progress';
  const shown = drafting ? (sim?.step ?? 0) : project.requirements.length;
  const on = project.requirements.filter((r) => r.on).length;

  function submit(event: FormEvent): void {
    event.preventDefault();
    add(project.id, draft);
    setDraft('');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="text-fg-muted">
          {drafting ? (
            <span className="flex items-center gap-2 text-brand-text">
              <Loader2 aria-hidden className="h-3.5 w-3.5 motion-safe:animate-spin" />
              Drafting from your notes · {shown} of {project.requirements.length}
            </span>
          ) : (
            `${on} of ${project.requirements.length} selected · tests are written from this list`
          )}
        </span>
        <span className="hidden font-mono text-xs text-fg-subtle sm:block">requirements.md</span>
      </div>

      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {project.requirements.map((r, i) =>
            i < shown ? (
              <motion.li
                key={r.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: EASE }}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={r.on}
                  disabled={drafting}
                  onClick={() => toggle(project.id, r.id)}
                  className={cn(
                    'group flex w-full items-center gap-3 rounded-lg border px-3.5 py-3 text-left text-sm transition-colors duration-150',
                    r.on
                      ? 'border-edge bg-surface hover:border-edge-strong'
                      : 'border-dashed border-edge bg-surface-sunken/60 hover:border-edge-strong',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-150',
                      r.on
                        ? 'border-brand bg-brand text-fg-inverted'
                        : 'border-edge-strong group-hover:border-fg-faint',
                    )}
                  >
                    <AnimatePresence initial={false}>
                      {r.on ? (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                          transition={{ type: 'spring', bounce: 0.5, duration: 0.3 }}
                          className="flex"
                        >
                          <Check aria-hidden className="h-3 w-3" strokeWidth={3} />
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </span>
                  <span className={cn('flex-1', r.on ? 'text-fg' : 'text-fg-subtle line-through')}>
                    {r.text}
                  </span>
                  <span className="font-mono text-[11px] text-fg-faint">R{i + 1}</span>
                </button>
              </motion.li>
            ) : (
              <li key={r.id}>
                <Skeleton className="h-[46px] w-full rounded-lg" />
              </li>
            ),
          )}
        </AnimatePresence>
      </ul>

      {!drafting ? (
        <form onSubmit={submit} className="flex gap-2">
          <label htmlFor="demo-new-req" className="sr-only">
            Add a requirement
          </label>
          <input
            id="demo-new-req"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add a requirement, then press Enter"
            className="h-10 min-w-0 flex-1 rounded-lg border border-edge bg-surface px-3 text-sm text-fg outline-none transition-[border-color,box-shadow] placeholder:text-fg-faint focus:border-brand focus:ring-[3px] focus:ring-brand/20"
          />
          <Button type="submit" variant="secondary" disabled={!draft.trim()}>
            <Plus aria-hidden className="h-3.5 w-3.5" />
            Add
          </Button>
        </form>
      ) : null}
    </div>
  );
}

// ─── Design ─────────────────────────────────────────────────────────────────────────────────────

const SCREENS: Array<[Screen, string]> = [
  ['home', 'Home'],
  ['detail', 'Detail'],
  ['settings', 'Settings'],
];

function DesignBody({ project }: { project: DemoProject }): JSX.Element {
  const setDesign = useDemoStore((s) => s.setDesign);
  const status = project.statuses.design;
  const sim = project.sim.design;
  const drawing = status === 'in_progress';
  const redraw = drawing && sim?.phase === 'redraw';
  const reveal = drawing && !redraw ? (sim?.step ?? 0) : 5;
  const d = project.design;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_15rem]">
      <div className="relative">
        <div
          className="absolute -inset-3 -z-[1] rounded-2xl opacity-70 blur-2xl transition-colors duration-700"
          style={{
            background:
              'radial-gradient(60% 60% at 50% 30%, rgb(var(--ff-brand) / 0.12), transparent 70%)',
          }}
          aria-hidden
        />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={d.screen}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.2, ease: EASE }}
          >
            <AppPreview project={project} design={d} reveal={reveal} className="max-w-[36rem]" />
          </motion.div>
        </AnimatePresence>
        {redraw ? (
          <div className="absolute inset-0 flex max-w-[36rem] items-center justify-center rounded-xl bg-surface/40 backdrop-blur-[1px]">
            <span className="flex items-center gap-2 rounded-full border border-edge bg-surface px-3 py-1.5 text-xs text-fg-muted shadow">
              <Loader2
                aria-hidden
                className="h-3.5 w-3.5 text-brand-text motion-safe:animate-spin"
              />
              Redrawing three screens
            </span>
          </div>
        ) : null}
      </div>

      <div className="space-y-5">
        <Field label="Screen">
          <div
            role="radiogroup"
            aria-label="Screen"
            className="grid grid-cols-3 gap-1 rounded-lg border border-edge bg-surface-sunken p-1"
          >
            {SCREENS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={d.screen === id}
                onClick={() => setDesign(project.id, { screen: id })}
                className={cn(
                  'relative rounded-md py-1.5 text-xs transition-colors',
                  d.screen === id ? 'text-fg' : 'text-fg-muted hover:text-fg',
                )}
              >
                {d.screen === id ? (
                  <motion.span
                    layoutId={`screen-pill-${project.id}`}
                    className="absolute inset-0 rounded-md bg-surface shadow-sm ring-1 ring-edge"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
                  />
                ) : null}
                <span className="relative">{label}</span>
              </button>
            ))}
          </div>
        </Field>

        <Field label="Accent">
          <div role="radiogroup" aria-label="Accent colour" className="flex gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={d.accent === a}
                aria-label={`${a} accent`}
                disabled={drawing}
                onClick={() => setDesign(project.id, { accent: a }, true)}
                className={cn(
                  'h-8 w-8 rounded-full ring-offset-2 ring-offset-surface transition-[transform,box-shadow] hover:scale-110 disabled:opacity-50',
                  accentBg(a),
                  d.accent === a ? 'ring-2 ring-fg' : '',
                )}
              />
            ))}
          </div>
        </Field>

        <Field label="Look">
          <div className="space-y-2">
            <Toggle
              label="Dark mode"
              on={d.dark}
              disabled={drawing}
              onChange={(v) => setDesign(project.id, { dark: v }, true)}
            />
            <Toggle
              label="Rounder corners"
              on={d.round}
              disabled={drawing}
              onChange={(v) => setDesign(project.id, { round: v }, true)}
            />
          </div>
        </Field>

        <div className="flex items-center gap-2 rounded-lg border border-edge bg-surface-sunken px-3 py-2.5 text-xs text-fg-muted">
          <ToolIcon name="figma" label="Figma" size={14} />
          Source: two screenshots · Schibsted 16/26
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }): JSX.Element {
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-fg-subtle">{label}</p>
      {children}
    </div>
  );
}

function Toggle({
  label,
  on,
  disabled,
  onChange,
}: {
  label: string;
  on: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}): JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between rounded-lg border border-edge bg-surface px-3 py-2 text-sm text-fg transition-colors hover:border-edge-strong disabled:opacity-50"
    >
      {label}
      <span
        className={cn(
          'relative h-5 w-9 rounded-full transition-colors duration-200',
          on ? 'bg-brand' : 'bg-fg/15',
        )}
      >
        <motion.span
          layout
          transition={{ type: 'spring', bounce: 0.3, duration: 0.3 }}
          className={cn(
            'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow',
            on ? 'right-0.5' : 'left-0.5',
          )}
        />
      </span>
    </button>
  );
}

// ─── Build ──────────────────────────────────────────────────────────────────────────────────────

const KEYWORDS =
  /(\/\/.*$|'[^']*'|`[^`]*`|\b(?:import|from|export|const|async|await|return|function|default|if|new|describe|it|expect)\b)/g;

function CodeLine({ text }: { text: string }): JSX.Element {
  const parts = text.split(KEYWORDS);
  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null;
        const tone = part.startsWith('//')
          ? 'text-fg-faint italic'
          : part.startsWith("'") || part.startsWith('`')
            ? 'text-success'
            : /^(import|from|export|const|async|await|return|function|default|if|new|describe|it|expect)$/.test(
                  part,
                )
              ? 'text-brand-text'
              : 'text-fg-muted';
        return (
          <span key={i} className={tone}>
            {part}
          </span>
        );
      })}
    </>
  );
}

function BuildBody({ project }: { project: DemoProject }): JSX.Element {
  const files = useMemo(() => BUILD_FILES(project.model), [project.model]);
  const status = project.statuses.build;
  const sim = project.sim.build;
  const writing = status === 'in_progress';
  const written = writing ? (sim?.step ?? 0) : files.length;
  const [picked, setPicked] = useState<number | null>(null);
  const current = writing ? Math.max(0, written - 1) : (picked ?? 1);
  const file = files[current];
  const lines = file.code.split('\n');

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-raised">
          <div
            className="h-full origin-left rounded-full bg-brand transition-transform duration-500 ease-out"
            style={{ transform: `scaleX(${written / files.length})` }}
          />
        </div>
        <span className="font-mono text-xs text-fg-subtle">
          {written}/{files.length} files
        </span>
      </div>

      <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-edge bg-surface-sunken md:grid-cols-[16rem_minmax(0,1fr)]">
        <ul className="max-h-[22rem] overflow-auto border-b border-edge p-2 font-mono text-[12px] md:border-b-0 md:border-r">
          {files.map((f, i) => {
            const done = i < written;
            const active = i === current;
            return (
              <li key={f.path}>
                <button
                  type="button"
                  disabled={!done || writing}
                  onClick={() => setPicked(i)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors',
                    active ? 'bg-brand/10 text-fg' : 'text-fg-muted hover:bg-surface-raised',
                    !done && 'opacity-35',
                  )}
                >
                  {writing && active ? (
                    <Loader2
                      aria-hidden
                      className="h-3.5 w-3.5 shrink-0 text-brand-text motion-safe:animate-spin"
                    />
                  ) : (
                    <FileCode2 aria-hidden className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    {f.path.split('/').slice(-2).join('/')}
                  </span>
                  <span className={done ? 'text-success' : 'text-fg-faint'}>
                    {done ? `+${f.added}` : ''}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="min-w-0">
          <div className="flex items-center justify-between border-b border-edge px-4 py-2">
            <span className="truncate font-mono text-xs text-fg-muted">{file.path}</span>
            {writing ? (
              <span className="flex items-center gap-1.5 text-xs text-brand-text">
                <Loader2 aria-hidden className="h-3 w-3 motion-safe:animate-spin" /> writing
              </span>
            ) : (
              <span className="text-xs text-fg-subtle">read-only preview</span>
            )}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.pre
              key={file.path}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="overflow-x-auto p-4 font-mono text-[12px] leading-[1.75]"
            >
              {lines.map((l, i) => (
                <div key={i} className="flex gap-4 whitespace-pre">
                  <span className="w-5 shrink-0 select-none text-right text-fg-faint">{i + 1}</span>
                  <span>
                    <CodeLine text={l} />
                    {writing && i === lines.length - 1 ? (
                      <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 bg-brand motion-safe:animate-pulse" />
                    ) : null}
                  </span>
                </div>
              ))}
            </motion.pre>
          </AnimatePresence>
        </div>
      </div>

      <div className="rounded-xl border border-edge bg-surface-sunken p-3 font-mono text-[12px] leading-relaxed">
        <div className="mb-1.5 flex items-center gap-2 text-fg-subtle">
          <ToolIcon name="docker" label="Docker" size={14} />
          sandbox · {project.name.toLowerCase().replace(/\s+/g, '-')}
        </div>
        <p className="text-fg">
          <span className="text-brand-text">$ </span>pnpm install
        </p>
        {written >= 2 ? <p className="text-fg-subtle">Packages: +412 · done in 6.1s</p> : null}
        {written >= files.length ? (
          <>
            <p className="text-fg">
              <span className="text-brand-text">$ </span>pnpm build
            </p>
            <p className="text-success">✓ built in 3.4s · 0 type errors</p>
          </>
        ) : null}
      </div>
    </div>
  );
}

// ─── Test ───────────────────────────────────────────────────────────────────────────────────────

type TestState = 'pending' | 'running' | 'pass' | 'fail' | 'repaired';

function TestBody({ project }: { project: DemoProject }): JSX.Element {
  const accept = useDemoStore((s) => s.acceptPatch);
  const reject = useDemoStore((s) => s.rejectPatch);
  const tests = useMemo(() => TESTS(project.model), [project.model]);
  const status = project.statuses.test;
  const sim = project.sim.test;
  const phase = status === 'in_progress' ? (sim?.phase ?? 'suite') : 'done';
  const round = sim?.round ?? 1;
  const failIdx = tests.map((t, i) => (t.fails ? i : -1)).filter((i) => i >= 0);

  const states: TestState[] = tests.map((t, i) => {
    if (phase === 'suite') {
      const step = sim?.step ?? 0;
      if (i < step) return t.fails ? 'fail' : 'pass';
      return i === step ? 'running' : 'pending';
    }
    if (phase === 'repair' || phase === 'thinking') return t.fails ? 'fail' : 'pass';
    if (phase === 'rerun') {
      if (!t.fails) return 'pass';
      const k = failIdx.indexOf(i);
      const step = sim?.step ?? 0;
      return k < step ? 'repaired' : k === step ? 'running' : 'fail';
    }
    return t.fails ? 'repaired' : 'pass';
  });

  const passed = states.filter((s) => s === 'pass' || s === 'repaired').length;
  const failing = states.filter((s) => s === 'fail').length;
  const repaired = states.filter((s) => s === 'repaired').length;
  const inLoop = phase === 'repair' || phase === 'thinking' || phase === 'rerun';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {(
          [
            [passed, 'passing', 'text-success'],
            [failing, 'failing', failing ? 'text-danger' : 'text-fg-muted'],
            [repaired, 'repaired', repaired ? 'text-warning' : 'text-fg-muted'],
          ] as const
        ).map(([n, label, tone]) => (
          <div key={label} className="rounded-xl border border-edge bg-surface-sunken px-4 py-3">
            <motion.p
              key={n}
              initial={{ y: -6, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className={cn('text-2xl font-medium tabular-nums', tone)}
            >
              {n}
            </motion.p>
            <p className="text-xs text-fg-subtle">{label}</p>
          </div>
        ))}
      </div>

      <div className={cn('grid grid-cols-1 gap-4', inLoop && '2xl:grid-cols-2')}>
        <ul className="divide-y divide-edge overflow-hidden rounded-xl border border-edge bg-surface">
          {tests.map((t, i) => (
            <li key={t.name} className="flex items-center gap-3 px-3.5 py-2.5 text-sm">
              <TestIcon state={states[i]} />
              <span
                className={cn(
                  'w-10 shrink-0 font-mono text-[11px] uppercase',
                  t.kind === 'e2e'
                    ? 'text-info'
                    : t.kind === 'api'
                      ? 'text-accent'
                      : 'text-fg-subtle',
                )}
              >
                {t.kind}
              </span>
              <span
                className={cn(
                  'min-w-0 flex-1 truncate',
                  states[i] === 'pending' ? 'text-fg-subtle' : 'text-fg',
                )}
              >
                {t.name}
              </span>
              <span
                className={cn(
                  'text-xs',
                  states[i] === 'fail'
                    ? 'text-danger'
                    : states[i] === 'repaired'
                      ? 'text-warning'
                      : states[i] === 'pass'
                        ? 'text-success'
                        : 'text-fg-faint',
                )}
              >
                {states[i] === 'running' ? 'running' : states[i] === 'pending' ? '' : states[i]}
              </span>
            </li>
          ))}
        </ul>

        <AnimatePresence>
          {inLoop ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="order-first overflow-hidden rounded-xl border border-warning/30 bg-surface 2xl:order-none"
            >
              <div className="flex items-center gap-2 border-b border-edge px-4 py-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-warning/15 text-warning">
                  <Wrench aria-hidden className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm font-medium text-fg">Repair round {round} of 5</span>
                <span className="ml-auto font-mono text-xs text-fg-subtle">
                  {money(0.04 * round)} of $2.00
                </span>
              </div>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 px-4 py-3 text-xs">
                {[
                  ['Regression', 'none'],
                  ['Progress', `${failIdx.length} → 0`],
                  ['Iterations', `${round} / 5`],
                  ['Budget', 'under cap'],
                ].map(([g, v]) => (
                  <li key={g} className="flex items-center gap-1.5">
                    <ShieldCheck aria-hidden className="h-3.5 w-3.5 text-success" />
                    <span className="text-fg-muted">{g}</span>
                    <span className="ml-auto text-fg">{v}</span>
                  </li>
                ))}
              </ul>
              <div className="border-y border-edge bg-surface-sunken py-1.5 font-mono text-[12px] leading-[1.7]">
                {phase === 'thinking' ? (
                  <div className="space-y-2 px-4 py-3">
                    <Skeleton className="h-3 w-4/5" />
                    <Skeleton className="h-3 w-3/5" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                ) : (
                  diffFor(project).map((l, i) => (
                    <div
                      key={`${round}-${i}`}
                      className={cn(
                        'flex gap-3 whitespace-pre px-4',
                        l.kind === '+' && 'bg-success/10 text-fg',
                        l.kind === '-' &&
                          'bg-danger/10 text-fg-muted line-through decoration-danger/50',
                        l.kind === ' ' && 'text-fg-subtle',
                      )}
                    >
                      <span className="w-5 shrink-0 text-right text-fg-faint">{l.n}</span>
                      <span
                        className={cn(
                          'w-2 shrink-0',
                          l.kind === '+' ? 'text-success' : 'text-danger',
                        )}
                      >
                        {l.kind}
                      </span>
                      <span className="truncate">{l.code}</span>
                    </div>
                  ))
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                {phase === 'repair' ? (
                  <>
                    <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-fg-muted">
                      <Check aria-hidden className="h-3.5 w-3.5 text-success" strokeWidth={2.5} />
                      Tests untouched
                    </span>
                    <div className="ml-auto flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="whitespace-nowrap"
                        onClick={() => reject(project.id)}
                      >
                        <X aria-hidden className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        className="whitespace-nowrap"
                        onClick={() => accept(project.id)}
                        data-testid="demo-accept-patch"
                      >
                        <Check aria-hidden className="h-3.5 w-3.5" strokeWidth={2.5} />
                        Accept patch
                      </Button>
                    </div>
                  </>
                ) : (
                  <span className="flex items-center gap-2 text-xs text-brand-text">
                    <Loader2 aria-hidden className="h-3.5 w-3.5 motion-safe:animate-spin" />
                    {phase === 'thinking' ? 'Looking for another fix' : 'Re-running the suite'}
                  </span>
                )}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

function TestIcon({ state }: { state: TestState }): JSX.Element {
  const common = 'h-4 w-4 shrink-0';
  if (state === 'running')
    return (
      <Loader2 aria-hidden className={cn(common, 'text-brand-text motion-safe:animate-spin')} />
    );
  if (state === 'pending')
    return <CircleDashed aria-hidden className={cn(common, 'text-fg-faint')} />;
  if (state === 'fail')
    return (
      <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="flex">
        <X aria-hidden className={cn(common, 'text-danger')} strokeWidth={2.5} />
      </motion.span>
    );
  return (
    <motion.span
      initial={{ scale: 0.5 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', bounce: 0.5, duration: 0.3 }}
      className="flex"
    >
      <Check
        aria-hidden
        className={cn(common, state === 'repaired' ? 'text-warning' : 'text-success')}
        strokeWidth={2.5}
      />
    </motion.span>
  );
}

// ─── Deploy ─────────────────────────────────────────────────────────────────────────────────────

const DEPLOY_LOG = (p: DemoProject): string[] => [
  'atlas · creating cluster in eu-west',
  'atlas · user and network rules set',
  'atlas · MONGODB_URI handed to the API',
  'render · building backend image',
  'render · health check /healthz 200',
  `render · api live at ${p.id}-api.example`,
  'vercel · building frontend',
  'vercel · VITE_API_URL wired to the API',
  `vercel · live at ${p.liveUrl ?? `${p.id}.example`}`,
];

function DeployBody({ project }: { project: DemoProject }): JSX.Element {
  const status = project.statuses.deploy;
  const sim = project.sim.deploy;
  const shipping = status === 'in_progress';
  const step = shipping ? (sim?.step ?? 0) : DEPLOY_TARGETS.length * 3;
  const [preview, setPreview] = useState(false);
  const log = DEPLOY_LOG(project).slice(0, step);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <ol className="space-y-0">
          {DEPLOY_TARGETS.map((t, i) => {
            const idx = Math.max(0, Math.min(3, step - i * 3));
            const state = DEPLOY_STATES[idx];
            const live = state === 'live';
            const busy = state === 'provisioning' || state === 'deploying';
            return (
              <li key={t.icon}>
                <div
                  className={cn(
                    'flex items-center gap-3 rounded-xl border bg-surface px-4 py-3.5 transition-colors duration-300',
                    busy ? 'border-brand/40' : live ? 'border-success/30' : 'border-edge',
                  )}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge bg-surface-sunken">
                    <ToolIcon name={t.icon} label={t.host} size={18} ink={t.ink} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-fg">{t.role}</span>
                    <span className="block text-xs text-fg-subtle">{t.host}</span>
                  </span>
                  <span
                    className={cn(
                      'ml-auto flex items-center gap-1.5 text-xs',
                      live ? 'text-success' : busy ? 'text-brand-text' : 'text-fg-faint',
                    )}
                  >
                    {busy ? (
                      <Loader2 aria-hidden className="h-3.5 w-3.5 motion-safe:animate-spin" />
                    ) : (
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          live ? 'bg-success' : 'bg-fg-faint',
                        )}
                      />
                    )}
                    {state}
                  </span>
                </div>
                {i < DEPLOY_TARGETS.length - 1 ? (
                  <span className="relative ml-8 block h-4 w-px overflow-hidden bg-edge-strong">
                    <span
                      className="absolute inset-0 origin-top bg-success transition-transform duration-500"
                      style={{ transform: `scaleY(${live ? 1 : 0})` }}
                    />
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>

        {!shipping && project.liveUrl ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap items-center gap-3 rounded-xl border border-success/30 bg-success/[0.06] px-4 py-3"
          >
            <Globe aria-hidden className="h-4 w-4 text-success" />
            <span className="font-mono text-sm text-fg">{project.liveUrl}</span>
            <Button
              size="sm"
              variant="secondary"
              className="ml-auto"
              aria-expanded={preview}
              onClick={() => setPreview((v) => !v)}
            >
              <ExternalLink aria-hidden className="h-3.5 w-3.5" />
              {preview ? 'Hide preview' : 'Preview live app'}
            </Button>
          </motion.div>
        ) : null}
      </div>

      <div className="space-y-4">
        <AnimatePresence initial={false} mode="wait">
          {preview && project.liveUrl ? (
            <motion.div
              key="preview"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              <AppPreview
                project={project}
                design={project.design}
                screen="home"
                url={project.liveUrl}
              />
            </motion.div>
          ) : (
            <motion.div
              key="log"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="min-h-[15rem] rounded-xl border border-edge bg-surface-sunken p-4 font-mono text-[12px] leading-relaxed"
            >
              <p className="mb-2 text-fg-subtle">deployment log</p>
              {log.length === 0 ? <p className="text-fg-faint">waiting for the plan…</p> : null}
              <AnimatePresence initial={false}>
                {log.map((line) => (
                  <motion.p
                    key={line}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2 }}
                    className={line.includes('live') ? 'text-success' : 'text-fg-muted'}
                  >
                    {line}
                  </motion.p>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Validate ───────────────────────────────────────────────────────────────────────────────────

function ValidateBody({ project }: { project: DemoProject }): JSX.Element {
  const checks = useMemo(() => LIVE_CHECKS(project.model), [project.model]);
  const refine = useDemoStore((s) => s.refine);
  const status = project.statuses.validate;
  const sim = project.sim.validate;
  const running = status === 'in_progress';
  const passed = running ? (sim?.step ?? 0) : checks.length;
  const done = status === 'complete';
  const justFinished = done && sim?.phase === 'done';
  const pct = passed / checks.length;
  const C = 2 * Math.PI * 26;

  return (
    <div className="space-y-4">
      <div className="relative flex flex-wrap items-center gap-5 overflow-hidden rounded-xl border border-edge bg-surface p-5">
        {justFinished ? <Burst /> : null}
        <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden>
          <circle cx="32" cy="32" r="26" fill="none" strokeWidth="6" className="stroke-fg/10" />
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            className={cn(
              'transition-[stroke-dashoffset] duration-500 ease-out',
              done ? 'stroke-success' : 'stroke-brand',
            )}
            style={{ strokeDasharray: C, strokeDashoffset: C * (1 - pct) }}
          />
        </svg>
        <div className="min-w-0">
          <p className="text-2xl font-medium tabular-nums text-fg">
            {passed}/{checks.length}
            <span className="ml-2 text-sm font-normal text-fg-muted">live checks</span>
          </p>
          <p className="mt-0.5 flex items-center gap-2 text-sm text-fg-muted">
            <ToolIcon name="playwright" label="Playwright" size={14} />
            on {project.liveUrl ?? 'the live URL'}
          </p>
        </div>
        {done ? (
          <div className="ml-auto flex items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-sm font-medium text-success">
              <Check aria-hidden className="h-4 w-4" strokeWidth={2.5} />
              Live and verified
            </span>
            <Button variant="ghost" size="sm" onClick={() => refine(project.id, 'validate')}>
              <RotateCcw aria-hidden className="h-3.5 w-3.5" />
              Run checks again
            </Button>
          </div>
        ) : null}
      </div>

      <ul className="divide-y divide-edge overflow-hidden rounded-xl border border-edge bg-surface">
        {checks.map((c, i) => {
          const ok = i < passed;
          const now = running && i === passed;
          return (
            <li key={c.name} className="flex items-center gap-3 px-4 py-3 text-sm">
              {ok ? (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', bounce: 0.5, duration: 0.3 }}
                  className="flex"
                >
                  <Check aria-hidden className="h-4 w-4 text-success" strokeWidth={2.5} />
                </motion.span>
              ) : now ? (
                <Loader2 aria-hidden className="h-4 w-4 text-brand-text motion-safe:animate-spin" />
              ) : (
                <CircleDashed aria-hidden className="h-4 w-4 text-fg-faint" />
              )}
              <span className={ok ? 'text-fg' : 'text-fg-subtle'}>{c.name}</span>
              <span className="ml-auto font-mono text-xs text-fg-subtle">{ok ? c.ms : ''}</span>
              <span
                className={cn(
                  'w-10 text-right font-mono text-xs',
                  ok ? 'text-success' : 'text-fg-faint',
                )}
              >
                {ok ? c.result : now ? '…' : ''}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** One small burst of confetti dots when the run ends verified. Plays once, never loops. */
function Burst(): JSX.Element | null {
  const reduced = useReducedMotion() ?? false;
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setOn(false), 1400);
    return () => window.clearTimeout(t);
  }, []);
  if (reduced || !on) return null;
  const colors = ['bg-brand', 'bg-success', 'bg-accent', 'bg-info', 'bg-warning'];
  return (
    <div aria-hidden className="pointer-events-none absolute left-[3.25rem] top-1/2">
      {Array.from({ length: 18 }, (_, i) => {
        const angle = (i / 18) * Math.PI * 2;
        const dist = 60 + (i % 3) * 26;
        return (
          <motion.span
            key={i}
            className={cn('absolute h-1.5 w-1.5 rounded-full', colors[i % colors.length])}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
              x: Math.cos(angle) * dist,
              y: Math.sin(angle) * dist,
              opacity: 0,
              scale: 0.4,
            }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          />
        );
      })}
    </div>
  );
}
