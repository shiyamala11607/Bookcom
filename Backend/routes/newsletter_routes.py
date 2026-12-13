import re
import sqlite3
from flask import Blueprint, jsonify, request

from auth import roles_required, token_required
from db import get_db

newsletter_bp = Blueprint("newsletter", __name__, url_prefix="/newsletter")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@newsletter_bp.post("")
def subscribe_newsletter():
    """Subscribe an email address to the Sunday Reading Dispatch."""
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    if not email or not EMAIL_RE.match(email):
        return jsonify({"error": "A valid email address is required"}), 400

    db = get_db()
    try:
        cursor = db.execute(
            "INSERT INTO newsletter_subscribers (email) VALUES (?)",
            (email,),
        )
        db.commit()
        sub = db.execute(
            "SELECT id, email, created_at FROM newsletter_subscribers WHERE id = ?",
            (cursor.lastrowid,),
        ).fetchone()
        return jsonify({"message": "Subscribed to the Sunday Dispatch", "subscriber": dict(sub)}), 201
    except sqlite3.IntegrityError:
        existing = db.execute(
            "SELECT id, email, created_at FROM newsletter_subscribers WHERE email = ?",
            (email,),
        ).fetchone()
        return jsonify({"message": "Already subscribed to the Sunday Dispatch", "subscriber": dict(existing)}), 200


@newsletter_bp.get("")
@token_required
@roles_required("admin")
def list_subscribers():
    """List newsletter subscribers (admin only)."""
    rows = get_db().execute(
        "SELECT id, email, created_at FROM newsletter_subscribers ORDER BY id DESC"
    ).fetchall()
    return jsonify({"subscribers": [dict(row) for row in rows]})
