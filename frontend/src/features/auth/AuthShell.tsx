import { motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { ThemeToggle } from '../../app/layout/ThemeToggle';
import { BrandMark } from '../../components/BrandMark';
import { cn } from '../../lib/cn';
import { STAGE_ICONS, STAGE_LABELS, STAGE_ORDER } from '../workspace/stageMeta';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The signed-out frame: the task on the left, the product on the right. The right panel is the
 * pipeline itself, quietly running — a reminder of what is on the other side of the form, not
 * decoration. It hides below `lg`, where the form takes the whole screen.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  const rise = (i: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, ease: EASE, delay: 0.05 + i * 0.06 },
        };

  return (
    <main className="grid min-h-screen bg-surface-canvas lg:grid-cols-2">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-lg"
            aria-label="BuildSmith home"
          >
            <BrandMark size={28} />
            <span className="text-[17px] font-medium tracking-[-0.02em] text-fg">BuildSmith</span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="mx-auto flex w-full max-w-[24rem] flex-1 flex-col justify-center py-12">
          <motion.h1
            {...rise(0)}
            className="text-[2rem] font-medium leading-tight tracking-[-0.035em] text-fg"
          >
            {title}
          </motion.h1>
          {subtitle ? (
            <motion.p {...rise(1)} className="mt-2 text-[15px] text-fg-muted">
              {subtitle}
            </motion.p>
          ) : null}
          <motion.div {...rise(2)} data-auth-fields className="mt-8">
            {children}
          </motion.div>
          {footer ? (
            <motion.p {...rise(3)} className="mt-6 text-sm text-fg-muted">
              {footer}
            </motion.p>
          ) : null}
        </div>

        <p className="text-xs text-fg-faint">© 2026 BuildSmith</p>
      </div>

      <aside className="relative hidden overflow-hidden border-l border-edge bg-surface-sunken lg:block">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(90% 70% at 100% 0%, rgb(var(--ff-brand) / 0.26), transparent 60%), radial-gradient(70% 60% at 0% 100%, rgb(var(--ff-accent) / 0.12), transparent 60%)',
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage: 'radial-gradient(rgb(var(--ff-fg) / 0.12) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
            maskImage: 'linear-gradient(200deg, black, transparent 70%)',
            WebkitMaskImage: 'linear-gradient(200deg, black, transparent 70%)',
          }}
        />
        <div className="relative flex h-full flex-col justify-center px-12 xl:px-20">
          <p className="max-w-[26rem] text-[2rem] font-medium leading-[1.1] tracking-[-0.035em] text-fg">
            Screenshots in. A tested, deployed app out.
          </p>
          <p className="mt-4 max-w-[26rem] text-[15px] leading-relaxed text-fg-muted">
            Six stages, each one yours to approve, skip or revisit.
          </p>
          <PipelineRunner />
        </div>
      </aside>
    </main>
  );
}

/** The six stages ticking through a run: one highlight slides down, finished stages turn green. */
function PipelineRunner(): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  const [step, setStep] = useState(3);

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % (STAGE_ORDER.length + 2));
    }, 1400);
    return () => window.clearInterval(id);
  }, [reduced]);

  return (
    <div
      aria-hidden
      className="mt-10 max-w-[26rem] rounded-2xl border border-edge-strong bg-surface p-2 shadow-[0_30px_80px_-24px_rgb(0_0_0/0.55)]"
    >
      <div className="flex items-center justify-between px-3 pb-2 pt-1.5">
        <span className="font-mono text-xs text-fg-subtle">todo-app · run #4</span>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-xs transition-colors duration-300',
            step >= STAGE_ORDER.length
              ? 'bg-success/15 text-success'
              : 'bg-brand/15 text-brand-text',
          )}
        >
          {step >= STAGE_ORDER.length ? 'live' : 'running'}
        </span>
      </div>
      <ul className="space-y-0.5">
        {STAGE_ORDER.map((stage, i) => {
          const Icon = STAGE_ICONS[stage];
          const done = i < step;
          const active = i === step;
          return (
            <li
              key={stage}
              className="relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm"
            >
              {active ? (
                <motion.span
                  layoutId="auth-stage-active"
                  className="absolute inset-0 rounded-lg bg-brand/10 ring-1 ring-inset ring-brand/30"
                  transition={{ duration: 0.35, ease: EASE }}
                />
              ) : null}
              <Icon
                className={cn(
                  'relative h-4 w-4 transition-colors duration-300',
                  done ? 'text-success' : active ? 'text-brand-text' : 'text-fg-faint',
                )}
                strokeWidth={1.75}
              />
              <span
                className={cn('relative flex-1', done || active ? 'text-fg' : 'text-fg-subtle')}
              >
                {STAGE_LABELS[stage]}
              </span>
              <span className="relative text-xs">
                {done ? (
                  <Check className="h-3.5 w-3.5 text-success" strokeWidth={2.5} />
                ) : active ? (
                  <span className="text-brand-text">running</span>
                ) : (
                  <span className="text-fg-faint">queued</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
