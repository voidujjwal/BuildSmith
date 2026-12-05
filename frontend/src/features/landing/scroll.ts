/** Jump to a section on the landing page; instant under reduced motion. */
export function scrollToId(id: string, reduced: boolean): void {
  document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}
