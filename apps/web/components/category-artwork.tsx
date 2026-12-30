import type { EventCategorySlug } from '../lib/event-categories';

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const bar = (x: number, y: number) => `M${x} 100V${y + 6}a6 6 0 0 1 12 0V100z`;

const INK = 'fill-ink';
const WHITE = 'fill-white';

/** Path data and fill for each shape, back to front, in a 100 × 100 picture. */
const SHAPES: Record<
  EventCategorySlug,
  readonly (readonly [string, string])[]
> = {
  arts: [
    ['M8 50a42 42 0 0 1 84 0z', INK],
    ['M8 50h42a21 21 0 0 1 -42 0z', 'fill-category-food'],
    ['M50 50h42v42a42 42 0 0 1 -42 -42z', WHITE],
  ],
  food: [
    [circle(50, 50, 42), INK],
    [
      'M30 34C40 16 66 20 72 36C88 46 80 72 62 74C46 86 22 74 24 56C18 48 22 38 30 34z',
      WHITE,
    ],
    [circle(51, 50, 13), 'fill-category-games'],
  ],
  fitness: [
    [circle(72, 28, 15), 'fill-category-games'],
    ['M0 100V74L34 30L74 100z', WHITE],
    ['M30 100Q56 46 100 62V100z', INK],
  ],
  games: [
    ['M50 6L94 50L50 94L6 50z', INK],
    [
      circle(50, 26, 6) +
        circle(50, 74, 6) +
        circle(26, 50, 6) +
        circle(74, 50, 6) +
        circle(50, 50, 6),
      WHITE,
    ],
  ],
  learning: [
    ['M50 30Q30 16 8 26V80Q30 70 50 84z', WHITE],
    ['M50 30Q70 16 92 26V80Q70 70 50 84z', INK],
  ],
  music: [
    [circle(74, 26, 16), 'fill-category-arts'],
    [bar(8, 58) + bar(26, 30) + bar(44, 48) + bar(62, 62) + bar(80, 52), INK],
  ],
  community: [
    [`${circle(35, 32, 15)}M8 100V80a27 27 0 0 1 54 0V100z`, INK],
    [`${circle(68, 46, 13)}M44 100V88a24 24 0 0 1 48 0V100z`, WHITE],
  ],
};

/** Decorative: always show the category's name beside it, on the category's colour. */
export function CategoryArtwork({
  category,
}: Readonly<{ category: EventCategorySlug }>) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="block w-full overflow-hidden"
    >
      {SHAPES[category].map(([path, fill], index) => (
        <path
          key={path}
          d={path}
          className={`${fill} motion-safe:animate-art-in`}
          style={{ animationDelay: `${index * 80}ms` }}
        />
      ))}
    </svg>
  );
}
