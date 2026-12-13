export type BookCategory =
  | 'All'
  | 'Fiction'
  | 'Sci-Fi'
  | 'Design'
  | 'Philosophy'
  | 'History'
  | 'Poetry';

export type BookFormat = 'Hardcover' | 'Paperback';

export interface Book {
  id: string;
  title: string;
  subtitle?: string;
  author: string;
  category: Exclude<BookCategory, 'All'>;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  pages: number;
  year: number;
  isbn: string;
  badge?: string;
  coverImage: string;
  accentColor: string;
  description: string;
  defaultFormat: BookFormat;
  stock?: number;
}

export interface CartItem {
  bookId: string;
  format: BookFormat;
  quantity: number;
}

export interface HydratedCartItem extends CartItem {
  book: Book;
  unitPrice: number;
  lineTotal: number;
}

export interface CarouselSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  image: string;
  imageAlt: string;
  themeBg: string;
  themeAccent: string;
  featuredBookId?: string;
  targetCategory?: BookCategory;
}

export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  bookId: string;
  title: string;
  author: string;
  format: BookFormat;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  userId: number;
  promoCode: string | null;
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  status: OrderStatus;
  shippingAddress: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}
