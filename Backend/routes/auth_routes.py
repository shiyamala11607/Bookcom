import re
import sqlite3
import jwt
from flask import Blueprint, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

from auth import create_access_token, create_refresh_token, decode_token, token_required
from db import get_db

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

USER_PUBLIC_COLUMNS = (
    "id, username, email, full_name, role, is_active, created_at, updated_at"
)


def serialize_user(row) -> dict:
    """Convert a SQLite user row to a JSON-safe dictionary."""
    data = dict(row)
    data.pop("password_hash", None)
    data["is_active"] = bool(data["is_active"])
    return data


@auth_bp.post("/register")
def register():
    """Register a new standard user account and issue JWT tokens."""
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    full_name = (data.get("full_name") or "").strip()

    if not username or not email or not password:
        return jsonify({"error": "username, email, and password are required"}), 400
    if len(username) < 3:
        return jsonify({"error": "username must be at least 3 characters"}), 400
    if not EMAIL_RE.match(email):
        return jsonify({"error": "Please enter a valid email address"}), 400
    if len(password) < 6:
        return jsonify({"error": "password must be at least 6 characters"}), 400

    password_hash = generate_password_hash(password)
    db = get_db()
    try:
        cursor = db.execute(
            """
            INSERT INTO users (username, email, full_name, password_hash, role)
            VALUES (?, ?, ?, ?, 'user')
            """,
            (username, email, full_name, password_hash),
        )
        db.commit()
    except sqlite3.IntegrityError:
        return jsonify({"error": "Username or email already exists"}), 409

    user_row = db.execute(
        f"SELECT {USER_PUBLIC_COLUMNS} FROM users WHERE id = ?",
        (cursor.lastrowid,),
    ).fetchone()
    user = serialize_user(user_row)
    return (
        jsonify(
            {
                "message": "User registered successfully",
                "user": user,
                "access_token": create_access_token(user),
                "refresh_token": create_refresh_token(user),
            }
        ),
        201,
    )


@auth_bp.post("/login")
def login():
    """Authenticate by username or email and return access and refresh tokens."""
    data = request.get_json(silent=True) or {}
    identifier = (data.get("username") or data.get("email") or "").strip()
    password = data.get("password") or ""

    if not identifier or not password:
        return jsonify({"error": "username (or email) and password are required"}), 400

    db = get_db()
    user_row = db.execute(
        "SELECT * FROM users WHERE username = ? OR email = ?",
        (identifier, identifier.lower()),
    ).fetchone()

    if user_row is None or not check_password_hash(user_row["password_hash"], password):
        return jsonify({"error": "Invalid credentials"}), 401
    if not user_row["is_active"]:
        return jsonify({"error": "User account is deactivated"}), 403

    user = serialize_user(user_row)
    return jsonify(
        {
            "message": "Login successful",
            "user": user,
            "access_token": create_access_token(user),
            "refresh_token": create_refresh_token(user),
        }
    )


@auth_bp.post("/refresh")
def refresh_token():
    """Issue a new access token from a valid refresh token."""
    data = request.get_json(silent=True) or {}
    token = data.get("refresh_token") or ""
    if not token:
        return jsonify({"error": "refresh_token is required"}), 400

    try:
        payload = decode_token(token, expected_type="refresh")
        user_id = int(payload["sub"])
    except jwt.ExpiredSignatureError:
        return jsonify({"error": "Refresh token has expired"}), 401
    except (jwt.InvalidTokenError, KeyError, ValueError):
        return jsonify({"error": "Invalid refresh token"}), 401

    db = get_db()
    user_row = db.execute(
        f"SELECT {USER_PUBLIC_COLUMNS} FROM users WHERE id = ?",
        (user_id,),
    ).fetchone()
    if user_row is None or not user_row["is_active"]:
        return jsonify({"error": "User account is unavailable"}), 401

    user = serialize_user(user_row)
    return jsonify({"access_token": create_access_token(user)})


@auth_bp.get("/me")
@token_required
def get_me():
    """Return the currently authenticated user's profile."""
    return jsonify({"user": serialize_user(g.current_user)})


@auth_bp.patch("/me")
@token_required
def patch_me():
    """Partially update the authenticated user's full_name or password."""
    data = request.get_json(silent=True) or {}
    updates = []
    params = []

    if "full_name" in data:
        updates.append("full_name = ?")
        params.append((data["full_name"] or "").strip())

    if "password" in data:
        new_password = data["password"] or ""
        if len(new_password) < 6:
            return jsonify({"error": "password must be at least 6 characters"}), 400
        updates.append("password_hash = ?")
        params.append(generate_password_hash(new_password))

    if not updates:
        return jsonify({"error": "No updatable fields provided (full_name, password)"}), 400

    updates.append("updated_at = CURRENT_TIMESTAMP")
    params.append(g.current_user["id"])

    db = get_db()
    db.execute(f"UPDATE users SET {', '.join(updates)} WHERE id = ?", params)
    db.commit()

    updated = db.execute(
        f"SELECT {USER_PUBLIC_COLUMNS} FROM users WHERE id = ?",
        (g.current_user["id"],),
    ).fetchone()
    return jsonify({"message": "Profile updated", "user": serialize_user(updated)})
