# LocalLens — Phase 1: Frontend Foundation

AI-powered local product discovery platform built with **React**, **Vite**, **JavaScript**, **Tailwind CSS**, **React Router DOM**, and **Lucide React**.

> **Status:** Phase 1 UI foundation only. No Supabase backend, Gemini AI API, or live database is connected yet. Sample data lives strictly inside `src/data/mockData.js`, and future integration contracts live in `src/services/`.

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Routes

### Public
- `/` — Landing page
- `/login` — Login (customer / seller selector + validation)
- `/signup` — Signup (customer / seller account creation + validation)

### Customer
- `/customer/dashboard` — Welcome, search, upload widget, recent searches, nearby shops
- `/customer/scan` — Image upload, live camera viewfinder, preview, recognition loading state
- `/customer/results` — Nearby sellers, retailer/wholesaler labels, distance, filters, map placeholder

### Seller
- `/seller/dashboard` — Overview stats, shop info, new enquiries with YES/NO reply, history
- `/seller/enquiries` — Full enquiry inbox with product images, details, confirmation controls

### Admin
- `/admin/dashboard` — Platform metrics, recent activity feed, seller management controls

## Folder Structure

```text
src/
├── assets/         # Cohesive SVG product illustrations
├── components/     # Reusable UI components (Navbar, Sidebar, Footer, Cards, UploadBox, etc.)
├── data/           # Clearly separated Phase 1 UI preview sample data
├── hooks/          # Shared React context & hooks
├── layouts/        # PublicLayout and DashboardLayout
├── pages/          # Public, Customer, Seller, and Admin pages
├── routes/         # AppRoutes with React Router v6
├── services/       # Phase 2 API contract stubs (no live backend yet)
└── utils/          # Formatting and form validation helpers
```
