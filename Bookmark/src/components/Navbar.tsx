import { BookOpen, LogIn, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function Navbar({ searchQuery, onSearchChange }: NavbarProps) {
  const { totalItems, openCart } = useCart();
  const { user, openAuthModal, openAccountModal } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSearchInput = (value: string) => {
    onSearchChange(value);
  };

  const userInitial = user
    ? (user.full_name || user.username || 'R').slice(0, 1).toUpperCase()
    : '';

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DEC9] bg-[#FAF8F3]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-3 py-2.5 sm:px-5 lg:px-6">
        {/* Brand */}
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 text-[#1A1816] focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1A1816] text-[#FAF8F3]">
            <BookOpen className="h-5 w-5" />
          </span>
          <div className="leading-none">
            <span className="block font-serif text-xl font-bold tracking-tight">
              Bookmark
            </span>
            <span className="block text-[10px] font-medium tracking-[0.18em] text-[#5C554E] uppercase">
              Curated Books
            </span>
          </div>
        </a>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm font-medium text-[#5C554E] md:flex lg:gap-7"
        >
          <a href="#featured" className="transition-colors hover:text-[#1A1816]">
            Featured
          </a>
          <a href="#catalog" className="transition-colors hover:text-[#1A1816]">
            Catalog
          </a>
          <a
            href="#collections"
            className="transition-colors hover:text-[#1A1816]"
          >
            Curations
          </a>
          <a href="#about" className="transition-colors hover:text-[#1A1816]">
            About
          </a>
        </nav>

        {/* Search, Auth & Cart Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="relative hidden sm:block">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#5C554E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchInput(e.target.value)}
              placeholder="Search titles, authors..."
              aria-label="Search books"
              className="w-44 rounded-full border border-[#E5DEC9] bg-[#F2EDE2]/70 py-1.5 pr-8 pl-9 text-sm text-[#1A1816] placeholder-[#7B736A] transition-all focus:w-56 focus:border-[#B85028] focus:bg-white focus:outline-none lg:w-56 lg:focus:w-68"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchInput('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-[#7B736A] hover:text-[#1A1816]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {user ? (
            <button
              type="button"
              onClick={openAccountModal}
              aria-label="Open account and orders"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E5DEC9] bg-white py-1 pr-3 pl-1.5 text-xs font-semibold text-[#1A1816] transition hover:border-[#1A1816]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#B85028] text-[11px] font-bold text-white">
                {userInitial}
              </span>
              <span className="hidden max-w-24 truncate sm:inline">
                {user.username}
              </span>
              {user.role === 'admin' && (
                <span className="hidden rounded-full bg-[#1A1816] px-1.5 py-0.5 text-[9px] tracking-wider text-[#FAF8F3] uppercase lg:inline">
                  Admin
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5DEC9] bg-white px-3 py-2 text-xs font-semibold text-[#1A1816] transition hover:border-[#1A1816] sm:px-3.5"
            >
              <LogIn className="h-3.5 w-3.5 text-[#B85028]" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCart}
            aria-label={`Open shopping cart with ${totalItems} items`}
            className="relative inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1A1816] px-3 py-2 text-sm font-semibold text-[#FAF8F3] transition-colors hover:bg-[#B85028] sm:gap-2 sm:px-4"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            <span
              data-testid="cart-badge"
              className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#FAF8F3] px-1.5 py-0.5 text-xs font-bold text-[#1A1816]"
            >
              {totalItems}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E5DEC9] text-[#1A1816] md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Always-accessible compact search bar on mobile (< 640px) */}
      <div className="border-t border-[#E5DEC9]/70 px-3 py-1.5 sm:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#5C554E]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchInput(e.target.value)}
            placeholder="Search titles, authors, categories..."
            aria-label="Search books mobile"
            className="w-full rounded-full border border-[#E5DEC9] bg-white py-1.5 pr-8 pl-9 text-sm text-[#1A1816] placeholder-[#7B736A] focus:border-[#B85028] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => handleSearchInput('')}
              aria-label="Clear mobile search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-[#7B736A] hover:text-[#1A1816]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E5DEC9] bg-[#FAF8F3] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1816]">
            <button
              type="button"
              onClick={() => scrollToSection('featured')}
              className="cursor-pointer rounded-lg px-3 py-2 text-left hover:bg-[#F2EDE2]"
            >
              Featured Carousel
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('catalog')}
              className="cursor-pointer rounded-lg px-3 py-2 text-left hover:bg-[#F2EDE2]"
            >
              Book Catalog
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('collections')}
              className="cursor-pointer rounded-lg px-3 py-2 text-left hover:bg-[#F2EDE2]"
            >
              Curated Shelves
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="cursor-pointer rounded-lg px-3 py-2 text-left hover:bg-[#F2EDE2]"
            >
              About &amp; Shipping
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
