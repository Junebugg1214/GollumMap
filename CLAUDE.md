# CLAUDE.md

## Project Overview

Psychiatric Genomic Map — a research/education web tool for exploring psychiatric genomic associations. **Not for clinical diagnosis or treatment.** The app serves pre-generated derived artifacts from GWAS data in a read-only, authenticated interface.

## Repository Structure

```
GollumMap/
├── ui/                    # Next.js 14 web application (App Router)
│   ├── app/               # App Router pages and API routes
│   │   ├── api/           # API endpoints (auth, admin, data)
│   │   ├── admin/         # Admin dataset management page
│   │   ├── evidence/      # Evidence browser page
│   │   ├── login/         # Email magic-link auth page
│   │   ├── map/           # Genomic map visualization page
│   │   └── methods/       # Methodology documentation page
│   ├── components/        # React components
│   ├── lib/               # Core utilities (auth, schemas, guards, validation)
│   ├── prisma/            # Database schema, migrations, seed script
│   ├── seed/v1/           # 9 JSON seed artifacts
│   └── __tests__/         # Vitest test suite
├── pipeline/              # Snakemake workflow (placeholder, not used by V1 app)
├── dist/v1/               # Generated artifacts directory (data files gitignored)
└── .github/workflows/     # CI configuration
```

## Tech Stack

- **Framework:** Next.js 14 (App Router) with TypeScript
- **Styling:** Tailwind CSS
- **Auth:** NextAuth.js v5 (email magic links, JWT sessions)
- **Database:** Prisma ORM with SQLite (dev) / Postgres (prod)
- **Validation:** Zod schemas for all 9 artifact types
- **Charts:** Recharts
- **Testing:** Vitest
- **Linting:** ESLint (next/core-web-vitals)
- **Package Manager:** pnpm (v8+, workspaces)
- **Node:** >=18.0.0

## Common Commands

All UI commands run from the `ui/` directory:

```bash
cd ui
pnpm install              # Install dependencies
pnpm dev                  # Start dev server (localhost:3000)
pnpm build                # Production build
pnpm lint                 # Run ESLint
pnpm typecheck            # Run TypeScript type checking (tsc --noEmit)
pnpm test                 # Run all Vitest tests
pnpm test:watch           # Run tests in watch mode
pnpm db:generate          # Generate Prisma Client
pnpm db:migrate           # Run Prisma migrations
pnpm seed                 # Seed database from ui/seed/v1/ JSON files
```

From the monorepo root:

```bash
pnpm dev                  # Proxies to ui dev server
```

## CI Pipeline

GitHub Actions (`.github/workflows/ci.yml`) runs on push/PR to `main`:

1. `pnpm install --frozen-lockfile` (in `ui/`)
2. `pnpm db:generate`
3. `pnpm lint`
4. `pnpm typecheck`
5. `pnpm test`
6. `pnpm build`

All steps must pass. CI environment variables are set in the workflow file.

## Test Suite

5 test files in `ui/__tests__/`:

| File | Purpose |
|------|---------|
| `schema-validation.test.ts` | Validates seed data against all Zod schemas |
| `language-guardrails.test.ts` | Scans component files and seed data for disallowed clinical terms |
| `guardrail-violation.test.ts` | Pure unit tests for guardrail detection functions |
| `citation-coverage.test.ts` | Verifies citation coverage in loadings, rg pairs, loci |
| `build.test.ts` | Smoke test that Next.js builds successfully |

## Critical: Language Guardrails

The application enforces strict language guardrails to prevent clinical decision support terminology. These are defined in `ui/lib/guards.ts`.

**Disallowed terms** (case-insensitive, substring match):
`cause`, `predict`, `treat`, `diagnose`, `prescribe`, `therapy`, `recommend`

These terms must **never** appear in:
- UI component text/copy
- Seed data JSON values
- Any string rendered to users

Key functions:
- `assertSafeCopy(text)` — checks a single string
- `assertSafeCopyDeep(obj)` — recursively checks all string values in an object
- `validateSafeLanguage(obj)` — convenience wrapper

Violations throw `UnsafeLanguageError` and **block CI**. Tests scan both source files and seed data.

## Data Architecture

### 9 Required Artifacts

All data flows through 9 validated JSON artifacts:

1. `build_manifest` — version, buildDate, pipelineVersion, gitCommit
2. `sources` — data source citations
3. `methods` — methodology descriptions
4. `disorders` — disorder definitions (id, name, ICD/DSM codes)
5. `factors` — factor definitions (varianceExplained, eigenvalue)
6. `loadings` — disorder-factor loadings (loading, se, pvalue)
7. `rg` — genetic correlations between disorders
8. `coords` — x/y/z coordinates for scatter visualization
9. `loci` — genomic loci (chromosome, position, rsid, gene)

### Validation

Zod schemas are defined in `ui/lib/schemas.ts`. Validation is enforced:
- At seed time (`ui/prisma/seed.ts`)
- On admin upload (`ui/app/api/admin/datasets/route.ts`)
- On data serving (before sending to client)

### Storage

`DatasetVersion` Prisma model stores all 9 artifacts as JSON strings. Only one version is `isActive: true` at a time. Versions are immutable.

## Authentication & Access Control

- **Method:** Passwordless email magic links (NextAuth.js v5)
- **Session:** JWT-based (not database sessions)
- **Middleware:** `ui/middleware.ts` protects routes

| Route Pattern | Access |
|---------------|--------|
| `/login`, `/api/auth/*` | Public |
| `/` (home) | Public |
| `/map/*`, `/evidence/*`, `/methods/*` | Authenticated |
| `/admin/*`, `/api/admin/*` | Authenticated + admin email allowlist |
| `/api/*` (except auth) | Authenticated (returns 401) |

Admin check uses `ADMIN_EMAILS` env var (comma-separated, case-insensitive), implemented in `ui/lib/admin.ts`.

## Key Conventions

### Code Style
- TypeScript with `strict: true`
- Path alias: `@/*` maps to `ui/*`
- ESLint config: `next/core-web-vitals`
- React components use `.tsx`, utilities use `.ts`
- Vitest globals enabled (no explicit imports needed for `describe`, `it`, `expect`)

### Data Safety
- Raw GWAS data is **never** committed (enforced by `.gitignore`)
- Only derived artifacts are served
- All data is validated with Zod before storage and before serving
- Language guardrails scan all user-facing text

### Environment Variables

Required:
- `DATABASE_URL` — `file:./dev.db` (SQLite) or Postgres connection string
- `NEXTAUTH_URL` — Base URL (e.g., `http://localhost:3000`)
- `NEXTAUTH_SECRET` — JWT signing secret

Optional:
- `RESEND_API_KEY` — Resend email API key (preferred)
- `EMAIL_SERVER` — SMTP URL (fallback)
- `EMAIL_FROM` — Sender address
- `ADMIN_EMAILS` — Comma-separated admin email allowlist
- `NEXT_PUBLIC_REPORT_EMAIL` — Issue report email
- `SKIP_ENV_VALIDATION` — Skip env validation (CI only)

### What NOT to Do
- Never use disallowed clinical terms in UI copy or data
- Never commit raw GWAS data files (`.gwas`, `.sumstats`, etc.)
- Never store or serve individual-level patient data
- Never make causal claims — this is a correlational research tool
- Never bypass Zod validation when saving or serving artifacts
