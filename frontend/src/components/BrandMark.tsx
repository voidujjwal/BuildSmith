/**
 * The BuildSmith mark: the Maker's Stamp.
 *
 * A smith strikes a maker's mark into finished work; BuildSmith's is an octagonal stamp with `</>`
 * punched through it (real holes, so the surface shows inside). This is the small-size cut of the
 * mark (heavier strokes, wider gaps), drawn for UI sizes up to ~32px. Ember `#E56515` is the fixed
 * logo colour in both themes (5.1:1 on the dark canvas, 3.4:1 on white — fine for a graphic).
 *
 * `size` keeps the old square tile's API for the existing call sites; the stamp is wider than
 * tall (232 × 160), so it renders 1.2 × `size` wide to carry the same visual weight beside the name.
 */
const STAMP_PATH =
  'M46 46H210L244 80V172L210 206H46L12 172V80Z' +
  'M80 76L30 126L80 176V144.89L61.11 126L80 107.11Z' +
  'M176 76L226 126L176 176V144.89L194.89 126L176 107.11Z' +
  'M131.08 72H153.86L124.92 180H102.14Z';

export function BrandMark({ size = 28 }: { size?: number }): JSX.Element {
  const width = size * 1.2;
  return (
    <svg
      aria-hidden
      className="shrink-0"
      width={width}
      height={(width * 160) / 232}
      viewBox="12 46 232 160"
    >
      <path fill="#E56515" fillRule="evenodd" d={STAMP_PATH} />
    </svg>
  );
}
