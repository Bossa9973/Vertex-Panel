import type { Metadata } from 'next'
import './globals.css'

const brandName = process.env.NEXT_PUBLIC_BRAND_NAME || 'VPS Panel'

export const metadata: Metadata = {
  title: `${brandName} — Server Panel`,
  description: `Manage your VPS server on ${brandName}`,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
