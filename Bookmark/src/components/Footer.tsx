import { BookOpen, Check } from 'lucide-react';
import { useState } from 'react';
import { ApiError, api } from '../api/client';
import { useCart } from '../context/CartContext';

export function Footer() {
  const { openCart } = useCart();
  const [email, setEmail] = useState('');
  const [subscribedMsg, setSubscribedMsg] = useState('');
  const [subscribeError, setSubscribeError] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribeError('');
    setSubscribedMsg('');
    try {
      const res = await api.subscribeNewsletter(email.trim());
      setSubscribedMsg(res.message || 'Subscribed to the Sunday Dispatch.');
      setEmail('');
    } catch (err) {
      setSubscribeError(
        err instanceof ApiError
          ? err.message
          : 'Could not reach backend server.'
      );
    }
  };

  return (
    <footer className="mt-6 border-t border-[#E5DEC9] bg-[#1A1816] text-[#FAF8F3]">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-3 py-8 sm:px-5 md:grid-cols-12 lg:px-6">
        {/* Brand column */}
        <div className="md:col-span-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FAF8F3] text-[#1A1816]">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <span className="block font-serif text-xl font-bold">
                Bookmark
              </span>
              <span className="block text-[10px] tracking-[0.2em] text-[#CFC6B4] uppercase">
                Independent Bookshop
              </span>
            </div>
          </div>

          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#CFC6B4]">
            An independent curated bookshop crafted for discerning readers—featuring
            literary catalogs, JWT account authentication, SQLite order tracking,
            and persistent reading bag sync.
          </p>
        </div>

        {/* Navigation links */}
        <div className="md:col-span-3">
          <h3 className="text-xs font-semibold tracking-[0.18em] text-[#CFC6B4] uppercase">
            Explore
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-[#E5DEC9]">
            <li>
              <a href="#featured" className="hover:text-white">
                Featured Carousel
              </a>
            </li>
            <li>
              <a href="#catalog" className="hover:text-white">
                Book Catalog
              </a>
            </li>
            <li>
              <a href="#collections" className="hover:text-white">
                Curated Shelves
              </a>
            </li>
            <li>
              <button
                type="button"
                onClick={openCart}
                className="cursor-pointer hover:text-white"
              >
                Shopping Bag
              </button>
            </li>
          </ul>
        </div>

        {/* Newsletter */}
        <div className="md:col-span-4">
          <h3 className="text-xs font-semibold tracking-[0.18em] text-[#CFC6B4] uppercase">
            Sunday Reading Dispatch
          </h3>
          <p className="mt-3 text-sm text-[#CFC6B4]">
            Monthly notes on new small-press releases, essays, and staff picks.
          </p>
          <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSubscribedMsg('');
                setSubscribeError('');
              }}
              placeholder="reader@example.com"
              aria-label="Email address for reading dispatch"
              className="flex-1 rounded-lg border border-white/15 bg-white/10 px-3.5 py-2 text-sm text-white placeholder-[#AFA696] focus:border-[#D97B48] focus:outline-none"
            />
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-[#B85028] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#9C411E]"
            >
              Join
            </button>
          </form>
          {subscribedMsg && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#9CD3B4]">
              <Check className="h-3.5 w-3.5" />
              {subscribedMsg}
            </p>
          )}
          {subscribeError && (
            <p className="mt-2 text-xs text-[#F2A68D]">{subscribeError}</p>
          )}
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-[#9E9586]">
        © {new Date().getFullYear()} Bookmark Bookshop. Built with React.js,
        TypeScript, Tailwind CSS, Python Flask &amp; SQLite.
      </div>
    </footer>
  );
}
