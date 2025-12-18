import { describe, it, expect } from 'vitest'
import { assertSafeCopy, assertSafeCopyDeep, UnsafeLanguageError } from '../lib/guards'

/**
 * Unit tests for guardrail functions
 * These tests verify that the guardrail functions correctly detect and reject
 * disallowed clinical terminology. This proves the guardrails work without
 * scanning repository files, making CI stable and predictable.
 */
describe('Guardrail Function Unit Tests', () => {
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
    it('should reject each disallowed term', () => {
      for (const term of disallowedTerms) {
        expect(() => {
          assertSafeCopy(`This tool can ${term} outcomes`)
        }).toThrow(UnsafeLanguageError)
      }
    })

    it('should reject case-insensitive matches', () => {
      expect(() => {
        assertSafeCopy('This tool can PREDICT outcomes')
      }).toThrow(UnsafeLanguageError)

      expect(() => {
        assertSafeCopy('This tool can Predict outcomes')
      }).toThrow(UnsafeLanguageError)
    })

    it('should allow safe text', () => {
      expect(() => {
        assertSafeCopy('This tool shows genetic associations')
      }).not.toThrow()

      expect(() => {
        assertSafeCopy('Population-level shared genetic liability')
      }).not.toThrow()
    })

    it('should provide context in error messages', () => {
      try {
        assertSafeCopy('This can predict outcomes', 'test/path')
        expect.fail('Should have thrown UnsafeLanguageError')
      } catch (error) {
        expect(error).toBeInstanceOf(UnsafeLanguageError)
        if (error instanceof UnsafeLanguageError) {
          expect(error.term).toBe('predict')
          expect(error.context).toContain('predict')
          expect(error.path).toBe('test/path')
        }
      }
    })
  })

  describe('assertSafeCopyDeep', () => {
    it('should reject objects containing disallowed terms', () => {
      const unsafeObj = {
        title: 'Safe title',
        description: 'This tool can diagnose conditions',
      }

      expect(() => {
        assertSafeCopyDeep(unsafeObj)
      }).toThrow(UnsafeLanguageError)
    })

    it('should scan nested objects', () => {
      const unsafeNested = {
        level1: {
          level2: {
            text: 'This can prescribe medication',
          },
        },
      }

      expect(() => {
        assertSafeCopyDeep(unsafeNested)
      }).toThrow(UnsafeLanguageError)
    })

    it('should scan arrays', () => {
      const unsafeArray = [
        'Safe item',
        'This can recommend therapy',
      ]

      expect(() => {
        assertSafeCopyDeep(unsafeArray)
      }).toThrow(UnsafeLanguageError)
    })

    it('should allow safe nested structures', () => {
      const safeObj = {
        title: 'Safe title',
        description: 'Safe description',
        nested: {
          value: 'Safe nested value',
          items: ['Safe item 1', 'Safe item 2'],
        },
      }

      expect(() => {
        assertSafeCopyDeep(safeObj)
      }).not.toThrow()
    })

    it('should provide path context in errors', () => {
      const unsafeObj = {
        title: 'Safe',
        description: 'This can treat conditions',
      }

      try {
        assertSafeCopyDeep(unsafeObj, 'root')
        expect.fail('Should have thrown UnsafeLanguageError')
      } catch (error) {
        expect(error).toBeInstanceOf(UnsafeLanguageError)
        if (error instanceof UnsafeLanguageError) {
          expect(error.path).toContain('root')
        }
      }
    })
  })
})
