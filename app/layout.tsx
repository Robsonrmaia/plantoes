
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Sistema de Plantões - Imobtur',
  description: 'Sistema de gestão de plantões e escalas para corretores da Imobtur',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Plantões Imobtur',
    startupImage: [
      {
        url: 'https://static.readdy.ai/image/7ea2e021b47bb80226742cc0b90b5fe7/b316883658ca56d25366a835166e1d7d.png',
        media: '(device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2)',
      }
    ]
  },
  formatDetection: {
    telephone: false,
  },
  other: {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'msapplication-TileColor': '#2563eb',
    'msapplication-config': '/browserconfig.xml'
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#1f2937' }
  ]
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="https://static.readdy.ai/image/7ea2e021b47bb80226742cc0b90b5fe7/b316883658ca56d25366a835166e1d7d.png" />
        <link rel="apple-touch-icon" href="https://static.readdy.ai/image/7ea2e021b47bb80226742cc0b90b5fe7/b316883658ca56d25366a835166e1d7d.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="https://static.readdy.ai/image/7ea2e021b47bb80226742cc0b90b5fe7/b316883658ca56d25366a835166e1d7d.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Plantões Imobtur" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="msapplication-TileImage" content="https://static.readdy.ai/image/7ea2e021b47bb80226742cc0b90b5fe7/b316883658ca56d25366a835166e1d7d.png" />
        <meta name="msapplication-TileColor" content="#2563eb" />
      </head>
      <body className={inter.className}>
        {children}
      </body>
    </html>
  )
}
