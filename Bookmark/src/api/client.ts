import type {
  Book,
  BookFormat,
  CartItem,
  Order,
  OrderStatus,
  User,
  UserRole,
} from '../types/book';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000'
).replace(/\/+$/, '');

const ACCESS_TOKEN_KEY = 'bookmark_access_token';
const REFRESH_TOKEN_KEY = 'bookmark_refresh_token';

export function getStoredTokens(): {
  accessToken: string | null;
  refreshToken: string | null;
} {
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

export function storeTokens(accessToken: string, refreshToken?: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function tryRefreshAccessToken(): Promise<string | null> {
  const { refreshToken } = getStoredTokens();
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) {
      clearTokens();
      return null;
    }
    const data = await res.json();
    if (data.access_token) {
      storeTokens(data.access_token);
      return data.access_token as string;
    }
    return null;
  } catch {
    return null;
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
  retried = false
): Promise<T> {
  const { auth = false, headers = {}, ...rest } = options;
  const reqHeaders = new Headers(headers);

  if (!reqHeaders.has('Content-Type') && rest.body) {
    reqHeaders.set('Content-Type', 'application/json');
  }

  if (auth) {
    const { accessToken } = getStoredTokens();
    if (accessToken) {
      reqHeaders.set('Authorization', `Bearer ${accessToken}`);
    }
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: reqHeaders,
  });

  if (res.status === 401 && auth && !retried) {
    const newToken = await tryRefreshAccessToken();
    if (newToken) {
      return apiRequest<T>(path, options, true);
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data.error || `Request failed with status ${res.status}`,
      res.status
    );
  }
  return data as T;
}

export interface AuthResponse {
  message: string;
  user: User;
  access_token: string;
  refresh_token: string;
}

export const api = {
  health: () => apiRequest<{ status: string; database: string }>('/api/health'),

  register: (payload: {
    username: string;
    email: string;
    full_name: string;
    password: string;
  }) =>
    apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { username: string; password: string }) =>
    apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => apiRequest<{ user: User }>('/api/auth/me', { auth: true }),

  patchMe: (payload: { full_name?: string; password?: string }) =>
    apiRequest<{ message: string; user: User }>('/api/auth/me', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  listBooks: (params?: { category?: string; search?: string; sort?: string }) => {
    const sp = new URLSearchParams();
    if (params?.category && params.category !== 'All') {
      sp.set('category', params.category);
    }
    if (params?.search) sp.set('search', params.search);
    if (params?.sort) sp.set('sort', params.sort);
    const qs = sp.toString();
    return apiRequest<{ books: Book[] }>(`/api/books${qs ? `?${qs}` : ''}`);
  },

  createBook: (payload: {
    title: string;
    subtitle?: string;
    author: string;
    category: Book['category'];
    price: number;
    description: string;
    defaultFormat: BookFormat;
    badge?: string;
    stock?: number;
  }) =>
    apiRequest<{ message: string; book: Book }>('/api/books', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  patchBook: (
    bookId: string,
    payload: Partial<{
      price: number;
      stock: number;
      badge: string;
      title: string;
      description: string;
    }>
  ) =>
    apiRequest<{ message: string; book: Book }>(`/api/books/${bookId}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  getCart: () =>
    apiRequest<{
      items: Array<CartItem & { unitPrice: number; lineTotal: number; book: Book }>;
      totalItems: number;
      subtotal: number;
    }>('/api/cart', { auth: true }),

  addOrMergeCart: (payload: CartItem | { items: CartItem[] }) =>
    apiRequest<{
      message: string;
      items: Array<CartItem & { unitPrice: number; lineTotal: number; book: Book }>;
      totalItems: number;
      subtotal: number;
    }>('/api/cart', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  patchCart: (
    payload:
      | { action: 'clear' }
      | { bookId: string; format: BookFormat; quantity: number }
  ) =>
    apiRequest<{
      message: string;
      items: Array<CartItem & { unitPrice: number; lineTotal: number; book: Book }>;
      totalItems: number;
      subtotal: number;
    }>('/api/cart', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  listOrders: () =>
    apiRequest<{ orders: Order[] }>('/api/orders', { auth: true }),

  createOrder: (payload: {
    items?: CartItem[];
    promoCode?: string;
    shippingAddress?: string;
  }) =>
    apiRequest<{ message: string; order: Order }>('/api/orders', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  patchOrder: (
    orderId: number,
    payload: { status?: OrderStatus; shippingAddress?: string }
  ) =>
    apiRequest<{ message: string; order: Order }>(`/api/orders/${orderId}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  listUsers: () => apiRequest<{ users: User[] }>('/api/users', { auth: true }),

  patchUser: (
    userId: number,
    payload: { role?: UserRole; is_active?: boolean; full_name?: string }
  ) =>
    apiRequest<{ message: string; user: User }>(`/api/users/${userId}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  subscribeNewsletter: (email: string) =>
    apiRequest<{ message: string }>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  listNewsletterSubscribers: () =>
    apiRequest<{
      subscribers: Array<{ id: number; email: string; created_at: string }>;
    }>('/api/newsletter', { auth: true }),
};
