import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Matchup Lab | Baseball Matchup Explorer',
  description: 'Explore historical MLB batter versus pitcher results, contact quality, and matchup clips.',
  applicationName: 'Matchup Lab',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
