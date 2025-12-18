# Pipeline

Snakemake workflow for generating derived artifacts from GWAS data.

## Usage

```bash
# Run the pipeline (requires Snakemake)
snakemake --cores 1

# Dry run
snakemake --cores 1 --dry-run
```

## Output

Generated artifacts are placed in `dist/v1/` and served by the V1 hosted application.

**Important:** The V1 hosted app does NOT depend on users running this pipeline. The pipeline is run separately to generate artifacts.

