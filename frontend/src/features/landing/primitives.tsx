import { ArrowRight } from 'lucide-react';
import { useRef } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { cn } from '../../lib/cn';
import { useSectionReveal } from './reveal';

/**
 * Landing-page building blocks. Every section shares one content box (`Wrap`) so the left and
 * right edges line up all the way down the page: 1280px wide at most, 24px gutters on a phone,
 * 48px on a tablet, and the lines at x 80 / 1360 on a 1440 screen.
 */

export const WRAP = 'mx-auto w-[min(100%-3rem,1280px)] md:w-[min(100%-6rem,1280px)]';

/** The house entrance curve — settles without overshoot. */
export const ENTER_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * A page section exactly one screen tall on desktop; it grows on smaller screens rather than overlap.
 * Anything inside marked `data-reveal` enters once as the section scrolls in (see `reveal.ts`).
 */
export function Section({
  id,
  children,
  className,
  labelledBy,
}: {
  id: string;
  children: ReactNode;
  className?: string;
  labelledBy?: string;
}): JSX.Element {
  const ref = useRef<HTMLElement | null>(null);
  useSectionReveal(ref);
  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={labelledBy}
      className={cn('relative pb-16 lg:min-h-[100svh] pt-24 lg:pb-20 lg:pt-[120px]', className)}
    >
      <div className={cn(WRAP, 'relative z-[1]')}>{children}</div>
    </section>
  );
}

/** Section heading: 48px at desktop, medium weight, tight tracking — size carries it, not bold. */
export function SectionHeading({
  id,
  children,
  lead,
}: {
  id: string;
  children: ReactNode;
  lead?: ReactNode;
}): JSX.Element {
  return (
    <div className="max-w-[46rem]">
      <h2
        id={id}
        data-reveal="lead"
        className="text-[1.875rem] font-medium leading-[1.08] tracking-[-0.03em] text-fg sm:text-[2.5rem] lg:text-[3rem]"
      >
        {children}
      </h2>
      {lead ? (
        <p
          data-reveal="words"
          className="mt-4 max-w-[36rem] text-base leading-[1.65] text-fg-muted sm:text-lg"
        >
          {lead}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The main action. Minimal at rest: a flat brand fill with a faint top highlight and the arrow in a
 * small round well. On hover the label rolls up and is replaced by itself from below, the arrow
 * leaves to the right as a new one slides in from the left, and the button leans a few pixels toward
 * the pointer. It presses on click.
 */
export function CtaLink({
  to,
  children,
  size = 'md',
  className,
}: {
  to: string;
  children: ReactNode;
  size?: 'md' | 'lg';
  className?: string;
}): JSX.Element {
  const ref = useRef<HTMLAnchorElement | null>(null);
  function onPointerMove(event: React.PointerEvent<HTMLAnchorElement>): void {
    const el = ref.current;
    if (!el || event.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    const dx = ((event.clientX - r.left) / r.width - 0.5) * 6;
    const dy = ((event.clientY - r.top) / r.height - 0.5) * 4;
    el.style.setProperty('--pull-x', `${dx.toFixed(1)}px`);
    el.style.setProperty('--pull-y', `${dy.toFixed(1)}px`);
  }
  function onPointerLeave(): void {
    ref.current?.style.setProperty('--pull-x', '0px');
    ref.current?.style.setProperty('--pull-y', '0px');
  }
  return (
    <Link
      ref={ref}
      to={to}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={cn(
        'group/cta relative inline-flex select-none items-center justify-center gap-3 rounded-full bg-brand font-medium text-fg-inverted',
        'shadow-[inset_0_1px_0_rgb(255_255_255/0.28),0_1px_2px_rgb(0_0_0/0.25)]',
        '[transform:translate(var(--pull-x,0px),var(--pull-y,0px))] motion-reduce:[transform:none]',
        'transition-[transform,background-color] duration-200 ease-out hover:bg-brand-hover',
        'active:scale-[0.97] active:duration-75',
        size === 'md' ? 'h-11 pl-5 pr-1.5 text-[15px]' : 'h-14 pl-7 pr-2 text-base',
        className,
      )}
    >
      <span className="relative block overflow-hidden">
        <span className="block transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cta:-translate-y-full motion-reduce:transition-none">
          {children}
        </span>
        <span
          aria-hidden
          className="absolute inset-0 block translate-y-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cta:translate-y-0 motion-reduce:hidden"
        >
          {children}
        </span>
      </span>
      <span
        aria-hidden
        className={cn(
          'relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-fg-inverted/10',
          size === 'md' ? 'h-8 w-8' : 'h-10 w-10',
        )}
      >
        <ArrowRight
          className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cta:translate-x-[180%]"
          strokeWidth={2}
        />
        <ArrowRight
          className="absolute h-4 w-4 -translate-x-[180%] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cta:translate-x-0"
          strokeWidth={2}
        />
      </span>
    </Link>
  );
}

/** The quiet second action: words and a small arrow; on hover a line draws in from the left and the arrow steps forward. */
export function TextLink({
  href,
  to,
  onClick,
  children,
  className,
}: {
  /** An in-page anchor (`#stages`). */
  href?: string;
  /** An app route (`/demo`); rendered as a router link. */
  to?: string;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  children: ReactNode;
  className?: string;
}): JSX.Element {
  const cls = cn(
    'group/tl relative inline-flex h-11 items-center gap-2 text-[15px] font-medium text-fg',
    className,
  );
  const body = (
    <span className="relative inline-flex items-center gap-1.5">
      {children}
      <ArrowRight
        aria-hidden
        className="h-3.5 w-3.5 -translate-x-1 opacity-50 transition-[transform,opacity] duration-200 ease-out group-hover/tl:translate-x-0.5 group-hover/tl:opacity-100"
        strokeWidth={2}
      />
      <span aria-hidden className="absolute inset-x-0 -bottom-0.5 h-px bg-fg/25" />
      <span
        aria-hidden
        className="absolute inset-x-0 -bottom-0.5 h-px origin-right scale-x-0 bg-fg transition-transform duration-150 ease-out group-hover/tl:origin-left group-hover/tl:scale-x-100"
      />
    </span>
  );
  if (to) {
    return (
      <Link to={to} onClick={onClick} className={cls}>
        {body}
      </Link>
    );
  }
  return (
    <a href={href} onClick={onClick} className={cls}>
      {body}
    </a>
  );
}

/**
 * A real tool logo from `public/icons` (fetched by the design kit's icon resolver, CC0). Black
 * marks (Vercel, Render) flip to white on the dark theme; colour marks keep their own colours.
 */
export function ToolIcon({
  name,
  label,
  size = 20,
  ink = false,
  className,
}: {
  name: string;
  label: string;
  size?: number;
  ink?: boolean;
  className?: string;
}): JSX.Element {
  return (
    <img
      src={`/icons/${name}.svg`}
      alt={label}
      width={size}
      height={size}
      loading="lazy"
      // A mark that fails to load leaves its slot empty instead of a broken-image glyph.
      onError={(e) => {
        e.currentTarget.style.visibility = 'hidden';
      }}
      className={cn('shrink-0 object-contain', ink && 'dark:invert', className)}
      style={{ width: size, height: size }}
    />
  );
}
