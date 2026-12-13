import { BookMarked, Cookie, Sparkles, Truck } from 'lucide-react';
import type { BookCategory } from '../types/book';

interface EditorialHighlightsProps {
  onSelectCategory: (category: BookCategory) => void;
}

const CURATED_SHELVES: {
  title: string;
  subtitle: string;
  category: BookCategory;
  countLabel: string;
  accent: string;
}[] = [
  {
    title: 'Literary Fiction',
    subtitle: 'Quietly devastating novels & modern classics',
    category: 'Fiction',
    countLabel: 'Archival Hardcovers',
    accent: '#B85028',
  },
  {
    title: 'Speculative & Sci-Fi',
    subtitle: 'Atmospheric worlds & deep-space mysteries',
    category: 'Sci-Fi',
    countLabel: 'Award Contenders',
    accent: '#1E3A5F',
  },
  {
    title: 'Design & Architecture',
    subtitle: 'Swiss typography, craft & spatial studies',
    category: 'Design',
    countLabel: 'Illustrated Monographs',
    accent: '#2B4C3F',
  },
  {
    title: 'Poetry & Philosophy',
    subtitle: 'Pocket editions for slow Sunday reading',
    category: 'Poetry',
    countLabel: 'Small Press Editions',
    accent: '#7A2E2E',
  },
];

const STORE_PILLARS = [
  {
    icon: BookMarked,
    title: 'Curated Independent Press',
    description: 'Sewn bindings & enduring prose',
  },
  {
    icon: Truck,
    title: 'Free Shipping Over $45',
    description: 'Plastic-free dispatch in 24h',
  },
  {
    icon: Cookie,
    title: 'Synced Reading Bag',
    description: 'Saved across sessions & devices',
  },
  {
    icon: Sparkles,
    title: '10% Welcome Code',
    description: 'Use READ10 inside your bag',
  },
];

export function EditorialHighlights({
  onSelectCategory,
}: EditorialHighlightsProps) {
  const handleShelfClick = (category: BookCategory) => {
    onSelectCategory(category);
    const el = document.getElementById('catalog');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="collections"
      className="mx-auto max-w-[1440px] px-3 py-3 sm:px-5 lg:px-6"
    >
      {/* Curated Shelves Strip — tight architectural grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CURATED_SHELVES.map((shelf) => (
          <button
            key={shelf.title}
            type="button"
            onClick={() => handleShelfClick(shelf.category)}
            className="group flex cursor-pointer flex-col justify-between rounded-xl border border-[#E5DEC9] bg-white px-4 py-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#1A1816] hover:shadow-xs"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-block h-1 w-8 rounded-full transition-all group-hover:w-12"
                  style={{ backgroundColor: shelf.accent }}
                />
                <span className="text-[10px] font-semibold tracking-wider text-[#7B736A] uppercase group-hover:text-[#B85028]">
                  {shelf.countLabel} →
                </span>
              </div>
              <h3 className="mt-2 font-serif text-base font-semibold text-[#1A1816] group-hover:text-[#B85028]">
                {shelf.title}
              </h3>
              <p className="mt-0.5 text-xs leading-snug text-[#5C554E]">
                {shelf.subtitle}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Storefront Value Strip — compact editorial hairline bar */}
      <div
        id="about"
        className="mt-3 grid grid-cols-2 divide-y divide-[#E5DEC9] overflow-hidden rounded-xl border border-[#E5DEC9] bg-[#F2EDE2]/65 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
      >
        {STORE_PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="flex items-center gap-3 px-3.5 py-2.5 sm:px-4"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#B85028] shadow-2xs">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-xs font-semibold text-[#1A1816]">
                  {pillar.title}
                </h3>
                <p className="truncate text-[11px] text-[#5C554E]">
                  {pillar.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
