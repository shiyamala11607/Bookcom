from flask import Blueprint, g, jsonify, request

from auth import roles_required, token_required
from db import get_db
from routes.auth_routes import USER_PUBLIC_COLUMNS, serialize_user

users_bp = Blueprint("users", __name__, url_prefix="/users")


@users_bp.get("")
@token_required
@roles_required("admin")
def list_users():
    """List all users (admin only)."""
    db = get_db()
    rows = db.execute(
        f"SELECT {USER_PUBLIC_COLUMNS} FROM users ORDER BY id ASC"
    ).fetchall()
    return jsonify({"users": [serialize_user(row) for row in rows]})


@users_bp.get("/<int:user_id>")
@token_required
def get_user(user_id: int):
    """Get a single user by ID (self or admin)."""
    if g.current_user["role"] != "admin" and g.current_user["id"] != user_id:
        return jsonify({"error": "Forbidden: insufficient permissions"}), 403

    db = get_db()
    row = db.execute(
        f"SELECT {USER_PUBLIC_COLUMNS} FROM users WHERE id = ?",
        (user_id,),
    ).fetchone()
    if row is None:
        return jsonify({"error": "User not found"}), 404
    return jsonify({"user": serialize_user(row)})


@users_bp.patch("/<int:user_id>")
@token_required
@roles_required("admin")
def patch_user(user_id: int):
    """Partially update a user's role or active status (admin only)."""
    data = request.get_json(silent=True) or {}
    updates = []
    params = []

    if "role" in data:
        role = data["role"]
        if role not in ("user", "admin"):
            return jsonify({"error": "role must be 'user' or 'admin'"}), 400
        updates.append("role = ?")
        params.append(role)

    if "is_active" in data:
        if not isinstance(data["is_active"], bool):
            return jsonify({"error": "is_active must be a boolean"}), 400
        updates.append("is_active = ?")
        params.append(int(data["is_active"]))

    if "full_name" in data:
        updates.append("full_name = ?")
        params.append((data["full_name"] or "").strip())

    if not updates:
        return jsonify({"error": "No updatable fields provided (role, is_active, full_name)"}), 400

    db = get_db()
    existing = db.execute("SELECT id FROM users WHERE id = ?", (user_id,)).fetchone()
    if existing is None:
        return jsonify({"error": "User not found"}), 404

    updates.append("updated_at = CURRENT_TIMESTAMP")
    params.append(user_id)
    db.execute(f"UPDATE users SET {', '.join(updates)} WHERE id = ?", params)
    db.commit()

    updated = db.execute(
        f"SELECT {USER_PUBLIC_COLUMNS} FROM users WHERE id = ?",
        (user_id,),
    ).fetchone()
    return jsonify({"message": "User updated", "user": serialize_user(updated)})
