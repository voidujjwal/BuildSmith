import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { ENTER_EASE, Section, SectionHeading, ToolIcon } from './primitives';

/**
 * Sandbox in, live URL out — three cards, each with a fragment of the real thing on its panel.
 * The group carries one loop (the sandbox terminal); the other two panels hold still.
 */
export function ShipSection(): JSX.Element {
  return (
    <Section id="ship" labelledBy="ship-h">
      <SectionHeading
        id="ship-h"
        lead="Generated code never runs on your machine or in the control plane. It runs in its own container, ships to hosting you own, and is checked where your users will meet it."
      >
        Sandbox in, live URL out
      </SectionHeading>

      <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <ShipCard
          title="A sandbox per project"
          body="Each project gets an isolated Docker container with Node, pnpm, Playwright and a test database. Open its terminal from the workspace."
          panel={<SandboxTerminal />}
        />
        <ShipCard
          title="Deploy to hosting you own"
          body="An analysed plan sends the frontend to Vercel, the API to Render and the data to MongoDB Atlas, then wires them together."
          panel={<HostingPanel />}
        />
        <ShipCard
          title="Checked on the live URL"
          body="Playwright runs the flows you approved against the deployed address. A failure reopens the loop instead of passing quietly."
          panel={<ValidatePanel />}
          className="md:col-span-2 lg:col-span-1"
        />
      </div>
    </Section>
  );
}

function ShipCard({
  title,
  body,
  panel,
  className,
}: {
  title: string;
  body: string;
  panel: ReactNode;
  className?: string;
}): JSX.Element {
  return (
    <article
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-edge bg-surface',
        className,
      )}
    >
      <div className="relative h-56 overflow-hidden border-b border-edge bg-surface-sunken p-5">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(80% 90% at 50% 0%, rgb(var(--ff-brand) / 0.12), transparent 70%)',
          }}
        />
        <div className="relative h-full">{panel}</div>
      </div>
      <div className="p-6">
        <h3 className="text-xl font-medium tracking-[-0.015em] text-fg">{title}</h3>
        <p className="mt-2 text-[15px] leading-[1.6] text-fg-muted">{body}</p>
      </div>
    </article>
  );
}

const TERMINAL_LINES = [
  { prompt: true, text: 'pnpm install' },
  { prompt: false, text: 'Packages: +412  done in 6.1s' },
  { prompt: true, text: 'pnpm test' },
  { prompt: false, text: '✓ 18 passed  ·  0 failed' },
];

/** The group's one loop: the four lines arrive 0.6s apart, hold, then clear (about 3.6s). */
function SandboxTerminal(): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  const [count, setCount] = useState(TERMINAL_LINES.length);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduced || paused) {
      setCount(TERMINAL_LINES.length);
      return;
    }
    const id = window.setInterval(() => {
      setCount((c) => (c >= TERMINAL_LINES.length + 2 ? 0 : c + 1));
    }, 600);
    return () => window.clearInterval(id);
  }, [reduced, paused]);

  const shown = Math.min(count, TERMINAL_LINES.length);

  return (
    <div
      className="flex h-full flex-col overflow-hidden rounded-lg border border-edge-strong bg-surface-sunken font-mono text-[12px]"
      onPointerEnter={() => setCount(0)}
    >
      <div className="flex items-center gap-2 border-b border-edge px-3 py-2">
        <ToolIcon name="docker" label="Docker" size={16} />
        <span aria-hidden className="text-fg-muted">
          sandbox · todo-app
        </span>
        {!reduced ? (
          <button
            type="button"
            aria-label={paused ? 'Play the terminal' : 'Pause the terminal'}
            onClick={() => setPaused((p) => !p)}
            className="ml-auto rounded px-1.5 text-[11px] text-fg-subtle hover:text-fg"
          >
            {paused ? 'play' : 'pause'}
          </button>
        ) : null}
      </div>
      <div aria-hidden className="flex-1 space-y-1.5 p-3">
        <AnimatePresence initial={false}>
          {TERMINAL_LINES.slice(0, shown).map((line, i) => (
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: ENTER_EASE }}
              className={line.prompt ? 'text-fg' : i === 3 ? 'text-success' : 'text-fg-subtle'}
            >
              {line.prompt ? <span className="text-brand-text">$ </span> : null}
              {line.text}
            </motion.p>
          ))}
        </AnimatePresence>
        <span className="inline-block h-3.5 w-1.5 translate-y-0.5 bg-fg/70 motion-safe:animate-pulse" />
      </div>
    </div>
  );
}

function HostingPanel(): JSX.Element {
  const hosts: Array<[string, string, string, boolean]> = [
    ['vercel', 'Vercel', 'web', true],
    ['render', 'Render', 'api', true],
    ['mongodb', 'MongoDB Atlas', 'db', false],
  ];
  return (
    <div aria-hidden className="flex h-full flex-col justify-center gap-2.5">
      {hosts.map(([icon, name, role, ink]) => (
        <div
          key={icon}
          className="flex items-center gap-3 rounded-lg border border-edge-strong bg-surface px-3 py-2.5"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-edge bg-surface-sunken">
            <ToolIcon name={icon} label={name} size={18} ink={ink} />
          </span>
          <span className="text-sm text-fg">{name}</span>
          <span className="font-mono text-xs text-fg-subtle">{role}</span>
          <span className="ml-auto flex items-center gap-1.5 text-xs text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success" /> live
          </span>
        </div>
      ))}
    </div>
  );
}

function ValidatePanel(): JSX.Element {
  return (
    <div
      aria-hidden
      className="flex h-full flex-col overflow-hidden rounded-lg border border-edge-strong bg-surface"
    >
      <div className="flex items-center gap-2 border-b border-edge px-3 py-2">
        <ToolIcon name="playwright" label="Playwright" size={16} />
        <span className="truncate rounded bg-surface-sunken px-2 py-0.5 font-mono text-[11px] text-fg-muted">
          https://todo-app.example
        </span>
      </div>
      <ul className="flex-1 space-y-2 p-3 text-[13px]">
        {['Live URL responds', 'Create and read a todo', 'Data survives a reload'].map((check) => (
          <li key={check} className="flex items-center gap-2.5">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-success/15 text-success">
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            <span className="text-fg">{check}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
