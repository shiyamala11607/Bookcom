# Bookmark Flask Backend (SQLite + JWT + CORS)

Python Flask REST API interlinked with the **Bookmark** React storefront (`../Bookmark`), featuring JWT Authentication, Role-Based Authorization (`user` / `admin`), CORS support, SQLite database persistence (`database.db`), `GET`/`POST`/`PATCH` endpoints, and a ready-to-import Postman collection.

## Setup & Run

### 1. Backend (Flask API)
```powershell
cd Backend
pip install -r requirements.txt
python app.py
```
The server starts on `http://127.0.0.1:5000` and automatically initializes `database.db` with:
- All 6 relational tables (`users`, `books`, `cart_items`, `orders`, `order_items`, `newsletter_subscribers`)
- 12 seeded Bookmark catalog titles
- Default demo accounts:
  - **Admin**: `admin` / `Admin@123`
  - **Reader**: `reader` / `Reader@123`

### 2. Frontend (React + Vite)
```powershell
cd Bookmark
npm install
npm run dev
```
The React app runs on `http://localhost:5173` and communicates with `http://127.0.0.1:5000` via CORS (configured in `Bookmark/.env` as `VITE_API_URL=http://127.0.0.1:5000`).

## API Endpoints

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register reader account & issue JWT tokens |
| `POST` | `/api/auth/login` | Public | Login with username or email & password |
| `POST` | `/api/auth/refresh` | Public (Refresh Token) | Refresh expired access token |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `PATCH` | `/api/auth/me` | Authenticated | Update current user's `full_name` or `password` |
| `GET` | `/api/users` | Admin only | List all users |
| `GET` | `/api/users/<id>` | Self or Admin | Get user by ID |
| `PATCH` | `/api/users/<id>` | Admin only | Update user's `role`, `is_active`, or `full_name` |
| `GET` | `/api/books` | Public | List/filter/sort books from SQLite |
| `GET` | `/api/books/<id>` | Public | Get book details |
| `POST` | `/api/books` | Admin only | Create a new book |
| `PATCH` | `/api/books/<id>` | Admin only | Update book `price`, `stock`, `badge`, etc. |
| `GET` | `/api/cart` | Authenticated | Get persisted user cart |
| `POST` | `/api/cart` | Authenticated | Add item or merge guest cookie cart |
| `PATCH` | `/api/cart` | Authenticated | Update item quantity or clear cart |
| `GET` | `/api/orders` | Authenticated | List own orders (or all orders for admin) |
| `POST` | `/api/orders` | Authenticated | Place order with `READ10` promo & shipping logic |
| `GET` | `/api/orders/<id>` | Owner or Admin | Get order details |
| `PATCH` | `/api/orders/<id>` | Owner or Admin | Cancel order (owner) or update status (admin) |
| `POST` | `/api/newsletter` | Public | Subscribe email to Sunday Reading Dispatch |
| `GET` | `/api/newsletter` | Admin only | List newsletter subscribers |

## Postman Import

Import `postman_collection.json` in Postman. Test scripts automatically populate `access_token`, `refresh_token`, `admin_token`, `user_id`, `book_id`, and `order_id` collection variables.
