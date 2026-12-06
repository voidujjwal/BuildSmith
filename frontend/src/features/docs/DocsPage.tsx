import { motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  Image as ImageIcon,
  KeyRound,
  Lock,
  Minus,
  Server,
  Users,
  Box,
  FileText,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { ThemeToggle } from '../../app/layout/ThemeToggle';
import { BrandMark } from '../../components/BrandMark';
import { cn } from '../../lib/cn';
import { useAuthStore } from '../../lib/stores/authStore';
import { CtaLink, ENTER_EASE, TextLink, ToolIcon, WRAP } from '../landing/primitives';
import { useSectionReveal } from '../landing/reveal';
import {
  DOC_SECTIONS,
  FAQ,
  GOOD_FIT,
  LIMIT_GROUPS,
  NOT_A_FIT,
  PRACTICES,
  REPAIR_GUARDS,
  STACK,
  type DocSectionId,
} from './docsContent';
import { Faq, LimitPanel, ReadingProgress, RepairLoop, Toc, useActiveSection } from './DocsParts';

/**
 * `/docs`: what to know before building with BuildSmith. Public, like the landing page.
 *
 * Plan (read surface): a short hero with the invite-only notice up front, then one long column of
 * sections with a sticky table of contents (a rail on desktop, a chip strip on phones).
 *
 * Motion, cast by role:
 *  - hero: one entrance on load. Heading words rise out of masks, then the lead, then the notice.
 *  - sections: the landing page's reveal (`useSectionReveal`): heading wave, support lift, cards fade.
 *  - limits: each number counts up once as it scrolls in (the explanation lives in the size).
 *  - repair: the loop draws itself in, then one pulse travels round it.
 *  - contents: the active marker slides on a spring; a reading-progress line fills under the nav.
 * Reduced motion keeps every state and drops the movement.
 */

const SECTION_IDS = DOC_SECTIONS.map((s) => s.id);

function scrollToSection(id: string, reduced: boolean): void {
  document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}

/* -------------------------------------------------------------------------------------------- */

function DocsNav({
  active,
  onGo,
}: {
  active: string;
  onGo: (id: DocSectionId) => void;
}): JSX.Element {
  const token = useAuthStore((s) => s.token);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = (): void => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 border-b bg-surface-canvas/95 backdrop-blur transition-colors duration-200',
        scrolled ? 'border-edge' : 'border-transparent',
      )}
    >
      <div className={cn(WRAP, 'flex h-16 items-center justify-between lg:h-[72px]')}>
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5" aria-label="BuildSmith home">
            <BrandMark size={28} />
            <span className="text-[17px] font-medium tracking-[-0.02em] text-fg">BuildSmith</span>
          </Link>
          <span aria-hidden className="h-5 w-px bg-edge" />
          <span className="text-[15px] text-fg-muted">Docs</span>
        </div>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Site">
          <Link
            to="/demo"
            className="hidden h-9 items-center rounded-lg px-3 text-sm text-fg-muted transition-colors hover:bg-surface-raised hover:text-fg sm:inline-flex"
          >
            Live demo
          </Link>
          <ThemeToggle />
          {token ? (
            <CtaLink to="/dashboard" className="h-9 pl-4 pr-0.5 text-sm">
              Dashboard
            </CtaLink>
          ) : (
            <Link
              to="/login"
              className="inline-flex h-9 items-center rounded-lg border border-edge-strong px-3.5 text-sm font-medium text-fg transition-colors hover:bg-surface-raised"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
      {/* Phone/tablet: the contents become a chip strip under the bar. */}
      <div className="border-t border-edge lg:hidden">
        <Toc items={DOC_SECTIONS} active={active} onGo={onGo} layout="chips" />
      </div>
      <ReadingProgress />
    </header>
  );
}

/* -------------------------------------------------------------------------------------------- */

const HERO_WORDS = 'Know the limits before you build.'.split(' ');

function Hero(): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  const rise = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, ease: ENTER_EASE, delay },
        };

  return (
    <section
      aria-labelledby="docs-h"
      className="relative overflow-hidden pb-14 pt-[10.5rem] lg:pb-20 lg:pt-[168px]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(55% 60% at 85% 0%, rgb(var(--ff-brand) / 0.14), transparent 70%), radial-gradient(35% 40% at 0% 30%, rgb(var(--ff-accent) / 0.06), transparent 70%)',
        }}
      />
      {/* A faint grid that fades out downward: the "blueprint" this page describes. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"
        style={{
          backgroundImage:
            'linear-gradient(rgb(var(--ff-edge) / 0.55) 1px, transparent 1px), linear-gradient(90deg, rgb(var(--ff-edge) / 0.55) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />
      <div className={cn(WRAP, 'relative')}>
        <h1
          id="docs-h"
          className="max-w-[14ch] text-[2.75rem] font-medium leading-[1] tracking-[-0.045em] text-fg sm:text-[4rem] lg:text-[5.25rem]"
        >
          {HERO_WORDS.map((word, i) => (
            <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
              <motion.span
                className="inline-block"
                initial={reduced ? false : { y: '110%', rotate: 5 }}
                animate={{ y: '0%', rotate: 0 }}
                transition={{ duration: 0.9, ease: ENTER_EASE, delay: 0.08 + i * 0.05 }}
                style={{ transformOrigin: '0% 100%' }}
              >
                {word}
                {i < HERO_WORDS.length - 1 ? ' ' : ''}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p
          {...rise(0.45)}
          className="mt-6 max-w-[38rem] text-lg leading-[1.6] text-fg-muted sm:text-xl"
        >
          What BuildSmith can make, how big your inputs can be, and where every run stops. Read it
          once before your first project.
        </motion.p>
        <motion.div {...rise(0.6)} className="mt-10">
          <InviteNotice />
        </motion.div>
      </div>
    </section>
  );
}

/**
 * The invite-only notice, shaped like a ticket: the main part says why accounts are by
 * invitation, and the tear-off stub holds the one thing anyone can do right now (the live demo).
 * Side by side from `sm`, stacked on phones, with the perforation turning to match.
 */
function InviteNotice(): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  return (
    <div className="relative grid max-w-[54rem] overflow-hidden rounded-2xl border border-edge-strong bg-surface-raised shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45)] sm:grid-cols-[minmax(0,1fr)_17rem]">
      {/* Notches where the stub tears off (top and bottom from sm; on phones, see the stub). */}
      <span
        aria-hidden
        className="absolute -top-3 right-[17rem] z-[1] hidden h-6 w-6 translate-x-1/2 rounded-full border border-edge-strong bg-surface-canvas sm:block"
      />
      <span
        aria-hidden
        className="absolute -bottom-3 right-[17rem] z-[1] hidden h-6 w-6 translate-x-1/2 rounded-full border border-edge-strong bg-surface-canvas sm:block"
      />

      <div className="p-5 sm:p-7">
        <p className="flex items-center gap-2.5 text-xl font-medium tracking-[-0.02em] text-fg">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E56515] text-white">
            <Lock className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden />
          </span>
          Invite only, for now
        </p>
        <p className="mt-3 max-w-[34rem] text-[15px] leading-[1.65] text-fg-muted">
          BuildSmith runs on a single instance, and every project gets a sandbox of its own. To keep
          runs fast for everyone already building, accounts are by invitation.
        </p>
        <TextLink
          href="#access"
          className="mt-4 text-[15px]"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('access', reduced);
          }}
        >
          Why invite only
        </TextLink>
      </div>

      <div className="relative flex flex-col justify-between gap-5 border-t border-dashed border-edge-strong bg-surface-canvas/40 p-5 sm:border-l sm:border-t-0 sm:p-7">
        <span
          aria-hidden
          className="absolute -left-3 top-0 h-6 w-6 -translate-y-1/2 rounded-full border border-edge-strong bg-surface-canvas sm:hidden"
        />
        <span
          aria-hidden
          className="absolute -right-3 top-0 h-6 w-6 -translate-y-1/2 rounded-full border border-edge-strong bg-surface-canvas sm:hidden"
        />
        <div>
          <p className="text-[13px] text-fg-subtle">Open to everyone</p>
          <p className="mt-1 text-lg font-medium tracking-[-0.015em] text-fg">The live demo</p>
          <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">
            Every stage of a run, with sample projects. No account needed.
          </p>
        </div>
        <CtaLink to="/demo" className="w-full justify-between">
          Try the live demo
        </CtaLink>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------- */

function DocSection({
  id,
  title,
  lead,
  children,
}: {
  id: DocSectionId;
  title: ReactNode;
  lead?: ReactNode;
  children: ReactNode;
}): JSX.Element {
  const ref = useRef<HTMLElement | null>(null);
  useSectionReveal(ref, { start: 'top 82%' });
  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={`${id}-h`}
      className="scroll-mt-32 border-t border-edge py-16 first:border-t-0 first:pt-0 lg:scroll-mt-28 lg:py-24"
    >
      <h2
        id={`${id}-h`}
        data-reveal="lead"
        className="max-w-[22ch] text-[1.875rem] font-medium leading-[1.08] tracking-[-0.03em] text-fg sm:text-[2.5rem]"
      >
        {title}
      </h2>
      {lead ? (
        <p
          data-reveal="words"
          className="mt-4 max-w-[40rem] text-base leading-[1.65] text-fg-muted sm:text-lg"
        >
          {lead}
        </p>
      ) : null}
      <div className="mt-10">{children}</div>
    </section>
  );
}

function AccessSection(): JSX.Element {
  const steps = [
    {
      icon: Server,
      title: 'One instance',
      body: 'The app, its rate limits and every run share one server.',
    },
    {
      icon: Box,
      title: 'A sandbox per project',
      body: 'Each project holds a container with 1 CPU and 1 GB of memory while it runs.',
    },
    {
      icon: Users,
      title: 'Limited seats',
      body: 'So we cap accounts, and every run keeps the room it needs.',
    },
  ];
  return (
    <DocSection
      id="access"
      title="Why BuildSmith is invite only"
      lead="It isn't a waitlist trick. It comes down to the hardware."
    >
      <ol className="grid rounded-2xl border border-edge bg-surface-raised/40 md:grid-cols-3">
        {steps.map((step, i) => {
          const Icon = step.icon;
          return (
            <li
              key={step.title}
              data-reveal="card"
              className="relative border-b border-edge p-6 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0"
            >
              <p className="flex items-center gap-3 text-lg font-medium tracking-[-0.015em] text-fg">
                <Icon className="h-5 w-5 shrink-0 text-brand-text" strokeWidth={1.75} aria-hidden />
                {step.title}
              </p>
              <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{step.body}</p>
              {i < steps.length - 1 ? (
                <span
                  aria-hidden
                  className="absolute -right-[8px] top-1/2 z-[1] hidden h-4 w-4 -translate-y-1/2 rotate-45 border-r border-t border-edge bg-surface-raised md:block"
                />
              ) : null}
            </li>
          );
        })}
      </ol>
      <div
        data-reveal="support"
        className="mt-6 flex flex-col gap-3 rounded-2xl border border-dashed border-edge-strong p-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="flex items-center gap-3 text-[15px] text-fg-muted">
          <KeyRound className="h-4 w-4 shrink-0 text-brand-text" aria-hidden />
          Already have an account? Sign in and pick up where you left off.
        </p>
        <TextLink to="/login">Sign in</TextLink>
      </div>
    </DocSection>
  );
}

function StackSection(): JSX.Element {
  return (
    <DocSection
      id="stack"
      title="What BuildSmith builds"
      lead="Every app starts from the same tested template. The stack is fixed, and that's on purpose: it's a big part of why first builds pass."
    >
      <div data-reveal="card" className="overflow-hidden rounded-2xl border border-edge">
        {STACK.map((row) => (
          <div
            key={row.layer}
            className="grid gap-3 border-b border-edge px-5 py-4 last:border-b-0 sm:grid-cols-[9rem_1fr_auto] sm:items-center sm:gap-6 sm:px-6"
          >
            <p className="text-sm font-medium text-fg-subtle">{row.layer}</p>
            <p className="text-[15px] text-fg">{row.items}</p>
            <div className="flex items-center gap-3">
              {row.icons.map(([name, label, ink]) => (
                <ToolIcon key={name + label} name={name} label={label} size={22} ink={ink} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        <FitList title="A good fit" items={GOOD_FIT} good />
        <FitList title="Not a fit today" items={NOT_A_FIT} />
      </div>
    </DocSection>
  );
}

function FitList({
  title,
  items,
  good = false,
}: {
  title: string;
  items: string[];
  good?: boolean;
}): JSX.Element {
  return (
    <div data-reveal="card" className="rounded-2xl border border-edge bg-surface-raised/40 p-6">
      <p className="text-[15px] font-medium text-fg">{title}</p>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-[15px] leading-snug text-fg-muted">
            <span
              className={cn(
                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                good ? 'bg-success/15 text-success' : 'bg-fg/10 text-fg-subtle',
              )}
            >
              {good ? (
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
              ) : (
                <Minus className="h-3 w-3" strokeWidth={3} aria-hidden />
              )}
            </span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function InputsSection(): JSX.Element {
  return (
    <DocSection
      id="inputs"
      title="Start from screenshots, a spec, or both"
      lead="Whatever you start from becomes requirements you can read, edit and approve before anything is built."
    >
      <div className="grid gap-3 md:grid-cols-2">
        <div data-reveal="card" className="rounded-2xl border border-edge bg-surface-raised/40 p-6">
          <div className="flex items-center gap-3">
            <ImageIcon className="h-5 w-5 text-brand-text" strokeWidth={1.75} aria-hidden />
            <p className="text-lg font-medium tracking-[-0.015em] text-fg">Screenshots</p>
          </div>
          {/* Eight frames, one per allowed screenshot. */}
          <div aria-hidden className="mt-6 grid grid-cols-4 gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[4/3] rounded-md border border-edge bg-surface-canvas p-1.5"
              >
                <div className="h-1 w-1/2 rounded-full bg-fg/15" />
                <div className="mt-1 h-1 w-3/4 rounded-full bg-fg/10" />
                <div
                  className={cn(
                    'mt-1.5 h-2 w-full rounded-sm',
                    i === 0 ? 'bg-brand/50' : 'bg-fg/[0.07]',
                  )}
                />
              </div>
            ))}
          </div>
          <ul className="mt-6 space-y-2 text-[15px] text-fg-muted">
            <li>
              <span className="text-fg">Up to 8</span> per design,{' '}
              <span className="text-fg">5 MB</span> each
            </li>
            <li>Any image format: PNG, JPG, WebP</li>
            <li>One screen per image, cropped to the app</li>
          </ul>
        </div>
        <div data-reveal="card" className="rounded-2xl border border-edge bg-surface-raised/40 p-6">
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-brand-text" strokeWidth={1.75} aria-hidden />
            <p className="text-lg font-medium tracking-[-0.015em] text-fg">A written spec</p>
          </div>
          <div className="mt-6 rounded-lg border border-edge bg-surface-canvas p-4 font-mono text-[13px] leading-[1.8] text-fg-muted">
            <p>
              <span className="text-success">✓</span> A user can add a habit with a daily target
            </p>
            <p>
              <span className="text-success">✓</span> A user can check in once per day per habit
            </p>
            <p>
              <span className="text-success">✓</span> Each habit shows its current streak
            </p>
            <p className="text-fg-subtle">✗ It should feel motivating</p>
          </div>
          <p className="mt-6 text-[15px] leading-relaxed text-fg-muted">
            Plain sentences, one behaviour each. A line a person can check becomes a test. A vague
            line can't, so rewrite it before you approve.
          </p>
        </div>
      </div>
    </DocSection>
  );
}

function LimitsSection(): JSX.Element {
  return (
    <DocSection
      id="limits"
      title="Limits at a glance"
      lead="These are the defaults a new instance runs with. An admin can raise or lower any of them."
    >
      <div className="space-y-4">
        {LIMIT_GROUPS.map((group) => (
          <LimitPanel key={group.id} group={group} />
        ))}
      </div>
    </DocSection>
  );
}

function RepairDocSection(): JSX.Element {
  return (
    <DocSection
      id="repair"
      title="How the repair loop knows when to stop"
      lead="When a test fails, an agent reads the failure, writes a small patch and re-runs every suite. Four guards keep it from looping forever."
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16">
        <div data-reveal="card">
          <RepairLoop />
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {REPAIR_GUARDS.map((guard) => (
            <li
              key={guard.title}
              data-reveal="support"
              className="rounded-2xl border border-edge bg-surface-raised/40 p-5"
            >
              <p className="text-[2.25rem] font-medium leading-none tracking-[-0.04em] text-fg">
                {guard.value}
              </p>
              <p className="mt-3 text-[15px] font-medium text-fg">{guard.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{guard.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </DocSection>
  );
}

function PracticeSection(): JSX.Element {
  return (
    <DocSection id="practice" title="Habits that make runs pass">
      <ol className="grid gap-px overflow-hidden rounded-2xl border border-edge bg-edge sm:grid-cols-2 lg:grid-cols-3">
        {PRACTICES.map((p) => (
          <li
            key={p.title}
            data-reveal="card"
            className="group/p bg-surface-canvas p-6 transition-colors duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-raised"
          >
            <p className="text-lg font-medium tracking-[-0.015em] text-fg">{p.title}</p>
            <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{p.body}</p>
          </li>
        ))}
      </ol>
    </DocSection>
  );
}

function FaqSection(): JSX.Element {
  return (
    <DocSection id="faq" title="Questions">
      <Faq items={FAQ} />
    </DocSection>
  );
}

/* -------------------------------------------------------------------------------------------- */

function DocsFooter(): JSX.Element {
  return (
    <footer className="relative overflow-hidden border-t border-edge bg-surface-sunken pb-10 pt-20 lg:pt-28">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 70% at 50% 100%, rgb(var(--ff-brand) / 0.16), transparent 70%)',
        }}
      />
      <div className={cn(WRAP, 'relative')}>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="max-w-[16ch] text-[2.25rem] font-medium leading-[1.04] tracking-[-0.04em] text-fg sm:text-[3rem]">
              See a whole run before you start.
            </h2>
            <p className="mt-4 max-w-[30rem] text-lg leading-[1.6] text-fg-muted">
              The live demo goes from requirements to a checked live URL with sample projects. No
              account, no invite.
            </p>
          </div>
          <CtaLink to="/demo" size="lg" className="w-full sm:w-auto">
            Try the live demo
          </CtaLink>
        </div>
        <div className="mt-16 flex flex-col gap-4 border-t border-edge pt-8 text-[13px] text-fg-subtle sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="flex items-center gap-2.5 text-fg">
            <BrandMark size={22} />
            <span className="text-[15px] font-medium tracking-[-0.02em]">BuildSmith</span>
          </Link>
          <p>Defaults as of the current release. © 2026 BuildSmith</p>
        </div>
      </div>
    </footer>
  );
}

export default function DocsPage(): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  const active = useActiveSection(SECTION_IDS);
  const go = (id: DocSectionId): void => scrollToSection(id, reduced);

  useEffect(() => {
    const prev = document.title;
    document.title = 'Docs · BuildSmith';
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div className="min-h-screen bg-surface-canvas">
      <a
        href="#docs-main"
        className="sr-only z-50 rounded-lg bg-brand px-4 py-2 text-fg-inverted focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <DocsNav active={active} onGo={go} />
      <Hero />
      <div className={cn(WRAP, 'grid gap-12 pb-24 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16')}>
        <aside className="hidden lg:block">
          <nav aria-label="On this page" className="sticky top-[112px]">
            <p className="mb-3 text-[13px] font-medium text-fg-subtle">On this page</p>
            <Toc items={DOC_SECTIONS} active={active} onGo={go} />
          </nav>
        </aside>
        <main id="docs-main" className="min-w-0">
          <AccessSection />
          <StackSection />
          <InputsSection />
          <LimitsSection />
          <RepairDocSection />
          <PracticeSection />
          <FaqSection />
        </main>
      </div>
      <DocsFooter />
    </div>
  );
}
