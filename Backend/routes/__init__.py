from flask import Blueprint

from routes.auth_routes import auth_bp
from routes.book_routes import books_bp
from routes.cart_routes import cart_bp
from routes.newsletter_routes import newsletter_bp
from routes.order_routes import orders_bp
from routes.user_routes import users_bp


def register_blueprints(app) -> None:
    """Register all API blueprints under the /api prefix."""
    api_bp = Blueprint("api", __name__, url_prefix="/api")
    api_bp.register_blueprint(auth_bp)
    api_bp.register_blueprint(users_bp)
    api_bp.register_blueprint(books_bp)
    api_bp.register_blueprint(cart_bp)
    api_bp.register_blueprint(orders_bp)
    api_bp.register_blueprint(newsletter_bp)
    app.register_blueprint(api_bp)
