import os
import tempfile
import unittest

from app import create_app, seed_default_users


class BookmarkBackendApiTestCase(unittest.TestCase):
    def setUp(self):
        self.db_fd, self.db_path = tempfile.mkstemp(suffix=".db")
        self.app = create_app(
            {
                "TESTING": True,
                "DATABASE_PATH": self.db_path,
                "CORS_ORIGINS": "*",
            }
        )
        seed_default_users(self.app)
        self.client = self.app.test_client()

    def tearDown(self):
        os.close(self.db_fd)
        if os.path.exists(self.db_path):
            os.remove(self.db_path)

    def _auth(self, token: str) -> dict:
        return {"Authorization": f"Bearer {token}"}

    def test_health_and_cors_preflight(self):
        res = self.client.get("/api/health", headers={"Origin": "http://localhost:5173"})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["status"], "ok")
        self.assertIn(res.headers.get("Access-Control-Allow-Origin"), ("*", "http://localhost:5173"))

        preflight = self.client.options(
            "/api/orders",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "PATCH",
                "Access-Control-Request-Headers": "Authorization, Content-Type",
            },
        )
        self.assertIn(preflight.status_code, (200, 204))
        self.assertIn(
            preflight.headers.get("Access-Control-Allow-Origin"),
            ("*", "http://localhost:5173"),
        )

    def test_books_catalog_get_post_patch_rbac(self):
        # Public GET catalog returns 12 seeded books
        res = self.client.get("/api/books")
        self.assertEqual(res.status_code, 200)
        books = res.get_json()["books"]
        self.assertEqual(len(books), 12)

        # Filter & search
        scifi = self.client.get("/api/books?category=Sci-Fi&sort=price-asc")
        self.assertEqual(scifi.status_code, 200)
        self.assertTrue(all(b["category"] == "Sci-Fi" for b in scifi.get_json()["books"]))

        # Standard user cannot create or patch books
        reader_login = self.client.post(
            "/api/auth/login",
            json={"username": "reader", "password": "Reader@123"},
        ).get_json()
        reader_token = reader_login["access_token"]

        forbidden_create = self.client.post(
            "/api/books",
            headers=self._auth(reader_token),
            json={
                "title": "Unauthorized Book",
                "author": "Test",
                "category": "Fiction",
                "price": 19.0,
                "description": "Should fail",
            },
        )
        self.assertEqual(forbidden_create.status_code, 403)

        # Admin can create and patch books
        admin_login = self.client.post(
            "/api/auth/login",
            json={"username": "admin", "password": "Admin@123"},
        ).get_json()
        admin_token = admin_login["access_token"]

        created = self.client.post(
            "/api/books",
            headers=self._auth(admin_token),
            json={
                "title": "Chronicles of Paper",
                "author": "M. Aurelius",
                "category": "History",
                "price": 27.5,
                "description": "A concise history of rag paper.",
                "defaultFormat": "Hardcover",
                "stock": 12,
            },
        )
        self.assertEqual(created.status_code, 201)
        book_id = created.get_json()["book"]["id"]

        patched = self.client.patch(
            f"/api/books/{book_id}",
            headers=self._auth(admin_token),
            json={"price": 25.0, "badge": "Curator Pick", "stock": 10},
        )
        self.assertEqual(patched.status_code, 200)
        self.assertEqual(patched.get_json()["book"]["price"], 25.0)
        self.assertEqual(patched.get_json()["book"]["badge"], "Curator Pick")

    def test_auth_cart_orders_and_newsletter_flow(self):
        reg = self.client.post(
            "/api/auth/register",
            json={
                "username": "alice",
                "email": "alice@example.com",
                "full_name": "Alice",
                "password": "Password@123",
            },
        )
        self.assertEqual(reg.status_code, 201)
        alice_token = reg.get_json()["access_token"]
        refresh_token = reg.get_json()["refresh_token"]

        # Refresh token works
        ref = self.client.post("/api/auth/refresh", json={"refresh_token": refresh_token})
        self.assertEqual(ref.status_code, 200)
        self.assertIn("access_token", ref.get_json())

        # Add to cart & update via PATCH
        added = self.client.post(
            "/api/cart",
            headers=self._auth(alice_token),
            json={"bookId": "paper-archipelago", "format": "Hardcover", "quantity": 1},
        )
        self.assertEqual(added.status_code, 201)
        self.assertEqual(added.get_json()["totalItems"], 1)

        patched_cart = self.client.patch(
            "/api/cart",
            headers=self._auth(alice_token),
            json={"bookId": "paper-archipelago", "format": "Hardcover", "quantity": 2},
        )
        self.assertEqual(patched_cart.status_code, 200)
        self.assertEqual(patched_cart.get_json()["totalItems"], 2)
        self.assertEqual(patched_cart.get_json()["subtotal"], 44.0)

        # Place order with promo READ10 -> 44 * 0.9 = 39.60 (< 45 so + 5.95 shipping = 45.55)
        order_res = self.client.post(
            "/api/orders",
            headers=self._auth(alice_token),
            json={"promoCode": "READ10", "shippingAddress": "221B Baker St"},
        )
        self.assertEqual(order_res.status_code, 201)
        order = order_res.get_json()["order"]
        self.assertEqual(order["discount"], 4.4)
        self.assertEqual(order["shippingCost"], 5.95)
        self.assertEqual(order["total"], 45.55)

        # Verify stock was decremented (paper-archipelago starts at 24, ordered 2 -> 22)
        book_after_order = self.client.get("/api/books/paper-archipelago").get_json()["book"]
        self.assertEqual(book_after_order["stock"], 22)

        # Cart is cleared after checkout
        cart_after = self.client.get("/api/cart", headers=self._auth(alice_token)).get_json()
        self.assertEqual(cart_after["totalItems"], 0)

        # Another user cannot view or patch Alice's order
        reader_token = self.client.post(
            "/api/auth/login",
            json={"username": "reader", "password": "Reader@123"},
        ).get_json()["access_token"]
        self.assertEqual(
            self.client.get(f"/api/orders/{order['id']}", headers=self._auth(reader_token)).status_code,
            403,
        )

        # Alice can cancel her confirmed order, but cannot mark it shipped
        self.assertEqual(
            self.client.patch(
                f"/api/orders/{order['id']}",
                headers=self._auth(alice_token),
                json={"status": "shipped"},
            ).status_code,
            403,
        )
        cancelled = self.client.patch(
            f"/api/orders/{order['id']}",
            headers=self._auth(alice_token),
            json={"status": "cancelled"},
        )
        self.assertEqual(cancelled.status_code, 200)
        self.assertEqual(cancelled.get_json()["order"]["status"], "cancelled")

        # Verify stock was restored back to 24 upon cancellation
        book_after_cancel = self.client.get("/api/books/paper-archipelago").get_json()["book"]
        self.assertEqual(book_after_cancel["stock"], 24)

        # Ordering more than available stock returns 400
        too_many = self.client.post(
            "/api/orders",
            headers=self._auth(alice_token),
            json={"items": [{"bookId": "paper-archipelago", "format": "Hardcover", "quantity": 50}]},
        )
        self.assertEqual(too_many.status_code, 400)

        # Newsletter subscribe
        sub = self.client.post("/api/newsletter", json={"email": "alice@example.com"})
        self.assertEqual(sub.status_code, 201)
        sub_dup = self.client.post("/api/newsletter", json={"email": "alice@example.com"})
        self.assertEqual(sub_dup.status_code, 200)


if __name__ == "__main__":
    unittest.main()
