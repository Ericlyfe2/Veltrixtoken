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
See `.env.example`. The site builds and runs without any secrets, but the contact form can only deliver messages once email is set up. Real auth/database integrations should be added before production use.

## Contact form email
Messages from `/contact` are sent through [Resend](https://resend.com).

1. Create a Resend account and an API key.
2. Set these variables, in `.env.local` for local use and in your host's settings for the deployed site:
   - `RESEND_API_KEY` - the API key
   - `CONTACT_TO_EMAIL` - the inbox that receives messages
   - `CONTACT_FROM_EMAIL` - sender address, for example `Veltrixtoken <contact@your-domain.com>`
3. To receive mail at any address, verify your domain in Resend and use it in `CONTACT_FROM_EMAIL`. Without one, the default sender `onboarding@resend.dev` only delivers to the email address of your Resend account.
4. Restart the server (or redeploy), send a test message and check the inbox and spam folder.

If the variables are missing or Resend rejects the message, the form says it was not sent and the server log shows the reason.

## Deployment (Vercel)
1. Push the `veltrixtoken-site` project to Git.
2. Import the project in Vercel.
3. Framework preset: Next.js. Build command: `npm run build`. Install: `npm install`.
4. Configure env vars from `.env.example` as needed.
5. Update domain URLs in `src/app/layout.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`.
6. Deploy and verify routes, manifest, service worker, and contact API.

## Notes
- Reference site (`https://blexx.site/index.php`) was used for layout/UX inspiration only; branding/assets/content are original.
- Login and register are validated demo flows. Connect real auth and database services for production.
