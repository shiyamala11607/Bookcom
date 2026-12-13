import {
  BookPlus,
  LogOut,
  Mail,
  Package,
  RefreshCw,
  Shield,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Book, BookFormat, Order, OrderStatus, User } from '../types/book';
import { formatCurrency } from '../utils/pricing';

interface AccountModalProps {
  books: Book[];
  onBooksChanged: () => void;
}

type TabKey = 'profile' | 'orders' | 'admin';

const STATUS_BADGES: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-[#3E5C4E]/15 text-[#3E5C4E]',
  shipped: 'bg-sky-100 text-sky-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-stone-200 text-stone-600',
};

export function AccountModal({ books, onBooksChanged }: AccountModalProps) {
  const {
    user,
    isAccountModalOpen,
    closeAccountModal,
    updateProfile,
    logout,
  } = useAuth();

  const [tab, setTab] = useState<TabKey>('profile');
  const [fullName, setFullName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [usersList, setUsersList] = useState<User[]>([]);
  const [subscribers, setSubscribers] = useState<
    Array<{ id: number; email: string; created_at: string }>
  >([]);
  const [adminMsg, setAdminMsg] = useState('');
  const [adminErr, setAdminErr] = useState('');

  // Add book form state
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookSubtitle, setNewBookSubtitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newBookCategory, setNewBookCategory] =
    useState<Book['category']>('Fiction');
  const [newBookFormat, setNewBookFormat] = useState<BookFormat>('Hardcover');
  const [newBookPrice, setNewBookPrice] = useState('24.00');
  const [newBookStock, setNewBookStock] = useState('20');
  const [newBookDesc, setNewBookDesc] = useState('');

  // Inline price/stock draft values per book id
  const [bookDrafts, setBookDrafts] = useState<
    Record<string, { price: string; stock: string }>
  >({});

  useEffect(() => {
    const next: Record<string, { price: string; stock: string }> = {};
    for (const b of books) {
      next[b.id] = {
        price: String(b.price),
        stock: String(b.stock ?? 25),
      };
    }
    setBookDrafts(next);
  }, [books]);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setNewPassword('');
      setProfileMsg('');
      setProfileErr('');
      setAdminMsg('');
      setAdminErr('');
    }
  }, [user, isAccountModalOpen]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setOrdersLoading(true);
    try {
      const res = await api.listOrders();
      setOrders(res.orders);
    } catch {
      // ignore
    } finally {
      setOrdersLoading(false);
    }
  }, [user]);

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    try {
      const [usersRes, subsRes] = await Promise.all([
        api.listUsers(),
        api.listNewsletterSubscribers(),
      ]);
      setUsersList(usersRes.users);
      setSubscribers(subsRes.subscribers);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (!isAccountModalOpen || !user) return;
    if (tab === 'orders' || tab === 'admin') {
      loadOrders();
    }
    if (tab === 'admin' && user.role === 'admin') {
      loadAdminData();
    }
  }, [isAccountModalOpen, tab, user, loadOrders, loadAdminData]);

  useEffect(() => {
    if (!isAccountModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAccountModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAccountModalOpen, closeAccountModal]);

  if (!isAccountModalOpen || !user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    try {
      const payload: { full_name?: string; password?: string } = {
        full_name: fullName,
      };
      if (newPassword.trim()) {
        payload.password = newPassword.trim();
      }
      await updateProfile(payload);
      setNewPassword('');
      setProfileMsg('Profile updated in SQLite.');
    } catch (err) {
      setProfileErr(
        err instanceof ApiError ? err.message : 'Failed to update profile.'
      );
    }
  };

  const handleOrderStatus = async (orderId: number, status: OrderStatus) => {
    setAdminErr('');
    try {
      await api.patchOrder(orderId, { status });
      await loadOrders();
      if (status === 'cancelled') {
        onBooksChanged();
      }
    } catch (err) {
      setAdminErr(
        err instanceof ApiError ? err.message : 'Unable to update order.'
      );
    }
  };

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg('');
    setAdminErr('');
    try {
      await api.createBook({
        title: newBookTitle.trim(),
        subtitle: newBookSubtitle.trim() || undefined,
        author: newBookAuthor.trim(),
        category: newBookCategory,
        price: Number(newBookPrice),
        stock: Number(newBookStock),
        description: newBookDesc.trim(),
        defaultFormat: newBookFormat,
        badge: 'New Arrival',
      });
      setNewBookTitle('');
      setNewBookSubtitle('');
      setNewBookAuthor('');
      setNewBookDesc('');
      setAdminMsg('New book added to SQLite catalog.');
      onBooksChanged();
    } catch (err) {
      setAdminErr(
        err instanceof ApiError ? err.message : 'Failed to create book.'
      );
    }
  };

  const handleSaveBookRow = async (book: Book) => {
    const draft = bookDrafts[book.id];
    if (!draft) return;
    setAdminMsg('');
    setAdminErr('');
    try {
      await api.patchBook(book.id, {
        price: Number(draft.price),
        stock: Number(draft.stock),
      });
      setAdminMsg(`Saved "${book.title}" (${formatCurrency(Number(draft.price))}, stock: ${draft.stock}).`);
      onBooksChanged();
    } catch (err) {
      setAdminErr(
        err instanceof ApiError ? err.message : 'Failed to update book.'
      );
    }
  };

  const handleToggleUserRole = async (target: User) => {
    const nextRole = target.role === 'admin' ? 'user' : 'admin';
    try {
      await api.patchUser(target.id, { role: nextRole });
      await loadAdminData();
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Reader account and orders"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-4"
      onClick={closeAccountModal}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E5DEC9] bg-[#FAF8F3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5DEC9] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1A1816] text-[#FAF8F3]">
              <UserIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate font-serif text-lg font-bold text-[#1A1816]">
                  {user.full_name || user.username}
                </h2>
                <span className="rounded-full bg-[#B85028]/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#B85028] uppercase">
                  {user.role}
                </span>
              </div>
              <p className="truncate text-xs text-[#5C554E]">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAccountModal}
            aria-label="Close account modal"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#E5DEC9] bg-white text-[#1A1816] transition hover:bg-[#1A1816] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-between gap-2 border-b border-[#E5DEC9] bg-[#F2EDE2]/70 px-5 py-2.5 sm:px-6">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === 'profile'
                  ? 'bg-[#1A1816] text-[#FAF8F3]'
                  : 'text-[#5C554E] hover:text-[#1A1816]'
              }`}
            >
              <UserIcon className="h-3.5 w-3.5" />
              Profile
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === 'orders'
                  ? 'bg-[#1A1816] text-[#FAF8F3]'
                  : 'text-[#5C554E] hover:text-[#1A1816]'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Orders
            </button>
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => setTab('admin')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === 'admin'
                    ? 'bg-[#B85028] text-white'
                    : 'text-[#B85028] hover:bg-[#B85028]/10'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                Admin Panel
              </button>
            )}
          </div>

          {tab === 'orders' && (
            <button
              type="button"
              onClick={loadOrders}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#5C554E] hover:text-[#1A1816]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#5C554E]">
                    Username
                  </label>
                  <input
                    type="text"
                    disabled
                    value={user.username}
                    className="mt-1 w-full rounded-xl border border-[#E5DEC9] bg-[#F2EDE2]/60 px-3.5 py-2 text-sm text-[#5C554E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C554E]">
                    Email
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user.email}
                    className="mt-1 w-full rounded-xl border border-[#E5DEC9] bg-[#F2EDE2]/60 px-3.5 py-2 text-sm text-[#5C554E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C554E]">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E5DEC9] bg-white px-3.5 py-2 text-sm text-[#1A1816] focus:border-[#B85028] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C554E]">
                  New Password (optional)
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Leave blank to keep current password"
                  className="mt-1 w-full rounded-xl border border-[#E5DEC9] bg-white px-3.5 py-2 text-sm text-[#1A1816] focus:border-[#B85028] focus:outline-none"
                />
              </div>

              {profileMsg && (
                <p className="text-xs font-medium text-[#3E5C4E]">
                  {profileMsg}
                </p>
              )}
              {profileErr && (
                <p className="text-xs font-medium text-[#B85028]">
                  {profileErr}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5DEC9] px-4 py-2 text-xs font-semibold text-[#5C554E] transition hover:border-[#B85028] hover:text-[#B85028]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-xl bg-[#1A1816] px-5 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#B85028]"
                >
                  Save Profile (PATCH)
                </button>
              </div>
            </form>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              {ordersLoading ? (
                <p className="text-sm text-[#5C554E]">Loading orders...</p>
              ) : orders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E5DEC9] bg-white p-8 text-center">
                  <Package className="mx-auto h-8 w-8 text-[#8D847B]" />
                  <p className="mt-2 font-serif text-base font-semibold text-[#1A1816]">
                    No orders yet
                  </p>
                  <p className="mt-1 text-xs text-[#5C554E]">
                    Add books to your reading bag and check out to see your order
                    history here.
                  </p>
                </div>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl border border-[#E5DEC9] bg-white p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-2.5">
                      <div>
                        <span className="font-serif text-sm font-bold text-[#1A1816]">
                          Order #{order.id}
                        </span>
                        <span className="ml-2 text-xs text-[#7B736A]">
                          {order.createdAt}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            STATUS_BADGES[order.status]
                          }`}
                        >
                          {order.status}
                        </span>
                        {(order.status === 'pending' ||
                          order.status === 'confirmed') && (
                          <button
                            type="button"
                            onClick={() =>
                              handleOrderStatus(order.id, 'cancelled')
                            }
                            className="cursor-pointer rounded-lg border border-[#E5DEC9] px-2.5 py-1 text-[11px] font-medium text-[#5C554E] hover:border-[#B85028] hover:text-[#B85028]"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    <ul className="mt-2.5 space-y-1.5 text-xs">
                      {order.items.map((item, idx) => (
                        <li
                          key={`${item.bookId}-${item.format}-${idx}`}
                          className="flex justify-between gap-2 text-[#46403A]"
                        >
                          <span>
                            {item.quantity}× {item.title}{' '}
                            <span className="text-[#7B736A]">
                              ({item.format})
                            </span>
                          </span>
                          <span className="shrink-0 font-medium">
                            {formatCurrency(item.lineTotal)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DEC9] pt-2 text-xs">
                      <span className="text-[#7B736A]">
                        {order.shippingAddress
                          ? `Ship to: ${order.shippingAddress}`
                          : 'Standard Delivery'}
                        {order.promoCode ? ` · Promo: ${order.promoCode}` : ''}
                      </span>
                      <span className="font-bold text-[#1A1816]">
                        Total: {formatCurrency(order.total)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'admin' && user.role === 'admin' && (
            <div className="space-y-5">
              {adminMsg && (
                <div className="rounded-xl bg-[#3E5C4E]/15 px-3.5 py-2 text-xs font-medium text-[#3E5C4E]">
                  {adminMsg}
                </div>
              )}
              {adminErr && (
                <div className="rounded-xl bg-[#B85028]/15 px-3.5 py-2 text-xs font-medium text-[#B85028]">
                  {adminErr}
                </div>
              )}

              {/* Add Book (POST /api/books) */}
              <form
                onSubmit={handleCreateBook}
                className="space-y-3 rounded-xl border border-[#E5DEC9] bg-white p-4"
              >
                <h3 className="flex items-center gap-1.5 font-serif text-base font-bold text-[#1A1816]">
                  <BookPlus className="h-4 w-4 text-[#B85028]" />
                  Add New Book to SQLite Catalog
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={newBookTitle}
                    onChange={(e) => setNewBookTitle(e.target.value)}
                    placeholder="Title"
                    className="rounded-lg border border-[#E5DEC9] px-3 py-1.5 text-xs focus:border-[#B85028] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newBookSubtitle}
                    onChange={(e) => setNewBookSubtitle(e.target.value)}
                    placeholder="Subtitle (optional)"
                    className="rounded-lg border border-[#E5DEC9] px-3 py-1.5 text-xs focus:border-[#B85028] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={newBookAuthor}
                    onChange={(e) => setNewBookAuthor(e.target.value)}
                    placeholder="Author"
                    className="rounded-lg border border-[#E5DEC9] px-3 py-1.5 text-xs focus:border-[#B85028] focus:outline-none"
                  />
                  <select
                    value={newBookCategory}
                    onChange={(e) =>
                      setNewBookCategory(e.target.value as Book['category'])
                    }
                    className="rounded-lg border border-[#E5DEC9] px-3 py-1.5 text-xs focus:border-[#B85028] focus:outline-none"
                  >
                    <option value="Fiction">Fiction</option>
                    <option value="Sci-Fi">Sci-Fi</option>
                    <option value="Design">Design</option>
                    <option value="Philosophy">Philosophy</option>
                    <option value="History">History</option>
                    <option value="Poetry">Poetry</option>
                  </select>
                  <select
                    value={newBookFormat}
                    onChange={(e) =>
                      setNewBookFormat(e.target.value as BookFormat)
                    }
                    className="rounded-lg border border-[#E5DEC9] px-3 py-1.5 text-xs focus:border-[#B85028] focus:outline-none"
                  >
                    <option value="Hardcover">Hardcover</option>
                    <option value="Paperback">Paperback</option>
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      required
                      value={newBookPrice}
                      onChange={(e) => setNewBookPrice(e.target.value)}
                      placeholder="Price ($)"
                      className="rounded-lg border border-[#E5DEC9] px-3 py-1.5 text-xs focus:border-[#B85028] focus:outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      required
                      value={newBookStock}
                      onChange={(e) => setNewBookStock(e.target.value)}
                      placeholder="Stock"
                      className="rounded-lg border border-[#E5DEC9] px-3 py-1.5 text-xs focus:border-[#B85028] focus:outline-none"
                    />
                  </div>
                </div>
                <textarea
                  required
                  rows={2}
                  value={newBookDesc}
                  onChange={(e) => setNewBookDesc(e.target.value)}
                  placeholder="Short editorial description..."
                  className="w-full rounded-lg border border-[#E5DEC9] px-3 py-1.5 text-xs focus:border-[#B85028] focus:outline-none"
                />
                <button
                  type="submit"
                  className="cursor-pointer rounded-lg bg-[#B85028] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#9C411E]"
                >
                  Create Book (POST)
                </button>
              </form>

              {/* Inline Book Price & Stock Editor (PATCH /api/books/<id>) */}
              <div className="rounded-xl border border-[#E5DEC9] bg-white p-4">
                <h3 className="font-serif text-base font-bold text-[#1A1816]">
                  Catalog Inventory &amp; Pricing (PATCH)
                </h3>
                <div className="mt-2.5 max-h-52 space-y-2 overflow-y-auto pr-1">
                  {books.map((book) => {
                    const draft = bookDrafts[book.id] || {
                      price: String(book.price),
                      stock: String(book.stock ?? 25),
                    };
                    return (
                      <div
                        key={book.id}
                        className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9]/60 pb-2 text-xs last:border-b-0 last:pb-0"
                      >
                        <span className="min-w-0 flex-1 truncate font-medium text-[#1A1816]">
                          {book.title}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <label className="text-[11px] text-[#7B736A]">
                            $
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              value={draft.price}
                              onChange={(e) =>
                                setBookDrafts((prev) => ({
                                  ...prev,
                                  [book.id]: { ...draft, price: e.target.value },
                                }))
                              }
                              className="ml-0.5 w-14 rounded border border-[#E5DEC9] px-1.5 py-0.5 text-xs text-[#1A1816]"
                            />
                          </label>
                          <label className="text-[11px] text-[#7B736A]">
                            Qty
                            <input
                              type="number"
                              min="0"
                              value={draft.stock}
                              onChange={(e) =>
                                setBookDrafts((prev) => ({
                                  ...prev,
                                  [book.id]: { ...draft, stock: e.target.value },
                                }))
                              }
                              className="ml-0.5 w-12 rounded border border-[#E5DEC9] px-1.5 py-0.5 text-xs text-[#1A1816]"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleSaveBookRow(book)}
                            className="cursor-pointer rounded-md bg-[#1A1816] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#B85028]"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Manage Orders */}
              {orders.length > 0 && (
                <div className="rounded-xl border border-[#E5DEC9] bg-white p-4">
                  <h3 className="font-serif text-base font-bold text-[#1A1816]">
                    All Store Orders (PATCH Status)
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {orders.map((order) => (
                      <div
                        key={order.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span>
                          Order #{order.id} · {formatCurrency(order.total)}
                        </span>
                        <select
                          value={order.status}
                          onChange={(e) =>
                            handleOrderStatus(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="rounded-lg border border-[#E5DEC9] px-2 py-1 text-xs"
                        >
                          <option value="pending">pending</option>
                          <option value="confirmed">confirmed</option>
                          <option value="shipped">shipped</option>
                          <option value="delivered">delivered</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Manage Users */}
              {usersList.length > 0 && (
                <div className="rounded-xl border border-[#E5DEC9] bg-white p-4">
                  <h3 className="font-serif text-base font-bold text-[#1A1816]">
                    Registered Users (RBAC)
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {usersList.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="truncate">
                          <strong>{u.username}</strong> ({u.email}) ·{' '}
                          <span className="uppercase">{u.role}</span>
                        </span>
                        {u.id !== user.id && (
                          <button
                            type="button"
                            onClick={() => handleToggleUserRole(u)}
                            className="shrink-0 cursor-pointer rounded-md border border-[#E5DEC9] px-2.5 py-1 text-[11px] font-semibold hover:border-[#1A1816]"
                          >
                            Make {u.role === 'admin' ? 'User' : 'Admin'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Newsletter Subscribers */}
              {subscribers.length > 0 && (
                <div className="rounded-xl border border-[#E5DEC9] bg-white p-4">
                  <h3 className="flex items-center gap-1.5 font-serif text-base font-bold text-[#1A1816]">
                    <Mail className="h-4 w-4 text-[#B85028]" />
                    Newsletter Subscribers ({subscribers.length})
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {subscribers.map((s) => (
                      <span
                        key={s.id}
                        className="rounded-full bg-[#F2EDE2] px-2.5 py-1 text-[11px] text-[#46403A]"
                      >
                        {s.email}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
