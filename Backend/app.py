import os
from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.security import generate_password_hash

from config import Config
from db import get_db, init_app as init_db_app
from routes import register_blueprints


def _parse_cors_origins(raw_origins: str):
    if not raw_origins or raw_origins.strip() == "*":
        return "*"
    return [origin.strip() for origin in raw_origins.split(",") if origin.strip()]


def seed_default_users(app: Flask) -> None:
    """Create default admin and demo reader accounts if they do not exist."""
    if os.getenv("SEED_ADMIN", "true").lower() != "true":
        return

    admin_username = os.getenv("ADMIN_USERNAME", "admin")
    admin_email = os.getenv("ADMIN_EMAIL", "admin@example.com").lower()
    admin_password = os.getenv("ADMIN_PASSWORD", "Admin@123")

    reader_username = os.getenv("DEMO_READER_USERNAME", "reader")
    reader_email = os.getenv("DEMO_READER_EMAIL", "reader@example.com").lower()
    reader_password = os.getenv("DEMO_READER_PASSWORD", "Reader@123")

    with app.app_context():
        db = get_db()
        existing_admin = db.execute(
            "SELECT id FROM users WHERE role = 'admin' LIMIT 1"
        ).fetchone()
        if existing_admin is None:
            db.execute(
                """
                INSERT OR IGNORE INTO users (username, email, full_name, password_hash, role)
                VALUES (?, ?, ?, ?, 'admin')
                """,
                (admin_username, admin_email, "Store Curator Admin", generate_password_hash(admin_password)),
            )

        existing_reader = db.execute(
            "SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1",
            (reader_username, reader_email),
        ).fetchone()
        if existing_reader is None:
            db.execute(
                """
                INSERT OR IGNORE INTO users (username, email, full_name, password_hash, role)
                VALUES (?, ?, ?, ?, 'user')
                """,
                (reader_username, reader_email, "Elena Reader", generate_password_hash(reader_password)),
            )
        db.commit()


def create_app(test_config: dict | None = None) -> Flask:
    """Application factory for the Bookmark Flask REST API."""
    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    CORS(
        app,
        resources={r"/api/*": {"origins": _parse_cors_origins(app.config["CORS_ORIGINS"])}},
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PATCH", "OPTIONS"],
    )

    init_db_app(app)
    if not app.config.get("TESTING"):
        seed_default_users(app)

    register_blueprints(app)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "bookmark-api", "database": "sqlite"})

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint not found"}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "HTTP method not allowed"}), 405

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="0.0.0.0", port=port, debug=True)
