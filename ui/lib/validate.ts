import { z } from 'zod'
import {
  ArtifactSchemas,
  BuildManifest,
  Sources,
  Methods,
  Disorders,
  Factors,
  Loadings,
  Rg,
  Coords,
  Loci,
  ArtifactName,
} from './schemas'

/**
 * Validated artifacts container
 * All artifacts must be present and validated
 */
export interface ValidatedArtifacts {
  build_manifest: BuildManifest
  sources: Sources
  methods: Methods
  disorders: Disorders
  factors: Factors
  loadings: Loadings
  rg: Rg
  coords: Coords
  loci: Loci
}

/**
 * Validation error with file context
 */
export class ArtifactValidationError extends Error {
  constructor(
    public readonly artifactName: string,
    public readonly originalError: z.ZodError,
  ) {
    const issues = originalError.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'root'
      return `  ${path}: ${issue.message}`
    })
    super(
      `Validation failed for ${artifactName}:\n${issues.join('\n')}\n\nFull error: ${originalError.message}`,
    )
    this.name = 'ArtifactValidationError'
  }
}

/**
 * Validates all V1 artifacts
 * @param obj - Object containing all artifacts keyed by filename (without .json extension)
 * @returns Validated artifacts with proper types
 * @throws ArtifactValidationError if any artifact fails validation
 */
export function validateArtifacts(
  obj: Record<string, unknown>,
): ValidatedArtifacts {
  const validated: Partial<ValidatedArtifacts> = {}
  const requiredArtifacts: ArtifactName[] = [
    'build_manifest',
    'sources',
    'methods',
    'disorders',
    'factors',
    'loadings',
    'rg',
    'coords',
    'loci',
  ]

  // Check for missing artifacts
  const missing = requiredArtifacts.filter((name) => !(name in obj))
  if (missing.length > 0) {
    throw new Error(
      `Missing required artifacts: ${missing.join(', ')}\n` +
        `Found artifacts: ${Object.keys(obj).join(', ')}`,
    )
  }

  // Validate each artifact
  for (const artifactName of requiredArtifacts) {
    const schema = ArtifactSchemas[artifactName]
    const data = obj[artifactName]

    try {
      validated[artifactName] = schema.parse(data) as never
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new ArtifactValidationError(artifactName, error)
      }
      throw error
    }
  }

  return validated as ValidatedArtifacts
}

/**
 * Validates a single artifact by name
 * @param artifactName - Name of the artifact (without .json extension)
 * @param data - Data to validate
 * @returns Validated artifact data
 * @throws ArtifactValidationError if validation fails
 */
export function validateArtifact<T extends ArtifactName>(
  artifactName: T,
  data: unknown,
): ValidatedArtifacts[T] {
  const schema = ArtifactSchemas[artifactName]

  try {
    return schema.parse(data) as ValidatedArtifacts[T]
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ArtifactValidationError(artifactName, error)
    }
    throw error
  }
}

