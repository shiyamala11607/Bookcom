import { Check, Eye, Plus, Star } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import type { Book } from '../types/book';
import { formatCurrency } from '../utils/pricing';

interface BookCardProps {
  book: Book;
  onInspect: (book: Book) => void;
}

export function BookCard({ book, onInspect }: BookCardProps) {
  const { addToCart, getBookQuantity } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const inCartQty = getBookQuantity(book.id);
  const isOutOfStock = book.stock !== undefined && book.stock <= 0;
  const isLowStock =
    book.stock !== undefined && book.stock > 0 && book.stock <= 5;
  const discountPct =
    book.originalPrice && book.originalPrice > book.price
      ? Math.round(((book.originalPrice - book.price) / book.originalPrice) * 100)
      : 0;

  const handleAdd = () => {
    if (isOutOfStock) return;
    addToCart(book.id, book.defaultFormat, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1100);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#E5DEC9] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CFC6B4] hover:shadow-md">
      {/* Cover container */}
      <div className="relative aspect-[4/5] overflow-hidden bg-[#F2EDE2]/80 p-3">
        <button
          type="button"
          onClick={() => onInspect(book)}
          aria-label={`View details for ${book.title}`}
          className="block h-full w-full cursor-pointer focus:outline-none"
        >
          <img
            src={book.coverImage}
            alt={`Cover of ${book.title} by ${book.author}`}
            loading="lazy"
            className="mx-auto h-full w-auto rounded-r-md object-contain shadow-[6px_10px_22px_rgba(26,24,22,0.18)] transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        {/* Top badges */}
        <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-start justify-between gap-2">
          <div className="flex flex-col items-start gap-1">
            {book.badge && (
              <span className="rounded-full bg-[#1A1816]/90 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#FAF8F3] uppercase">
                {book.badge}
              </span>
            )}
            {discountPct > 0 && (
              <span className="rounded-full bg-[#B85028] px-2 py-0.5 text-[10px] font-bold text-white">
                -{discountPct}%
              </span>
            )}
          </div>

          <div className="flex flex-col items-end gap-1">
            {inCartQty > 0 && (
              <span className="rounded-full bg-[#3E5C4E] px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm">
                In Cart: {inCartQty}
              </span>
            )}
            {isOutOfStock && (
              <span className="rounded-full bg-stone-700 px-2.5 py-1 text-[10px] font-semibold text-white">
                Sold Out
              </span>
            )}
            {isLowStock && (
              <span className="rounded-full bg-amber-600 px-2.5 py-1 text-[10px] font-semibold text-white">
                Only {book.stock} left
              </span>
            )}
          </div>
        </div>

        {/* Quick View hover pill */}
        <button
          type="button"
          onClick={() => onInspect(book)}
          className="absolute right-3 bottom-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5DEC9] bg-white/95 px-3 py-1.5 text-xs font-medium text-[#1A1816] opacity-95 shadow-sm backdrop-blur-sm transition hover:bg-[#1A1816] hover:text-white md:opacity-0 md:group-hover:opacity-100"
        >
          <Eye className="h-3.5 w-3.5" />
          Quick View
        </button>
      </div>

      {/* Metadata & Actions */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#5C554E]">
          <span className="font-semibold tracking-wider text-[#B85028] uppercase">
            {book.category}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#1A1816]">
            <Star className="h-3.5 w-3.5 fill-[#D97B48] text-[#D97B48]" />
            {book.rating.toFixed(1)}
            <span className="text-[#7B736A]">({book.reviewCount})</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => onInspect(book)}
          className="mt-2 cursor-pointer text-left font-serif text-lg leading-snug font-semibold text-[#1A1816] transition-colors hover:text-[#B85028]"
        >
          {book.title}
        </button>

        <p className="mt-0.5 text-sm text-[#5C554E]">{book.author}</p>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#6E665E]">
          {book.description}
        </p>

        <div className="mt-auto pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold text-[#1A1816]">
                {formatCurrency(book.price)}
              </span>
              {book.originalPrice && (
                <span className="text-xs text-[#8D847B] line-through">
                  {formatCurrency(book.originalPrice)}
                </span>
              )}
            </div>
            <span className="rounded bg-[#F2EDE2] px-2 py-0.5 text-[11px] font-medium text-[#5C554E]">
              {book.defaultFormat}
            </span>
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAdd}
            className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
              isOutOfStock
                ? 'cursor-not-allowed bg-[#E5DEC9] text-[#7B736A]'
                : justAdded
                  ? 'cursor-pointer bg-[#3E5C4E] text-white'
                  : 'cursor-pointer bg-[#1A1816] text-[#FAF8F3] hover:bg-[#B85028]'
            }`}
          >
            {isOutOfStock ? (
              'Out of Stock'
            ) : justAdded ? (
              <>
                <Check className="h-4 w-4" />
                Added to Cart
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Add to Cart
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
