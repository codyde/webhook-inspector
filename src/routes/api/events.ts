import { createFileRoute } from '@tanstack/react-router'

interface WebhookRequest {
  id: string
  method: string
  path: string
  headers: Record<string, string>
  body: unknown
  query: Record<string, string>
  timestamp: number
  statusCode?: number
  rawBody?: string
}

// Global store for webhooks (shared across server functions)
// @ts-ignore - global store
globalThis.__webhookStore = globalThis.__webhookStore || {
  requests: [] as WebhookRequest[],
  listeners: new Set<(request: WebhookRequest) => void>(),
}

// @ts-ignore
const store = globalThis.__webhookStore as {
  requests: WebhookRequest[]
  listeners: Set<(request: WebhookRequest) => void>
}

export const Route = createFileRoute('/api/events')({
  server: {
    handlers: {
      GET: async () => {
        const encoder = new TextEncoder()

        const stream = new ReadableStream({
          start(controller) {
            // Send initial ping
            controller.enqueue(encoder.encode(`event: ping\ndata: connected\n\n`))

            // Set up listener for new webhooks
            const listener = (request: WebhookRequest) => {
              try {
                const data = JSON.stringify(request)
                controller.enqueue(encoder.encode(`event: webhook\ndata: ${data}\n\n`))
              } catch (err) {
                console.error('Error sending SSE event:', err)
              }
            }

            store.listeners.add(listener)

            // Send periodic heartbeats
            const heartbeat = setInterval(() => {
              try {
                controller.enqueue(encoder.encode(`event: heartbeat\ndata: ${Date.now()}\n\n`))
              } catch {
                clearInterval(heartbeat)
                store.listeners.delete(listener)
              }
            }, 30000)
          },
        })

        return new Response(stream, {
          headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
            'Access-Control-Allow-Origin': '*',
          },
        })
      },
    },
  },
})

