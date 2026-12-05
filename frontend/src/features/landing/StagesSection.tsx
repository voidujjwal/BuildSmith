import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, FileCode2, Loader2 } from 'lucide-react';
import { useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

import { cn } from '../../lib/cn';
import type { Stage } from '../../lib/types';
import { STAGE_ICONS, STAGE_LABELS, STAGE_ORDER } from '../workspace/stageMeta';
import { ENTER_EASE, Section, SectionHeading, ToolIcon } from './primitives';

interface StageCopy {
  line: string;
  points: [string, string, string];
}

const COPY: Record<Stage, StageCopy> = {
  requirements: {
    line: 'Your idea becomes a list of requirements you can read, edit and approve before anything is drawn.',
    points: [
      'Drafted from your notes or screenshots',
      'Edit or reject any line',
      'Every test traces back to one',
    ],
  },
  design: {
    line: 'Screenshots or a spec become an editable design. Refine it in conversation until it looks right.',
    points: [
      'Works from screenshots or a spec',
      'Figma or Stitch as the design source',
      'Revisit it at any time',
    ],
  },
  build: {
    line: 'The agent scaffolds and writes the app inside its own sandbox. Every file lands live in the workspace editor.',
    points: [
      'One fixed stack per app',
      'Files stream into the editor',
      'Nothing runs on your machine',
    ],
  },
  test: {
    line: 'Unit and end-to-end suites run in the sandbox. A failure starts the bounded repair loop on its own.',
    points: [
      'Tests are written from requirements',
      'The repair agent cannot edit tests',
      'Stops at its caps and hands back',
    ],
  },
  deploy: {
    line: 'One action ships the frontend and the API to real hosting, wired to a database from an analysed plan.',
    points: ['Frontend to Vercel', 'API to Render', 'Database on MongoDB Atlas'],
  },
  validate: {
    line: 'Playwright checks run against the live URL, so the run ends on evidence instead of a green build.',
    points: [
      'Runs against the deployed URL',
      'Checks the flows you approved',
      'Failures reopen the loop',
    ],
  },
};

/**
 * The six stages as tabs (click or arrow keys). One indicator slides to the chosen tab; the panel
 * below swaps in under 200ms and keeps one fixed height, so nothing on the page jumps.
 */
export function StagesSection(): JSX.Element {
  const [active, setActive] = useState<Stage>('test');
  const reduced = useReducedMotion() ?? false;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKey(event: KeyboardEvent<HTMLDivElement>): void {
    const i = STAGE_ORDER.indexOf(active);
    let next = i;
    if (event.key === 'ArrowRight') next = (i + 1) % STAGE_ORDER.length;
    else if (event.key === 'ArrowLeft') next = (i - 1 + STAGE_ORDER.length) % STAGE_ORDER.length;
    else return;
    event.preventDefault();
    setActive(STAGE_ORDER[next]);
    tabRefs.current[next]?.focus();
  }

  const copy = COPY[active];
  const index = STAGE_ORDER.indexOf(active);

  return (
    <Section id="stages" labelledBy="stages-h">
      <SectionHeading
        id="stages-h"
        lead="The run reads left to right, but no stage is mandatory. Start at any one, skip ahead or go back; only deploy needs a build and validate a deploy."
      >
        Six stages, in your order
      </SectionHeading>

      <div
        role="tablist"
        aria-label="Pipeline stages"
        onKeyDown={onKey}
        className="mt-10 grid grid-cols-3 gap-1 rounded-xl border border-edge bg-surface p-1 sm:grid-cols-6"
      >
        {STAGE_ORDER.map((stage, i) => {
          const Icon = STAGE_ICONS[stage];
          const selected = stage === active;
          return (
            <button
              key={stage}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${stage}`}
              aria-selected={selected}
              aria-controls="stage-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(stage)}
              className={cn(
                'relative flex h-12 items-center justify-center gap-2 rounded-lg text-sm transition-colors duration-150',
                selected ? 'text-fg-inverted' : 'text-fg-muted hover:text-fg',
              )}
            >
              {selected ? (
                <motion.span
                  layoutId="stage-tab-indicator"
                  aria-hidden
                  className="absolute inset-0 rounded-lg bg-brand"
                  transition={reduced ? { duration: 0 } : { duration: 0.24, ease: ENTER_EASE }}
                />
              ) : null}
              <Icon aria-hidden className="relative hidden h-4 w-4 sm:block" strokeWidth={1.75} />
              <span className="relative font-medium">{STAGE_LABELS[stage]}</span>
            </button>
          );
        })}
      </div>

      <div id="stage-panel" role="tabpanel" aria-labelledby={`tab-${active}`} className="mt-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: ENTER_EASE }}
            className="grid gap-6 lg:h-[24rem] lg:grid-cols-12"
          >
            <div className="flex flex-col rounded-2xl border border-edge bg-surface p-6 lg:col-span-5 lg:p-8">
              <p className="font-mono text-sm text-fg-subtle">
                {String(index + 1).padStart(2, '0')} / 06
              </p>
              <h3 className="mt-3 text-[1.75rem] font-medium tracking-[-0.025em] text-fg">
                {STAGE_LABELS[active]}
              </h3>
              <p className="mt-3 text-base leading-[1.65] text-fg-muted">{copy.line}</p>
              <ul className="mt-auto space-y-0 pt-6">
                {copy.points.map((point) => (
                  <li
                    key={point}
                    className="flex items-center gap-3 border-t border-edge py-3 text-[15px] text-fg"
                  >
                    <ArrowRight
                      aria-hidden
                      className="h-4 w-4 text-brand-text"
                      strokeWidth={1.75}
                    />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative min-h-[20rem] overflow-hidden rounded-2xl border border-edge bg-surface-sunken lg:col-span-7">
              <div
                aria-hidden
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(90% 80% at 100% 0%, rgb(var(--ff-brand) / 0.16), transparent 60%)',
                }}
              />
              <div className="relative flex h-full items-center justify-center p-6 lg:p-10">
                <div className="w-full max-w-[32rem]">{ARTIFACTS[active]}</div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </Section>
  );
}

/** A small app window holding one stage's real output. */
function Pane({
  title,
  right,
  children,
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
}): JSX.Element {
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-xl border border-edge-strong bg-surface shadow-[0_24px_60px_-24px_rgb(0_0_0/0.6)]"
    >
      <div className="flex items-center gap-2 border-b border-edge px-4 py-2.5">
        <span className="font-mono text-xs text-fg-muted">{title}</span>
        <span className="ml-auto flex items-center gap-2">{right}</span>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

const ARTIFACTS: Record<Stage, JSX.Element> = {
  requirements: (
    <Pane title="requirements.md" right={<span className="text-xs text-fg-subtle">4 drafted</span>}>
      <ul className="space-y-2">
        {[
          ['A user can add a todo with a title', true],
          ['Todos persist across reloads', true],
          ['Completed todos can be filtered out', true],
          ['A user can share a list by link', false],
        ].map(([label, on]) => (
          <li
            key={String(label)}
            className="flex items-center gap-3 rounded-lg border border-edge bg-surface-sunken px-3 py-2.5 text-[13px]"
          >
            <span
              className={cn(
                'flex h-4 w-4 items-center justify-center rounded border',
                on ? 'border-brand bg-brand text-fg-inverted' : 'border-edge-strong',
              )}
            >
              {on ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
            </span>
            <span className={on ? 'text-fg' : 'text-fg-subtle line-through'}>{label}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end">
        <span className="rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-fg-inverted">
          Approve 3 requirements
        </span>
      </div>
    </Pane>
  ),
  design: (
    <Pane title="design · home" right={<ToolIcon name="figma" label="Figma" size={14} />}>
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <div className="space-y-2 rounded-lg border border-edge bg-surface-sunken p-3">
          <div className="flex items-center justify-between">
            <span className="h-2.5 w-16 rounded-full bg-fg/30" />
            <span className="h-5 w-12 rounded-md bg-brand" />
          </div>
          {[0.85, 0.7, 0.9].map((w, i) => (
            <div
              key={i}
              className="flex items-center gap-2 rounded-md border border-edge bg-surface p-2"
            >
              <span
                className={cn(
                  'h-3.5 w-3.5 rounded border',
                  i === 1 ? 'border-brand bg-brand' : 'border-edge-strong',
                )}
              />
              <span className="h-2 rounded-full bg-fg/20" style={{ width: `${w * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="space-y-2">
          {['bg-brand', 'bg-accent', 'bg-success', 'bg-fg/80'].map((tone) => (
            <div key={tone} className="flex items-center gap-2">
              <span className={cn('h-6 w-6 rounded-md', tone)} />
              <span className="h-1.5 flex-1 rounded-full bg-fg/15" />
            </div>
          ))}
          <p className="pt-1 text-xs text-fg-subtle">Schibsted · 16/26</p>
        </div>
      </div>
    </Pane>
  ),
  build: (
    <Pane
      title="workspace"
      right={
        <span className="flex items-center gap-1.5 text-xs text-brand-text">
          <Loader2 className="h-3 w-3 motion-safe:animate-spin" /> writing
        </span>
      }
    >
      <ul className="space-y-1 font-mono text-[12px]">
        {[
          ['frontend/src/App.tsx', '+48'],
          ['frontend/src/components/TodoList.tsx', '+96'],
          ['backend/src/routes/todos.ts', '+72'],
          ['backend/src/models/Todo.ts', '+31'],
          ['backend/tests/todos.spec.ts', '+64'],
        ].map(([file, added], i) => (
          <li
            key={file}
            className={cn(
              'flex items-center gap-2.5 rounded-md px-2.5 py-2',
              i === 2 ? 'bg-brand/10 text-fg' : 'text-fg-muted',
            )}
          >
            <FileCode2 className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
            <span className="min-w-0 flex-1 truncate">{file}</span>
            <span className="text-success">{added}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-surface-raised">
        <div className="h-full w-3/5 rounded-full bg-brand" />
      </div>
    </Pane>
  ),
  test: (
    <Pane title="test run #4" right={<span className="text-xs text-success">all green</span>}>
      <div className="grid grid-cols-3 gap-2">
        {[
          ['18', 'passed', 'text-success'],
          ['1', 'repaired', 'text-warning'],
          ['0', 'failing', 'text-fg-muted'],
        ].map(([n, label, tone]) => (
          <div key={label} className="rounded-lg border border-edge bg-surface-sunken px-3 py-2.5">
            <p className={cn('text-2xl font-medium tabular-nums', tone)}>{n}</p>
            <p className="text-xs text-fg-subtle">{label}</p>
          </div>
        ))}
      </div>
      <ul className="mt-3 space-y-1.5">
        {[
          ['todos.spec.ts', 'passed', 'bg-success'],
          ['api.integration.ts', 'passed', 'bg-success'],
          ['filter.e2e.ts', 'repaired', 'bg-warning'],
        ].map(([name, state, tone]) => (
          <li
            key={name}
            className="flex items-center gap-2.5 rounded-md border border-edge px-3 py-2 text-xs"
          >
            <span className={cn('h-1.5 w-1.5 rounded-full', tone)} />
            <span className="font-mono text-fg-muted">{name}</span>
            <span className="ml-auto text-fg-subtle">{state}</span>
          </li>
        ))}
      </ul>
    </Pane>
  ),
  deploy: (
    <Pane title="deployment plan" right={<span className="text-xs text-success">3 of 3 live</span>}>
      <ol className="space-y-0">
        {[
          ['vercel', 'Frontend', 'Vercel', true],
          ['render', 'API', 'Render', true],
          ['mongodb', 'Database', 'MongoDB Atlas', false],
        ].map(([icon, role, host, ink], i) => (
          <li key={String(icon)}>
            <div className="flex items-center gap-3 rounded-lg border border-edge bg-surface-sunken px-3 py-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-md border border-edge bg-surface">
                <ToolIcon name={String(icon)} label={String(host)} size={16} ink={Boolean(ink)} />
              </span>
              <span className="text-[13px] text-fg">{role}</span>
              <span className="text-xs text-fg-subtle">{host}</span>
              <span className="ml-auto flex items-center gap-1.5 text-xs text-success">
                <span className="h-1.5 w-1.5 rounded-full bg-success" /> live
              </span>
            </div>
            {i < 2 ? <span className="ml-7 block h-3 w-px bg-edge-strong" /> : null}
          </li>
        ))}
      </ol>
    </Pane>
  ),
  validate: (
    <Pane
      title="todo-app.example"
      right={<ToolIcon name="playwright" label="Playwright" size={16} />}
    >
      <ul className="space-y-2">
        {[
          ['Live URL responds', '200'],
          ['Create and read a todo', 'ok'],
          ['Data survives a reload', 'ok'],
          ['Filter hides completed todos', 'ok'],
        ].map(([check, result]) => (
          <li
            key={check}
            className="flex items-center gap-3 rounded-lg border border-edge bg-surface-sunken px-3 py-2.5 text-[13px]"
          >
            <Check className="h-4 w-4 text-success" strokeWidth={2.5} />
            <span className="text-fg">{check}</span>
            <span className="ml-auto font-mono text-xs text-success">{result}</span>
          </li>
        ))}
      </ul>
    </Pane>
  ),
};
