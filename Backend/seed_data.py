"""Initial catalog seed data and shared pricing utilities matching the Bookmark frontend."""

INITIAL_BOOKS = [
    {
        "id": "paper-archipelago",
        "title": "The Paper Archipelago",
        "subtitle": "Letters from a Submerged City",
        "author": "Elena Vance",
        "category": "Fiction",
        "price": 22.0,
        "original_price": 28.0,
        "rating": 4.9,
        "review_count": 342,
        "pages": 368,
        "year": 2025,
        "isbn": "978-1-954120-01-3",
        "badge": "Staff Pick",
        "cover_image": "/images/books/paper-archipelago.svg",
        "accent_color": "#B85028",
        "default_format": "Hardcover",
        "stock": 24,
        "description": (
            "A luminous novel tracing three generations of cartographers who preserve the "
            "memory of an eroding coastal town through hand-bound atlases and unsent correspondence."
        ),
    },
    {
        "id": "solaris-meridian",
        "title": "Orbital Meridian",
        "subtitle": "Chronicles of the Outer Relay",
        "author": "Kenji Takahashi",
        "category": "Sci-Fi",
        "price": 18.5,
        "original_price": None,
        "rating": 4.8,
        "review_count": 289,
        "pages": 412,
        "year": 2026,
        "isbn": "978-1-954120-04-4",
        "badge": "Bestseller",
        "cover_image": "/images/books/solaris-meridian.svg",
        "accent_color": "#1E3A5F",
        "default_format": "Paperback",
        "stock": 30,
        "description": (
            "When a deep-space relay station receives a signal encoded in pre-industrial "
            "astronomical tables, a lone systems archivist must decode humanity’s oldest detour."
        ),
    },
    {
        "id": "grid-and-silence",
        "title": "Grid & Silence",
        "subtitle": "Swiss Typography in Everyday Objects",
        "author": "Clara Lindqvist",
        "category": "Design",
        "price": 38.0,
        "original_price": 45.0,
        "rating": 4.9,
        "review_count": 194,
        "pages": 264,
        "year": 2025,
        "isbn": "978-1-954120-08-2",
        "badge": "Monograph",
        "cover_image": "/images/books/grid-and-silence.svg",
        "accent_color": "#2B4C3F",
        "default_format": "Hardcover",
        "stock": 18,
        "description": (
            "An expansive visual study of mid-century European graphic systems, examining how "
            "restraint, whitespace, and modular grids quietly shaped modern print and signage."
        ),
    },
    {
        "id": "ethics-of-attention",
        "title": "The Ethics of Attention",
        "subtitle": "Essays on Slowness & Craft",
        "author": "Marcus Sterling",
        "category": "Philosophy",
        "price": 19.0,
        "original_price": None,
        "rating": 4.7,
        "review_count": 163,
        "pages": 228,
        "year": 2024,
        "isbn": "978-1-954120-11-2",
        "badge": None,
        "cover_image": "/images/books/ethics-of-attention.svg",
        "accent_color": "#6B4226",
        "default_format": "Paperback",
        "stock": 25,
        "description": (
            "Twelve lucid essays bridging classical Stoicism, phenomenology, and tactile "
            "craftsmanship to ask what it truly means to look closely in an accelerated century."
        ),
    },
    {
        "id": "salt-roads-empire",
        "title": "The Salt Roads of Amber",
        "subtitle": "Trade Routes That Built the Ancient World",
        "author": "Dr. Amara Okafor",
        "category": "History",
        "price": 29.5,
        "original_price": None,
        "rating": 4.8,
        "review_count": 218,
        "pages": 486,
        "year": 2025,
        "isbn": "978-1-954120-15-0",
        "badge": "New Release",
        "cover_image": "/images/books/salt-roads-empire.svg",
        "accent_color": "#8C3B2B",
        "default_format": "Hardcover",
        "stock": 20,
        "description": (
            "A sweeping narrative history following caravan merchants, maritime navigators, and "
            "translators whose exchange of salt, resin, and manuscripts connected distant civilizations."
        ),
    },
    {
        "id": "winter-herbarium",
        "title": "Winter Herbarium",
        "subtitle": "Poems & Pressed Leaves",
        "author": "Soraia Mendes",
        "category": "Poetry",
        "price": 16.0,
        "original_price": None,
        "rating": 4.9,
        "review_count": 127,
        "pages": 144,
        "year": 2026,
        "isbn": "978-1-954120-19-8",
        "badge": "Limited Print",
        "cover_image": "/images/books/winter-herbarium.svg",
        "accent_color": "#3E5C4E",
        "default_format": "Paperback",
        "stock": 14,
        "description": (
            "Quiet, observational verse written over four winters in a hillside botanical "
            "conservatory, pairing spare lyricism with reflections on memory and resilience."
        ),
    },
    {
        "id": "glass-cathedral",
        "title": "The Glass Conservatory",
        "subtitle": "A Novel of Prague & Memory",
        "author": "Tomas Novak",
        "category": "Fiction",
        "price": 21.0,
        "original_price": None,
        "rating": 4.6,
        "review_count": 152,
        "pages": 332,
        "year": 2024,
        "isbn": "978-1-954120-23-5",
        "badge": None,
        "cover_image": "/images/books/glass-cathedral.svg",
        "accent_color": "#4A4E69",
        "default_format": "Paperback",
        "stock": 22,
        "description": (
            "Inside a decaying nineteenth-century botanical pavilion, a restorer uncovers "
            "notebooks detailing a forgotten rivalry between two master glassmakers."
        ),
    },
    {
        "id": "echoes-of-europa",
        "title": "Beneath the Ice of Europa",
        "subtitle": "Deep Ocean Telemetry",
        "author": "Nadia Al-Mansoor",
        "category": "Sci-Fi",
        "price": 24.0,
        "original_price": 30.0,
        "rating": 4.8,
        "review_count": 305,
        "pages": 394,
        "year": 2025,
        "isbn": "978-1-954120-27-3",
        "badge": "Editor’s Choice",
        "cover_image": "/images/books/echoes-of-europa.svg",
        "accent_color": "#1B4965",
        "default_format": "Hardcover",
        "stock": 26,
        "description": (
            "An autonomous submersible drops six miles below Europa’s fractured crust and begins "
            "transmitting acoustic patterns that challenge every assumption about biology."
        ),
    },
    {
        "id": "warm-brutalism",
        "title": "Timber, Stone & Light",
        "subtitle": "Nordic Domestic Architecture 1950–1985",
        "author": "Henrik Solberg",
        "category": "Design",
        "price": 42.0,
        "original_price": None,
        "rating": 4.9,
        "review_count": 176,
        "pages": 310,
        "year": 2025,
        "isbn": "978-1-954120-31-0",
        "badge": None,
        "cover_image": "/images/books/warm-brutalism.svg",
        "accent_color": "#7F5539",
        "default_format": "Hardcover",
        "stock": 15,
        "description": (
            "Featuring architectural drawings and essays on forty timber-and-concrete residences "
            "designed around seasonal daylight, hearth warmth, and quiet proportion."
        ),
    },
    {
        "id": "cartography-of-doubt",
        "title": "Cartography of Doubt",
        "subtitle": "Notes on Inquiry & Reason",
        "author": "Dr. Julian Reid",
        "category": "Philosophy",
        "price": 17.5,
        "original_price": None,
        "rating": 4.6,
        "review_count": 98,
        "pages": 212,
        "year": 2023,
        "isbn": "978-1-954120-35-8",
        "badge": None,
        "cover_image": "/images/books/cartography-of-doubt.svg",
        "accent_color": "#5B4B49",
        "default_format": "Paperback",
        "stock": 28,
        "description": (
            "Why productive uncertainty is the engine of scientific discovery, artistic courage, "
            "and civic dialogue—an accessible tour from Montaigne to modern epistemology."
        ),
    },
    {
        "id": "printers-of-venice",
        "title": "The Printers of Venice",
        "subtitle": "Aldus Manutius & the Portable Book",
        "author": "Beatrice Conti",
        "category": "History",
        "price": 26.0,
        "original_price": 32.0,
        "rating": 4.8,
        "review_count": 211,
        "pages": 356,
        "year": 2024,
        "isbn": "978-1-954120-39-6",
        "badge": "Reader Favorite",
        "cover_image": "/images/books/printers-of-venice.svg",
        "accent_color": "#7A2E2E",
        "default_format": "Paperback",
        "stock": 21,
        "description": (
            "The vibrant story of Renaissance workshops that invented italic type, pocket-sized "
            "octavo volumes, and the modern reading habit itself."
        ),
    },
    {
        "id": "night-ferry-sonnets",
        "title": "Night Ferry Sonnets",
        "subtitle": "Harbor & Horizon",
        "author": "Maeve Gallagher",
        "category": "Poetry",
        "price": 15.0,
        "original_price": None,
        "rating": 4.7,
        "review_count": 84,
        "pages": 118,
        "year": 2025,
        "isbn": "978-1-954120-43-3",
        "badge": None,
        "cover_image": "/images/books/night-ferry-sonnets.svg",
        "accent_color": "#2D4059",
        "default_format": "Paperback",
        "stock": 32,
        "description": (
            "Salt-aired formal and free-verse poems composed during late crossings between island "
            "ports, attentive to foghorns, lanterns, and departures."
        ),
    },
]


def get_book_price(base_price: float, default_format: str, chosen_format: str) -> float:
    """Compute edition unit price matching Bookmark frontend pricing rules."""
    if chosen_format == default_format:
        return round(float(base_price), 2)
    if chosen_format == "Hardcover" and default_format == "Paperback":
        return round(float(base_price) + 8.0, 2)
    return round(max(10.0, float(base_price) - 6.0), 2)


def serialize_book(row) -> dict:
    """Serialize a SQLite book row into the camelCase structure expected by React."""
    data = dict(row)
    result = {
        "id": data["id"],
        "title": data["title"],
        "author": data["author"],
        "category": data["category"],
        "price": round(float(data["price"]), 2),
        "rating": round(float(data["rating"]), 1),
        "reviewCount": int(data["review_count"]),
        "pages": int(data["pages"]),
        "year": int(data["year"]),
        "isbn": data["isbn"],
        "coverImage": data["cover_image"],
        "accentColor": data["accent_color"],
        "description": data["description"],
        "defaultFormat": data["default_format"],
        "stock": int(data["stock"]),
    }
    if data.get("subtitle"):
        result["subtitle"] = data["subtitle"]
    if data.get("original_price") is not None:
        result["originalPrice"] = round(float(data["original_price"]), 2)
    if data.get("badge"):
        result["badge"] = data["badge"]
    return result
