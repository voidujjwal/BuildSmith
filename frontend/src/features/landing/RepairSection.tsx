import { useReducedMotion } from 'framer-motion';
import { Bot, FlaskConical, GitPullRequestArrow, RotateCcw, UserRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '../../lib/cn';
import { Section, SectionHeading } from './primitives';

const GUARDS: Array<[string, string]> = [
  ['Regression', 'A patch that breaks a passing test is thrown away.'],
  ['No progress', 'A round that fixes nothing ends the loop.'],
  ['Iteration cap', 'A set number of rounds, configured by your admin.'],
  ['Budget cap', 'Model spend for the run has a hard ceiling.'],
];

/**
 * The differentiator: the bounded repair loop. Text and its four guards on the left; on the right a
 * diagram card — one input, the repair agent, three lanes out — with pulses running along the lines.
 */
export function RepairSection(): JSX.Element {
  return (
    <Section id="repair" labelledBy="repair-h" className="bg-surface">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-5">
          <SectionHeading
            id="repair-h"
            lead="Failing tests go to a diff-aware repair agent. It patches the app, re-runs the suite and hands the run back to you the moment a guard trips. Your tests stay read-only."
          >
            A repair loop that knows when to stop
          </SectionHeading>
          <dl className="mt-8">
            {GUARDS.map(([term, body]) => (
              <div
                key={term}
                className="grid gap-1 border-t border-edge py-4 last:border-b sm:grid-cols-[9rem_1fr] sm:gap-4"
              >
                <dt className="text-[15px] font-medium text-fg">{term}</dt>
                <dd className="text-[15px] leading-relaxed text-fg-muted">{body}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <LoopDiagram />
        </div>
      </div>
    </Section>
  );
}

interface NodeSpec {
  id: string;
  x: number; // percent of the diagram box
  y: number;
  icon: LucideIcon;
  label: string;
  tone?: 'brand' | 'warning' | 'success' | 'neutral';
  main?: boolean;
}

const NODES: NodeSpec[] = [
  { id: 'in', x: 14, y: 50, icon: FlaskConical, label: '3 failing tests', tone: 'warning' },
  { id: 'agent', x: 46, y: 50, icon: Bot, label: 'Repair agent', tone: 'brand', main: true },
  { id: 'patch', x: 82, y: 20, icon: GitPullRequestArrow, label: 'Patch the app' },
  { id: 'rerun', x: 82, y: 50, icon: RotateCcw, label: 'Re-run suite', tone: 'success' },
  { id: 'hand', x: 82, y: 80, icon: UserRound, label: 'Hand back to you' },
];

// Paths in a 560x400 box, matching the node percentages above.
const PATHS = [
  'M 78 200 L 258 200',
  'M 258 200 C 340 200, 360 80, 459 80',
  'M 258 200 L 459 200',
  'M 258 200 C 340 200, 360 320, 459 320',
];

function LoopDiagram(): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-edge bg-surface-sunken p-4 lg:h-[34rem] lg:p-6">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(70% 60% at 46% 50%, rgb(var(--ff-brand) / 0.14), transparent 70%)',
        }}
      />
      <div className="relative flex h-full flex-col">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-fg">One repair round</p>
          <p className="hidden font-mono text-xs text-fg-subtle sm:block">
            round 2 · guard checks pass
          </p>
        </div>

        <div
          className="relative mt-4 aspect-[7/5] w-full flex-1 lg:aspect-auto"
          role="img"
          aria-label="Failing tests go to the repair agent, which patches the app, re-runs the suite, or hands the run back to you."
        >
          <svg
            viewBox="0 0 560 400"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden
          >
            {PATHS.map((d, i) => (
              <path
                key={i}
                id={`loop-path-${i}`}
                d={d}
                fill="none"
                stroke="rgb(var(--ff-edge-strong))"
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {!reduced ? (
              <g>
                {PATHS.map((_, i) => (
                  <circle key={i} r={4} fill="rgb(var(--ff-brand))">
                    <animateMotion
                      dur="2.8s"
                      repeatCount="indefinite"
                      begin={`${i === 0 ? 0 : 0.9 + i * 0.25}s`}
                      keyPoints="0;1"
                      keyTimes="0;1"
                      calcMode="linear"
                    >
                      <mpath href={`#loop-path-${i}`} />
                    </animateMotion>
                  </circle>
                ))}
              </g>
            ) : null}
          </svg>

          {NODES.map((node) => (
            <div
              key={node.id}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
            >
              <DiagramNode node={node} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DiagramNode({ node }: { node: NodeSpec }): JSX.Element {
  const Icon = node.icon;
  const tone = {
    brand: 'border-brand/50 bg-brand/15 text-brand-text',
    warning: 'border-warning/40 bg-warning/10 text-warning',
    success: 'border-success/40 bg-success/10 text-success',
    neutral: 'border-edge-strong bg-surface text-fg-muted',
  }[node.tone ?? 'neutral'];

  return (
    <div
      className={cn(
        'flex items-center gap-2 whitespace-nowrap rounded-xl border bg-surface shadow-[0_12px_30px_-12px_rgb(0_0_0/0.5)]',
        node.main ? 'flex-col px-3 py-3 sm:px-5 sm:py-4' : 'px-2.5 py-2 sm:px-3',
        node.main ? 'border-brand/50' : 'border-edge-strong',
      )}
    >
      <span
        className={cn(
          'flex items-center justify-center rounded-lg border',
          node.main ? 'h-11 w-11' : 'h-7 w-7',
          tone,
        )}
      >
        <Icon aria-hidden className={node.main ? 'h-5 w-5' : 'h-3.5 w-3.5'} strokeWidth={1.75} />
      </span>
      <span
        className={cn(
          'text-fg',
          node.main ? 'text-xs font-medium sm:text-sm' : 'hidden text-xs sm:inline',
        )}
      >
        {node.label}
      </span>
    </div>
  );
}
