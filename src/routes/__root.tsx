import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router'
import { Radio } from 'lucide-react'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Webhook Inspector',
      },
      {
        name: 'theme-color',
        content: '#000000',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
      {
        rel: 'preconnect',
        href: 'https://fonts.googleapis.com',
      },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
      },
    ],
  }),

  component: RootComponent,
})

function RootComponent() {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body className="antialiased min-h-screen" style={{ fontFamily: "'Inter', -apple-system, sans-serif" }}>
        <div className="min-h-screen flex flex-col">
          <header className="flex h-14 items-center justify-between border-b px-6" style={{ borderColor: '#333', backgroundColor: '#0a0a0a' }}>
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: 'linear-gradient(135deg, #0070f3 0%, #00d4ff 100%)' }}>
                <Radio className="h-4 w-4 text-white" strokeWidth={2.5} />
              </div>
              <span className="text-base font-semibold tracking-tight" style={{ color: '#ededed' }}>
                Webhook Inspector
              </span>
            </div>
            <nav className="flex items-center gap-4">
              <a
                href="https://ngrok.com/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm transition-colors"
                style={{ color: '#888' }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#ededed')}
                onMouseLeave={(e) => (e.currentTarget.style.color = '#888')}
              >
                ngrok Docs
              </a>
            </nav>
          </header>
          <main className="flex-1">
            <Outlet />
          </main>
        </div>
        <Scripts />
      </body>
    </html>
  )
}
