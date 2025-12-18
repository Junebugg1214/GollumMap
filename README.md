# Psychiatric Genomic Map

**Research/Education Tool - Not for Diagnosis/Treatment**

This is a research and educational tool for exploring psychiatric genomic associations. This tool is not intended for, and must not be used for, clinical diagnosis or treatment decisions.

## Structure

- `ui/` - Next.js web application (App Router, TypeScript, Tailwind CSS)
- `pipeline/` - Snakemake workflow for generating derived artifacts
- `dist/v1/` - Generated derived artifacts (not raw GWAS data)

## V1 Architecture

- **Hosted application** - Free, email-only authentication
- **Read-only** - Clinicians never upload or download data
- **Derived artifacts only** - Application loads only pre-generated derived artifacts via protected API
- **No clinical decision support** - This tool does not provide clinical decision support

## Development

### UI Development

```bash
cd ui
pnpm install
pnpm dev
```

The application will be available at `http://localhost:3000` with routes:
- `/login` - Email authentication
- `/map` - Genomic map visualization
- `/evidence` - Evidence browser
- `/methods` - Methodology documentation

### Pipeline

The Snakemake pipeline generates derived artifacts from raw GWAS data. These artifacts are placed in `dist/v1/` and served by the application.

**Note:** V1 hosted app does NOT depend on users running the pipeline. The pipeline is run separately to generate artifacts.

## Data Policy

- Raw GWAS data is never committed to this repository
- Only derived artifacts in `dist/v1/` are served by the application
- All raw data paths are excluded via `.gitignore`

