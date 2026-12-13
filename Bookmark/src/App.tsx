import { CheckCircle2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import { AccountModal } from './components/AccountModal';
import { AuthModal } from './components/AuthModal';
import { BookCatalog, type SortOption } from './components/BookCatalog';
import { BookDetailModal } from './components/BookDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { EditorialHighlights } from './components/EditorialHighlights';
import { Footer } from './components/Footer';
import { HeroCarousel } from './components/HeroCarousel';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { CartProvider, useCart } from './context/CartContext';
import { BOOKS, CAROUSEL_SLIDES } from './data/books';
import type { Book, BookCategory } from './types/book';

function StorefrontContent({
  books,
  backendConnected,
  onRefreshBooks,
}: {
  books: Book[];
  backendConnected: boolean;
  onRefreshBooks: () => void;
}) {
  const { toastMessage, dismissToast, openCart } = useCart();
  const [selectedCategory, setSelectedCategory] = useState<BookCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [inspectedBook, setInspectedBook] = useState<Book | null>(null);

  const handleInspectById = (bookId: string) => {
    const match = books.find((b) => b.id === bookId);
    if (match) setInspectedBook(match);
  };

  return (
    <div id="top" className="min-h-screen bg-[#FAF8F3] text-[#1A1816]">
      {/* Announcement bar */}
      <div className="bg-[#1A1816] px-3 py-1.5 text-center text-[11px] font-medium tracking-wide text-[#FAF8F3] sm:text-xs">
        Complimentary tracked shipping on orders over $45 · Use{' '}
        <span className="font-semibold text-[#D97B48]">READ10</span> for 10%
        off
        <span className="ml-2.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              backendConnected ? 'bg-[#86C9A5]' : 'bg-amber-400'
            }`}
          />
          {backendConnected ? 'API Live' : 'Offline Fallback'}
        </span>
      </div>

      <Navbar searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <main>
        <HeroCarousel
          slides={CAROUSEL_SLIDES}
          onSelectCategory={setSelectedCategory}
          onInspectBook={handleInspectById}
        />

        <EditorialHighlights onSelectCategory={setSelectedCategory} />

        <BookCatalog
          books={books}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onClearSearch={() => setSearchQuery('')}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onInspectBook={setInspectedBook}
        />
      </main>

      <Footer />

      <BookDetailModal
        book={inspectedBook}
        allBooks={books}
        onSelectBook={setInspectedBook}
        onClose={() => setInspectedBook(null)}
      />

      <CartDrawer onOrderPlaced={onRefreshBooks} />
      <AuthModal />
      <AccountModal books={books} onBooksChanged={onRefreshBooks} />

      {/* Subtle floating toast when items are added */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-40 flex items-center gap-3 rounded-xl border border-[#E5DEC9] bg-[#1A1816] px-4 py-3 text-sm text-[#FAF8F3] shadow-xl sm:right-6 sm:bottom-6"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#86C9A5]" />
          <span className="max-w-xs truncate">{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              dismissToast();
              openCart();
            }}
            className="cursor-pointer font-semibold text-[#D97B48] underline-offset-2 hover:underline"
          >
            View Bag
          </button>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="cursor-pointer text-[#AFA696] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export function App() {
  const [books, setBooks] = useState<Book[]>(BOOKS);
  const [backendConnected, setBackendConnected] = useState(false);

  const loadBooks = useCallback(async () => {
    try {
      const res = await api.listBooks();
      if (Array.isArray(res.books) && res.books.length > 0) {
        setBooks(res.books);
      }
      setBackendConnected(true);
    } catch {
      setBackendConnected(false);
    }
  }, []);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  return (
    <AuthProvider>
      <CartProvider books={books}>
        <StorefrontContent
          books={books}
          backendConnected={backendConnected}
          onRefreshBooks={loadBooks}
        />
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
