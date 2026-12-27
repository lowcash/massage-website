import { Ysabeau_Office } from 'next/font/google'

import { Analytics } from '@vercel/analytics/next'

import { BookingProvider } from '@/src/contexts/BookingContext'

import { LOCAL_BUSINESS_JSON_LD, ROOT_METADATA, ROOT_VIEWPORT } from '@/app/site-metadata'

import './globals.css'

// A humanist sans, close to the lettering under the studio logo.
const ysabeau = Ysabeau_Office({
  variable: '--font-ysabeau',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
})

export const viewport = ROOT_VIEWPORT

export const metadata = ROOT_METADATA

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const enableVercelAnalytics = Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_URL)

  return (
    <html lang='cs'>
      <head>
        <script
          type='application/ld+json'
          dangerouslySetInnerHTML={{ __html: JSON.stringify(LOCAL_BUSINESS_JSON_LD) }}
        />
      </head>
      <body className={ysabeau.variable}>
        <a href='#main-content' className='skip-link'>
          Přeskočit na hlavní obsah
        </a>

        <BookingProvider>{children}</BookingProvider>

        {enableVercelAnalytics ? <Analytics /> : null}
      </body>
    </html>
  )
}
