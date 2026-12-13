import {
  CheckCircle2,
  Cookie,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError, api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/pricing';

const FREE_SHIPPING_THRESHOLD = 45;
const STANDARD_SHIPPING = 5.95;

export function CartDrawer({ onOrderPlaced }: { onOrderPlaced?: () => void }) {
  const {
    items,
    totalItems,
    subtotal,
    isCartOpen,
    isCartSyncing,
    cookieMeta,
    closeCart,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const { user, openAuthModal, openAccountModal } = useAuth();

  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState<number | null>(null);

  useEffect(() => {
    if (!isCartOpen) {
      setConfirmedOrderId(null);
      setCheckoutError('');
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  const discount = promoApplied ? +(subtotal * 0.1).toFixed(2) : 0;
  const discountedSubtotal = Math.max(0, +(subtotal - discount).toFixed(2));
  const qualifiesFreeShipping = discountedSubtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingCost =
    items.length === 0 || qualifiesFreeShipping ? 0 : STANDARD_SHIPPING;
  const orderTotal = +(discountedSubtotal + shippingCost).toFixed(2);
  const remainingForFreeShipping = Math.max(
    0,
    +(FREE_SHIPPING_THRESHOLD - discountedSubtotal).toFixed(2)
  );
  const shippingProgress = Math.min(
    100,
    Math.round((discountedSubtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (promoInput.trim().toUpperCase() === 'READ10') {
      setPromoApplied(true);
      setPromoError('');
    } else {
      setPromoApplied(false);
      setPromoError('Try code READ10 for 10% off your books.');
    }
  };

  const handleCheckout = async () => {
    if (!user) {
      openAuthModal('login', 'Sign in or create an account to complete your order.');
      return;
    }

    setCheckoutError('');
    setSubmittingOrder(true);
    try {
      const res = await api.createOrder({
        items: items.map((i) => ({
          bookId: i.bookId,
          format: i.format,
          quantity: i.quantity,
        })),
        promoCode: promoApplied ? 'READ10' : undefined,
        shippingAddress: shippingAddress.trim() || undefined,
      });
      setConfirmedOrderId(res.order.id);
      clearCart(true);
      setPromoApplied(false);
      setPromoInput('');
      setShippingAddress('');
      onOrderPlaced?.();
    } catch (err) {
      setCheckoutError(
        err instanceof ApiError
          ? err.message
          : 'Could not reach backend server. Ensure Flask is running.'
      );
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      onClick={closeCart}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-[#E5DEC9] bg-[#FAF8F3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5DEC9] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#B85028]" />
            <h2 className="font-serif text-xl font-semibold text-[#1A1816]">
              Your Reading Bag
            </h2>
            <span className="rounded-full bg-[#F2EDE2] px-2.5 py-0.5 text-xs font-semibold text-[#1A1816]">
              {totalItems}
            </span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close shopping cart"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E5DEC9] bg-white text-[#1A1816] transition hover:bg-[#1A1816] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cookie & DB persistence pill */}
        <div className="flex items-center justify-between border-b border-[#E5DEC9] bg-[#F2EDE2]/70 px-5 py-2 text-xs text-[#5C554E]">
          <span className="inline-flex items-center gap-1.5">
            <Cookie className="h-3.5 w-3.5 text-[#B85028]" />
            <span>
              {user ? 'SQLite + Cookie sync:' : 'Cookie sync:'}{' '}
              <strong className="text-[#1A1816]">
                {isCartSyncing
                  ? 'Syncing...'
                  : cookieMeta.exists || items.length > 0
                    ? 'Active'
                    : 'Empty'}
              </strong>
            </span>
          </span>
          <span className="font-mono text-[11px] text-[#6E665E]">
            {cookieMeta.name} ({cookieMeta.byteSize} B)
          </span>
        </div>

        {/* Free shipping progress */}
        {items.length > 0 && confirmedOrderId === null && (
          <div className="border-b border-[#E5DEC9] bg-white px-5 py-3">
            <p className="text-xs font-medium text-[#1A1816]">
              {qualifiesFreeShipping ? (
                <span className="text-[#3E5C4E]">
                  You’ve unlocked complimentary tracked shipping!
                </span>
              ) : (
                <span>
                  Add{' '}
                  <strong className="text-[#B85028]">
                    {formatCurrency(remainingForFreeShipping)}
                  </strong>{' '}
                  more for free shipping
                </span>
              )}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F2EDE2]">
              <div
                className="h-full rounded-full bg-[#3E5C4E] transition-all duration-300"
                style={{ width: `${shippingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {confirmedOrderId !== null ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#3E5C4E]/15 text-[#3E5C4E]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="mt-4 font-serif text-2xl font-semibold text-[#1A1816]">
                Order #{confirmedOrderId} Confirmed
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#5C554E]">
                Your order has been saved to SQLite and your reading bag has been
                cleared for your next visit.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrderId(null);
                    closeCart();
                    openAccountModal();
                  }}
                  className="cursor-pointer rounded-full border border-[#1A1816] px-5 py-2.5 text-sm font-semibold text-[#1A1816] transition hover:bg-[#1A1816] hover:text-white"
                >
                  View Orders
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrderId(null);
                    closeCart();
                  }}
                  className="cursor-pointer rounded-full bg-[#1A1816] px-6 py-2.5 text-sm font-semibold text-[#FAF8F3] transition hover:bg-[#B85028]"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F2EDE2] text-[#8D847B]">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h3 className="mt-4 font-serif text-xl font-semibold text-[#1A1816]">
                Your reading bag is empty
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-[#5C554E]">
                Add any book from the catalog—your selections stay saved in a
                browser cookie even if you refresh the page.
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="mt-6 cursor-pointer rounded-full bg-[#1A1816] px-6 py-2.5 text-sm font-semibold text-[#FAF8F3] transition hover:bg-[#B85028]"
              >
                Explore Books
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={`${item.bookId}-${item.format}`}
                  className="flex gap-3.5 rounded-xl border border-[#E5DEC9] bg-white p-3.5"
                >
                  <img
                    src={item.book.coverImage}
                    alt={item.book.title}
                    className="h-24 w-17 shrink-0 rounded object-cover shadow-xs"
                  />

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate font-serif text-sm font-semibold text-[#1A1816]">
                          {item.book.title}
                        </h3>
                        <p className="truncate text-xs text-[#5C554E]">
                          {item.book.author}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          removeFromCart(item.bookId, item.format)
                        }
                        aria-label={`Remove ${item.book.title} from cart`}
                        className="cursor-pointer rounded p-1 text-[#8D847B] transition hover:bg-[#F2EDE2] hover:text-[#B85028]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-1 flex items-center gap-2">
                      <span className="rounded bg-[#F2EDE2] px-2 py-0.5 text-[11px] font-medium text-[#5C554E]">
                        {item.format}
                      </span>
                      <span className="text-xs text-[#7B736A]">
                        {formatCurrency(item.unitPrice)} each
                      </span>
                    </div>

                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="inline-flex items-center rounded-lg border border-[#E5DEC9] bg-[#FAF8F3]">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.bookId,
                              item.format,
                              item.quantity - 1
                            )
                          }
                          aria-label={`Decrease quantity of ${item.book.title}`}
                          className="cursor-pointer p-1.5 text-[#1A1816] hover:bg-[#E5DEC9]/60"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span
                          data-testid={`qty-${item.bookId}-${item.format}`}
                          className="min-w-7 text-center text-xs font-semibold text-[#1A1816]"
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.bookId,
                              item.format,
                              item.quantity + 1
                            )
                          }
                          aria-label={`Increase quantity of ${item.book.title}`}
                          className="cursor-pointer p-1.5 text-[#1A1816] hover:bg-[#E5DEC9]/60"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-[#1A1816]">
                        {formatCurrency(item.lineTotal)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer totals & actions */}
        {items.length > 0 && confirmedOrderId === null && (
          <div className="border-t border-[#E5DEC9] bg-white px-5 py-4">
            {/* Shipping address */}
            <input
              type="text"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="Shipping address (optional)"
              aria-label="Shipping address"
              className="mb-2.5 w-full rounded-lg border border-[#E5DEC9] bg-[#FAF8F3] px-3 py-1.5 text-xs text-[#1A1816] placeholder-[#8D847B] focus:border-[#B85028] focus:outline-none"
            />
            {/* Promo code */}
            <form onSubmit={handleApplyPromo} className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Promo code (try READ10)"
                aria-label="Promo code"
                className="flex-1 rounded-lg border border-[#E5DEC9] bg-[#FAF8F3] px-3 py-1.5 text-xs text-[#1A1816] placeholder-[#8D847B] focus:border-[#B85028] focus:outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer rounded-lg border border-[#1A1816] px-3 py-1.5 text-xs font-semibold text-[#1A1816] transition hover:bg-[#1A1816] hover:text-white"
              >
                Apply
              </button>
            </form>
            {promoError && (
              <p className="mt-1.5 text-[11px] text-[#B85028]">{promoError}</p>
            )}
            {promoApplied && (
              <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-[#3E5C4E]">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  Code READ10 applied (10% off)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPromoApplied(false);
                    setPromoInput('');
                  }}
                  className="cursor-pointer text-[#7B736A] hover:text-[#B85028] hover:underline"
                >
                  Remove
                </button>
              </div>
            )}

            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5C554E]">
                <dt>Subtotal</dt>
                <dd>{formatCurrency(subtotal)}</dd>
              </div>
              {promoApplied && (
                <div className="flex justify-between text-[#3E5C4E]">
                  <dt>Discount (10%)</dt>
                  <dd>-{formatCurrency(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#5C554E]">
                <dt>Shipping</dt>
                <dd>
                  {shippingCost === 0 ? 'Free' : formatCurrency(shippingCost)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E5DEC9] pt-2 text-base font-bold text-[#1A1816]">
                <dt>Total</dt>
                <dd>{formatCurrency(orderTotal)}</dd>
              </div>
            </dl>

            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => clearCart()}
                className="cursor-pointer rounded-xl border border-[#E5DEC9] px-3.5 py-2.5 text-xs font-semibold text-[#5C554E] transition hover:border-[#B85028] hover:text-[#B85028]"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={submittingOrder}
                onClick={handleCheckout}
                className="flex-1 cursor-pointer rounded-xl bg-[#B85028] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#9C411E] disabled:opacity-60"
              >
                {submittingOrder
                  ? 'Placing Order...'
                  : user
                    ? `Checkout · ${formatCurrency(orderTotal)}`
                    : `Sign In to Checkout · ${formatCurrency(orderTotal)}`}
              </button>
            </div>
            {checkoutError && (
              <p className="mt-2 text-xs font-medium text-[#B85028]">
                {checkoutError}
              </p>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
