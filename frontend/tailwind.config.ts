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
        // The hero's light pools drift slowly, never quite repeating with their offset delays.
        aurora: {
          '0%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(6%, 8%, 0) scale(1.15)' },
          '100%': { transform: 'translate3d(-4%, 3%, 0) scale(0.95)' },
        },
        // The hero's floor grid slides toward the viewer by exactly one cell, so it loops.
        'grid-flow': {
          from: { backgroundPosition: '0 0' },
          to: { backgroundPosition: '0 56px' },
        },
        // Hero status chips bob gently.
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        marquee: 'marquee 48s linear infinite',
        shimmer: 'shimmer 1.6s ease-in-out infinite',
        aurora: 'aurora 18s ease-in-out infinite alternate',
        'grid-flow': 'grid-flow 2.8s linear infinite',
        float: 'float 6s ease-in-out infinite',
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
