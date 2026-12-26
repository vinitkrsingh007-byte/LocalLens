# LocalLens — AI-Powered Local Product Discovery PWA

LocalLens connects nearby shoppers with verified local retailers and wholesalers. Customers snap or upload a product photo, discover active local shops, and receive real-time **YES / NO** stock confirmations and price quotes — with customer contact details unlocked **only after** a seller confirms availability.

Built with **React 18**, **Vite 6**, **JavaScript**, **Tailwind CSS 3**, **React Router 6**, **Supabase (Auth + PostgreSQL + RLS)**, **Gemini Vision API** (server-side Vercel Function), and **`vite-plugin-pwa`**.

---

## Status

- **Phase 1 — Frontend Foundation:** Complete (landing, auth, customer, seller, admin dashboards, reusable components)
- **PWA & Vercel Config:** Complete (`vite-plugin-pwa`, 192/512/maskable icons, app-shell SW, `vercel.json` SPA routing)
- **Phase 2 — Supabase Auth & RBAC:** Complete (`public.profiles`-backed roles, `ProtectedRoute`, isolated `dev:test` mode)
- **Phase 3 — Database Schema & RLS:** Complete & live-tested (`profiles`, `shops`, `enquiries`, `enquiry_responses`, 16 RLS policies, post-`YES` contact RPC)
- **Phase 4 — Live Supabase Integration:** Complete (real shops, enquiries, responses, quotes, post-`YES` contact unlock, admin moderation)
- **Phase 5 — Gemini Vision API:** Complete (`api/identify-product.js` server-side serverless endpoint + client image compression)

---

## Local Development

```bash
npm install
```

- **Main config (`.env.local`):**
  ```bash
  npm run dev
  ```
  Runs on `http://localhost:5173/`.

- **Isolated `LocalLens-Test` mode (`.env.test.local`, never falls back to `.env.local`):**
  ```bash
  npm run dev:test
  ```
  Runs on `http://localhost:5174/`. Add `-- --host 0.0.0.0` to preview on your Android phone over local Wi-Fi.

- **Production build:**
  ```bash
  npm run build
  npm run preview
  ```

---

## Environment Variables

Copy `.env.example` to `.env.local` (for main) or `.env.test.example` to `.env.test.local` (for isolated testing). **Never commit `.env.local` or `.env.test.local`.**

| Variable | Scope | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Public (Frontend) | Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Public (Frontend) | Supabase Publishable / `anon` key (never `service_role`) |
| `GEMINI_API_KEY` | **Server-side ONLY** | Google Gemini API key for `POST /api/identify-product` (**never add `VITE_` prefix**) |

---

## Database Setup

Run [supabase/migrations/20261226000001_phase3_initial_schema.sql](supabase/migrations/20261226000001_phase3_initial_schema.sql) once in your Supabase project's **SQL Editor**.

To grant the first admin account after signup:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-admin-email@example.com';
```

### Security Highlights
- RLS enabled on all 4 tables (`16` policies total) + explicit `REVOKE ALL` (including `TRUNCATE`).
- Authorization reads **only `public.profiles.role`** (never editable `user_metadata.role`).
- Signup trigger coerces any non-`'seller'` role (including `'admin'`) to `'customer'`.
- Customer phone/email are **not** stored on `enquiries`; sellers unlock them only via `get_confirmed_enquiry_contact(enquiry_id)` after confirming **`YES`** on an active shop.

---

## Vercel Deployment

1. Import `vinitkrsingh007-byte/LocalLens` in [Vercel](https://vercel.com).
2. Vercel auto-detects **Vite** (`npm run build` → `dist/`) and uses `vercel.json` for SPA routes and PWA cache headers.
3. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `GEMINI_API_KEY` (no `VITE_` prefix) under **Settings → Environment Variables**.
4. In Supabase **Authentication → URL Configuration**, set **Site URL** and add `https://your-domain.vercel.app/**` to **Redirect URLs**.
5. Keep **Confirm email ON** in production (or connect custom SMTP such as Resend/Brevo).
6. Open your deployed HTTPS URL in **Chrome on Android → Menu (⋮) → Install app** to install **LocalLens** as a standalone PWA.
