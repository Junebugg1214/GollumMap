/**
 * Language guardrails to prevent clinical decision support language
 * These functions scan UI copy, tooltips, and static strings to ensure
 * no clinical decision support terminology is used.
 */

const DISALLOWED_TERMS = [
  'cause',
  'predict',
  'treat',
  'diagnose',
  'prescribe',
  'therapy',
  'recommend',
] as const

type DisallowedTerm = (typeof DISALLOWED_TERMS)[number]

/**
 * Error thrown when disallowed clinical terminology is detected
 */
export class UnsafeLanguageError extends Error {
  constructor(
    public readonly term: string,
    public readonly context: string,
    public readonly path?: string,
  ) {
    const pathInfo = path ? ` at path: ${path}` : ''
    super(
      `Disallowed clinical term "${term}" detected in: "${context}"${pathInfo}`,
    )
    this.name = 'UnsafeLanguageError'
  }
}

/**
 * Checks if a string contains any disallowed terms (case-insensitive)
 * @param text - Text to check
 * @returns Array of found disallowed terms
 */
function findDisallowedTerms(text: string): DisallowedTerm[] {
  const lowerText = text.toLowerCase()
  return DISALLOWED_TERMS.filter((term) => lowerText.includes(term.toLowerCase()))
}

/**
 * Asserts that a string does not contain disallowed clinical terminology
 * @param text - Text to validate
 * @param path - Optional path/context for error reporting
 * @throws UnsafeLanguageError if disallowed terms are found
 */
export function assertSafeCopy(text: string, path?: string): void {
  if (typeof text !== 'string') {
    return
  }

  const foundTerms = findDisallowedTerms(text)
  if (foundTerms.length > 0) {
    // Find the first occurrence for better error context
    const firstTerm = foundTerms[0]
    const termIndex = text.toLowerCase().indexOf(firstTerm.toLowerCase())
    const start = Math.max(0, termIndex - 20)
    const end = Math.min(text.length, termIndex + firstTerm.length + 20)
    const context = text.slice(start, end)

    throw new UnsafeLanguageError(firstTerm, context, path)
  }
}

/**
 * Recursively scans an object for disallowed clinical terminology
 * @param obj - Object to scan (can be any serializable value)
 * @param path - Current path in the object (for error reporting)
 * @throws UnsafeLanguageError if disallowed terms are found
 */
export function assertSafeCopyDeep(
  obj: unknown,
  path: string = 'root',
): void {
  if (obj === null || obj === undefined) {
    return
  }

  if (typeof obj === 'string') {
    assertSafeCopy(obj, path)
    return
  }

  if (typeof obj === 'number' || typeof obj === 'boolean') {
    return
  }

  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      assertSafeCopyDeep(item, `${path}[${index}]`)
    })
    return
  }

  if (typeof obj === 'object') {
    for (const [key, value] of Object.entries(obj)) {
      const currentPath = `${path}.${key}`
      assertSafeCopyDeep(value, currentPath)
    }
    return
  }
}

/**
 * Validates that an object contains no disallowed clinical terminology
 * This is a convenience function that wraps assertSafeCopyDeep
 * @param obj - Object to validate
 * @throws UnsafeLanguageError if disallowed terms are found
 */
export function validateSafeLanguage(obj: unknown): void {
  assertSafeCopyDeep(obj)
}

