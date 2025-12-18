# V1 Artifacts Validation

This directory contains Zod schemas, validators, and language guardrails for V1 artifacts.

## Files

- `schemas.ts` - Zod schemas for all V1 artifacts
- `validate.ts` - Validation functions with clear error messages
- `guards.ts` - Language guardrails to prevent clinical decision support terminology

## Usage

### Validating Artifacts

```typescript
import { validateArtifacts } from './lib/validate'

const artifacts = {
  build_manifest: { /* ... */ },
  sources: { /* ... */ },
  // ... all required artifacts
}

try {
  const validated = validateArtifacts(artifacts)
  // Use validated artifacts with full type safety
} catch (error) {
  if (error instanceof ArtifactValidationError) {
    console.error(`Validation failed for ${error.artifactName}`)
    console.error(error.message) // Clear, readable error message
  }
}
```

### Language Guardrails

```typescript
import { assertSafeCopy, assertSafeCopyDeep } from './lib/guards'

// Check a single string
try {
  assertSafeCopy('This tool can predict outcomes') // Throws UnsafeLanguageError
} catch (error) {
  // Error contains: term, context, and path
}

// Check an entire object
const uiCopy = {
  title: 'Safe title',
  description: 'This can diagnose conditions', // Will throw error
}
assertSafeCopyDeep(uiCopy)
```

## Required Artifacts

All of these artifacts must be present and valid:

1. `build_manifest.json` - Build metadata
2. `sources.json` - Data sources
3. `methods.json` - Methodology
4. `disorders.json` - Disorder definitions
5. `factors.json` - Factor definitions
6. `loadings.json` - Factor loadings
7. `rg.json` - Genetic correlations
8. `coords.json` - Coordinates for visualization
9. `loci.json` - Genomic loci

## Disallowed Terms

The following terms are disallowed in UI copy:
- cause
- predict
- treat
- diagnose
- prescribe
- therapy
- recommend

