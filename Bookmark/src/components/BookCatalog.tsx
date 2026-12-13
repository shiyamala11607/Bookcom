import { Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useMemo } from 'react';
import { BOOK_CATEGORIES } from '../data/books';
import type { Book, BookCategory } from '../types/book';
import { BookCard } from './BookCard';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

interface BookCatalogProps {
  books: Book[];
  selectedCategory: BookCategory;
  onSelectCategory: (category: BookCategory) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  onInspectBook: (book: Book) => void;
}

export function BookCatalog({
  books,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  onClearSearch,
  sortBy,
  onSortChange,
  onInspectBook,
}: BookCatalogProps) {
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: books.length };
    for (const book of books) {
      counts[book.category] = (counts[book.category] || 0) + 1;
    }
    return counts;
  }, [books]);

  const filteredBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = books.filter((book) => {
      const categoryMatch =
        selectedCategory === 'All' || book.category === selectedCategory;
      if (!categoryMatch) return false;
      if (!query) return true;

      return (
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query) ||
        book.category.toLowerCase().includes(query) ||
        book.description.toLowerCase().includes(query) ||
        book.isbn.toLowerCase().includes(query)
      );
    });

    const sorted = [...matched];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        sorted.sort(
          (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount
        );
        break;
      case 'featured':
      default:
        break;
    }

    return sorted;
  }, [books, selectedCategory, searchQuery, sortBy]);

  const hasActiveFilter =
    selectedCategory !== 'All' || searchQuery.trim().length > 0;

  return (
    <section
      id="catalog"
      aria-label="Book catalog"
      className="mx-auto max-w-[1440px] px-3 py-5 sm:px-5 lg:px-6"
    >
      {/* Header row */}
      <div className="flex flex-col gap-3 border-b border-[#E5DEC9] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#B85028] uppercase">
            The Reading Room
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#1A1816] sm:text-3xl">
            Curated Book Catalog
          </h2>
          <p className="mt-1 text-sm text-[#5C554E]">
            Showing {filteredBooks.length} of {books.length} editions
            {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
            {searchQuery.trim() ? ` matching “${searchQuery.trim()}”` : ''}
          </p>
        </div>

        {/* Inline Catalog Search + Sort Controls */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#5C554E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter catalog..."
              aria-label="Filter catalog by title, author, or ISBN"
              className="w-full rounded-lg border border-[#E5DEC9] bg-white py-1.5 pr-8 pl-9 text-sm text-[#1A1816] placeholder-[#8D847B] focus:border-[#B85028] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={onClearSearch}
                aria-label="Clear catalog filter"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#7B736A] hover:text-[#1A1816]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <SlidersHorizontal className="h-4 w-4 text-[#5C554E]" />
            <label
              htmlFor="sort-books"
              className="text-sm font-medium text-[#5C554E]"
            >
              Sort:
            </label>
            <select
              id="sort-books"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="cursor-pointer rounded-lg border border-[#E5DEC9] bg-white px-3 py-1.5 text-sm font-medium text-[#1A1816] focus:border-[#B85028] focus:outline-none"
            >
              <option value="featured">Curator’s Order</option>
              <option value="rating">Highest Rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category filter tabs (horizontally scrollable on narrow mobile) */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Filter books by category"
          className="no-scrollbar flex w-full items-center gap-2 overflow-x-auto pb-1 sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          {BOOK_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            const count = categoryCounts[category] ?? 0;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(category)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#1A1816] text-[#FAF8F3]'
                    : 'border border-[#E5DEC9] bg-white text-[#5C554E] hover:border-[#1A1816] hover:text-[#1A1816]'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] font-semibold ${
                    active
                      ? 'bg-white/20 text-[#FAF8F3]'
                      : 'bg-[#F2EDE2] text-[#5C554E]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onClearSearch();
            }}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#B85028] hover:underline"
          >
            <X className="h-3.5 w-3.5" />
            Clear active filters
          </button>
        )}
      </div>

      {/* Product Grid */}
      {filteredBooks.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:gap-5">
          {filteredBooks.map((book) => (
            <BookCard key={book.id} book={book} onInspect={onInspectBook} />
          ))}
        </div>
      ) : (
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6CEBC] bg-[#F2EDE2]/50 px-6 py-14 text-center">
          <SearchX className="h-10 w-10 text-[#8D847B]" />
          <h3 className="mt-3 font-serif text-xl font-semibold text-[#1A1816]">
            No matching titles found
          </h3>
          <p className="mt-1 max-w-md text-sm text-[#5C554E]">
            Try clearing your search filter or switching back to all categories to
            browse the full shelf.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onClearSearch();
            }}
            className="mt-5 cursor-pointer rounded-full bg-[#1A1816] px-5 py-2 text-sm font-semibold text-[#FAF8F3] transition hover:bg-[#B85028]"
          >
            Reset Filters
          </button>
        </div>
      )}
    </section>
  );
}
