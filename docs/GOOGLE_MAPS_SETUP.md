# SHIVAM BAKERY — Google Maps Platform Setup

1. Enable **Maps JavaScript API**, **Directions API**, and **Distance Matrix API** in Google Cloud Console.
2. Create two restricted keys:
   - **Browser key** (`VITE_GOOGLE_MAPS_API_KEY`): restrict by HTTP referrer (your frontend domain).
   - **Server key** (`GOOGLE_MAPS_API_KEY`): restrict by API / IP.
3. Configure `BAKERY_LAT`, `BAKERY_LNG`, `BAKERY_ADDRESS`, and `MAX_DELIVERY_RADIUS_KM` in `.env`.
4. Even without an API key, delivery route navigation links work via standard Google Maps directions URLs.
