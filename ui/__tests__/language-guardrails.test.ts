import { describe, it, expect } from 'vitest'
import { assertSafeCopy, assertSafeCopyDeep, UnsafeLanguageError } from '../lib/guards'
import { readFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'
import { glob } from 'glob'

describe('Language Guardrails', () => {
  const disallowedTerms = [
    'cause',
    'predict',
    'treat',
    'diagnose',
    'prescribe',
    'therapy',
    'recommend',
  ]

  describe('assertSafeCopy', () => {
    it('should allow safe text', () => {
      expect(() => {
        assertSafeCopy('This is safe text about genetic associations')
      }).not.toThrow()
    })

    it('should reject text with disallowed terms', () => {
      for (const term of disallowedTerms) {
        expect(() => {
          assertSafeCopy(`This tool can ${term} outcomes`)
        }).toThrow(UnsafeLanguageError)
      }
    })

    it('should be case-insensitive', () => {
      expect(() => {
        assertSafeCopy('This tool can PREDICT outcomes')
      }).toThrow(UnsafeLanguageError)
    })
  })

  describe('assertSafeCopyDeep', () => {
    it('should allow safe objects', () => {
      const safeObj = {
        title: 'Safe title',
        description: 'Safe description',
        nested: {
          value: 'Safe nested value',
        },
      }
      expect(() => {
        assertSafeCopyDeep(safeObj)
      }).not.toThrow()
    })

    it('should reject objects with disallowed terms', () => {
      const unsafeObj = {
        title: 'Safe title',
        description: 'This tool can diagnose conditions',
      }
      expect(() => {
        assertSafeCopyDeep(unsafeObj)
      }).toThrow(UnsafeLanguageError)
    })

    it('should scan arrays', () => {
      const unsafeArray = [
        'Safe item',
        'This can predict outcomes',
      ]
      expect(() => {
        assertSafeCopyDeep(unsafeArray)
      }).toThrow(UnsafeLanguageError)
    })
  })

  describe('UI Copy Files', () => {
    function findComponentFiles(dir: string, fileList: string[] = []): string[] {
      const files = readdirSync(dir)
      
      for (const file of files) {
        const filePath = join(dir, file)
        const stat = statSync(filePath)
        
        if (stat.isDirectory()) {
          findComponentFiles(filePath, fileList)
        } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
          fileList.push(filePath)
        }
      }
      
      return fileList
    }

    it('should validate all component copy files', () => {
      const componentsDir = join(process.cwd(), 'components')
      
      try {
        if (!statSync(componentsDir).isDirectory()) {
          return // Skip if components directory doesn't exist
        }
      } catch {
        return // Skip if directory doesn't exist
      }

      const componentFiles = findComponentFiles(componentsDir)

      for (const file of componentFiles) {
        const content = readFileSync(file, 'utf-8')
        
        // Extract string literals (simple regex - may miss some edge cases)
        const stringMatches = content.match(/'([^']*)'|"([^"]*)"/g) || []
        
        for (const match of stringMatches) {
          const text = match.slice(1, -1) // Remove quotes
          
          // Skip empty strings, URLs, and code-like strings
          if (
            text.length === 0 ||
            text.startsWith('http') ||
            text.includes('${') ||
            text.includes('`') ||
            text.match(/^[a-z_]+$/i) || // Single identifiers
            text.length < 3 // Very short strings are likely code
          ) {
            continue
          }
          
          // Check for disallowed terms
          const lowerText = text.toLowerCase()
          for (const term of disallowedTerms) {
            if (lowerText.includes(term)) {
              throw new UnsafeLanguageError(
                term,
                text,
                `${file}: "${text}"`
              )
            }
          }
        }
      }
    })
  })

  describe('Seed Data Validation', () => {
    it('should validate seed data does not contain disallowed terms', () => {
      const seedDir = join(process.cwd(), 'seed', 'v1')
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
      ] as const

      for (const artifactName of artifactFiles) {
        const filePath = join(seedDir, `${artifactName}.json`)
        const fileContent = readFileSync(filePath, 'utf-8')
        const parsed = JSON.parse(fileContent)
        
        expect(() => {
          assertSafeCopyDeep(parsed, artifactName)
        }).not.toThrow()
      }
    })
  })
})

