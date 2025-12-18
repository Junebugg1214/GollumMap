import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-4">Psychiatric Genomic Map</h1>
        <p className="text-gray-600 mb-8">
          Research/Education Tool - Not for Diagnosis/Treatment
        </p>
        <nav className="space-y-2">
          <Link href="/login" className="block text-blue-600 hover:underline">
            /login
          </Link>
          <Link href="/map" className="block text-blue-600 hover:underline">
            /map
          </Link>
          <Link href="/evidence" className="block text-blue-600 hover:underline">
            /evidence
          </Link>
          <Link href="/methods" className="block text-blue-600 hover:underline">
            /methods
          </Link>
        </nav>
      </div>
    </main>
  )
}

