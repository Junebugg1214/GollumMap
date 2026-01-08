# Vercel Deployment Guide

This project is a pnpm monorepo with the Next.js application in the `ui/` subdirectory.

## Quick Setup

### 1. Configure Vercel Project Settings

**⚠️ CRITICAL STEP - Set Root Directory:**

Go to: https://vercel.com/junebugg1214s-projects/gollum/settings/general

1. Scroll to **"Root Directory"** section
2. Click **"Edit"**
3. Enter: **`ui`**
4. Click **"Save"**

**Build & Development Settings:**

After setting the Root Directory, Vercel will automatically detect Next.js. You can optionally override:
- Build Command: `pnpm db:generate && pnpm build`
- Install Command: `pnpm install --frozen-lockfile`
- Output Directory: `.next` (default)

### 2. Required Environment Variables

Add these environment variables in your Vercel project settings:

#### Database
```
DATABASE_URL=file:./prod.db
```
> **Note**: For production, consider using a hosted database like PlanetScale, Neon, or Supabase instead of SQLite.

#### NextAuth
```
NEXTAUTH_URL=https://your-domain.vercel.app
NEXTAUTH_SECRET=<generate-with-openssl-rand-base64-32>
```

Generate `NEXTAUTH_SECRET`:
```bash
openssl rand -base64 32
```

#### Email Configuration (Option 1: Resend - Recommended)
```
RESEND_API_KEY=re_xxxxxxxxxxxxx
EMAIL_FROM=noreply@yourdomain.com
```

Sign up at [resend.com](https://resend.com) and verify your domain.

#### Email Configuration (Option 2: SMTP)
```
EMAIL_SERVER=smtp://username:password@smtp.example.com:587
EMAIL_FROM=noreply@example.com
```

### 3. Deploy

After configuring environment variables, trigger a new deployment:
- Push to your main branch, or
- Click "Redeploy" in Vercel dashboard

## Monorepo Structure

```
.
├── ui/                    # Next.js application
│   ├── package.json       # Next.js dependencies
│   ├── app/              # Next.js App Router
│   ├── components/       # React components
│   └── lib/              # Utilities
├── pipeline/             # Data processing pipeline
├── dist/                 # Generated artifacts
├── package.json          # Root workspace config
├── pnpm-workspace.yaml   # pnpm workspace definition
└── vercel.json           # Vercel deployment config
```

## Database Setup for Production

**SQLite Limitations on Vercel:**
- Vercel's filesystem is read-only and ephemeral
- SQLite database will reset on each deployment
- Not suitable for production use

**Recommended Production Databases:**

1. **Neon** (Postgres) - https://neon.tech
   - Serverless Postgres with excellent free tier
   - Update `DATABASE_URL` to Neon connection string

2. **PlanetScale** (MySQL) - https://planetscale.com
   - Serverless MySQL with generous free tier
   - Update `DATABASE_URL` to PlanetScale connection string

3. **Supabase** (Postgres) - https://supabase.com
   - Open source Firebase alternative
   - Update `DATABASE_URL` to Supabase connection string

After changing database provider, update your Prisma schema if needed and run:
```bash
pnpm --filter ui db:migrate
```

## Troubleshooting

### Build fails with "No Next.js version detected"
- Ensure `vercel.json` is in the root directory
- Check that `ui/package.json` has `next` in dependencies

### Environment variables not working
- Environment variables must be set in Vercel dashboard
- After adding variables, redeploy the project
- Check variable names match exactly (case-sensitive)

### Database errors in production
- SQLite is not suitable for Vercel production
- Migrate to a hosted database (see Database Setup above)
- Update `DATABASE_URL` environment variable

### Email not sending
- Verify email provider credentials
- Check `RESEND_API_KEY` or `EMAIL_SERVER` is correct
- Ensure domain is verified (for Resend)
- Check Vercel function logs for errors

## Local Development

```bash
# Install dependencies
pnpm install

# Set up environment variables
cp ui/.env.example ui/.env.local
# Edit ui/.env.local with your values

# Run database migrations
pnpm --filter ui db:migrate

# Start development server
pnpm dev
```

The application will be available at http://localhost:3000

## Build Locally

To test the production build locally:

```bash
cd ui
pnpm build
pnpm start
```

## Additional Resources

- [Vercel Deployment Docs](https://vercel.com/docs)
- [Next.js Deployment Docs](https://nextjs.org/docs/deployment)
- [Prisma Deployment Docs](https://www.prisma.io/docs/guides/deployment)
- [NextAuth.js Docs](https://next-auth.js.org/)
