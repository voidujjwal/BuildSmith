/**
 * Jump to a section on the landing page; instant under reduced motion. A pinned section sits
 * inside GSAP's pin spacer while it is held, so the spacer is the thing to scroll to.
 */
export function scrollToId(id: string, reduced: boolean): void {
  const el = document.getElementById(id);
  const parent = el?.parentElement;
  const target = parent?.classList.contains('pin-spacer') ? parent : el;
  target?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}
