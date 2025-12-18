import { z } from 'zod'

/**
 * Zod schemas for V1 artifacts
 * These schemas define the structure and validation rules for all derived artifacts
 * served by the application.
 */

// Build manifest - metadata about the build/version
export const BuildManifestSchema = z.object({
  version: z.string(),
  buildDate: z.string().datetime(),
  pipelineVersion: z.string(),
  gitCommit: z.string().optional(),
  artifacts: z.array(z.string()),
})

export type BuildManifest = z.infer<typeof BuildManifestSchema>

// Source information
export const SourceSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  url: z.string().url().optional(),
  citation: z.string().optional(),
  date: z.string().datetime().optional(),
})

export const SourcesSchema = z.object({
  sources: z.array(SourceSchema),
})

export type Sources = z.infer<typeof SourcesSchema>

// Methods documentation
export const MethodSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  parameters: z.record(z.string(), z.unknown()).optional(),
  references: z.array(z.string()).optional(),
})

export const MethodsSchema = z.object({
  methods: z.array(MethodSchema),
})

export type Methods = z.infer<typeof MethodsSchema>

// Disorder definitions
export const DisorderSchema = z.object({
  id: z.string(),
  name: z.string(),
  abbreviation: z.string().optional(),
  description: z.string().optional(),
  icdCodes: z.array(z.string()).optional(),
  dsmCodes: z.array(z.string()).optional(),
})

export const DisordersSchema = z.object({
  disorders: z.array(DisorderSchema),
})

export type Disorders = z.infer<typeof DisordersSchema>

// Factor definitions
export const FactorSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  varianceExplained: z.number().min(0).max(1).optional(),
  eigenvalue: z.number().optional(),
})

export const FactorsSchema = z.object({
  factors: z.array(FactorSchema),
})

export type Factors = z.infer<typeof FactorsSchema>

// Factor loadings
export const LoadingSchema = z.object({
  disorderId: z.string(),
  factorId: z.string(),
  loading: z.number().min(-1).max(1),
  se: z.number().positive().optional(),
  pvalue: z.number().min(0).max(1).optional(),
})

export const LoadingsSchema = z.object({
  loadings: z.array(LoadingSchema),
})

export type Loadings = z.infer<typeof LoadingsSchema>

// Genetic correlations
export const GeneticCorrelationSchema = z.object({
  disorderId1: z.string(),
  disorderId2: z.string(),
  rg: z.number().min(-1).max(1),
  se: z.number().positive().optional(),
  pvalue: z.number().min(0).max(1).optional(),
  ciLower: z.number().min(-1).max(1).optional(),
  ciUpper: z.number().min(-1).max(1).optional(),
})

export const RgSchema = z.object({
  correlations: z.array(GeneticCorrelationSchema),
})

export type Rg = z.infer<typeof RgSchema>

// Coordinates (for visualization)
export const CoordSchema = z.object({
  id: z.string(),
  x: z.number(),
  y: z.number(),
  z: z.number().optional(),
  label: z.string().optional(),
})

export const CoordsSchema = z.object({
  coordinates: z.array(CoordSchema),
})

export type Coords = z.infer<typeof CoordsSchema>

// Genomic loci
export const LocusSchema = z.object({
  id: z.string(),
  chromosome: z.string(),
  position: z.number().int().positive(),
  start: z.number().int().positive().optional(),
  end: z.number().int().positive().optional(),
  rsid: z.string().optional(),
  gene: z.string().optional(),
  pvalue: z.number().min(0).max(1).optional(),
  beta: z.number().optional(),
  se: z.number().positive().optional(),
  disorderIds: z.array(z.string()).optional(),
})

export const LociSchema = z.object({
  loci: z.array(LocusSchema),
})

export type Loci = z.infer<typeof LociSchema>

// Union type for all artifact schemas
export const ArtifactSchemas = {
  build_manifest: BuildManifestSchema,
  sources: SourcesSchema,
  methods: MethodsSchema,
  disorders: DisordersSchema,
  factors: FactorsSchema,
  loadings: LoadingsSchema,
  rg: RgSchema,
  coords: CoordsSchema,
  loci: LociSchema,
} as const

export type ArtifactName = keyof typeof ArtifactSchemas

