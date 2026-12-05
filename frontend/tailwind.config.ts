import type { Config } from 'tailwindcss';
import defaultTheme from 'tailwindcss/defaultTheme';
import plugin from 'tailwindcss/plugin';

import { CSS_VAR, cssVariables, dark, light, type ThemePalette } from './src/app/theme/palette';

/** Bind a palette token to a Tailwind color, preserving alpha utilities (`bg-surface/40`). */
const token = (key: keyof ThemePalette): string => `rgb(var(${CSS_VAR[key]}) / <alpha-value>)`;

// BuildSmith semantic theme, indigo/violet accents (IMPLEMENTATION_PLAN.md §4).
// Colors are NAMESPACED (surface-*, fg-*, edge-*) on purpose: registering bare names like
// `primary` or `subtle` lets `bg-primary` / `text-subtle` compile into nonsense silently.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // `.dark` kept alongside data-theme for third-party CSS that keys on the class.
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: token('surface'),
          canvas: token('canvas'),
          raised: token('raised'),
          overlay: token('overlay'),
          sunken: token('sunken'),
        },
        fg: {
          DEFAULT: token('fg'),
          muted: token('fgMuted'),
          subtle: token('fgSubtle'),
          faint: token('fgFaint'),
          inverted: token('fgInverted'),
        },
        edge: {
          DEFAULT: token('edge'),
          strong: token('edgeStrong'),
        },
        brand: {
          DEFAULT: token('brand'),
          hover: token('brandHover'),
          text: token('brandText'),
        },
        accent: token('accent'),
        success: token('success'),
        warning: token('warning'),
        danger: token('danger'),
        info: token('info'),
      },
      fontFamily: {
        sans: [
          '"Schibsted Grotesk Variable"',
          'Schibsted Grotesk',
          ...defaultTheme.fontFamily.sans,
        ],
        mono: ['"JetBrains Mono"', ...defaultTheme.fontFamily.mono],
      },
      keyframes: {
        // The tool strip: two identical runs side by side, slid one run's width, so it loops seamlessly.
        marquee: {
          from: { transform: 'translate3d(0, 0, 0)' },
          to: { transform: 'translate3d(-50%, 0, 0)' },
        },
        // A soft shine that crosses a surface once per cycle (the demo's running states).
        shimmer: {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(100%)' },
        },
      },
      animation: {
        marquee: 'marquee 48s linear infinite',
        shimmer: 'shimmer 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [
    // Emit the theme variables from palette.ts — tokens have exactly one source of truth.
    // Dark doubles as the `:root` fallback so anything outside the themed tree stays legible.
    plugin(({ addBase }) => {
      addBase({
        ':root, :root[data-theme="dark"]': cssVariables(dark),
        ':root[data-theme="light"]': cssVariables(light),
      });
    }),
  ],
} satisfies Config;
