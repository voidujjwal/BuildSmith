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
      className={cn('relative min-h-[100svh] pb-16 pt-24 lg:pb-20 lg:pt-[120px]', className)}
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
          data-reveal="support"
          className="mt-4 max-w-[36rem] text-base leading-[1.65] text-fg-muted sm:text-lg"
        >
          {lead}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The page's one filled button. Steps up 1px on hover, sinks on press, and its arrow travels 3px —
 * a link styled as a button (never a button nested inside a link).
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
  return (
    <Link
      to={to}
      className={cn(
        'group/cta inline-flex select-none items-center justify-center gap-2 rounded-lg bg-brand font-medium text-fg-inverted',
        'transition-[background-color,transform] duration-150 ease-out',
        'hover:-translate-y-px hover:bg-brand-hover active:translate-y-px active:scale-[0.985] active:duration-75',
        size === 'md' ? 'h-11 px-5 text-[15px]' : 'h-14 px-7 text-base',
        className,
      )}
    >
      {children}
      <ArrowRight
        aria-hidden
        className="h-4 w-4 transition-transform duration-150 group-hover/cta:translate-x-[3px]"
        strokeWidth={2}
      />
    </Link>
  );
}

/** The quiet second action: words with a line that draws in from the left on hover. */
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
    <span className="relative">
      {children}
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
      className={cn('shrink-0 object-contain', ink && 'dark:invert', className)}
      style={{ width: size, height: size }}
    />
  );
}
