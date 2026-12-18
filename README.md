# Unicraft — Handmade Marketplace

A responsive React + TypeScript frontend prototype for Unicraft, a handmade-products marketplace concept.

## Included in this starter

- Responsive storefront homepage and product catalogue
- Product search, category filters and sorting
- Product detail modal and creator storefronts
- Wishlist/favourites saved in browser local storage
- Shopping cart with quantity controls and local persistence
- Demo checkout with Cash on Delivery, bKash and Nagad selections (no real payment is processed)
- Creator dashboard with demo product creation
- Admin dashboard with illustrative sample moderation and marketplace metrics
- Creator directory, brand story and offline events pages

## Run locally

1. Install Node.js (18+ recommended).
2. Open a terminal in this project folder.
3. Run:

   ```bash
   npm install
   npm run dev
   ```

4. Open the local URL printed by Vite (usually `http://localhost:5173`).

## Important prototype notes

This is the frontend phase. Data is currently sample data and the browser stores only the cart and favourites (plus products created during the current app session). Authentication, permanent product storage, order management, image uploads, delivery integrations and real bKash/Nagad payments are not connected yet. The checkout is deliberately a demo and does not collect payment.

## Suggested next phase

Connect a backend API and PostgreSQL database, implement role-based authentication (customer/creator/admin), Cloudinary image uploads, persistent products and orders, creator verification, delivery tracking, and official payment gateway integrations.
