import type { Metadata } from 'next'
import './globals.css'
import Providers from '@/components/Providers'
import Header from '@/components/Header'
import DisclaimerBanner from '@/components/DisclaimerBanner'
import Footer from '@/components/Footer'

export const metadata: Metadata = {
  title: 'Psychiatric Genomic Map',
  description: 'Research/Education tool for psychiatric genomic associations',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="flex flex-col min-h-screen">
        <Providers>
          <Header />
          <DisclaimerBanner />
          <div className="flex-1">
            {children}
          </div>
          <Footer />
        </Providers>
      </body>
    </html>
  )
}
