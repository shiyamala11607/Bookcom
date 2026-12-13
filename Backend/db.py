import sqlite3
from flask import current_app, g
from seed_data import INITIAL_BOOKS


def get_db() -> sqlite3.Connection:
    """Return a per-request SQLite connection with row dictionary access."""
    if "db" not in g:
        conn = sqlite3.connect(current_app.config["DATABASE_PATH"])
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        conn.execute("PRAGMA busy_timeout = 5000;")
        g.db = conn
    return g.db


def close_db(exception=None) -> None:
    """Close the per-request SQLite connection if it was opened."""
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db() -> None:
    """Create database tables if they do not exist."""
    db = get_db()
    db.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            email TEXT NOT NULL UNIQUE,
            full_name TEXT NOT NULL DEFAULT '',
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS books (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            subtitle TEXT,
            author TEXT NOT NULL,
            category TEXT NOT NULL CHECK (
                category IN ('Fiction', 'Sci-Fi', 'Design', 'Philosophy', 'History', 'Poetry')
            ),
            price REAL NOT NULL CHECK (price >= 0),
            original_price REAL,
            rating REAL NOT NULL DEFAULT 4.8,
            review_count INTEGER NOT NULL DEFAULT 0,
            pages INTEGER NOT NULL DEFAULT 200,
            year INTEGER NOT NULL DEFAULT 2025,
            isbn TEXT NOT NULL,
            badge TEXT,
            cover_image TEXT NOT NULL,
            accent_color TEXT NOT NULL DEFAULT '#B85028',
            description TEXT NOT NULL,
            default_format TEXT NOT NULL DEFAULT 'Paperback' CHECK (default_format IN ('Hardcover', 'Paperback')),
            stock INTEGER NOT NULL DEFAULT 25 CHECK (stock >= 0),
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS cart_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            book_id TEXT NOT NULL,
            format TEXT NOT NULL CHECK (format IN ('Hardcover', 'Paperback')),
            quantity INTEGER NOT NULL CHECK (quantity >= 1 AND quantity <= 99),
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (user_id, book_id, format),
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
            FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            promo_code TEXT,
            subtotal REAL NOT NULL,
            discount REAL NOT NULL DEFAULT 0,
            shipping_cost REAL NOT NULL DEFAULT 0,
            total REAL NOT NULL,
            status TEXT NOT NULL DEFAULT 'confirmed' CHECK (
                status IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')
            ),
            shipping_address TEXT NOT NULL DEFAULT '',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            book_id TEXT NOT NULL,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            format TEXT NOT NULL CHECK (format IN ('Hardcover', 'Paperback')),
            unit_price REAL NOT NULL,
            quantity INTEGER NOT NULL,
            line_total REAL NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
            FOREIGN KEY (book_id) REFERENCES books (id)
        );

        CREATE TABLE IF NOT EXISTS newsletter_subscribers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL UNIQUE,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        """
    )
    db.commit()


def seed_books() -> None:
    """Populate the books table with the initial Bookmark catalog if empty."""
    db = get_db()
    count = db.execute("SELECT COUNT(*) AS cnt FROM books").fetchone()["cnt"]
    if count > 0:
        return

    for book in INITIAL_BOOKS:
        db.execute(
            """
            INSERT INTO books (
                id, title, subtitle, author, category, price, original_price,
                rating, review_count, pages, year, isbn, badge, cover_image,
                accent_color, description, default_format, stock
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                book["id"],
                book["title"],
                book["subtitle"],
                book["author"],
                book["category"],
                book["price"],
                book["original_price"],
                book["rating"],
                book["review_count"],
                book["pages"],
                book["year"],
                book["isbn"],
                book["badge"],
                book["cover_image"],
                book["accent_color"],
                book["description"],
                book["default_format"],
                book["stock"],
            ),
        )
    db.commit()


def init_app(app) -> None:
    """Register database teardown and initialize schema and seed catalog."""
    app.teardown_appcontext(close_db)
    with app.app_context():
        init_db()
        seed_books()
