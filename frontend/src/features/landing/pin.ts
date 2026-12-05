/**
 * Where the scroll-through sections lock in place.
 *
 * On a desktop screen the whole section pins at the top. On a phone or tablet the heading scrolls
 * past first and only the interactive block (tabs and panel, or step track and window) pins just
 * under the fixed header, so it fits a phone screen. A block still too tall for the screen is
 * left unpinned and falls back to tapping or autoplay.
 */
export const PIN_DESK =
  '(min-width: 1024px) and (min-height: 740px) and (prefers-reduced-motion: no-preference)';
export const PIN_PHONE =
  '(max-width: 1023px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)';

/** Space the phone pin leaves for the fixed header, in px. */
export const PHONE_PIN_TOP = 72;

/** True when a phone block fits between the header and the bottom of the screen. */
export function fitsPhone(el: HTMLElement): boolean {
  return el.offsetHeight <= window.innerHeight - PHONE_PIN_TOP - 12;
}
