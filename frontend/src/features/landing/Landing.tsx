import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { ThemeToggle } from '../../app/layout/ThemeToggle';
import { BrandMark } from '../../components/BrandMark';
import { cn } from '../../lib/cn';
import { gsap, motionOK, safeAnimate, useGSAP } from '../../lib/gsap';
import { useAuthStore } from '../../lib/stores/authStore';
import { HeroSection } from './HeroSection';
import { OracleMoment } from './OracleMoment';
import { RepairSection } from './RepairSection';
import { ShipSection } from './ShipSection';
import { StagesSection } from './StagesSection';
import { ToolStrip } from './ToolStrip';
import { CtaLink, ENTER_EASE, TextLink, WRAP } from './primitives';
import { useSectionReveal } from './reveal';
import { scrollToId } from './scroll';

/**
 * The public face of BuildSmith (`/`).
 *
 * Plan (software page, one section per screen):
 *  hero — collage: the workspace window on a lit frame, one looping repair card; parallax on exit
 *  strip — the stack every generated app is built on, real marks, drifting
 *  #stages — the six stages; pinned on desktop, scroll steps through them from Requirements
 *  #repair — the bounded loop and its four guards, with a pulsing lane diagram
 *  #oracle — dealt moment (letters-assemble): "Tests are the oracle."
 *  #ship — sandbox, hosting and live checks, with real tool marks
 *  footer — close (big button) and the links, on a lit ground; the wordmark rises as you arrive
 *
 * Motion: every section enters once on scroll (`reveal.ts`), the nav tracks reading progress and
 * the section in view, and the live demo (`/demo`) is one click from the hero, nav and close.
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
  active,
  onNavigate,
}: {
  id: string;
  label: string;
  active: boolean;
  onNavigate: () => void;
}): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  return (
    <a
      href={`#${id}`}
      aria-current={active ? 'location' : undefined}
      onClick={(e) => {
        e.preventDefault();
        onNavigate();
        scrollToId(id, reduced);
      }}
      className={cn(
        'group/nav relative rounded-full px-3.5 py-2 text-sm transition-colors duration-150',
        active ? 'text-fg' : 'text-fg-muted hover:text-fg',
      )}
    >
      {active ? (
        <motion.span
          layoutId="nav-active"
          aria-hidden
          className="absolute inset-0 rounded-full bg-surface-raised ring-1 ring-inset ring-edge"
          transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
        />
      ) : null}
      <span className="relative">{label}</span>
    </a>
  );
}

/** Which of the page's sections holds the middle of the screen right now (null over the hero). */
function useActiveSection(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) seen.set(entry.target.id, entry.isIntersecting);
        setActive(ids.find((id) => seen.get(id)) ?? null);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

const NAV_IDS = ['stages', 'repair', 'ship'];

function Nav(): JSX.Element {
  const token = useAuthStore((s) => s.token);
  const reduced = useReducedMotion() ?? false;
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const activeSection = useActiveSection(NAV_IDS);
  // A hairline along the nav's lower edge that fills as you read down the page.
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 40,
    restDelta: 0.001,
  });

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
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-0.5 md:flex"
          aria-label="Page sections"
        >
          {NAV_LINKS.map(([id, label]) => (
            <NavWord
              key={id}
              id={id}
              label={label}
              active={activeSection === id}
              onNavigate={() => undefined}
            />
          ))}
          <Link
            to="/demo"
            className="group/demo ml-1 flex items-center gap-2 rounded-full px-3.5 py-2 text-sm text-fg-muted transition-colors hover:text-fg"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-brand/60 motion-safe:animate-ping" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand" />
            </span>
            Live demo
          </Link>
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

      <motion.span
        aria-hidden
        style={{ scaleX: reduced ? scrollYProgress : smoothProgress }}
        className={cn(
          'absolute inset-x-0 -bottom-px h-px origin-left bg-brand transition-opacity duration-300',
          scrolled ? 'opacity-100' : 'opacity-0',
        )}
      />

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
              <Link
                to="/demo"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 border-b border-edge py-4 text-2xl font-medium tracking-[-0.02em] text-fg"
              >
                Live demo
                <span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs font-medium tracking-normal text-brand-text">
                  no sign-up
                </span>
              </Link>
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
  const ref = useRef<HTMLElement | null>(null);
  useSectionReveal(ref);

  // The wordmark at the foot of the page rises into place over the last stretch of scroll.
  useGSAP(
    () => {
      const root = ref.current;
      if (!motionOK() || !root) return;
      return safeAnimate('footer wordmark', () => {
        gsap.fromTo(
          '[data-wordmark]',
          { yPercent: 55, opacity: 0.15 },
          {
            yPercent: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '[data-wordmark]',
              start: 'top bottom',
              end: 'bottom bottom',
              scrub: 0.4,
            },
          },
        );
      });
    },
    { scope: ref },
  );

  return (
    <footer
      ref={ref}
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
            data-reveal="lead"
            className="max-w-[18ch] text-[2.5rem] font-medium leading-[1.02] tracking-[-0.045em] text-fg sm:text-[3.5rem] lg:text-[5rem]"
          >
            Start with a screenshot. End with a URL.
          </h2>
          <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <p data-reveal="support" className="max-w-[32rem] text-lg leading-[1.6] text-fg-muted">
              Open a project, drop in a screenshot or a spec, and approve each stage as the run
              reaches it.
            </p>
            <div
              data-reveal="support"
              className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-6"
            >
              <TextLink to="/demo" className="justify-center">
                Try the live demo first
              </TextLink>
              <CtaLink
                to={token ? '/dashboard' : '/register'}
                size="lg"
                className="w-full sm:w-auto"
              >
                {token ? 'Open your dashboard' : 'Start a project'}
              </CtaLink>
            </div>
          </div>
        </div>

        <div className="mt-auto pt-20">
          <div
            data-reveal="deco"
            className="grid gap-10 border-t border-edge pt-10 sm:grid-cols-2 lg:grid-cols-12"
          >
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
              <FooterRoute to="/demo" label="Live demo" />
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
      <div aria-hidden className="relative z-[1] mt-10 overflow-hidden">
        <p
          data-wordmark
          className="select-none whitespace-nowrap bg-gradient-to-b from-fg/20 via-fg/[0.08] to-transparent bg-clip-text text-center text-[clamp(4rem,16vw,15rem)] font-medium leading-[0.8] tracking-[-0.06em] text-transparent"
        >
          BuildSmith
        </p>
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
        <ToolStrip />
        <StagesSection />
        <RepairSection />
        <OracleMoment />
        <ShipSection />
      </main>
      <ClosingFooter />
    </div>
  );
}
