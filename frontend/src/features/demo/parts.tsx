import { animate } from 'framer-motion';
import { Bell, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '../../lib/cn';
import { motionOK } from '../../lib/gsap';
import type { Stage, StageStatus } from '../../lib/types';
import { STAGE_ORDER } from '../workspace/stageMeta';
import type { Accent, DemoProject, DesignChoice, Screen } from './demoData';
import { ACCENT_BG } from './util';

/** A number that runs up to its value when it first shows, and eases to new values after. */
export function CountUp({
  value,
  format = (n) => String(Math.round(n)),
  className,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
}): JSX.Element {
  const [shown, setShown] = useState(() => (motionOK() ? 0 : value));
  const current = useRef(shown);
  useEffect(() => {
    if (!motionOK()) {
      current.current = value;
      setShown(value);
      return;
    }
    const controls = animate(current.current, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        current.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value]);
  return <span className={className}>{format(shown)}</span>;
}

/** A soft bar with a sheen crossing it — content on its way. */
export function Skeleton({ className }: { className?: string }): JSX.Element {
  return (
    <span className={cn('relative block overflow-hidden rounded bg-fg/10', className)}>
      <span
        aria-hidden
        className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-fg/10 to-transparent motion-reduce:hidden"
      />
    </span>
  );
}

const SEGMENT: Record<StageStatus, string> = {
  complete: 'bg-success',
  in_progress: 'bg-brand',
  awaiting_user: 'bg-warning',
  stale: 'bg-warning/45',
  skipped: 'bg-fg/15',
  empty: 'bg-fg/10',
};

/** The six stages as six short segments, coloured by status; the running one shimmers. */
export function PipelineBar({
  statuses,
  className,
}: {
  statuses: Record<Stage, StageStatus>;
  className?: string;
}): JSX.Element {
  return (
    <div aria-hidden className={cn('grid grid-cols-6 gap-1', className)}>
      {STAGE_ORDER.map((stage) => (
        <span
          key={stage}
          className={cn(
            'relative h-1.5 overflow-hidden rounded-full transition-colors duration-500',
            SEGMENT[statuses[stage]],
          )}
        >
          {statuses[stage] === 'in_progress' ? (
            <span className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/50 to-transparent motion-reduce:hidden" />
          ) : null}
        </span>
      ))}
    </div>
  );
}

const ACCENT_TEXT: Record<Accent, string> = {
  brand: 'text-brand',
  accent: 'text-accent',
  success: 'text-success',
  info: 'text-info',
};
/**
 * The generated app itself, drawn small: a browser frame around the home, detail or settings
 * screen, in the accent, corners and mode chosen in Design. `reveal` (0–5) builds it up block by
 * block while the design stage is drafting; blocks not yet drawn shimmer.
 */
export function AppPreview({
  project,
  design,
  screen,
  reveal = 5,
  url,
  className,
}: {
  project: DemoProject;
  design: DesignChoice;
  screen?: Screen;
  reveal?: number;
  url?: string;
  className?: string;
}): JSX.Element {
  const { dark, round, accent } = design;
  const view = screen ?? design.screen;
  const r = round ? 'rounded-xl' : 'rounded-md';
  const shell = dark ? 'bg-[#121418] text-white' : 'bg-white text-zinc-900';
  const line = dark ? 'border-white/10' : 'border-zinc-200';
  const muted = dark ? 'text-white/55' : 'text-zinc-500';
  const soft = dark ? 'bg-white/5' : 'bg-zinc-100';
  const block = (i: number, node: JSX.Element, skeleton: JSX.Element): JSX.Element =>
    reveal > i ? node : skeleton;

  return (
    <div
      aria-hidden
      className={cn(
        'overflow-hidden rounded-xl border border-edge-strong shadow-[0_24px_60px_-30px_rgb(0_0_0/0.6)]',
        className,
      )}
    >
      <div className="flex items-center gap-2 border-b border-edge bg-surface-raised px-3 py-2">
        <span className="flex gap-1">
          <span className="h-2 w-2 rounded-full bg-fg/20" />
          <span className="h-2 w-2 rounded-full bg-fg/20" />
          <span className="h-2 w-2 rounded-full bg-fg/20" />
        </span>
        <span className="mx-auto truncate rounded-md bg-surface px-3 py-0.5 font-mono text-[11px] text-fg-muted">
          {url ?? `${project.name.toLowerCase().replace(/\s+/g, '-')} · preview`}
        </span>
      </div>
      <div className={cn('p-4 text-[12px] transition-colors duration-500', shell)}>
        {block(
          0,
          <div className={cn('flex items-center gap-2 border-b pb-3', line)}>
            <span className={cn('h-5 w-5', r, ACCENT_BG[accent])} />
            <span className="font-semibold">{project.name}</span>
            <span className="ml-auto flex items-center gap-2">
              <Bell className={cn('h-3.5 w-3.5', muted)} />
              <span className={cn('h-5 w-5 rounded-full', soft)} />
            </span>
          </div>,
          <Skeleton className="h-8 w-full" />,
        )}

        {view === 'home' ? (
          <div className="mt-3 space-y-2.5">
            {block(
              1,
              <div className={cn('flex items-center gap-2 border px-2.5 py-2', r, line)}>
                <Search className={cn('h-3.5 w-3.5', muted)} />
                <span className={muted}>Search {project.model.toLowerCase()}s</span>
              </div>,
              <Skeleton className="h-8 w-full" />,
            )}
            {project.items.map((item, i) =>
              block(
                2 + Math.min(i, 1),
                <div
                  key={item}
                  className={cn('flex items-center gap-2.5 border px-2.5 py-2', r, line)}
                >
                  <span
                    className={cn(
                      'h-3.5 w-3.5 border',
                      round ? 'rounded-full' : 'rounded',
                      i === 1 ? cn(ACCENT_BG[accent], 'border-transparent') : line,
                    )}
                  />
                  <span className={i === 1 ? cn(muted, 'line-through') : ''}>{item}</span>
                  <span className={cn('ml-auto text-[11px]', muted)}>
                    {['today', 'tomorrow', 'Fri'][i] ?? ''}
                  </span>
                </div>,
                <Skeleton key={item} className="h-9 w-full" />,
              ),
            )}
            {block(
              4,
              <div className="flex justify-end pt-1">
                <span
                  className={cn(
                    'px-3 py-1.5 font-medium text-white',
                    round ? 'rounded-full' : 'rounded-md',
                    ACCENT_BG[accent],
                  )}
                >
                  New {project.model.toLowerCase()}
                </span>
              </div>,
              <div className="flex justify-end">
                <Skeleton className="h-7 w-28" />
              </div>,
            )}
          </div>
        ) : view === 'detail' ? (
          <div className="mt-3 space-y-3">
            <p className={cn('text-[11px]', ACCENT_TEXT[accent])}>
              ← All {project.model.toLowerCase()}s
            </p>
            <p className="text-base font-semibold">{project.items[0]}</p>
            <div className={cn('flex gap-3 text-[11px]', muted)}>
              <span>Created today</span>
              <span>·</span>
              <span>Shared with 2</span>
            </div>
            <div className="space-y-1.5">
              {[0.95, 0.8, 0.88, 0.6].map((w, i) => (
                <span
                  key={i}
                  className={cn('block h-2 rounded-full', soft)}
                  style={{ width: `${w * 100}%` }}
                />
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <span
                className={cn(
                  'px-3 py-1.5 font-medium text-white',
                  round ? 'rounded-full' : 'rounded-md',
                  ACCENT_BG[accent],
                )}
              >
                Save changes
              </span>
              <span
                className={cn('border px-3 py-1.5', round ? 'rounded-full' : 'rounded-md', line)}
              >
                Delete
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {[
              ['Email reminders', true],
              ['Dark mode', dark],
              ['Weekly summary', false],
            ].map(([label, on]) => (
              <div
                key={String(label)}
                className={cn('flex items-center justify-between border px-2.5 py-2.5', r, line)}
              >
                <span>{label}</span>
                <span
                  className={cn(
                    'relative h-4 w-7 rounded-full transition-colors',
                    on ? ACCENT_BG[accent] : soft,
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all',
                      on ? 'left-3.5' : 'left-0.5',
                    )}
                  />
                </span>
              </div>
            ))}
            <p className={cn('pt-1 text-[11px]', muted)}>Signed in as demo@buildsmith.example</p>
          </div>
        )}
      </div>
    </div>
  );
}
