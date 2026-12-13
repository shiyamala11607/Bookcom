from datetime import datetime, timedelta, timezone
from functools import wraps
import jwt
from flask import current_app, g, jsonify, request
from db import get_db


def _build_token(user: dict, token_type: str, expires_delta: timedelta) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user["id"]),
        "username": user["username"],
        "role": user["role"],
        "type": token_type,
        "iat": now,
        "exp": now + expires_delta,
    }
    return jwt.encode(
        payload,
        current_app.config["JWT_SECRET_KEY"],
        algorithm=current_app.config["JWT_ALGORITHM"],
    )


def create_access_token(user: dict) -> str:
    """Generate a short-lived JWT access token."""
    minutes = current_app.config["ACCESS_TOKEN_EXPIRES_MINUTES"]
    return _build_token(user, "access", timedelta(minutes=minutes))


def create_refresh_token(user: dict) -> str:
    """Generate a longer-lived JWT refresh token."""
    days = current_app.config["REFRESH_TOKEN_EXPIRES_DAYS"]
    return _build_token(user, "refresh", timedelta(days=days))


def decode_token(token: str, expected_type: str = "access") -> dict:
    """Decode and validate a JWT token and verify its expected type."""
    payload = jwt.decode(
        token,
        current_app.config["JWT_SECRET_KEY"],
        algorithms=[current_app.config["JWT_ALGORITHM"]],
    )
    if payload.get("type") != expected_type:
        raise jwt.InvalidTokenError(f"Expected {expected_type} token")
    return payload


def token_required(fn):
    """Authenticate requests via Bearer JWT and attach current user to flask.g."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != "bearer":
            return jsonify({"error": "Missing or invalid Authorization Bearer header"}), 401

        token = parts[1]
        try:
            payload = decode_token(token, expected_type="access")
            user_id = int(payload["sub"])
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token has expired"}), 401
        except (jwt.InvalidTokenError, KeyError, ValueError):
            return jsonify({"error": "Invalid authentication token"}), 401

        db = get_db()
        user = db.execute(
            "SELECT id, username, email, full_name, role, is_active, created_at, updated_at "
            "FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()

        if user is None:
            return jsonify({"error": "User not found"}), 401
        if not user["is_active"]:
            return jsonify({"error": "User account is deactivated"}), 403

        g.current_user = dict(user)
        return fn(*args, **kwargs)

    return wrapper


def roles_required(*allowed_roles):
    """Authorize requests only if the authenticated user holds one of allowed_roles."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = getattr(g, "current_user", None)
            if user is None:
                return jsonify({"error": "Authentication required"}), 401
            if user["role"] not in allowed_roles:
                return jsonify(
                    {
                        "error": "Forbidden: insufficient permissions",
                        "required_roles": list(allowed_roles),
                    }
                ), 403
            return fn(*args, **kwargs)

        return wrapper

    return decorator
