import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../api/client';
import { BOOKS } from '../data/books';
import type { Book, BookFormat, CartItem, HydratedCartItem } from '../types/book';
import {
  clearCartCookie,
  getCartCookieMeta,
  loadCartFromCookie,
  saveCartToCookie,
} from '../utils/cookieStorage';
import { getBookPrice } from '../utils/pricing';
import { useAuth } from './AuthContext';

interface CookieMeta {
  exists: boolean;
  name: string;
  byteSize: number;
}

interface CartContextValue {
  items: HydratedCartItem[];
  totalItems: number;
  subtotal: number;
  isCartOpen: boolean;
  isCartSyncing: boolean;
  cookieMeta: CookieMeta;
  toastMessage: string | null;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (bookId: string, format?: BookFormat, quantity?: number) => void;
  updateQuantity: (bookId: string, format: BookFormat, quantity: number) => void;
  removeFromCart: (bookId: string, format: BookFormat) => void;
  clearCart: (skipRemote?: boolean) => void;
  getBookQuantity: (bookId: string) => number;
  dismissToast: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  children,
  books = BOOKS,
}: {
  children: ReactNode;
  books?: Book[];
}) {
  const { user } = useAuth();
  const [rawItems, setRawItems] = useState<CartItem[]>(() =>
    loadCartFromCookie()
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCartSyncing, setIsCartSyncing] = useState(false);
  const [cookieMeta, setCookieMeta] = useState<CookieMeta>(() =>
    getCartCookieMeta()
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const prevUserIdRef = useRef<number | null>(null);

  const bookMap = useMemo(
    () => new Map<string, Book>(books.map((book) => [book.id, book])),
    [books]
  );

  useEffect(() => {
    saveCartToCookie(rawItems);
    setCookieMeta(getCartCookieMeta());
  }, [rawItems]);

  // Sync guest cookie cart with backend SQLite cart on login, and clear on logout
  useEffect(() => {
    const currentUserId = user?.id ?? null;
    const prevUserId = prevUserIdRef.current;
    if (currentUserId === prevUserId) return;
    prevUserIdRef.current = currentUserId;

    if (!currentUserId) {
      if (prevUserId !== null) {
        setRawItems([]);
        clearCartCookie();
        setCookieMeta(getCartCookieMeta());
      }
      return;
    }

    let cancelled = false;
    const syncCart = async () => {
      setIsCartSyncing(true);
      try {
        const guestItems = loadCartFromCookie();
        const res =
          guestItems.length > 0
            ? await api.addOrMergeCart({ items: guestItems })
            : await api.getCart();

        if (!cancelled) {
          setRawItems(
            res.items.map((i) => ({
              bookId: i.bookId,
              format: i.format,
              quantity: i.quantity,
            }))
          );
        }
      } catch {
        // Keep local cookie cart if backend sync fails temporarily
      } finally {
        if (!cancelled) setIsCartSyncing(false);
      }
    };

    syncCart();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const dismissToast = useCallback(() => setToastMessage(null), []);

  const addToCart = useCallback(
    (bookId: string, format?: BookFormat, quantity: number = 1) => {
      const book = bookMap.get(bookId);
      if (!book) return;
      if (book.stock !== undefined && book.stock <= 0) {
        setToastMessage(`"${book.title}" is currently out of stock`);
        return;
      }

      const resolvedFormat = format ?? book.defaultFormat;
      const maxStock = book.stock !== undefined ? Math.min(99, book.stock) : 99;
      const safeQty = Math.max(1, Math.min(maxStock, Math.floor(quantity)));

      setRawItems((prev) => {
        const idx = prev.findIndex(
          (item) => item.bookId === bookId && item.format === resolvedFormat
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(maxStock, next[idx].quantity + safeQty),
          };
          return next;
        }
        return [
          ...prev,
          { bookId, format: resolvedFormat, quantity: safeQty },
        ];
      });

      if (user) {
        api
          .addOrMergeCart({
            bookId,
            format: resolvedFormat,
            quantity: safeQty,
          })
          .catch(() => {});
      }

      setToastMessage(`Added "${book.title}" (${resolvedFormat}) to cart`);
    },
    [bookMap, user]
  );

  const updateQuantity = useCallback(
    (bookId: string, format: BookFormat, quantity: number) => {
      const safeQty = Math.floor(quantity);
      setRawItems((prev) => {
        if (safeQty <= 0) {
          return prev.filter(
            (item) => !(item.bookId === bookId && item.format === format)
          );
        }
        return prev.map((item) =>
          item.bookId === bookId && item.format === format
            ? { ...item, quantity: Math.min(99, safeQty) }
            : item
        );
      });

      if (user) {
        api
          .patchCart({ bookId, format, quantity: safeQty })
          .catch(() => {});
      }
    },
    [user]
  );

  const removeFromCart = useCallback(
    (bookId: string, format: BookFormat) => {
      setRawItems((prev) =>
        prev.filter((item) => !(item.bookId === bookId && item.format === format))
      );

      if (user) {
        api
          .patchCart({ bookId, format, quantity: 0 })
          .catch(() => {});
      }
    },
    [user]
  );

  const clearCart = useCallback(
    (skipRemote: boolean = false) => {
      setRawItems([]);
      clearCartCookie();
      setCookieMeta(getCartCookieMeta());

      if (user && !skipRemote) {
        api.patchCart({ action: 'clear' }).catch(() => {});
      }
    },
    [user]
  );

  const hydratedItems = useMemo<HydratedCartItem[]>(() => {
    const result: HydratedCartItem[] = [];
    for (const item of rawItems) {
      const book = bookMap.get(item.bookId);
      if (!book) continue;
      const unitPrice = getBookPrice(book, item.format);
      result.push({
        ...item,
        book,
        unitPrice,
        lineTotal: +(unitPrice * item.quantity).toFixed(2),
      });
    }
    return result;
  }, [rawItems, bookMap]);

  const totalItems = useMemo(
    () => hydratedItems.reduce((sum, item) => sum + item.quantity, 0),
    [hydratedItems]
  );

  const subtotal = useMemo(
    () =>
      +hydratedItems
        .reduce((sum, item) => sum + item.lineTotal, 0)
        .toFixed(2),
    [hydratedItems]
  );

  const getBookQuantity = useCallback(
    (bookId: string) =>
      hydratedItems
        .filter((item) => item.bookId === bookId)
        .reduce((sum, item) => sum + item.quantity, 0),
    [hydratedItems]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items: hydratedItems,
      totalItems,
      subtotal,
      isCartOpen,
      isCartSyncing,
      cookieMeta,
      toastMessage,
      openCart,
      closeCart,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      getBookQuantity,
      dismissToast,
    }),
    [
      hydratedItems,
      totalItems,
      subtotal,
      isCartOpen,
      isCartSyncing,
      cookieMeta,
      toastMessage,
      openCart,
      closeCart,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      getBookQuantity,
      dismissToast,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
