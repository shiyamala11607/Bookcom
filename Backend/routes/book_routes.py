import re
import sqlite3
from flask import Blueprint, jsonify, request

from auth import roles_required, token_required
from db import get_db
from seed_data import serialize_book

books_bp = Blueprint("books", __name__, url_prefix="/books")

VALID_CATEGORIES = ("Fiction", "Sci-Fi", "Design", "Philosophy", "History", "Poetry")
VALID_FORMATS = ("Hardcover", "Paperback")


def _slugify(title: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return slug or "book"


def _parse_float(value, field: str, min_val: float | None = None, max_val: float | None = None) -> float:
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{field} must be a valid number")
    if min_val is not None and parsed < min_val:
        raise ValueError(f"{field} must be at least {min_val}")
    if max_val is not None and parsed > max_val:
        raise ValueError(f"{field} must be at most {max_val}")
    return parsed


def _parse_int(value, field: str, min_val: int | None = None, max_val: int | None = None) -> int:
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        raise ValueError(f"{field} must be a valid integer")
    if min_val is not None and parsed < min_val:
        raise ValueError(f"{field} must be at least {min_val}")
    if max_val is not None and parsed > max_val:
        raise ValueError(f"{field} must be at most {max_val}")
    return parsed


@books_bp.get("")
def list_books():
    """List books with optional category, search, and sort query params."""
    category = (request.args.get("category") or "").strip()
    search = (request.args.get("search") or "").strip().lower()
    sort_by = (request.args.get("sort") or "featured").strip()

    query = "SELECT * FROM books"
    conditions = []
    params = []

    if category and category != "All":
        if category not in VALID_CATEGORIES:
            return jsonify({"error": f"Invalid category. Must be one of {VALID_CATEGORIES}"}), 400
        conditions.append("category = ?")
        params.append(category)

    if search:
        like_term = f"%{search}%"
        conditions.append(
            "(LOWER(title) LIKE ? OR LOWER(author) LIKE ? OR LOWER(category) LIKE ? OR LOWER(description) LIKE ?)"
        )
        params.extend([like_term, like_term, like_term, like_term])

    if conditions:
        query += " WHERE " + " AND ".join(conditions)

    order_map = {
        "featured": "rowid ASC",
        "price-asc": "price ASC",
        "price-desc": "price DESC",
        "rating": "rating DESC, review_count DESC",
    }
    query += f" ORDER BY {order_map.get(sort_by, 'rowid ASC')}"

    rows = get_db().execute(query, params).fetchall()
    return jsonify({"books": [serialize_book(row) for row in rows]})


@books_bp.get("/<book_id>")
def get_book(book_id: str):
    """Fetch a single book by ID."""
    row = get_db().execute("SELECT * FROM books WHERE id = ?", (book_id,)).fetchone()
    if row is None:
        return jsonify({"error": "Book not found"}), 404
    return jsonify({"book": serialize_book(row)})


@books_bp.post("")
@token_required
@roles_required("admin")
def create_book():
    """Create a new book in the catalog (admin only)."""
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    author = (data.get("author") or "").strip()
    category = (data.get("category") or "").strip()
    description = (data.get("description") or "").strip()
    isbn = (data.get("isbn") or "").strip() or "978-1-954120-99-0"
    cover_image = (
        data.get("coverImage") or data.get("cover_image") or "/images/books/paper-archipelago.svg"
    ).strip()
    default_format = data.get("defaultFormat") or data.get("default_format") or "Paperback"

    if not title or not author or not category or not description:
        return jsonify({"error": "title, author, category, and description are required"}), 400
    if category not in VALID_CATEGORIES:
        return jsonify({"error": f"category must be one of {VALID_CATEGORIES}"}), 400
    if default_format not in VALID_FORMATS:
        return jsonify({"error": f"defaultFormat must be one of {VALID_FORMATS}"}), 400

    try:
        price = _parse_float(data.get("price"), "price", min_val=0)
        original_raw = data.get("originalPrice", data.get("original_price"))
        original_price = (
            _parse_float(original_raw, "originalPrice", min_val=0)
            if original_raw not in (None, "")
            else None
        )
        rating = _parse_float(data.get("rating", 4.8), "rating", min_val=0, max_val=5)
        review_count = _parse_int(data.get("reviewCount", data.get("review_count", 0)), "reviewCount", min_val=0)
        pages = _parse_int(data.get("pages", 240), "pages", min_val=1)
        year = _parse_int(data.get("year", 2026), "year", min_val=1450, max_val=2100)
        stock = _parse_int(data.get("stock", 25), "stock", min_val=0)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    explicit_id = (data.get("id") or "").strip()
    db = get_db()

    if explicit_id:
        book_id = explicit_id
    else:
        base_slug = _slugify(title)
        book_id = base_slug
        suffix = 2
        while db.execute("SELECT 1 FROM books WHERE id = ?", (book_id,)).fetchone() is not None:
            book_id = f"{base_slug}-{suffix}"
            suffix += 1

    subtitle = (data.get("subtitle") or "").strip() or None
    badge = (data.get("badge") or "").strip() or None
    accent_color = (data.get("accentColor") or data.get("accent_color") or "#B85028").strip()

    try:
        db.execute(
            """
            INSERT INTO books (
                id, title, subtitle, author, category, price, original_price,
                rating, review_count, pages, year, isbn, badge, cover_image,
                accent_color, description, default_format, stock
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                book_id,
                title,
                subtitle,
                author,
                category,
                round(price, 2),
                round(original_price, 2) if original_price is not None else None,
                round(rating, 1),
                review_count,
                pages,
                year,
                isbn,
                badge,
                cover_image,
                accent_color,
                description,
                default_format,
                stock,
            ),
        )
        db.commit()
    except sqlite3.IntegrityError:
        return jsonify({"error": f"Book with id '{book_id}' already exists"}), 409

    created = db.execute("SELECT * FROM books WHERE id = ?", (book_id,)).fetchone()
    return jsonify({"message": "Book created", "book": serialize_book(created)}), 201


@books_bp.patch("/<book_id>")
@token_required
@roles_required("admin")
def patch_book(book_id: str):
    """Partially update book fields such as price, stock, badge, or description (admin only)."""
    db = get_db()
    existing = db.execute("SELECT * FROM books WHERE id = ?", (book_id,)).fetchone()
    if existing is None:
        return jsonify({"error": "Book not found"}), 404

    data = request.get_json(silent=True) or {}
    updates = []
    params = []

    try:
        if "title" in data:
            title = (data["title"] or "").strip()
            if not title:
                return jsonify({"error": "title cannot be empty"}), 400
            updates.append("title = ?")
            params.append(title)

        if "subtitle" in data:
            updates.append("subtitle = ?")
            params.append((data["subtitle"] or "").strip() or None)

        if "author" in data:
            author = (data["author"] or "").strip()
            if not author:
                return jsonify({"error": "author cannot be empty"}), 400
            updates.append("author = ?")
            params.append(author)

        if "category" in data:
            if data["category"] not in VALID_CATEGORIES:
                return jsonify({"error": f"category must be one of {VALID_CATEGORIES}"}), 400
            updates.append("category = ?")
            params.append(data["category"])

        if "price" in data:
            price = _parse_float(data["price"], "price", min_val=0)
            updates.append("price = ?")
            params.append(round(price, 2))

        if "originalPrice" in data or "original_price" in data:
            val = data.get("originalPrice", data.get("original_price"))
            if val in (None, ""):
                updates.append("original_price = ?")
                params.append(None)
            else:
                orig = _parse_float(val, "originalPrice", min_val=0)
                updates.append("original_price = ?")
                params.append(round(orig, 2))

        if "badge" in data:
            updates.append("badge = ?")
            params.append((data["badge"] or "").strip() or None)

        if "description" in data:
            desc = (data["description"] or "").strip()
            if not desc:
                return jsonify({"error": "description cannot be empty"}), 400
            updates.append("description = ?")
            params.append(desc)

        if "defaultFormat" in data or "default_format" in data:
            fmt = data.get("defaultFormat", data.get("default_format"))
            if fmt not in VALID_FORMATS:
                return jsonify({"error": f"defaultFormat must be one of {VALID_FORMATS}"}), 400
            updates.append("default_format = ?")
            params.append(fmt)

        if "stock" in data:
            stock = _parse_int(data["stock"], "stock", min_val=0)
            updates.append("stock = ?")
            params.append(stock)

        if "pages" in data:
            pages = _parse_int(data["pages"], "pages", min_val=1)
            updates.append("pages = ?")
            params.append(pages)

        if "year" in data:
            year = _parse_int(data["year"], "year", min_val=1450, max_val=2100)
            updates.append("year = ?")
            params.append(year)

        if "isbn" in data:
            isbn = (data["isbn"] or "").strip()
            if not isbn:
                return jsonify({"error": "isbn cannot be empty"}), 400
            updates.append("isbn = ?")
            params.append(isbn)

        if "coverImage" in data or "cover_image" in data:
            cover = (data.get("coverImage") or data.get("cover_image") or "").strip()
            if not cover:
                return jsonify({"error": "coverImage cannot be empty"}), 400
            updates.append("cover_image = ?")
            params.append(cover)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    if not updates:
        return jsonify({"error": "No updatable book fields provided"}), 400

    updates.append("updated_at = CURRENT_TIMESTAMP")
    params.append(book_id)
    db.execute(f"UPDATE books SET {', '.join(updates)} WHERE id = ?", params)
    db.commit()

    updated = db.execute("SELECT * FROM books WHERE id = ?", (book_id,)).fetchone()
    return jsonify({"message": "Book updated", "book": serialize_book(updated)})
