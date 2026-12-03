# ParkMee — Hourly Paid Parking Marketplace (Prototype)

A clickable, responsive, role-based hourly parking marketplace prototype for Bengaluru built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Zustand** (persisted to `localStorage`). Supports **Light, Dark, and System** themes across every role.

---

## How to Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## End-to-End Demo Script

### 1. Splash & Login (`/`)
1. On first load (or a new browser session), a **1.5-second splash screen** displays the ParkMee logo and name before fading into Login.
2. Toggle **Light / Dark / System** theme in the top-right corner if desired.
3. Select **Driver** (pre-filled phone `9845011223`), tap **Send OTP**, enter any 4 digits (e.g. `1234`), and tap **Verify & Enter**.

### 2. Top-Up Wallet (`/driver` → Wallet)
1. Open the **Wallet** tab (bottom bar on mobile, top bar on desktop).
2. Tap **Add money**, choose a preset (`₹500`) or custom amount, scan the dummy UPI QR, and tap **I've paid** — the balance updates instantly with a new transaction entry.

### 3. Book & Pay with Instant Confirmation (`/driver` → Explore)
1. On desktop (`1024px+`), use the split **Explore** view (results on the left, interactive price-pin map on the right); on mobile (`390px`), toggle between **List** and **Map**.
2. Open **100ft Road Basement Hub** (Indiranagar). Tap a **Free** slot (tap again to deselect, or use **Clear**), set duration, and tap **Continue**.
3. Choose **Wallet** or **UPI QR** and complete payment — the booking is **immediately Confirmed** with a Gate QR ticket and live countdown.

### 4. Vendor Sees Live Booking (`/vendor`)
1. Switch role to **Parking owner** (OTP `1234`).
2. Open **Bookings** to see the driver's confirmed booking immediately in the live list (read-only, with an emergency **Cancel booking** option that frees the slot and refunds 100% to the driver's wallet).

### 5. Cancel & Wallet Refund + Fast-Forward to Past (`/driver`)
1. Switch back to **Driver → Bookings**.
2. Open a confirmed booking and tap **Cancel booking** to view the **Refund Breakdown** (free if 30+ mins before start, else 20% fee) and confirm — the refund credits to **Wallet** immediately and frees the slot.
3. To test a booking completing naturally, go to **Profile → Fast-forward 1 hour (Demo tool)** — expired active bookings move to **Past** (which also includes 16 seeded past bookings with a **Book again** button).

### 6. Admin Reviews Payout Breakdown & Pays Vendor (`/admin`)
1. Switch role to **Admin** (OTP `1234`).
2. Open **Vendors** to see each vendor's gross bookings, commission (10%), refunds, net payable, already paid, pending balance, and payout status (`Unpaid`, `Partially paid`, `Paid`).
3. Click **View payout details** for a vendor, switch date ranges (`This week`, `This month`, `Custom`), search/sort the itemised booking table, or export CSV.
4. Click **Pay vendor**, adjust the payable amount for full or partial settlement, enter a reference ID, and tap **Confirm payout** — the vendor's **Earnings** screen and Admin totals update immediately.

> **Reset anytime:** Use **Reset demo data** in Driver Profile or Vendor/Admin sidebars to restore all seeded data.
