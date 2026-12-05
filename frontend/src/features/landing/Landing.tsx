import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { ThemeToggle } from '../../app/layout/ThemeToggle';
import { BrandMark } from '../../components/BrandMark';
import { cn } from '../../lib/cn';
import { useAuthStore } from '../../lib/stores/authStore';
import { HeroSection } from './HeroSection';
import { OracleMoment } from './OracleMoment';
import { RepairSection } from './RepairSection';
import { ShipSection } from './ShipSection';
import { StagesSection } from './StagesSection';
import { CtaLink, ENTER_EASE, WRAP } from './primitives';
import { scrollToId } from './scroll';

/**
 * The public face of BuildSmith (`/`).
 *
 * Plan (software page, one section per screen):
 *  hero — collage: the workspace window on a lit frame, one looping repair card
 *  #stages — the six stages as tabs, each with its real artifact
 *  #repair — the bounded loop and its four guards, with a pulsing lane diagram
 *  #oracle — dealt moment (letters-assemble): "Tests are the oracle."
 *  #ship — sandbox, hosting and live checks, with real tool marks
 *  footer — close (big button) and the links, on a lit ground
 *
 * Copy discipline: no invented logos, testimonials or metrics. Numbers inside the UI mock-ups are an
 * example run; every claim in running text is a real property of the system.
 */

const NAV_LINKS: Array<[string, string]> = [
  ['stages', 'Stages'],
  ['repair', 'Repair loop'],
  ['ship', 'Deploy'],
];

function NavWord({
  id,
  label,
  onNavigate,
}: {
  id: string;
  label: string;
  onNavigate: () => void;
}): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  return (
    <a
      href={`#${id}`}
      onClick={(e) => {
        e.preventDefault();
        onNavigate();
        scrollToId(id, reduced);
      }}
      className="group/nav relative px-3 py-2 text-sm text-fg-muted transition-colors duration-150 hover:text-fg"
    >
      {label}
      <span
        aria-hidden
        className="absolute inset-x-3 bottom-1 h-px origin-right scale-x-0 bg-fg transition-transform duration-150 ease-out group-hover/nav:origin-left group-hover/nav:scale-x-100"
      />
    </a>
  );
}

function Nav(): JSX.Element {
  const token = useAuthStore((s) => s.token);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = (): void => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 border-b bg-surface-canvas transition-colors duration-200',
        scrolled ? 'border-edge' : 'border-transparent',
      )}
    >
      <div className={cn(WRAP, 'flex h-16 items-center justify-between lg:h-[72px]')}>
        <Link to="/" className="flex items-center gap-2.5" aria-label="BuildSmith home">
          <BrandMark size={28} />
          <span className="text-[17px] font-medium tracking-[-0.02em] text-fg">BuildSmith</span>
        </Link>

        <nav
          className="absolute left-1/2 hidden -translate-x-1/2 items-center md:flex"
          aria-label="Page sections"
        >
          {NAV_LINKS.map(([id, label]) => (
            <NavWord key={id} id={id} label={label} onNavigate={() => undefined} />
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {token ? (
            <CtaLink to="/dashboard" className="hidden h-9 px-4 text-sm sm:inline-flex">
              Open dashboard
            </CtaLink>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden h-9 items-center rounded-lg px-3 text-sm text-fg-muted transition-colors hover:bg-surface-raised hover:text-fg sm:inline-flex"
              >
                Sign in
              </Link>
              <CtaLink to="/register" className="hidden h-9 px-4 text-sm sm:inline-flex">
                Start a project
              </CtaLink>
            </>
          )}
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-fg md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <X className="h-5 w-5" aria-hidden />
            ) : (
              <Menu className="h-5 w-5" aria-hidden />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: ENTER_EASE }}
            className="fixed inset-x-0 bottom-0 top-16 z-40 bg-surface-canvas md:hidden"
          >
            <nav className={cn(WRAP, 'flex flex-col pt-6')} aria-label="Menu">
              {NAV_LINKS.map(([id, label]) => (
                <a
                  key={id}
                  href={`#${id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setOpen(false);
                    scrollToId(id, true);
                  }}
                  className="border-b border-edge py-4 text-2xl font-medium tracking-[-0.02em] text-fg"
                >
                  {label}
                </a>
              ))}
              <div className="mt-8 flex flex-col gap-3">
                <CtaLink to={token ? '/dashboard' : '/register'} className="w-full">
                  {token ? 'Open dashboard' : 'Start a project'}
                </CtaLink>
                {!token ? (
                  <Link
                    to="/login"
                    className="flex h-11 items-center justify-center rounded-lg border border-edge-strong text-[15px] font-medium text-fg"
                  >
                    Sign in
                  </Link>
                ) : null}
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function ClosingFooter(): JSX.Element {
  const token = useAuthStore((s) => s.token);
  const reduced = useReducedMotion() ?? false;
  return (
    <footer
      id="contact"
      aria-labelledby="close-h"
      className="relative flex min-h-[100svh] flex-col overflow-hidden bg-surface-sunken pb-10 pt-24 lg:pt-[120px]"
    >
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(70% 55% at 50% 100%, rgb(var(--ff-brand) / 0.22), transparent 70%), radial-gradient(40% 40% at 0% 0%, rgb(var(--ff-accent) / 0.08), transparent 70%)',
        }}
      />
      <div className={cn(WRAP, 'relative z-[1] flex flex-1 flex-col')}>
        <div>
          <h2
            id="close-h"
            className="max-w-[18ch] text-[2.5rem] font-medium leading-[1.02] tracking-[-0.045em] text-fg sm:text-[3.5rem] lg:text-[5rem]"
          >
            Start with a screenshot. End with a URL.
          </h2>
          <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[32rem] text-lg leading-[1.6] text-fg-muted">
              Open a project, drop in a screenshot or a spec, and approve each stage as the run
              reaches it.
            </p>
            <CtaLink to={token ? '/dashboard' : '/register'} size="lg" className="w-full sm:w-auto">
              {token ? 'Open your dashboard' : 'Start a project'}
            </CtaLink>
          </div>
        </div>

        <div className="mt-auto pt-20">
          <div className="grid gap-10 border-t border-edge pt-10 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
                }}
                className="flex items-center gap-2.5"
              >
                <BrandMark size={28} />
                <span className="text-[17px] font-medium tracking-[-0.02em] text-fg">
                  BuildSmith
                </span>
              </a>
              <p className="mt-4 max-w-[22rem] text-[15px] leading-relaxed text-fg-muted">
                Requirements, design, build, test, deploy and validate. In any order you like.
              </p>
            </div>
            <FooterColumn title="Product">
              {NAV_LINKS.map(([id, label]) => (
                <FooterAnchor key={id} id={id} label={label} />
              ))}
            </FooterColumn>
            <FooterColumn title="Account">
              {token ? (
                <FooterRoute to="/dashboard" label="Dashboard" />
              ) : (
                <>
                  <FooterRoute to="/login" label="Sign in" />
                  <FooterRoute to="/register" label="Create an account" />
                </>
              )}
            </FooterColumn>
          </div>
          <div className="mt-10 flex flex-col gap-2 text-[13px] text-fg-subtle sm:flex-row sm:justify-between">
            <p>© 2026 BuildSmith · v{__APP_VERSION__}</p>
            <p>
              Product names and logos are trademarks of their owners. Icons: gilbarbara/logos,
              Simple Icons (CC0).
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): JSX.Element {
  return (
    <div className="lg:col-span-3">
      <p className="text-[13px] font-medium text-fg-subtle">{title}</p>
      <ul className="mt-3 space-y-1">{children}</ul>
    </div>
  );
}

const footerLink =
  'group/fl relative inline-flex min-h-[44px] items-center text-[15px] text-fg-muted transition-colors hover:text-fg';
const footerLine = (
  <span
    aria-hidden
    className="absolute inset-x-0 bottom-2.5 h-px origin-right scale-x-0 bg-fg transition-transform duration-150 group-hover/fl:origin-left group-hover/fl:scale-x-100"
  />
);

function FooterAnchor({ id, label }: { id: string; label: string }): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  return (
    <li>
      <a
        href={`#${id}`}
        onClick={(e) => {
          e.preventDefault();
          scrollToId(id, reduced);
        }}
        className={footerLink}
      >
        {label}
        {footerLine}
      </a>
    </li>
  );
}

function FooterRoute({ to, label }: { to: string; label: string }): JSX.Element {
  return (
    <li>
      <Link to={to} className={footerLink}>
        {label}
        {footerLine}
      </Link>
    </li>
  );
}

export default function Landing(): JSX.Element {
  return (
    <div className="min-h-screen bg-surface-canvas">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-brand px-4 py-2 text-fg-inverted focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <HeroSection />
        <StagesSection />
        <RepairSection />
        <OracleMoment />
        <ShipSection />
      </main>
      <ClosingFooter />
    </div>
  );
}
