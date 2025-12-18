import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import { LoadingsSchema, RgSchema, LociSchema } from '../lib/schemas'

describe('Citation Coverage', () => {
  it('should verify every loadings entry has non-empty citations', () => {
    const seedDir = join(process.cwd(), 'seed', 'v1')
    const loadingsFile = readFileSync(join(seedDir, 'loadings.json'), 'utf-8')
    const loadingsData = JSON.parse(loadingsFile)
    
    // Validate the data structure first
    const validated = LoadingsSchema.parse(loadingsData)
    const loadings = validated.loadings
    
    const missingCitations: string[] = []
    
    for (const loading of loadings) {
      // Check if citations field exists and is non-empty
      // Citations can be stored as: citations, sourceIds, or source_ids
      const citations = (loading as any).citations || (loading as any).sourceIds || (loading as any).source_ids
      
      if (!citations || (Array.isArray(citations) && citations.length === 0) || (typeof citations === 'string' && citations.trim() === '')) {
        missingCitations.push(`${loading.disorderId}-${loading.factorId}`)
      }
    }
    
    if (missingCitations.length > 0) {
      throw new Error(
        `Found ${missingCitations.length} loadings entries with missing or empty citations:\n` +
        missingCitations.map(id => `  - ${id}`).join('\n')
      )
    }
  })

  it('should verify every rg_pairs entry has non-empty citations', () => {
    const seedDir = join(process.cwd(), 'seed', 'v1')
    const rgFile = readFileSync(join(seedDir, 'rg.json'), 'utf-8')
    const rgData = JSON.parse(rgFile)
    
    // Validate the data structure first
    const validated = RgSchema.parse(rgData)
    const correlations = validated.correlations
    
    const missingCitations: string[] = []
    
    for (const correlation of correlations) {
      // Check if citations field exists and is non-empty
      const citations = (correlation as any).citations || (correlation as any).sourceIds || (correlation as any).source_ids
      
      if (!citations || (Array.isArray(citations) && citations.length === 0) || (typeof citations === 'string' && citations.trim() === '')) {
        missingCitations.push(`${correlation.disorderId1}-${correlation.disorderId2}`)
      }
    }
    
    if (missingCitations.length > 0) {
      throw new Error(
        `Found ${missingCitations.length} rg_pairs entries with missing or empty citations:\n` +
        missingCitations.map(id => `  - ${id}`).join('\n')
      )
    }
  })

  it('should verify every factor_loci entry has non-empty citations', () => {
    const seedDir = join(process.cwd(), 'seed', 'v1')
    const lociFile = readFileSync(join(seedDir, 'loci.json'), 'utf-8')
    const lociData = JSON.parse(lociFile)
    
    // Validate the data structure first
    const validated = LociSchema.parse(lociData)
    const loci = validated.loci
    
    const missingCitations: string[] = []
    
    for (const locus of loci) {
      // Check for factor_loci citations (loci associated with factors)
      // Factor loci are loci that have factor associations
      // Check if this locus is associated with factors via factorIds, factor_ids, or factorLoci
      const factorIds = (locus as any).factorIds || (locus as any).factor_ids || (locus as any).factorLoci || (locus as any).factor_loci
      const citations = (locus as any).citations || (locus as any).sourceIds || (locus as any).source_ids
      
      // If this locus is associated with factors, it needs citations
      if (factorIds && (Array.isArray(factorIds) ? factorIds.length > 0 : true)) {
        if (!citations || (Array.isArray(citations) && citations.length === 0) || (typeof citations === 'string' && citations.trim() === '')) {
          missingCitations.push(locus.id)
        }
      }
    }
    
    if (missingCitations.length > 0) {
      throw new Error(
        `Found ${missingCitations.length} factor_loci entries with missing or empty citations:\n` +
        missingCitations.map(id => `  - ${id}`).join('\n')
      )
    }
  })

  it('should verify every pleiotropic_loci entry has non-empty citations', () => {
    const seedDir = join(process.cwd(), 'seed', 'v1')
    const lociFile = readFileSync(join(seedDir, 'loci.json'), 'utf-8')
    const lociData = JSON.parse(lociFile)
    
    // Validate the data structure first
    const validated = LociSchema.parse(lociData)
    const loci = validated.loci
    
    const missingCitations: string[] = []
    
    for (const locus of loci) {
      // Check for pleiotropic_loci citations (loci associated with multiple disorders)
      const isPleiotropic = locus.disorderIds && locus.disorderIds.length > 1
      const citations = (locus as any).citations || (locus as any).sourceIds || (locus as any).source_ids
      
      if (isPleiotropic) {
        if (!citations || (Array.isArray(citations) && citations.length === 0) || (typeof citations === 'string' && citations.trim() === '')) {
          missingCitations.push(locus.id)
        }
      }
    }
    
    if (missingCitations.length > 0) {
      throw new Error(
        `Found ${missingCitations.length} pleiotropic_loci entries with missing or empty citations:\n` +
        missingCitations.map(id => `  - ${id}`).join('\n')
      )
    }
  })
})

