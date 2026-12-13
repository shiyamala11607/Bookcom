from flask import Blueprint, g, jsonify, request

from auth import token_required
from db import get_db
from seed_data import get_book_price, serialize_book

cart_bp = Blueprint("cart", __name__, url_prefix="/cart")

VALID_FORMATS = ("Hardcover", "Paperback")


def _hydrate_cart(user_id: int) -> dict:
    """Return hydrated cart items, total item count, and subtotal for a user."""
    db = get_db()
    rows = db.execute(
        """
        SELECT c.book_id, c.format, c.quantity, b.*
        FROM cart_items c
        JOIN books b ON b.id = c.book_id
        WHERE c.user_id = ?
        ORDER BY c.id ASC
        """,
        (user_id,),
    ).fetchall()

    items = []
    total_items = 0
    subtotal = 0.0

    for row in rows:
        book = serialize_book(row)
        unit_price = get_book_price(book["price"], book["defaultFormat"], row["format"])
        qty = int(row["quantity"])
        line_total = round(unit_price * qty, 2)
        total_items += qty
        subtotal = round(subtotal + line_total, 2)
        items.append(
            {
                "bookId": row["book_id"],
                "format": row["format"],
                "quantity": qty,
                "unitPrice": unit_price,
                "lineTotal": line_total,
                "book": book,
            }
        )

    return {"items": items, "totalItems": total_items, "subtotal": subtotal}


@cart_bp.get("")
@token_required
def get_cart():
    """Get the authenticated user's persisted shopping cart."""
    return jsonify(_hydrate_cart(g.current_user["id"]))


@cart_bp.post("")
@token_required
def add_or_merge_cart():
    """Add an item or merge a list of guest items into the authenticated user's cart."""
    data = request.get_json(silent=True) or {}
    incoming = data.get("items")
    if incoming is None:
        if "bookId" in data or "book_id" in data:
            incoming = [data]
        else:
            return jsonify({"error": "Provide bookId or items array"}), 400

    if not isinstance(incoming, list):
        return jsonify({"error": "items must be an array"}), 400

    db = get_db()
    user_id = g.current_user["id"]

    for entry in incoming:
        if not isinstance(entry, dict):
            continue
        book_id = (entry.get("bookId") or entry.get("book_id") or "").strip()
        if not book_id:
            return jsonify({"error": "Each cart item requires bookId"}), 400

        book = db.execute("SELECT id, title, default_format, stock FROM books WHERE id = ?", (book_id,)).fetchone()
        if book is None:
            return jsonify({"error": f"Book '{book_id}' not found"}), 404
        if book["stock"] <= 0:
            return jsonify({"error": f"'{book['title']}' is currently out of stock"}), 400

        chosen_format = entry.get("format") or book["default_format"]
        if chosen_format not in VALID_FORMATS:
            return jsonify({"error": f"format must be one of {VALID_FORMATS}"}), 400

        try:
            qty = int(entry.get("quantity", 1))
        except (TypeError, ValueError):
            return jsonify({"error": "quantity must be an integer"}), 400
        if qty < 1:
            return jsonify({"error": "quantity must be at least 1"}), 400

        existing = db.execute(
            "SELECT id, quantity FROM cart_items WHERE user_id = ? AND book_id = ? AND format = ?",
            (user_id, book_id, chosen_format),
        ).fetchone()

        if existing:
            new_qty = min(99, book["stock"], existing["quantity"] + qty)
            db.execute(
                "UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                (new_qty, existing["id"]),
            )
        else:
            db.execute(
                "INSERT INTO cart_items (user_id, book_id, format, quantity) VALUES (?, ?, ?, ?)",
                (user_id, book_id, chosen_format, min(99, book["stock"], qty)),
            )

    db.commit()
    cart_payload = _hydrate_cart(user_id)
    cart_payload["message"] = "Cart updated"
    return jsonify(cart_payload), 201


@cart_bp.patch("")
@token_required
def patch_cart():
    """Update item quantity, remove when quantity <= 0, or clear the cart."""
    data = request.get_json(silent=True) or {}
    db = get_db()
    user_id = g.current_user["id"]

    if data.get("action") == "clear":
        db.execute("DELETE FROM cart_items WHERE user_id = ?", (user_id,))
        db.commit()
        cart_payload = _hydrate_cart(user_id)
        cart_payload["message"] = "Cart cleared"
        return jsonify(cart_payload)

    book_id = (data.get("bookId") or data.get("book_id") or "").strip()
    chosen_format = data.get("format")
    if not book_id or chosen_format not in VALID_FORMATS:
        return jsonify({"error": f"bookId and valid format {VALID_FORMATS} are required"}), 400

    try:
        quantity = int(data.get("quantity"))
    except (TypeError, ValueError):
        return jsonify({"error": "quantity must be an integer"}), 400

    if quantity <= 0:
        db.execute(
            "DELETE FROM cart_items WHERE user_id = ? AND book_id = ? AND format = ?",
            (user_id, book_id, chosen_format),
        )
    else:
        book = db.execute("SELECT id FROM books WHERE id = ?", (book_id,)).fetchone()
        if book is None:
            return jsonify({"error": f"Book '{book_id}' not found"}), 404

        existing = db.execute(
            "SELECT id FROM cart_items WHERE user_id = ? AND book_id = ? AND format = ?",
            (user_id, book_id, chosen_format),
        ).fetchone()
        safe_qty = min(99, quantity)
        if existing:
            db.execute(
                "UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                (safe_qty, existing["id"]),
            )
        else:
            db.execute(
                "INSERT INTO cart_items (user_id, book_id, format, quantity) VALUES (?, ?, ?, ?)",
                (user_id, book_id, chosen_format, safe_qty),
            )

    db.commit()
    cart_payload = _hydrate_cart(user_id)
    cart_payload["message"] = "Cart updated"
    return jsonify(cart_payload)
