#!/usr/bin/env node
/**
 * Validate generated artifacts against Zod schemas
 */

const { validateArtifacts } = require('../ui/lib/validate');
const fs = require('fs');
const path = require('path');

const SEED_DIR = path.join(__dirname, '..', 'ui', 'seed', 'v1');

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
    ];

    const artifacts = {};

    // Load all JSON files
    for (const name of artifactFiles) {
        const filePath = path.join(SEED_DIR, `${name}.json`);
        try {
            const content = fs.readFileSync(filePath, 'utf-8');
            artifacts[name] = JSON.parse(content);
            console.log(`✓ Loaded ${name}.json`);
        } catch (error) {
            console.error(`✗ Failed to load ${name}.json:`, error.message);
            process.exit(1);
        }
    }

    // Validate using Zod schemas
    try {
        console.log('\n🔬 Running Zod validation...');
        validateArtifacts(artifacts);
        console.log('\n✅ All artifacts passed validation!\n');

        console.log('📊 Summary:');
        console.log(`   - ${artifacts.disorders.disorders.length} disorders`);
        console.log(`   - ${artifacts.rg.correlations.length} genetic correlations`);
        console.log(`   - ${artifacts.factors.factors.length} factors`);
        console.log(`   - ${artifacts.loadings.loadings.length} factor loadings`);
        console.log(`   - ${artifacts.loci.loci.length} genomic loci`);
        console.log(`   - ${artifacts.sources.sources.length} sources`);
        console.log(`   - ${artifacts.methods.methods.length} methods`);

    } catch (error) {
        console.error('\n✗ Validation failed:');
        console.error(error.message);
        process.exit(1);
    }
}

validateAll().catch(error => {
    console.error('Error:', error);
    process.exit(1);
});
