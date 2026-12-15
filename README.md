# Tably

Restaurant ordering and management for independent restaurants, cafes, and fast-food shops.

## Run locally

Set `MONGO_URI` and `JWT_SECRET` in `.env`, then run:

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000` for the marketing site. Restaurant owners can register at `/signup` and sign in at `/login`.

## Admin access

Admin accounts cannot be created through public signup. Add `ADMIN_NAME`, `ADMIN_EMAIL`, and a strong `ADMIN_PASSWORD` (at least 12 characters) to your ignored `.env` file, then run:

```bash
node --env-file=.env scripts/create-admin.mjs
```

Admins sign in at `/admin/login`; the admin dashboard is at `/admin`. Restaurant owners use `/dashboard`.

Super admins can review restaurants, users, subscriptions, and platform orders. They can disable restaurant/user accounts, activate or cancel subscription access, and extend a subscription by 30 days.

## Restaurant workspace

The owner dashboard includes menu and category management, table setup without QR ordering, kitchen/order screens, customers, staff, expenses, payment collection, restaurant settings, and sales/expense reports. New accounts start with a 14-day trial subscription.

Restaurant owners can save a UPI ID and receiver name in settings. Customers can pay the restaurant directly by UPI; staff must check the transfer in the restaurant's UPI/bank app and confirm it with the UTR in Payments. Razorpay is used for the platform's ₹299 monthly subscription.

For Razorpay test mode, set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in `.env`. Configure a Razorpay webhook to `https://<your-domain>/api/webhooks/razorpay` and subscribe to `payment.captured`. Checkout verifies the returned signature and captured payment server-side; webhook delivery handles missed browser callbacks.

## Customer ordering

Restaurant menus are available at `/r/<restaurant-slug>`. The restaurant dashboard links to the customer menu and kitchen screen. Customers can track their order using the private link shown after checkout. Restaurants can display ready order numbers at `/r/<restaurant-slug>/ready`.
