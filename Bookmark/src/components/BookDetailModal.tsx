import { BookOpen, Check, Minus, Plus, Star, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useCart } from '../context/CartContext';
import type { Book, BookFormat } from '../types/book';
import { formatCurrency, getBookPrice } from '../utils/pricing';

interface BookDetailModalProps {
  book: Book | null;
  allBooks: Book[];
  onSelectBook: (book: Book) => void;
  onClose: () => void;
}

export function BookDetailModal({
  book,
  allBooks,
  onSelectBook,
  onClose,
}: BookDetailModalProps) {
  const { addToCart, openCart } = useCart();
  const [format, setFormat] = useState<BookFormat>('Paperback');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!book) return;
    setFormat(book.defaultFormat);
    setQuantity(1);
    setAdded(false);
  }, [book]);

  useEffect(() => {
    if (!book) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [book, onClose]);

  const relatedBooks = useMemo(() => {
    if (!book) return [];
    const sameCategory = allBooks.filter(
      (b) => b.id !== book.id && b.category === book.category
    );
    if (sameCategory.length >= 3) return sameCategory.slice(0, 3);
    const others = allBooks.filter(
      (b) => b.id !== book.id && b.category !== book.category
    );
    return [...sameCategory, ...others].slice(0, 3);
  }, [book, allBooks]);

  if (!book) return null;

  const activePrice = getBookPrice(book, format);
  const isOutOfStock = book.stock !== undefined && book.stock <= 0;
  const maxQty = book.stock !== undefined ? Math.max(1, Math.min(99, book.stock)) : 99;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(book.id, format, quantity);
    setAdded(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E5DEC9] bg-[#FAF8F3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close book details"
          className="absolute top-4 right-4 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E5DEC9] bg-white text-[#1A1816] transition hover:bg-[#1A1816] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-12">
          {/* Left Cover */}
          <div className="flex items-center justify-center rounded-xl bg-[#F2EDE2] p-4 md:col-span-5">
            <img
              src={book.coverImage}
              alt={`Cover of ${book.title}`}
              className="max-h-72 w-auto rounded-r-md object-contain shadow-[8px_12px_24px_rgba(26,24,22,0.2)] sm:max-h-80"
            />
          </div>

          {/* Right Info */}
          <div className="flex flex-col md:col-span-7">
            <div className="flex flex-wrap items-center gap-2 pr-8">
              <span className="rounded-full bg-[#B85028]/12 px-2.5 py-0.5 text-xs font-semibold tracking-wider text-[#B85028] uppercase">
                {book.category}
              </span>
              {book.badge && (
                <span className="rounded-full bg-[#1A1816] px-2.5 py-0.5 text-xs font-semibold text-[#FAF8F3]">
                  {book.badge}
                </span>
              )}
              {book.stock !== undefined && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    book.stock <= 0
                      ? 'bg-stone-200 text-stone-700'
                      : book.stock <= 5
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-[#3E5C4E]/15 text-[#3E5C4E]'
                  }`}
                >
                  {book.stock <= 0
                    ? 'Out of Stock'
                    : book.stock <= 5
                      ? `Only ${book.stock} left`
                      : `In Stock (${book.stock})`}
                </span>
              )}
            </div>

            <h2
              id="book-modal-title"
              className="mt-3 font-serif text-2xl font-bold text-[#1A1816] sm:text-3xl"
            >
              {book.title}
            </h2>
            {book.subtitle && (
              <p className="mt-0.5 font-serif text-base italic text-[#5C554E]">
                {book.subtitle}
              </p>
            )}
            <p className="mt-1.5 text-sm font-medium text-[#5C554E]">
              By <span className="text-[#1A1816]">{book.author}</span>
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1 font-semibold text-[#1A1816]">
                <Star className="h-4 w-4 fill-[#D97B48] text-[#D97B48]" />
                {book.rating.toFixed(1)}
              </span>
              <span className="text-[#7B736A]">
                {book.reviewCount} reader reviews
              </span>
              {book.originalPrice && book.originalPrice > book.price && (
                <span className="text-xs font-semibold text-[#3E5C4E]">
                  Save {formatCurrency(book.originalPrice - book.price)}
                </span>
              )}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#46403A]">
              {book.description}
            </p>

            {/* Specifications */}
            <dl className="mt-5 grid grid-cols-3 gap-3 rounded-xl border border-[#E5DEC9] bg-white p-3 text-xs">
              <div>
                <dt className="text-[#7B736A]">Pages</dt>
                <dd className="mt-0.5 font-semibold text-[#1A1816]">
                  {book.pages} pp.
                </dd>
              </div>
              <div>
                <dt className="text-[#7B736A]">Published</dt>
                <dd className="mt-0.5 font-semibold text-[#1A1816]">
                  {book.year}
                </dd>
              </div>
              <div>
                <dt className="text-[#7B736A]">ISBN</dt>
                <dd className="mt-0.5 truncate font-semibold text-[#1A1816]">
                  {book.isbn}
                </dd>
              </div>
            </dl>

            {/* Format selector */}
            <div className="mt-5">
              <span className="block text-xs font-semibold tracking-wider text-[#5C554E] uppercase">
                Edition Format
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                {(['Paperback', 'Hardcover'] as BookFormat[]).map((fmt) => {
                  const fmtPrice = getBookPrice(book, fmt);
                  const selected = format === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => {
                        setFormat(fmt);
                        setAdded(false);
                      }}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                        selected
                          ? 'border-[#1A1816] bg-[#1A1816] text-[#FAF8F3]'
                          : 'border-[#E5DEC9] bg-white text-[#1A1816] hover:border-[#1A1816]'
                      }`}
                    >
                      <span className="font-medium">{fmt}</span>
                      <span className="font-semibold">
                        {formatCurrency(fmtPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Add CTA */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-[#E5DEC9] bg-white">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="cursor-pointer p-2.5 text-[#1A1816] hover:bg-[#F2EDE2] disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-9 text-center text-sm font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  aria-label="Increase quantity"
                  className="cursor-pointer p-2.5 text-[#1A1816] hover:bg-[#F2EDE2] disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${
                  isOutOfStock
                    ? 'cursor-not-allowed bg-[#E5DEC9] text-[#7B736A]'
                    : added
                      ? 'cursor-pointer bg-[#3E5C4E] text-white'
                      : 'cursor-pointer bg-[#B85028] text-white hover:bg-[#9C411E]'
                }`}
              >
                {isOutOfStock ? (
                  'Out of Stock'
                ) : added ? (
                  <>
                    <Check className="h-4 w-4" />
                    Added · {formatCurrency(activePrice * quantity)}
                  </>
                ) : (
                  <>
                    <BookOpen className="h-4 w-4" />
                    Add to Cart · {formatCurrency(activePrice * quantity)}
                  </>
                )}
              </button>

              {added && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openCart();
                  }}
                  className="cursor-pointer rounded-xl border border-[#1A1816] px-4 py-3 text-sm font-semibold text-[#1A1816] transition hover:bg-[#1A1816] hover:text-white"
                >
                  View Cart
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Related Editions */}
        {relatedBooks.length > 0 && (
          <div className="border-t border-[#E5DEC9] bg-[#F2EDE2]/60 px-4 py-4 sm:px-6">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#5C554E] uppercase">
              You May Also Enjoy
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {relatedBooks.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectBook(rel)}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E5DEC9] bg-white p-2.5 text-left transition hover:border-[#1A1816]"
                >
                  <img
                    src={rel.coverImage}
                    alt={rel.title}
                    className="h-14 w-10 shrink-0 rounded object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-serif text-xs font-semibold text-[#1A1816]">
                      {rel.title}
                    </p>
                    <p className="truncate text-[11px] text-[#5C554E]">
                      {rel.author}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#B85028]">
                      {formatCurrency(rel.price)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
