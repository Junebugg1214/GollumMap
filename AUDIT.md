# V1 Repository Audit

**Date:** 2024-12-17  
**Scope:** Complete inventory of V1 implementation  
**Type:** Read-only inspection

---

## 1. Repository Overview

### Top-Level Structure

- **`ui/`** - Next.js web application (App Router, TypeScript, Tailwind CSS)
  - Contains all frontend code, API routes, database schema, and tests
  - Responsible for: authentication, data serving, UI rendering, validation
  - Does NOT: run the pipeline, store raw GWAS data, allow data upload/download by clinicians

- **`pipeline/`** - Snakemake workflow scaffold
  - Contains: `Snakefile` (placeholder), `config.yaml` (placeholder), `README.md`
  - Responsible for: generating derived artifacts (when implemented)
  - Does NOT: run automatically, depend on V1 app, store raw data

- **`dist/v1/`** - Directory for derived artifacts
  - Contains: `.gitkeep` file (directory tracked, data files ignored)
  - Purpose: intended location for generated artifacts
  - Does NOT: contain raw GWAS data (blocked by `.gitignore`)

- **`.github/workflows/`** - CI/CD configuration
  - Contains: `ci.yml` (GitHub Actions workflow)
  - Responsible for: automated testing and build verification

### Monorepo Configuration

- **`pnpm-workspace.yaml`** - Defines workspace packages (`ui`)
- **`package.json`** (root) - Monorepo root configuration
- **`.gitignore`** - Excludes:
  - `data/`, `**/data/`, `pipeline/out/`, `**/pipeline/out/`
  - Raw GWAS file types: `*.gwas`, `*.sumstats`, `*.summary_stats`
  - Binary data files in `dist/v1/`: `*.tsv`, `*.csv`, `*.vcf`, `*.bcf`, `*.bam`, `*.sam`
  - Standard ignores: `node_modules/`, `.next/`, `.env*`, IDE files, Python/Snakemake artifacts

---

## 2. Authentication & Access Control

### Authentication Mechanism

**File:** `ui/lib/auth.ts`

- **Provider:** NextAuth.js v5 (beta.30) with Email provider
- **Method:** Passwordless email magic links
- **Session Strategy:** JWT (not database sessions)
- **Adapter:** Prisma adapter for user storage
- **Email Server:** Supports Resend (via `RESEND_API_KEY`) or SMTP (via `EMAIL_SERVER`)

**Session Handling:**
- JWT callbacks store user ID in token (`token.sub`)
- Session callbacks attach user ID to session object
- Session persists across requests via JWT

**Magic Link Flow:**
1. User submits email on `/login` page (`ui/app/login/page.tsx`)
2. Custom rate limiting applied (`ui/app/api/auth/signin/route.ts`)
3. NextAuth sends magic link email
4. User clicks link, session created
5. Redirected to `/map` or `callbackUrl`

### Access Control

**Middleware:** `ui/middleware.ts`

**Protected Routes:**
- `/map/*` - Requires authentication, redirects to `/login` if not authenticated
- `/evidence/*` - Requires authentication, redirects to `/login` if not authenticated
- `/methods/*` - Requires authentication, redirects to `/login` if not authenticated
- `/admin/*` - Requires authentication (admin check in API routes)
- `/api/*` - Requires authentication, returns 401 if not authenticated (except `/api/auth/*`)

**Public Routes:**
- `/login` - Public, redirects to `/map` if already authenticated
- `/api/auth/*` - Public (NextAuth routes)
- `/` (home page) - Public (simple links page)

**Admin-Only Routes:**
- `/admin/datasets` - Admin UI page
- `/api/admin/datasets` - Admin API endpoints

**Admin Check Implementation:**
- **File:** `ui/lib/admin.ts`
- **Method:** Email allowlist via `ADMIN_EMAILS` environment variable (comma-separated)
- **Function:** `isAdmin()` checks session email against allowlist (case-insensitive)
- **Enforcement:** All admin API routes call `isAdmin()` and return 403 if false

**Unauthorized Access Prevention:**
1. Middleware intercepts all protected routes before rendering
2. API routes check `auth()` session before processing
3. Admin routes additionally check `isAdmin()`
4. Unauthenticated page requests → redirect to `/login` with `callbackUrl`
5. Unauthenticated API requests → 401 JSON response

---

## 3. Data Flow & Validation

### Data Origin

**Seed Data:** `ui/seed/v1/` contains 9 JSON files:
- `build_manifest.json`
- `sources.json`
- `methods.json`
- `disorders.json`
- `factors.json`
- `loadings.json`
- `rg.json`
- `coords.json`
- `loci.json`

**Pipeline Output:** Intended to generate artifacts in `dist/v1/` (not yet implemented)

### Storage

**Database Schema:** `ui/prisma/schema.prisma`

**Model:** `DatasetVersion`
- Fields: `id` (cuid), `label` (string), `createdAt` (DateTime), `isActive` (boolean)
- Artifact fields: All 9 artifacts stored as `String` (JSON serialized) for SQLite compatibility
- Index: `isActive` indexed for fast lookup
- Constraint: Only one version should be `isActive: true` at a time

**Database Provider:**
- Development: SQLite (`file:./dev.db`)
- Production-ready: Postgres (change `DATABASE_URL` and schema `Json` type)

### Validation Pipeline

**Schema Definitions:** `ui/lib/schemas.ts`

**9 Zod Schemas:**
1. `BuildManifestSchema` - version, buildDate, pipelineVersion, gitCommit, artifacts
2. `SourcesSchema` - array of sources with id, name, citation, url, date
3. `MethodsSchema` - array of methods with id, name, description, parameters, references
4. `DisordersSchema` - array of disorders with id, name, abbreviation, icdCodes, dsmCodes
5. `FactorsSchema` - array of factors with id, name, description, varianceExplained, eigenvalue
6. `LoadingsSchema` - array of loadings with disorderId, factorId, loading, se, pvalue
7. `RgSchema` - array of correlations with disorderId1, disorderId2, rg, se, pvalue, ciLower, ciUpper
8. `CoordsSchema` - array of coordinates with id, x, y, z, label
9. `LociSchema` - array of loci with id, chromosome, position, rsid, gene, pvalue, beta, se, disorderIds

**Validation Functions:** `ui/lib/validate.ts`

- `validateArtifacts(obj)` - Validates all 9 artifacts, throws `ArtifactValidationError` if any fail
- `validateArtifact(name, data)` - Validates single artifact by name
- `ArtifactValidationError` - Custom error with artifact name and Zod error details

**Validation Enforcement Points:**

1. **Seed Script:** `ui/prisma/seed.ts`
   - Loads JSON files from `seed/v1/`
   - Validates all artifacts before saving
   - Throws error if validation fails

2. **Admin Upload:** `ui/app/api/admin/datasets/route.ts`
   - Unzips uploaded ZIP file
   - Validates all artifacts before saving
   - Returns 400 with validation error details if fails

3. **Data API:** `ui/app/api/data/route.ts`
   - Loads active dataset from database
   - Parses JSON strings
   - Validates all artifacts before serving
   - Returns 500 with error details if validation fails

**Failure Handling:**
- Seed script: Exits with error message, does not save invalid data
- Admin upload: Returns 400 JSON response with artifact name and validation details
- Data API: Returns 500 JSON response with validation error message
- All validation errors include Zod issue paths and messages

---

## 4. Scientific Guardrails

### Language Guardrails

**File:** `ui/lib/guards.ts`

**Disallowed Terms:**
- `cause`, `predict`, `treat`, `diagnose`, `prescribe`, `therapy`, `recommend`

**Functions:**
- `assertSafeCopy(text, path?)` - Scans single string for disallowed terms (case-insensitive)
- `assertSafeCopyDeep(obj, path?)` - Recursively scans object/array/string values
- `validateSafeLanguage(obj)` - Convenience wrapper for `assertSafeCopyDeep`

**Error Type:** `UnsafeLanguageError` - Includes term, context (20 chars before/after), and path

**Enforcement Points:**

1. **UI Components:** All component files validate copy at module load
   - `DisclaimerBanner.tsx` - Validates disclaimer text
   - `Footer.tsx` - Validates footer copy
   - Admin pages validate copy objects

2. **Page Components:** Pages validate copy and dataset data
   - `app/map/page.tsx` - Validates page title and dataset
   - `app/evidence/page.tsx` - Validates page title and dataset
   - `app/methods/page.tsx` - Validates all copy constants and dataset

3. **Dataset Loading:** All pages call `assertSafeCopyDeep(dataset)` after fetching

**Test Coverage:** `ui/__tests__/language-guardrails.test.ts`
- Unit tests for `assertSafeCopy` and `assertSafeCopyDeep`
- Scans component files for string literals containing disallowed terms
- Validates seed data does not contain disallowed terms
- **CI Status:** Blocks CI if violations found

**Pure Unit Test:** `ui/__tests__/guardrail-violation.test.ts`
- Tests guardrail functions with hardcoded strings
- Does not scan repository files (CI-stable)
- **CI Status:** Always passes unless guardrail functions broken

### Schema Validation Guardrails

**Enforcement:** Zod schemas prevent schema drift

**Test Coverage:** `ui/__tests__/schema-validation.test.ts`
- Validates seeded dataset artifacts pass all schemas
- Tests rejection of invalid structures
- Tests rejection of wrong types
- **CI Status:** Blocks CI if seed data invalid

### Citation Coverage Guardrails

**Test Coverage:** `ui/__tests__/citation-coverage.test.ts`
- Verifies every loadings entry has non-empty citations
- Verifies every rg_pairs entry has non-empty citations
- Verifies every factor_loci entry has non-empty citations
- Verifies every pleiotropic_loci entry has non-empty citations
- **CI Status:** Blocks CI if citations missing (currently failing for seed data - expected)

**What Causes CI to Fail:**
1. Language guardrail violations in component files or seed data
2. Schema validation failures in seed data
3. Missing citations in loadings, rg pairs, or loci records
4. TypeScript compilation errors
5. ESLint errors
6. Next.js build failures

---

## 5. Test Suite Inventory

### Test Files

1. **`ui/__tests__/schema-validation.test.ts`**
   - **Purpose:** Ensures seeded dataset validates against all Zod schemas
   - **What it catches:** Invalid artifact structures, wrong types, missing required fields
   - **CI Status:** Blocks CI

2. **`ui/__tests__/language-guardrails.test.ts`**
   - **Purpose:** Scans component files and seed data for disallowed clinical terms
   - **What it catches:** Disallowed terms (`cause`, `predict`, `treat`, etc.) in UI copy or seed data
   - **CI Status:** Blocks CI

3. **`ui/__tests__/guardrail-violation.test.ts`**
   - **Purpose:** Pure unit tests for guardrail functions (CI-stable)
   - **What it catches:** Broken guardrail detection logic
   - **CI Status:** Blocks CI (but designed to always pass unless functions broken)

4. **`ui/__tests__/citation-coverage.test.ts`**
   - **Purpose:** Verifies citation coverage in loadings, rg pairs, and loci
   - **What it catches:** Missing or empty citations in data records
   - **CI Status:** Blocks CI (currently failing for seed data - expected)

5. **`ui/__tests__/build.test.ts`**
   - **Purpose:** Smoke test that Next.js app builds successfully
   - **What it catches:** TypeScript errors, build configuration issues, missing dependencies
   - **CI Status:** Blocks CI

**Test Runner:** Vitest (`vitest.config.ts`)
**Test Command:** `pnpm test` (runs all tests)

**Intentional Demo/Gated Tests:** None (all tests run in CI)

---

## 6. CI/CD Pipeline

### GitHub Actions Workflow

**File:** `.github/workflows/ci.yml`

**Triggers:**
- Push to `main` branch
- Pull requests to `main` branch

**Steps:**

1. **Checkout code**
2. **Setup Node.js 20** (with pnpm cache)
3. **Install pnpm** (version 8)
4. **Install dependencies** (`pnpm install --frozen-lockfile` in `ui/`)
5. **Generate Prisma Client** (`pnpm db:generate` with test database)
6. **Run linter** (`pnpm lint`)
7. **Run typecheck** (`pnpm typecheck`)
8. **Run tests** (`pnpm test` with test environment variables)
9. **Build Next.js app** (`pnpm build` with test environment variables)

**Environment Variables (CI):**
- `DATABASE_URL`: `file:./test.db`
- `NEXTAUTH_URL`: `http://localhost:3000`
- `NEXTAUTH_SECRET`: `test-secret-for-ci`
- `SKIP_ENV_VALIDATION`: `true`
- `EMAIL_SERVER`: `smtp://test:test@localhost:587`
- `EMAIL_FROM`: `test@example.com`
- `NEXT_TELEMETRY_DISABLED`: `1`

**What Must Pass Before Merge:**
- Linter (ESLint)
- TypeScript type checking
- All tests (schema validation, language guardrails, citation coverage, build)
- Next.js build

**What Breaks the Build:**
- ESLint errors
- TypeScript errors
- Test failures (any of the 5 test files)
- Build errors (missing dependencies, configuration issues)

---

## 7. UI Surface Map

### Routes/Pages

#### `/` (Home Page)
- **File:** `ui/app/page.tsx`
- **What it shows:** Simple links to `/login`, `/map`, `/evidence`, `/methods`
- **Data consumed:** None
- **Access:** Public
- **Avoids:** No data access, no authentication

#### `/login` (Login Page)
- **File:** `ui/app/login/page.tsx`
- **What it shows:** Email input form, magic link request flow, rate limit messages
- **Data consumed:** None (only sends email)
- **Access:** Public (redirects if authenticated)
- **Avoids:** No password storage, no OAuth providers

#### `/map` (Genomic Map Visualization)
- **File:** `ui/app/map/page.tsx`
- **What it shows:**
  - Scatter plot of disorders from `coords`
  - Controls: embedding method (PCA/MDS), similarity threshold, factor vectors toggle, pleiotropy toggle, search
  - Disorder panel with Overview/Evidence/Loci tabs (on click)
  - Hover tooltips with disorder name, top factor loading, top 3 neighbors
- **Data consumed:** Full dataset from `/api/data`
- **Access:** Authenticated only
- **Avoids:** No raw data access, no individual-level predictions, no clinical interpretations

#### `/evidence` (Evidence Browser)
- **File:** `ui/app/evidence/page.tsx`
- **What it shows:**
  - Genetic correlation matrix (rg pairs)
  - Factor loadings table (disorder × factor)
  - Build info panel (model fit, build metadata)
  - Citation popovers on all numeric values
  - "Jump to disorder" links to `/map?select=<id>`
- **Data consumed:** Full dataset from `/api/data`
- **Access:** Authenticated only
- **Avoids:** No interpretations, just evidence presentation

#### `/methods` (Methodology Documentation)
- **File:** `ui/app/methods/page.tsx`
- **What it shows:**
  - Plain-language explanation of what map is/isn't
  - Method steps from `methods.json`
  - Limitations section (ancestry, diagnostic heterogeneity, non-causality)
  - Data posture section (hosted artifacts only, no raw GWAS)
  - Build manifest rendering (build_id, timestamps, file hashes)
- **Data consumed:** Full dataset from `/api/data`
- **Access:** Authenticated only
- **Avoids:** No clinical claims, conservative tone

#### `/admin/datasets` (Admin Dataset Management)
- **File:** `ui/app/admin/datasets/page.tsx`
- **What it shows:**
  - ZIP upload form (9 JSON artifacts)
  - Dataset version history list
  - Active version indicator
  - "Set active" button for versions
- **Data consumed:** Dataset versions from `/api/admin/datasets`
- **Access:** Admin only (email allowlist)
- **Avoids:** No raw data upload, no public access

### Shared Components

**Layout:** `ui/app/layout.tsx`
- Wraps all pages with `Providers` (NextAuth SessionProvider)
- Includes `Header`, `DisclaimerBanner`, `Footer`
- Sets page metadata

**Header:** `ui/components/Header.tsx`
- Navigation links (Map, Evidence, Methods)
- User email display
- "Sign out" button

**Disclaimer Banner:** `ui/components/DisclaimerBanner.tsx`
- Persistent banner: "Research and education use only"
- Body: "This map shows population-level shared genetic liability from published GWAS analyses. It is not diagnostic, not prescriptive, and not intended for patient care."
- Validated with `assertSafeCopy`

**Footer:** `ui/components/Footer.tsx`
- "Research/Education Tool - Not for Diagnosis/Treatment"
- "Report issue" mailto link (uses `NEXT_PUBLIC_REPORT_EMAIL`)

**Map Components:**
- `DisorderScatterPlot.tsx` - Scatter plot visualization
- `MapControls.tsx` - Embedding method, threshold, toggles, search
- `DisorderPanel.tsx` - Right-side panel with Overview/Evidence/Loci tabs
- `CitationPopover.tsx` - Citation display on hover/click

**Evidence Components:**
- `CorrelationMatrix.tsx` - Genetic correlation table
- `FactorLoadingsTable.tsx` - Disorder × factor loadings table
- `BuildInfoPanel.tsx` - Build metadata display

**Methods Components:**
- `MethodSteps.tsx` - Renders method steps from `methods.json`
- `BuildManifest.tsx` - Renders build manifest details

---

## 8. Configuration & Environment Variables

### Environment Variables

**Authentication:**
- `NEXTAUTH_URL` - Base URL for NextAuth (required)
- `NEXTAUTH_SECRET` - Secret for JWT signing (required)
- `RESEND_API_KEY` - Resend API key (optional, preferred over SMTP)
- `EMAIL_SERVER` - SMTP server URL (optional, fallback if no Resend)
- `EMAIL_FROM` - Email sender address (optional, defaults to `noreply@example.com`)

**Database:**
- `DATABASE_URL` - Database connection string (required)
  - SQLite: `file:./dev.db`
  - Postgres: `postgresql://user:password@host:port/dbname`

**Admin:**
- `ADMIN_EMAILS` - Comma-separated list of admin email addresses (required for admin access)

**Logging:**
- `IP_HASH_SALT` - Salt for IP hashing (optional, defaults to `default-salt-change-in-production`)

**Public (Client-Side):**
- `NEXT_PUBLIC_REPORT_EMAIL` - Email address for issue reports (optional, defaults to `support@example.com`)

**Development:**
- `SKIP_ENV_VALIDATION` - Skip Next.js env validation (optional, for CI)
- `NEXT_TELEMETRY_DISABLED` - Disable Next.js telemetry (optional, set to `1`)

**Required vs Optional:**
- **Required:** `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `DATABASE_URL`
- **Optional:** All others (with defaults or fallbacks)

---

## 9. Versioning & Reproducibility

### Dataset Versioning

**Storage:** `DatasetVersion` model in Prisma schema

**Version Fields:**
- `id` - Unique identifier (cuid)
- `label` - Human-readable label (e.g., "v1.0.0" or auto-generated from build manifest)
- `createdAt` - Timestamp of creation
- `isActive` - Boolean flag (only one active at a time)

**Version Management:**
- Admin upload creates new version with auto-generated label
- Setting version as active deactivates all others
- All 9 artifacts stored as JSON strings per version
- Versions are immutable (no updates, only new versions)

**Build Manifest Enforcement:**

**Schema:** `BuildManifestSchema` in `ui/lib/schemas.ts`
- `version` - Version string
- `buildDate` - ISO datetime string
- `pipelineVersion` - Pipeline version string
- `gitCommit` - Optional git commit hash
- `artifacts` - Array of artifact filenames

**Rendering:** `ui/components/BuildManifest.tsx`
- Displays build_id (version), timestamps, file hashes
- Shows all artifacts included in build
- Citations on all metadata

**Reproducibility Support:**
- Build manifest stored with each dataset version
- Git commit hash captured (if available)
- Pipeline version tracked
- Build date timestamped
- All artifacts versioned together (atomic version)

**Files:**
- `ui/prisma/schema.prisma` - DatasetVersion model
- `ui/lib/schemas.ts` - BuildManifestSchema
- `ui/components/BuildManifest.tsx` - Build manifest display
- `ui/app/api/admin/datasets/route.ts` - Version creation logic

---

## 10. Explicitly Out of Scope for V1

### Intentionally Deferred

1. **Pipeline Implementation**
   - `pipeline/Snakefile` is placeholder only
   - No actual GWAS processing logic
   - Pipeline output location (`dist/v1/`) exists but empty

2. **Raw Data Distribution**
   - No raw GWAS data served or stored
   - `.gitignore` explicitly blocks all raw data file types
   - Application only serves derived artifacts

3. **User Data Upload/Download**
   - Clinicians cannot upload data (explicitly stated in requirements)
   - Clinicians cannot download data (explicitly stated in requirements)
   - Only admin can upload dataset versions (ZIP of JSON artifacts)

4. **OAuth Providers**
   - Only email magic links supported
   - No Google, GitHub, etc. providers

5. **Database Sessions**
   - Uses JWT sessions, not database sessions
   - No session storage in database

6. **Production Email Provider**
   - Resend/SMTP configured but not enforced
   - Default fallback to `noreply@example.com`

### Explicitly Blocked by Guardrails

1. **Clinical Decision Support Language**
   - Terms blocked: `cause`, `predict`, `treat`, `diagnose`, `prescribe`, `therapy`, `recommend`
   - Enforced at: component load, dataset load, CI tests

2. **Individual-Level Predictions**
   - UI explicitly states "population-level" only
   - No individual risk calculations
   - No patient-level data

3. **Causal Claims**
   - Methods page explicitly states "non-causality"
   - UI avoids causal language

4. **Diagnostic/Treatment Guidance**
   - Disclaimer banner explicitly states "not diagnostic, not prescriptive"
   - Footer states "Not for Diagnosis/Treatment"
   - README states "research/education tool, not diagnosis/treatment"

5. **Raw Data Access**
   - No raw GWAS data in repository (`.gitignore`)
   - No raw data in database (only derived artifacts)
   - No raw data API endpoints

6. **Schema Drift**
   - Zod schemas enforce strict structure
   - Validation fails CI if schemas don't match
   - Admin upload validates before saving

7. **Missing Citations**
   - Citation coverage test enforces citations on loadings, rg pairs, loci
   - Currently failing for seed data (expected - seed is example)

### Not Implemented

1. **Rate Limiting Persistence**
   - In-memory rate limiting (resets on server restart)
   - No Redis or persistent storage

2. **IP Storage**
   - IPs are hashed for logging, never stored raw
   - No IP-based blocking or tracking

3. **User Management**
   - No user roles beyond admin allowlist
   - No user profile pages
   - No user deletion/management UI

4. **Dataset Version Deletion**
   - No delete endpoint for dataset versions
   - Versions are immutable

5. **Citation Validation**
   - Citations checked for non-empty, not validated against sources
   - No verification that citation IDs reference valid sources

6. **Build Artifact Validation**
   - Build manifest artifacts array not validated against actual files
   - No checksum verification of artifacts

---

## Summary

**V1 is a hosted, read-only application that:**
- Serves pre-generated derived artifacts from GWAS data
- Requires email-only authentication
- Enforces strict language guardrails against clinical claims
- Validates all data with Zod schemas
- Provides admin interface for dataset version management
- Includes comprehensive test coverage for guardrails and validation
- Blocks raw data distribution and user data upload/download

**V1 explicitly does NOT:**
- Provide clinical decision support
- Allow individual-level predictions
- Store or serve raw GWAS data
- Allow clinicians to upload/download data
- Make causal claims
- Use clinical terminology

