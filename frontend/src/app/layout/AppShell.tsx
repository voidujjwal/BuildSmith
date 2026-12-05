import { motion } from 'framer-motion';
import {
  ChartNoAxesColumn,
  LayoutGrid,
  LogOut,
  PanelLeft,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { BrandMark } from '../../components/BrandMark';
import { Kbd } from '../../components/ui';
import { CommandPalette } from '../CommandPalette';
import { cn } from '../../lib/cn';
import { EASE_OUT, gsap, motionOK, useGSAP } from '../../lib/gsap';
import { EASE } from '../../lib/motion';
import { useAuthStore } from '../../lib/stores/authStore';
import { useRealtimeStore } from '../../lib/stores/realtimeStore';
import { useUiStore } from '../../lib/stores/uiStore';
import { ThemeToggle } from './ThemeToggle';

const rtLabel: Record<string, string> = {
  open: 'live',
  connecting: 'connecting',
  closed: 'offline',
};
const rtDot: Record<string, string> = {
  open: 'bg-success',
  connecting: 'bg-warning animate-pulse',
  closed: 'bg-fg-faint',
};

interface NavItem {
  to: string;
  label: string;
  end: boolean;
  icon: LucideIcon;
  adminOnly?: boolean;
}

const nav: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', end: true, icon: LayoutGrid },
  { to: '/eval', label: 'Evaluation', end: false, icon: ChartNoAxesColumn },
  { to: '/settings', label: 'Settings', end: false, icon: Settings2 },
  { to: '/admin', label: 'Admin', end: false, icon: ShieldCheck, adminOnly: true },
];

export function AppShell(): JSX.Element {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const requestNewProject = useUiStore((s) => s.requestNewProject);
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const rtStatus = useRealtimeStore((s) => s.status);
  const navigate = useNavigate();
  const location = useLocation();
  const mainRef = useRef<HTMLDivElement | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // ⌘K / Ctrl+K opens the palette anywhere in the app — except inside Monaco, which owns chords.
  useEffect(() => {
    function onKey(event: KeyboardEvent): void {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        if ((event.target as HTMLElement | null)?.closest?.('.monaco-editor')) return;
        event.preventDefault();
        setPaletteOpen((v) => !v);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Each route change re-enters the content with a short rise — the shell itself never moves.
  useGSAP(
    () => {
      if (!motionOK() || !mainRef.current) return;
      gsap.fromTo(
        mainRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.35, ease: EASE_OUT, clearProps: 'transform' },
      );
    },
    { dependencies: [location.pathname] },
  );

  function logout(): void {
    clear();
    navigate('/login');
  }

  function newProject(): void {
    if (location.pathname !== '/dashboard') navigate('/dashboard');
    // Let the dashboard mount first so it sees the tick change and opens its dialog.
    window.setTimeout(requestNewProject, 0);
  }

  return (
    <div className="flex h-screen overflow-hidden bg-surface-canvas">
      <aside
        className={cn(
          'relative flex shrink-0 flex-col border-r border-edge bg-surface transition-all duration-200',
          collapsed ? 'w-16' : 'w-56',
        )}
      >
        <div
          className={cn(
            'relative flex h-14 shrink-0 items-center gap-2.5',
            collapsed ? 'justify-center px-0' : 'px-4',
          )}
        >
          <BrandMark size={28} />
          {!collapsed ? (
            <span className="text-[15px] font-medium tracking-[-0.02em] text-fg">BuildSmith</span>
          ) : null}
        </div>

        <div className={cn('relative px-2 pb-1 pt-1', collapsed && 'flex justify-center')}>
          <button
            type="button"
            onClick={newProject}
            title="New project"
            data-testid="sidebar-new-project"
            className={cn(
              'group/np flex h-9 items-center gap-2 rounded-lg bg-brand text-sm font-medium text-fg-inverted transition-[background-color,transform] duration-150',
              '[@media(hover:hover)]:hover:-translate-y-px hover:bg-brand-hover active:translate-y-px active:scale-[0.985]',
              collapsed ? 'w-9 justify-center' : 'w-full px-3',
            )}
          >
            <Plus
              aria-hidden
              className="h-4 w-4 transition-transform duration-200 group-hover/np:rotate-90"
              strokeWidth={2}
            />
            {!collapsed ? <span>New project</span> : null}
          </button>
        </div>

        <nav className="relative flex-1 space-y-0.5 px-2 py-2">
          {!collapsed ? (
            <p className="px-3 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-fg-faint">
              Workspace
            </p>
          ) : null}
          {nav
            .filter((item) => !item.adminOnly || user?.role === 'admin')
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={item.label}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                    collapsed && 'justify-center',
                    isActive
                      ? 'font-medium text-brand-text'
                      : 'text-fg-muted hover:bg-surface-raised hover:text-fg',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      // One shared pill slides between items rather than blinking in per link.
                      <motion.span
                        layoutId="sidebar-active-pill"
                        aria-hidden
                        className="absolute inset-0 rounded-lg bg-brand/10 ring-1 ring-inset ring-brand/20"
                        transition={{ duration: 0.25, ease: EASE }}
                      />
                    ) : null}
                    <item.icon
                      aria-hidden
                      className="relative h-[18px] w-[18px] shrink-0"
                      strokeWidth={1.75}
                    />
                    {!collapsed ? <span className="relative truncate">{item.label}</span> : null}
                  </>
                )}
              </NavLink>
            ))}
        </nav>

        <div className="relative shrink-0 border-t border-edge p-2">
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-lg px-2 py-2',
              collapsed && 'flex-col px-0',
            )}
          >
            <span
              aria-hidden
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-accent text-xs font-semibold text-fg-inverted"
            >
              {(user?.email ?? '?').charAt(0).toUpperCase()}
            </span>
            {!collapsed ? (
              <span className="min-w-0 flex-1">
                <span data-testid="current-user" className="block truncate text-[13px] text-fg">
                  {user?.email}
                </span>
                <span
                  className="block text-[11px] text-fg-faint"
                  title={`BuildSmith v${__APP_VERSION__}`}
                  data-testid="app-version"
                >
                  {user?.role === 'admin' ? 'Admin · ' : ''}v{__APP_VERSION__}
                </span>
              </span>
            ) : null}
            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              title="Log out"
              className="rounded-md p-1.5 text-fg-subtle transition-colors hover:bg-surface-raised hover:text-fg"
            >
              <LogOut aria-hidden className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>

      {/* The ambient layer lives on the non-scrolling column, not inside `main`: anchored to the
          scroll container it would slide away on a long page, taking the pointer glow with it. */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* One still pool of brand light at the top — the workspace stays calm under it. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-80"
          style={{
            background:
              'radial-gradient(60% 100% at 50% 0%, rgb(var(--ff-brand) / 0.07), transparent 70%)',
          }}
        />

        <header className="relative flex h-14 shrink-0 items-center justify-between gap-4 border-b border-edge bg-surface-canvas/80 px-4 backdrop-blur">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label="Toggle sidebar"
              onClick={toggleSidebar}
              className="rounded-lg p-2 text-fg-muted transition-colors hover:bg-surface-raised hover:text-fg"
            >
              <PanelLeft aria-hidden className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              data-testid="command-trigger"
              onClick={() => setPaletteOpen(true)}
              className="hidden h-8 w-56 items-center gap-2 rounded-lg border border-edge bg-surface-raised/60 px-2.5 text-xs text-fg-subtle transition-colors hover:border-edge-strong hover:text-fg-muted md:flex"
            >
              <Search aria-hidden className="h-3.5 w-3.5 shrink-0" />
              <span className="flex-1 truncate text-left">Search or jump to…</span>
              <Kbd>Ctrl K</Kbd>
            </button>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span
              className="flex items-center gap-1.5 rounded-full border border-edge px-2.5 py-1 text-xs text-fg-muted"
              title="Realtime connection"
              data-testid="rt-status"
            >
              <span className={`h-1.5 w-1.5 rounded-full ${rtDot[rtStatus]}`} aria-hidden />
              {rtLabel[rtStatus]}
            </span>
            <ThemeToggle />
          </div>
        </header>

        <main data-app-scroll className="relative min-h-0 flex-1 overflow-auto p-6">
          <div ref={mainRef} className="h-full">
            <Outlet />
          </div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
