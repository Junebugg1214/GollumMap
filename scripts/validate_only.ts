#!/usr/bin/env tsx
/**
 * Validate generated artifacts against Zod schemas (without Prisma)
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import { validateArtifacts, ArtifactValidationError } from '../ui/lib/validate';

const SEED_DIR = join(process.cwd(), 'ui', 'seed', 'v1');

async function validateAll() {
    console.log('🔍 Validating generated artifacts...\n');

    const artifactFiles = [
        'build_manifest',
        'sources',
        'methods',
        'disorders',
        'factors',
        'loadings',
        'rg',
        'coords',
        'loci',
    ] as const;

    const artifacts: Record<string, unknown> = {};

    // Load all JSON files
    for (const name of artifactFiles) {
        const filePath = join(SEED_DIR, `${name}.json`);
        try {
            const content = readFileSync(filePath, 'utf-8');
            artifacts[name] = JSON.parse(content);
            console.log(`✓ Loaded ${name}.json`);
        } catch (error) {
            console.error(`✗ Failed to load ${name}.json:`, (error as Error).message);
            process.exit(1);
        }
    }

    // Validate using Zod schemas
    try {
        console.log('\n🔬 Running Zod validation...');
        const validated = validateArtifacts(artifacts);
        console.log('\n✅ All artifacts passed validation!\n');

        console.log('📊 Summary:');
        console.log(`   - ${validated.disorders.disorders.length} disorders`);
        console.log(`   - ${validated.rg.correlations.length} genetic correlations`);
        console.log(`   - ${validated.factors.factors.length} factors`);
        console.log(`   - ${validated.loadings.loadings.length} factor loadings`);
        console.log(`   - ${validated.loci.loci.length} genomic loci`);
        console.log(`   - ${validated.sources.sources.length} sources`);
        console.log(`   - ${validated.methods.methods.length} methods`);
        console.log(`   - ${validated.coords.coordinates.length} coordinates`);

        console.log('\n✨ Data is ready to be loaded into the database!');

    } catch (error) {
        if (error instanceof ArtifactValidationError) {
            console.error('\n✗ Validation failed:');
            console.error(`Artifact: ${error.artifactName}`);
            console.error(error.message);
        } else {
            console.error('\n✗ Validation failed:');
            console.error((error as Error).message);
        }
        process.exit(1);
    }
}

validateAll().catch(error => {
    console.error('Error:', error);
    process.exit(1);
});
