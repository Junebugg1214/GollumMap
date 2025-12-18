# Database Setup

This directory contains the Prisma schema and migrations for storing V1 artifacts.

## Schema

The `DatasetVersion` model stores derived artifacts (not raw GWAS data) as JSON strings. Each version represents a complete set of validated artifacts.

### Fields

- `id` - Unique identifier (CUID)
- `label` - Human-readable version label (e.g., "v1.0.0")
- `createdAt` - Timestamp
- `isActive` - Boolean flag (only one version should be active at a time)
- `buildManifest` - JSON string (build_manifest.json)
- `sources` - JSON string (sources.json)
- `methods` - JSON string (methods.json)
- `disorders` - JSON string (disorders.json)
- `factors` - JSON string (factors.json)
- `loadings` - JSON string (loadings.json)
- `rg` - JSON string (rg.json)
- `coords` - JSON string (coords.json)
- `loci` - JSON string (loci.json)

## Development (SQLite)

The default setup uses SQLite for development. The database file is `dev.db`.

## Production (Postgres)

To use Postgres in production:

1. Update `DATABASE_URL` in `.env`:
   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/dbname"
   ```

2. Update `schema.prisma` datasource provider:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```

3. Optionally change String fields to Json type for better Postgres support:
   ```prisma
   buildManifest Json  // Instead of String
   ```

4. Run migrations:
   ```bash
   pnpm db:migrate
   ```

## Commands

- `pnpm db:migrate` - Create and apply migrations
- `pnpm db:generate` - Generate Prisma Client
- `pnpm seed` - Load artifacts from `seed/v1/` into database

## Seed Script

The seed script (`seed.ts`):

1. Loads JSON files from `ui/seed/v1/`
2. Validates all artifacts using Zod schemas
3. Deactivates existing versions
4. Creates a new version with validated artifacts
5. Marks the new version as active

**Validation**: All artifacts are validated using Zod schemas before saving. Malformed JSON will be rejected with clear error messages.

## Artifact Files

Place JSON artifact files in `ui/seed/v1/`:

- `build_manifest.json`
- `sources.json`
- `methods.json`
- `disorders.json`
- `factors.json`
- `loadings.json`
- `rg.json`
- `coords.json`
- `loci.json`

All files must be valid JSON and conform to the Zod schemas defined in `ui/lib/schemas.ts`.

