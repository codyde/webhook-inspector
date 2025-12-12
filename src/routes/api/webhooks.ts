import { createFileRoute } from '@tanstack/react-router'
import { json } from '@tanstack/react-start'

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

export const Route = createFileRoute('/api/webhooks')({
  server: {
    handlers: {
      // Get all stored webhooks
      GET: async () => {
        return json(store.requests)
      },
      // Clear all webhooks
      DELETE: async () => {
        store.requests = []
        return json({ success: true })
      },
    },
  },
})

