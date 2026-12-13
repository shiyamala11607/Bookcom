import type { BookFormat, CartItem } from '../types/book';

export const CART_COOKIE_NAME = 'bookmark_cart';
const DEFAULT_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

interface CompactCartEntry {
  i: string;
  f: 'H' | 'P';
  q: number;
}

/**
 * Reads a cookie value by name from `document.cookie`.
 */
export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;

  const target = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split(';');

  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (part.startsWith(target)) {
      const value = part.slice(target.length);
      try {
        return decodeURIComponent(value);
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * Writes a cookie to `document.cookie` with Lax SameSite policy and Path=/.
 */
export function setCookie(
  name: string,
  value: string,
  maxAgeSeconds: number = DEFAULT_MAX_AGE_SECONDS
): void {
  if (typeof document === 'undefined') return;

  const encodedName = encodeURIComponent(name);
  const encodedValue = encodeURIComponent(value);
  const secureFlag =
    typeof window !== 'undefined' && window.location.protocol === 'https:'
      ? '; Secure'
      : '';

  document.cookie = `${encodedName}=${encodedValue}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax${secureFlag}`;
}

/**
 * Deletes a cookie by expiring it immediately.
 */
export function deleteCookie(name: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${encodeURIComponent(name)}=; Max-Age=0; Path=/; SameSite=Lax`;
}

/**
 * Serializes cart items compactly and saves them to the browser cookie.
 * Clears the cookie when the cart is empty.
 */
export function saveCartToCookie(items: CartItem[]): void {
  if (items.length === 0) {
    deleteCookie(CART_COOKIE_NAME);
    return;
  }

  const compact: CompactCartEntry[] = items
    .filter((item) => item.quantity > 0)
    .map((item) => ({
      i: item.bookId,
      f: item.format === 'Hardcover' ? 'H' : 'P',
      q: Math.min(99, Math.max(1, Math.floor(item.quantity))),
    }));

  setCookie(CART_COOKIE_NAME, JSON.stringify(compact));
}

/**
 * Restores and validates cart items from the browser cookie.
 */
export function loadCartFromCookie(validBookIds?: Set<string>): CartItem[] {
  const raw = getCookie(CART_COOKIE_NAME);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const restored: CartItem[] = [];
    const seenKeys = new Set<string>();

    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const bookId = typeof entry.i === 'string' ? entry.i : '';
      if (!bookId) continue;
      if (validBookIds && !validBookIds.has(bookId)) continue;

      const format: BookFormat = entry.f === 'H' ? 'Hardcover' : 'Paperback';
      const qty = Number(entry.q);
      if (!Number.isFinite(qty) || qty < 1) continue;

      const key = `${bookId}::${format}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      restored.push({
        bookId,
        format,
        quantity: Math.min(99, Math.floor(qty)),
      });
    }

    return restored;
  } catch {
    // Corrupted cookie payload — reset cleanly rather than crashing.
    deleteCookie(CART_COOKIE_NAME);
    return [];
  }
}

export function clearCartCookie(): void {
  deleteCookie(CART_COOKIE_NAME);
}

/**
 * Returns metadata about the persisted cart cookie for UI inspection.
 */
export function getCartCookieMeta(): {
  exists: boolean;
  name: string;
  byteSize: number;
} {
  const raw = getCookie(CART_COOKIE_NAME);
  if (!raw) {
    return { exists: false, name: CART_COOKIE_NAME, byteSize: 0 };
  }
  const fullEntry = `${encodeURIComponent(CART_COOKIE_NAME)}=${encodeURIComponent(raw)}`;
  return {
    exists: true,
    name: CART_COOKIE_NAME,
    byteSize: new TextEncoder().encode(fullEntry).length,
  };
}
