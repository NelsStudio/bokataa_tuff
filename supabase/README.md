# Bokataa × Supabase — database & auth setup

Bokataa runs in two modes:

| Mode | What happens | When |
| --- | --- | --- |
| **Local Demo Mode** | Everything persists in `localStorage` (`bokataa-store-v1`). JSON export/import in the Control Tower still works. | No env keys, or keys not reachable |
| **Connected to Supabase** | Products, vendors, orders, tracking, Saudi waitlist, accounts and audit log are written to PostgreSQL and restored on every load. | `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` present |

The Super Admin Control Tower shows the exact state as a badge:
`Connected to Supabase` or `Local Demo Mode — Ready for DB Keys`.

## 1. Create the project

1. Create a project at [supabase.com](https://supabase.com) (free tier is enough).
2. **Project Settings → API** — copy:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public` key → `VITE_SUPABASE_ANON_KEY`
3. **SQL Editor → New query** — paste the whole of [`schema.sql`](./schema.sql) and run it.

That creates seven tables plus the `bokataa_vendor_applications` KYC view:

```
bokataa_products   bokataa_vendors   bokataa_orders   bokataa_waitlist
bokataa_accounts   bokataa_audit     bokataa_snapshots
```

## 2. Point the app at it

Create `.env` in the project root (copy `.env.example`):

```bash
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

Then:

```bash
npm install
npm run build     # env vars are baked into dist/ at build time
```

Upload the contents of `dist/` to Namecheap `public_html`. `.htaccess` is already
included for SPA routing.

> Vite reads env vars at **build** time. If you change keys after building you
> must rebuild — editing `.env` on the server does nothing for a static bundle.

## 3. How syncing works

- On load, if no server snapshot exists, the seeded demo marketplace is pushed.
- If a snapshot exists, it is pulled before the store renders, so every browser
  sees the same catalog, orders and waitlist.
- Every change (order, KYC approval, country toggle, payout, audit entry) is
  debounced for ~2 s and then upserted table-by-table plus a full snapshot.
- The Control Tower → **System → Database** panel shows connection latency,
  table row counts, the last sync time and manual **Push** / **Pull** buttons.

Everything is idempotent (`on conflict (id) do update`), so retries are safe.

## 4. Auth

Demo accounts sign in locally (visible on the login screen):

| Role | Email | Password |
| --- | --- | --- |
| Super Admin | `admin@bokataa.com` | `bokataa-admin` |
| Ops Manager | `ops@bokataa.com` | `bokataa-ops` |
| Vendor — Hunza Harvest | `vendor@hunzaharvest.pk` | `bokataa-vendor` |
| Vendor — Multan Craft | `vendor@multancraft.pk` | `bokataa-vendor` |
| Customer | `customer@bokataa.com` | `bokataa-demo` |

For hosted auth, create Supabase Auth users with the same emails and use
`signInWithPassword()` from `src/lib/supabase.ts`. Passwords are never written to
`bokataa_accounts` — only roles and profile fields are stored.

## 5. Security before going live

`schema.sql` ships **permissive demo policies** so the static site can read and
write with the anon key. That is fine for a prototype, not for real orders.
Before launch:

1. Enable RLS owner checks (`auth.uid()`), and scope vendor rows to their owner.
2. Move refunds, payouts, KYC approval and country status changes to an Edge
   Function that uses the service-role key.
3. Keep the service-role key out of the browser bundle entirely.
4. Turn on Point-in-Time Recovery / daily backups in Supabase.

## 6. Verifying the connection

1. Open `/admin` → **System** tab. The badge should read `Connected to Supabase`.
2. Place a test order from the storefront.
3. In Supabase **Table Editor → bokataa_orders**, the order appears within a few
   seconds.
4. Reload in a private window: the order is still there, proving it came from
   PostgreSQL rather than localStorage.
