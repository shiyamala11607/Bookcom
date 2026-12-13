from flask import Blueprint, g, jsonify, request

from auth import token_required
from db import get_db
from seed_data import get_book_price

orders_bp = Blueprint("orders", __name__, url_prefix="/orders")

FREE_SHIPPING_THRESHOLD = 45.0
STANDARD_SHIPPING = 5.95
VALID_ORDER_STATUSES = ("pending", "confirmed", "shipped", "delivered", "cancelled")
VALID_FORMATS = ("Hardcover", "Paperback")


def _serialize_order(db, order_row) -> dict:
    items = db.execute(
        """
        SELECT book_id, title, author, format, unit_price, quantity, line_total
        FROM order_items
        WHERE order_id = ?
        ORDER BY id ASC
        """,
        (order_row["id"],),
    ).fetchall()

    return {
        "id": order_row["id"],
        "userId": order_row["user_id"],
        "promoCode": order_row["promo_code"],
        "subtotal": round(float(order_row["subtotal"]), 2),
        "discount": round(float(order_row["discount"]), 2),
        "shippingCost": round(float(order_row["shipping_cost"]), 2),
        "total": round(float(order_row["total"]), 2),
        "status": order_row["status"],
        "shippingAddress": order_row["shipping_address"],
        "createdAt": order_row["created_at"],
        "updatedAt": order_row["updated_at"],
        "items": [
            {
                "bookId": item["book_id"],
                "title": item["title"],
                "author": item["author"],
                "format": item["format"],
                "unitPrice": round(float(item["unit_price"]), 2),
                "quantity": int(item["quantity"]),
                "lineTotal": round(float(item["line_total"]), 2),
            }
            for item in items
        ],
    }


def _get_accessible_order(order_id: int):
    db = get_db()
    order = db.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    if order is None:
        return None, (jsonify({"error": "Order not found"}), 404)
    if g.current_user["role"] != "admin" and order["user_id"] != g.current_user["id"]:
        return None, (jsonify({"error": "Forbidden: you do not own this order"}), 403)
    return order, None


@orders_bp.get("")
@token_required
def list_orders():
    """List orders for the current user (or all orders for admin)."""
    status_filter = (request.args.get("status") or "").strip()
    if status_filter and status_filter not in VALID_ORDER_STATUSES:
        return jsonify({"error": f"status must be one of {VALID_ORDER_STATUSES}"}), 400

    query = "SELECT * FROM orders"
    conditions = []
    params = []

    if g.current_user["role"] != "admin":
        conditions.append("user_id = ?")
        params.append(g.current_user["id"])
    if status_filter:
        conditions.append("status = ?")
        params.append(status_filter)

    if conditions:
        query += " WHERE " + " AND ".join(conditions)
    query += " ORDER BY id DESC"

    db = get_db()
    rows = db.execute(query, params).fetchall()
    return jsonify({"orders": [_serialize_order(db, row) for row in rows]})


@orders_bp.post("")
@token_required
def create_order():
    """Place a new order from explicit items or the user's persisted DB cart."""
    data = request.get_json(silent=True) or {}
    db = get_db()
    user_id = g.current_user["id"]

    raw_items = data.get("items")
    if raw_items is None:
        cart_rows = db.execute(
            "SELECT book_id, format, quantity FROM cart_items WHERE user_id = ?",
            (user_id,),
        ).fetchall()
        raw_items = [
            {"bookId": r["book_id"], "format": r["format"], "quantity": r["quantity"]}
            for r in cart_rows
        ]

    if not isinstance(raw_items, list) or len(raw_items) == 0:
        return jsonify({"error": "Cannot place an order with an empty cart"}), 400

    resolved_items = []
    subtotal = 0.0

    for entry in raw_items:
        if not isinstance(entry, dict):
            return jsonify({"error": "Invalid item payload"}), 400

        book_id = (entry.get("bookId") or entry.get("book_id") or "").strip()
        if not book_id:
            return jsonify({"error": "Each item requires bookId"}), 400

        book = db.execute(
            "SELECT id, title, author, price, default_format, stock FROM books WHERE id = ?",
            (book_id,),
        ).fetchone()
        if book is None:
            return jsonify({"error": f"Book '{book_id}' not found"}), 404

        chosen_format = entry.get("format") or book["default_format"]
        if chosen_format not in VALID_FORMATS:
            return jsonify({"error": f"format must be one of {VALID_FORMATS}"}), 400

        try:
            qty = int(entry.get("quantity", 1))
        except (TypeError, ValueError):
            return jsonify({"error": "quantity must be an integer"}), 400
        if qty < 1 or qty > 99:
            return jsonify({"error": "quantity must be between 1 and 99"}), 400
        if book["stock"] < qty:
            return jsonify(
                {"error": f"Insufficient stock for '{book['title']}'. Available: {book['stock']}"}
            ), 400

        unit_price = get_book_price(book["price"], book["default_format"], chosen_format)
        line_total = round(unit_price * qty, 2)
        subtotal = round(subtotal + line_total, 2)

        resolved_items.append(
            {
                "book_id": book["id"],
                "title": book["title"],
                "author": book["author"],
                "format": chosen_format,
                "unit_price": unit_price,
                "quantity": qty,
                "line_total": line_total,
            }
        )

    promo_raw = (data.get("promoCode") or data.get("promo_code") or "").strip().upper()
    promo_code = None
    discount = 0.0
    if promo_raw:
        if promo_raw != "READ10":
            return jsonify({"error": "Invalid promo code. Try READ10 for 10% off."}), 400
        promo_code = "READ10"
        discount = round(subtotal * 0.10, 2)

    discounted_subtotal = max(0.0, round(subtotal - discount, 2))
    shipping_cost = 0.0 if discounted_subtotal >= FREE_SHIPPING_THRESHOLD else STANDARD_SHIPPING
    total = round(discounted_subtotal + shipping_cost, 2)
    shipping_address = (data.get("shippingAddress") or data.get("shipping_address") or "").strip()

    cursor = db.execute(
        """
        INSERT INTO orders (
            user_id, promo_code, subtotal, discount, shipping_cost, total, status, shipping_address
        ) VALUES (?, ?, ?, ?, ?, ?, 'confirmed', ?)
        """,
        (user_id, promo_code, subtotal, discount, shipping_cost, total, shipping_address),
    )
    order_id = cursor.lastrowid

    for item in resolved_items:
        db.execute(
            """
            INSERT INTO order_items (
                order_id, book_id, title, author, format, unit_price, quantity, line_total
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                order_id,
                item["book_id"],
                item["title"],
                item["author"],
                item["format"],
                item["unit_price"],
                item["quantity"],
                item["line_total"],
            ),
        )
        db.execute(
            "UPDATE books SET stock = MAX(0, stock - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (item["quantity"], item["book_id"]),
        )

    # Clear user's server-side cart once order is placed
    db.execute("DELETE FROM cart_items WHERE user_id = ?", (user_id,))
    db.commit()

    created = db.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    return jsonify({"message": "Order confirmed", "order": _serialize_order(db, created)}), 201


@orders_bp.get("/<int:order_id>")
@token_required
def get_order(order_id: int):
    """Fetch a single order by ID (owner or admin)."""
    order, error_response = _get_accessible_order(order_id)
    if error_response:
        return error_response
    return jsonify({"order": _serialize_order(get_db(), order)})


@orders_bp.patch("/<int:order_id>")
@token_required
def patch_order(order_id: int):
    """Partially update an order's status or shipping address."""
    order, error_response = _get_accessible_order(order_id)
    if error_response:
        return error_response

    data = request.get_json(silent=True) or {}
    is_admin = g.current_user["role"] == "admin"
    updates = []
    params = []

    if "status" in data:
        new_status = data["status"]
        if new_status not in VALID_ORDER_STATUSES:
            return jsonify({"error": f"status must be one of {VALID_ORDER_STATUSES}"}), 400
        if not is_admin:
            if new_status != "cancelled":
                return jsonify({"error": "Forbidden: only admins can set non-cancelled statuses"}), 403
            if order["status"] not in ("pending", "confirmed"):
                return jsonify({"error": "Only pending or confirmed orders can be cancelled"}), 400
        updates.append("status = ?")
        params.append(new_status)

    if "shippingAddress" in data or "shipping_address" in data:
        addr = (data.get("shippingAddress") or data.get("shipping_address") or "").strip()
        updates.append("shipping_address = ?")
        params.append(addr)

    if not updates:
        return jsonify({"error": "No updatable fields provided (status, shippingAddress)"}), 400

    updates.append("updated_at = CURRENT_TIMESTAMP")
    params.append(order_id)

    db = get_db()
    # Restore stock if transitioning from active status to cancelled
    if "status" in data and data["status"] == "cancelled" and order["status"] != "cancelled":
        order_items = db.execute(
            "SELECT book_id, quantity FROM order_items WHERE order_id = ?",
            (order_id,),
        ).fetchall()
        for item in order_items:
            db.execute(
                "UPDATE books SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                (item["quantity"], item["book_id"]),
            )

    db.execute(f"UPDATE orders SET {', '.join(updates)} WHERE id = ?", params)
    db.commit()

    updated = db.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    return jsonify({"message": "Order updated", "order": _serialize_order(db, updated)})
