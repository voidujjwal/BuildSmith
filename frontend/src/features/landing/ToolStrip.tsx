import { useReducedMotion } from 'framer-motion';

import { cn } from '../../lib/cn';
import { ToolIcon, WRAP } from './primitives';

/** The stack a generated app is written in, tested with and shipped to — the real marks. */
const TOOLS: Array<[icon: string, name: string, ink?: boolean]> = [
  ['react', 'React'],
  ['typescript-icon', 'TypeScript'],
  ['tailwindcss-icon', 'Tailwind CSS'],
  ['nodejs-icon', 'Node.js'],
  ['vitest', 'Vitest'],
  ['jest', 'Jest'],
  ['playwright', 'Playwright'],
  ['docker', 'Docker'],
  ['vercel', 'Vercel', true],
  ['render', 'Render', true],
  ['mongodb', 'MongoDB'],
  ['figma', 'Figma'],
];

function Run({ hidden }: { hidden?: boolean }): JSX.Element {
  return (
    <ul aria-hidden={hidden} className="flex shrink-0 items-center gap-12 pr-12">
      {TOOLS.map(([icon, name, ink]) => (
        <li
          key={icon}
          className="flex items-center gap-2.5 whitespace-nowrap text-[15px] text-fg-muted transition-colors duration-200 hover:text-fg"
        >
          <ToolIcon name={icon} label={hidden ? '' : name} size={22} ink={Boolean(ink)} />
          {name}
        </li>
      ))}
    </ul>
  );
}

/**
 * A slow strip of the tools every generated app is built on. It drifts one way, pauses while the
 * pointer is over it, fades out at both edges and stands still for anyone who asks for less motion.
 */
export function ToolStrip(): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  return (
    <section aria-label="The stack your app is built on" className="border-y border-edge py-8">
      <div className={cn(WRAP, 'flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-10')}>
        <p className="shrink-0 text-sm text-fg-subtle lg:w-56">
          Written in, tested with and shipped to the tools you already use
        </p>
        <div
          className="group/strip relative min-w-0 flex-1 overflow-hidden"
          style={{
            maskImage: 'linear-gradient(90deg, transparent, black 10%, black 90%, transparent)',
            WebkitMaskImage:
              'linear-gradient(90deg, transparent, black 10%, black 90%, transparent)',
          }}
        >
          <div
            className={cn(
              'flex',
              reduced
                ? 'flex-wrap gap-y-4'
                : 'w-max animate-marquee group-hover/strip:[animation-play-state:paused]',
            )}
          >
            <Run />
            {!reduced ? <Run hidden /> : null}
          </div>
        </div>
      </div>
    </section>
  );
}
