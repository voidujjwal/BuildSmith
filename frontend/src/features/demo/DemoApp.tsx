import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ChevronRight, Compass, LayoutGrid, Plus, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router-dom';

import { ThemeToggle } from '../../app/layout/ThemeToggle';
import { BrandMark } from '../../components/BrandMark';
import { cn } from '../../lib/cn';
import { STAGE_ORDER } from '../workspace/stageMeta';
import { DemoDashboard } from './DemoDashboard';
import { DemoTour } from './DemoTour';
import { DemoWorkspace } from './DemoWorkspace';
import type { DemoProject } from './demoData';
import { useDemoStore } from './demoStore';
import { tourSeen } from './tourSteps';

/** A project's one-word state for the sidebar dot. */
function dot(p: DemoProject): string {
  if (STAGE_ORDER.some((s) => p.statuses[s] === 'in_progress'))
    return p.sim.test?.phase === 'repair' ? 'bg-warning' : 'bg-brand motion-safe:animate-pulse';
  if (STAGE_ORDER.some((s) => p.statuses[s] === 'awaiting_user')) return 'bg-warning';
  if (p.statuses.validate === 'complete') return 'bg-success';
  return 'bg-fg-faint';
}

/**
 * The public demo (`/demo`, `/demo/:projectId`): the BuildSmith app with sample projects, no
 * account and no server. Same shell, same stage navigator, a scripted run engine in place of
 * the API. A strip along the top says so, and offers the real thing.
 */
export default function DemoApp(): JSX.Element {
  const { projectId } = useParams();
  const projects = useDemoStore((s) => s.projects);
  const resumeAll = useDemoStore((s) => s.resumeAll);
  const stopAll = useDemoStore((s) => s.stopAll);
  const navigate = useNavigate();
  const reduced = useReducedMotion() ?? false;
  // The tour opens by itself on the first visit, and from "Take the tour" after that.
  const [touring, setTouring] = useState(() => !tourSeen());
  const project = projectId ? projects.find((p) => p.id === projectId) : undefined;

  useEffect(() => {
    resumeAll();
    return () => stopAll();
  }, [resumeAll, stopAll]);

  useEffect(() => {
    document.title = project ? `${project.name} · BuildSmith demo` : 'Demo · BuildSmith';
  }, [project]);

  if (projectId && !project) return <Navigate to="/demo" replace />;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-surface-canvas">
      <div
        data-tour="banner"
        className="relative flex shrink-0 items-center gap-3 overflow-hidden border-b border-brand/20 bg-brand/[0.08] px-4 py-2 text-[13px]"
      >
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-gradient-to-r from-transparent via-brand/10 to-transparent motion-reduce:hidden"
        />
        <Sparkles aria-hidden className="relative h-3.5 w-3.5 shrink-0 text-brand-text" />
        <p className="relative min-w-0 truncate text-fg">
          <span className="font-medium">Live demo</span>
          <span className="text-fg-muted"> · sample projects, nothing you do here is saved</span>
        </p>
        <div className="relative ml-auto flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setTouring(true)}
            className="flex items-center gap-1.5 text-fg-muted transition-colors hover:text-fg"
          >
            <Compass aria-hidden className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Take the tour</span>
            <span className="sm:hidden">Tour</span>
          </button>
          <Link to="/" className="hidden text-fg-muted transition-colors hover:text-fg sm:inline">
            Exit demo
          </Link>
          <Link
            to="/register"
            className="rounded-md bg-brand px-2.5 py-1 font-medium text-fg-inverted transition-colors hover:bg-brand-hover"
          >
            Create a free account
          </Link>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-60 shrink-0 flex-col border-r border-edge bg-surface lg:flex">
          <Link
            to="/"
            className="flex h-14 shrink-0 items-center gap-2.5 px-4"
            aria-label="BuildSmith home"
          >
            <BrandMark size={28} />
            <span className="text-[15px] font-medium tracking-[-0.02em] text-fg">BuildSmith</span>
            <span className="ml-auto rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-text">
              demo
            </span>
          </Link>

          <div className="px-2 pb-1 pt-1">
            <button
              type="button"
              onClick={() => navigate('/demo?new=1')}
              className="group/np flex h-9 w-full items-center gap-2 rounded-lg bg-brand px-3 text-sm font-medium text-fg-inverted transition-[background-color,transform] duration-150 hover:bg-brand-hover active:translate-y-px active:scale-[0.985] [@media(hover:hover)]:hover:-translate-y-px"
            >
              <Plus
                aria-hidden
                className="h-4 w-4 transition-transform duration-200 group-hover/np:rotate-90"
              />
              New project
            </button>
          </div>

          <nav
            data-tour="projects"
            className="min-h-0 flex-1 overflow-auto px-2 py-2"
            aria-label="Demo"
          >
            <NavLink
              to="/demo"
              end
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'font-medium text-brand-text'
                    : 'text-fg-muted hover:bg-surface-raised hover:text-fg',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <motion.span
                      layoutId="demo-nav-pill"
                      className="absolute inset-0 rounded-lg bg-brand/10 ring-1 ring-inset ring-brand/20"
                      transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
                    />
                  ) : null}
                  <LayoutGrid
                    aria-hidden
                    className="relative h-[18px] w-[18px]"
                    strokeWidth={1.75}
                  />
                  <span className="relative">Dashboard</span>
                </>
              )}
            </NavLink>

            <p className="px-3 pb-1 pt-5 text-[10px] font-semibold uppercase tracking-wider text-fg-faint">
              Projects
            </p>
            <ul className="space-y-0.5">
              <AnimatePresence initial={false}>
                {projects.map((p) => (
                  <motion.li
                    key={p.id}
                    layout
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <NavLink
                      to={`/demo/${p.id}`}
                      className={({ isActive }) =>
                        cn(
                          'relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors',
                          isActive
                            ? 'font-medium text-fg'
                            : 'text-fg-muted hover:bg-surface-raised hover:text-fg',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive ? (
                            <motion.span
                              layoutId="demo-nav-pill"
                              className="absolute inset-0 rounded-lg bg-surface-raised ring-1 ring-inset ring-edge"
                              transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
                            />
                          ) : null}
                          <span
                            aria-hidden
                            className={cn('relative h-2 w-2 shrink-0 rounded-full', dot(p))}
                          />
                          <span className="relative truncate">{p.name}</span>
                        </>
                      )}
                    </NavLink>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </nav>

          <div className="m-2 rounded-xl border border-edge bg-surface-sunken p-3">
            <p className="text-[13px] font-medium text-fg">Run this on your own app</p>
            <p className="mt-1 text-xs leading-relaxed text-fg-muted">
              Same six stages, your screenshots, real hosting.
            </p>
            <Link
              to="/register"
              className="mt-3 flex h-8 items-center justify-center rounded-lg border border-edge-strong bg-surface text-xs font-medium text-fg transition-colors hover:border-brand/50"
            >
              Create an account
            </Link>
          </div>
        </aside>

        <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-80"
            style={{
              background:
                'radial-gradient(60% 100% at 50% 0%, rgb(var(--ff-brand) / 0.07), transparent 70%)',
            }}
          />
          <header className="relative flex h-14 shrink-0 items-center justify-between gap-4 border-b border-edge bg-surface-canvas/80 px-4 backdrop-blur">
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              <Link to="/" className="mr-1 lg:hidden" aria-label="BuildSmith home">
                <BrandMark size={24} />
              </Link>
              {project ? (
                <>
                  <Link
                    to="/demo"
                    className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-fg-muted transition-colors hover:bg-surface-raised hover:text-fg"
                  >
                    <ArrowLeft aria-hidden className="h-3.5 w-3.5 lg:hidden" />
                    Projects
                  </Link>
                  <ChevronRight aria-hidden className="hidden h-3.5 w-3.5 text-fg-faint lg:block" />
                  <span className="hidden truncate font-medium text-fg lg:block">
                    {project.name}
                  </span>
                </>
              ) : (
                <span className="font-medium text-fg">Dashboard</span>
              )}
            </nav>
            <div className="flex items-center gap-3">
              <span className="hidden items-center gap-1.5 rounded-full border border-edge px-2.5 py-1 text-xs text-fg-muted sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                sample data
              </span>
              <ThemeToggle />
            </div>
          </header>

          <main className="relative min-h-0 flex-1 overflow-auto p-4 lg:p-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={project?.id ?? 'dashboard'}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="h-full"
              >
                {project ? <DemoWorkspace project={project} /> : <DemoDashboard />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
      <DemoTour open={touring} onClose={() => setTouring(false)} />
    </div>
  );
}
