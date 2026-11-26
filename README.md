# Veltrixtoken

Premium digital wallet workspace built with Next.js App Router, TypeScript, and Tailwind CSS.

## Stack
- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- Framer Motion
- React Hook Form + Zod
- Lucide React
- PWA: manifest + service worker + offline fallback

## Setup
1. Install Node.js 20+ and npm.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create env file (optional for demo):
   ```bash
   cp .env.example .env.local
   ```
4. Run dev server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

## Scripts
- `npm run dev` - start development server
- `npm run lint` - run ESLint
- `npm run build` - production build
- `npm start` - run production server

## Environment variables
See `.env.example`. No secrets are required for the demo. Real auth/email/database integrations should be added before production use.

## Deployment (Vercel)
1. Push the `veltrixtoken-site` project to Git.
2. Import the project in Vercel.
3. Framework preset: Next.js. Build command: `npm run build`. Install: `npm install`.
4. Configure env vars from `.env.example` as needed.
5. Update domain URLs in `src/app/layout.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`.
6. Deploy and verify routes, manifest, service worker, and contact API.

## Notes
- Reference site (`https://blexx.site/index.php`) was used for layout/UX inspiration only; branding/assets/content are original.
- Login/register/contact are validated demo flows. Connect real auth/database/email services for production.
