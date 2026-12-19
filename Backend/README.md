# Bookcom (Bookmark) — Full-Stack Online Bookstore

**Bookcom** is a full-stack e-commerce online bookstore project (**Bookmark — Independent Curated Bookshop**) built with a **React + TypeScript + Tailwind CSS** storefront (`../Bookmark`) interlinked with a **Python Flask + SQLite** REST API (`./`).

It includes JWT authentication, role-based access control (`user` and `admin`), CORS support, relational SQLite persistence with automatic catalog seeding, cookie-to-database cart synchronization, stock-aware order checkout, and an import-ready Postman collection.

---

## 1. Tech Stack Used

### Frontend (`Bookmark/`)
| Technology | Version | Purpose |
| --- | --- | --- |
| **React** | `^19.0.0` | Component-based UI, Context state management (`AuthContext`, `CartContext`) |
| **TypeScript** | `~5.7.2` | End-to-end type safety for books, cart items, users, and orders |
| **Vite** | `^6.1.0` | Fast dev server (`localhost:5173`), `/api` dev proxy, and production bundler |
| **Tailwind CSS** | `^4.0.0` | Responsive editorial styling (`@tailwindcss/vite`) |
| **Lucide React** | `^0.475.0` | Crisp UI iconography across navigation, modals, and cards |
| **Google Fonts** | — | Editorial serif (`Fraunces`) paired with modern sans (`Plus Jakarta Sans`) |
| **Browser Cookies** | — | Guest cart persistence (`bookmark_cart`) across page reloads |

### Backend (`Backend/`)
| Technology | Version | Purpose |
| --- | --- | --- |
| **Python** | 3.x | Core backend runtime |
| **Flask** | `3.1.0` | Application factory (`create_app`), Blueprint routing, JSON REST API |
| **Flask-Cors** | `5.0.1` | Cross-Origin Resource Sharing (`GET`, `POST`, `PATCH`, `OPTIONS`) |
| **PyJWT** | `2.10.1` | Stateless JWT `access` and `refresh` token generation & verification |
| **Werkzeug Security** | `>=3.1` | Salted password hashing (`generate_password_hash` / `check_password_hash`) |
| **SQLite (`sqlite3`)** | Built-in | Zero-config relational database (`database.db`) with foreign keys enabled |
| **python-dotenv** | `1.0.1` | Environment configuration via `.env` |

### Testing & API Tooling
| Tool | Purpose |
| --- | --- |
| **Python `unittest`** | Automated API integration suite (`test_api.py`) using isolated temp databases |
| **Postman Collection v2.1.0** | Ready-to-import `postman_collection.json` with auto-saving token test scripts |

---

## 2. Project Structure

```text
bookcom/
├── Backend/
│   ├── app.py                   # Flask app factory, CORS config, health route, user seeding
│   ├── auth.py                  # JWT encode/decode, @token_required & @roles_required decorators
│   ├── config.py                # Env-driven secrets, token expiry, DB path, CORS origins
│   ├── db.py                    # SQLite connection lifecycle, 6-table schema, catalog seeding
│   ├── seed_data.py             # 12 curated books, pricing helper, camelCase serializer
│   ├── database.db              # Auto-created SQLite database file
│   ├── requirements.txt         # Pinned Python dependencies
│   ├── test_api.py              # Automated API, RBAC, cart, stock, and order tests
│   ├── postman_collection.json  # Postman import file with automated variable scripts
│   └── routes/
│       ├── __init__.py          # Registers all blueprints under /api
│       ├── auth_routes.py       # Register, login, refresh, profile GET/PATCH
│       ├── user_routes.py       # Admin user list & RBAC role/status PATCH
│       ├── book_routes.py       # Public catalog GET & admin book POST/PATCH
│       ├── cart_routes.py       # Authenticated cart GET/POST/PATCH
│       ├── order_routes.py      # Checkout POST, order history GET, cancel/status PATCH
│       └── newsletter_routes.py # Public subscribe POST & admin subscriber list GET
│
└── Bookmark/
    ├── .env                     # Sets VITE_API_URL=http://127.0.0.1:5000
    ├── index.html               # Fonts & document root
    ├── package.json             # React, Vite, Tailwind, TypeScript scripts & deps
    ├── vite.config.ts           # Vite + Tailwind plugin + /api proxy fallback
    └── src/
        ├── App.tsx              # Fetches /api/books, wires AuthProvider & CartProvider
        ├── api/client.ts        # Fetch wrapper with Bearer JWT & auto-refresh on 401
        ├── context/
        │   ├── AuthContext.tsx  # Login/register/logout/profile state & modals
        │   └── CartContext.tsx  # Cookie + SQLite cart sync & pricing calculations
        ├── data/books.ts        # Carousel slides & offline fallback catalog
        ├── types/book.ts        # Shared TypeScript interfaces
        ├── utils/
        │   ├── cookieStorage.ts # Compact cookie serializer for guest carts
        │   └── pricing.ts       # Paperback/Hardcover price & currency formatting
        └── components/
            ├── Navbar.tsx              # Sticky nav, desktop/mobile search, auth & cart pills
            ├── HeroCarousel.tsx        # Auto-playing curated showcase with keyboard/touch support
            ├── EditorialHighlights.tsx # Curated shelf shortcuts & store value strip
            ├── BookCatalog.tsx         # Category count pills, inline search, sorting, responsive grid
            ├── BookCard.tsx            # Cover card, discount/stock badges, quick view, add to cart
            ├── BookDetailModal.tsx     # Specs, edition switcher, stock status, related books
            ├── CartDrawer.tsx          # Slide-over bag, READ10 promo, free shipping bar, checkout
            ├── AuthModal.tsx           # Sign in / Register + one-click Reader & Admin demo login
            ├── AccountModal.tsx        # Profile PATCH, Order history, and Admin inventory/order panel
            └── Footer.tsx              # Store info & SQLite-backed newsletter subscription
```

---

## 3. How Bookcom Was Built

### Step 1: Relational SQLite Database & Seeding (`db.py` + `seed_data.py`)
On startup, `init_app(app)` executes `CREATE TABLE IF NOT EXISTS` with `PRAGMA foreign_keys = ON` and `PRAGMA busy_timeout = 5000` across **6 tables**:
1. `users` — Stores `username`, `email`, `full_name`, Werkzeug-hashed `password_hash`, `role` (`'user'` or `'admin'`), and `is_active`.
2. `books` — Stores the book catalog (`id`, `title`, `subtitle`, `author`, `category`, `price`, `original_price`, `rating`, `review_count`, `pages`, `year`, `isbn`, `badge`, `cover_image`, `accent_color`, `description`, `default_format`, `stock`). Automatically seeded with **12 curated books** on first launch.
3. `cart_items` — Per-user saved cart rows keyed uniquely by `(user_id, book_id, format)`.
4. `orders` — Order totals (`subtotal`, `discount`, `shipping_cost`, `total`), `promo_code`, `status`, and `shipping_address`.
5. `order_items` — Line-item snapshots (`title`, `author`, `format`, `unit_price`, `quantity`, `line_total`) linked to `orders`.
6. `newsletter_subscribers` — Unique subscriber emails for the Sunday Reading Dispatch.

`seed_default_users(app)` also creates two ready-to-test accounts if missing:
- **Admin**: `admin` / `Admin@123`
- **Reader**: `reader` / `Reader@123`

### Step 2: JWT Authentication & Role-Based Authorization (`auth.py`)
- Login and registration return both a short-lived **`access_token`** (default 60 minutes) and a longer-lived **`refresh_token`** (default 7 days), each tagged with a `type` claim (`"access"` or `"refresh"`) to prevent token misuse.
- `@token_required` validates the `Authorization: Bearer <token>` header, verifies the user exists and `is_active` is enabled, and attaches `g.current_user`.
- `@roles_required("admin")` protects admin-only endpoints (adding/editing books, listing users, changing roles, viewing newsletter subscribers, and updating order fulfillment statuses).

### Step 3: E-Commerce & Inventory Logic
- **Format Pricing**: Selecting `Hardcover` vs `Paperback` adjusts unit price consistently on both frontend (`pricing.ts`) and backend (`seed_data.py`).
- **Promo & Shipping Rules**: Applying `READ10` gives **10% off** the subtotal; orders whose discounted subtotal reaches **$45.00+** qualify for **free shipping** (otherwise `$5.95`).
- **Stock Integrity**: Placing an order (`POST /api/orders`) verifies sufficient `stock` and decrements `books.stock` inside the transaction; cancelling an active order (`PATCH /api/orders/<id>`) automatically restores the reserved stock.

### Step 4: Frontend-Backend Interlinking & CORS
- **CORS**: Flask-Cors is configured on `/api/*` for `GET`, `POST`, `PATCH`, and `OPTIONS`, allowing `Content-Type` and `Authorization` headers so the React app (`http://localhost:5173`) communicates directly with Flask (`http://127.0.0.1:5000`).
- **Auto Token Refresh**: `Bookmark/src/api/client.ts` attaches the stored Bearer token to authenticated calls and transparently exchanges the refresh token on a `401` before retrying once.
- **Hybrid Cart Persistence**: Guests keep their bag in the `bookmark_cart` browser cookie. As soon as a user signs in, `CartContext` merges any guest cookie items into SQLite via `POST /api/cart`, keeps edits synced via `PATCH /api/cart`, and clears the local cookie cleanly on sign-out so sessions never leak across accounts.

### Step 5: Storefront UI & Responsive Design
- Styled with an editorial warm-paper palette (`#FAF8F3` paper, `#1A1816` ink, `#B85028` terracotta, `#3E5C4E` sage, `#E5DEC9` stone borders).
- Built to adapt smoothly from mobile phones (compact sticky search, horizontally scrollable category pills, slide-over bag) to tablets and wide desktops (`max-w-[1440px]` grid, 4-column catalog, multi-tabbed Account & Admin modal).

---

## 4. API Endpoints (`GET` / `POST` / `PATCH`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API & SQLite health check |
| `POST` | `/api/auth/register` | Public | Register a reader account (`role: user`) & issue JWT tokens |
| `POST` | `/api/auth/login` | Public | Login with username or email & password |
| `POST` | `/api/auth/refresh` | Public (Refresh Token) | Exchange refresh token for a new access token |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `PATCH` | `/api/auth/me` | Authenticated | Update current user's `full_name` or `password` |
| `GET` | `/api/users` | Admin only | List all registered users |
| `GET` | `/api/users/<id>` | Self or Admin | Get user details by ID |
| `PATCH` | `/api/users/<id>` | Admin only | Update user `role`, `is_active`, or `full_name` |
| `GET` | `/api/books` | Public | List/filter/sort books (`?category=`, `?search=`, `?sort=`) |
| `GET` | `/api/books/<id>` | Public | Get single book details |
| `POST` | `/api/books` | Admin only | Create a new book in SQLite |
| `PATCH` | `/api/books/<id>` | Admin only | Partially update book (`price`, `stock`, `badge`, `title`, etc.) |
| `GET` | `/api/cart` | Authenticated | Get hydrated user cart from SQLite |
| `POST` | `/api/cart` | Authenticated | Add item or merge guest cookie items into cart |
| `PATCH` | `/api/cart` | Authenticated | Update item quantity (`<= 0` removes) or `{ "action": "clear" }` |
| `GET` | `/api/orders` | Authenticated | List own orders (or all orders for admin) |
| `POST` | `/api/orders` | Authenticated | Place order with `READ10` discount, shipping, & stock deduction |
| `GET` | `/api/orders/<id>` | Owner or Admin | Get order details & line items |
| `PATCH` | `/api/orders/<id>` | Owner or Admin | Cancel order (owner, restores stock) or update status (admin) |
| `POST` | `/api/newsletter` | Public | Subscribe email to Sunday Reading Dispatch |
| `GET` | `/api/newsletter` | Admin only | List newsletter subscribers |

---

## 5. Setup & Running Locally

### Option A — Single PowerShell Command (Starts Both Servers)
```powershell
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:\bookcom\Backend; python app.py"; cd d:\bookcom\Bookmark; npm run dev
```

### Option B — Two Separate Terminals

**1. Backend (Flask API — `http://127.0.0.1:5000`)**
```powershell
cd d:\bookcom\Backend
pip install -r requirements.txt
python app.py
```

**2. Frontend (React + Vite — `http://localhost:5173`)**
```powershell
cd d:\bookcom\Bookmark
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## 6. Testing & Postman

### Run Automated Backend Tests
```powershell
cd d:\bookcom\Backend
python -m unittest -v test_api.py
```

### Build Frontend for Production
```powershell
cd d:\bookcom\Bookmark
npm run build
```

### Import into Postman
1. Open Postman and import `Backend/postman_collection.json`.
2. Verify `base_url` is set to `http://127.0.0.1:5000`.
3. Run **POST Login Reader** or **POST Login Admin** — built-in test scripts automatically save `access_token`, `refresh_token`, `admin_token`, `user_id`, `book_id`, and `order_id` into collection variables for all subsequent requests.
