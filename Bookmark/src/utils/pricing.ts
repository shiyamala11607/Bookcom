import type { Book, BookFormat } from '../types/book';

export function getBookPrice(book: Book, format: BookFormat): number {
  if (format === book.defaultFormat) {
    return book.price;
  }
  if (format === 'Hardcover' && book.defaultFormat === 'Paperback') {
    return +(book.price + 8).toFixed(2);
  }
  return Math.max(10, +(book.price - 6).toFixed(2));
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
