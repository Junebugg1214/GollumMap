'use client'

import { useState, useRef, useEffect } from 'react'
import { assertSafeCopy } from '@/lib/guards'

interface CitationPopoverProps {
  citations: string[]
  children: React.ReactNode
}

export default function CitationPopover({ citations, children }: CitationPopoverProps) {
  const [isOpen, setIsOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  // Validate citations
  useEffect(() => {
    citations.forEach((citation, index) => {
      try {
        assertSafeCopy(citation, `CitationPopover.citations[${index}]`)
      } catch (error) {
        console.error('Citation validation failed:', error)
      }
    })
  }, [citations])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  if (citations.length === 0) {
    return <>{children}</>
  }

  return (
    <div className="relative inline-block" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="underline decoration-dotted decoration-gray-400 hover:decoration-gray-600"
        aria-label="View citations"
      >
        {children}
      </button>
      {isOpen && (
        <div className="absolute z-50 w-64 p-3 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
          <div className="text-xs font-semibold text-gray-700 mb-2">Sources:</div>
          <ul className="space-y-1 text-xs text-gray-600">
            {citations.map((citation, index) => (
              <li key={index} className="pl-2 border-l-2 border-gray-200">
                {citation}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

