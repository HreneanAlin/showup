/** How each initial event category looks. The names are the ones in GLOSSARY.md. */
export const EVENT_CATEGORIES = [
  {
    slug: 'music',
    name: 'Music & Nightlife',
    background: 'bg-category-music',
  },
  { slug: 'food', name: 'Food & Drink', background: 'bg-category-food' },
  {
    slug: 'fitness',
    name: 'Fitness & Outdoors',
    background: 'bg-category-fitness',
  },
  { slug: 'arts', name: 'Arts & Culture', background: 'bg-category-arts' },
  { slug: 'games', name: 'Games & Hobbies', background: 'bg-category-games' },
  {
    slug: 'learning',
    name: 'Learning & Networking',
    background: 'bg-category-learning',
  },
  {
    slug: 'community',
    name: 'Community & Volunteering',
    background: 'bg-category-community',
  },
] as const;

export type EventCategorySlug = (typeof EVENT_CATEGORIES)[number]['slug'];
