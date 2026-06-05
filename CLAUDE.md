# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Development server (Webpack)
npm run build    # Production build
npm run start    # Production server
npm run lint     # ESLint

npx prisma migrate dev   # Apply schema migrations
npx prisma db seed       # Seed database (prisma/seed.ts)
npx prisma studio        # Open Prisma Studio GUI
```

## Tech Stack

- **Next.js 16** (App Router) + React 19, TypeScript
- **Prisma 5** + PostgreSQL
- **NextAuth 4** (JWT sessions, 30-day expiry)
- **Tailwind CSS 4**
- **bcryptjs** for password hashing

## Architecture

### Route Groups

| Group | Path | Audience |
|-------|------|----------|
| `(frontend)` | `/`, `/category`, `/product`, `/checkout`, `/orders`, `/profile` | Customers |
| `/admin` | `/admin/categories`, `/products`, `/users`, `/orders`, `/pos`, `/reports` | Admins |
| `/ops` | `/ops/order` | OPS + DRIVER |
| `/login` | — | Public |

All API routes live under `src/app/api/`. Admin APIs are under `src/app/api/admin/`.

### Auth & Middleware

- **`src/lib/auth.ts`** — NextAuth `authOptions` (Credentials provider, JWT callbacks injecting `id`/`role`/`tier`)
- **`src/middleware.ts`** — Protects `/admin/*`, `/ops/*`, `/profile/*`, `/orders/*`, `/checkout/*`
  - `/admin/*` → ADMIN only (exception: OPS can access `/admin/orders/*/print`)
  - `/ops/*` → ADMIN, OPS, or DRIVER
  - Unauthorized → redirect to `/login?error=...`

### Data Models (key relationships)

- **User** — roles: `ADMIN | OPS | DRIVER | CUSTOMER`; type: `retail | business`; tier affects pricing
- **Product** — SKU-based; `pricing_type`: `per_pack | per_weight`; supports wholesale pricing
- **Inventory** — batch_no, expiry_date, stock tracking per product
- **Order** — number format `FF-YYMMM-####`; statuses: `PENDING → PREPARING → ADJUSTMENT → DELIVERING → COMPLETED`; payment: `CASH | TRANSFER`
- **OrderItem** — records `actual_weight` adjustments post-weighing and `final_price`
- **DeliverySlot** — cutoff times and per-slot order limits
- **DailyClosing** — cash count and multi-channel sales reconciliation

### Key Files

- **`src/lib/prisma.ts`** — Singleton Prisma client (global instance to survive hot-reload)
- **`src/lib/orderStatus.ts`** — Centralized order status config: Thai labels, emojis, colors, stepper order
- **`src/lib/promptpay.ts`** — PromptPay QR generation for Thai payment
- **`src/context/CartContext.tsx`** — Shopping cart state (React context)
- **`src/components/AuthProvider.tsx`** — Wraps app with NextAuth `SessionProvider`

### Domain Notes

- **Weight-based pricing**: Fresh produce orders record an estimated weight at checkout; after weighing, `actual_weight` and `final_price` are set (ADJUSTMENT status)
- **Buffer amount (มัดจำ)**: A deposit field on orders for payment security
- **Thai localization**: UI is in Thai; status labels, emojis, and fonts (Kanit/Prompt) are Thai-specific
- **POS flow**: Admin `/admin/pos` is a point-of-sale interface distinct from the online checkout
