import { createFileRoute } from '@tanstack/react-router'
import { json } from '@tanstack/react-start'
import { v4 as uuidv4 } from 'uuid'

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

async function handleWebhook(request: Request, params: { _splat?: string }) {
  const url = new URL(request.url)
  const path = `/api/webhook${params._splat ? `/${params._splat}` : ''}`

  // Parse headers
  const headers: Record<string, string> = {}
  request.headers.forEach((value, key) => {
    headers[key] = value
  })

  // Parse query params
  const query: Record<string, string> = {}
  url.searchParams.forEach((value, key) => {
    query[key] = value
  })

  // Parse body
  let body: unknown = null
  let rawBody: string | undefined

  try {
    if (['POST', 'PUT', 'PATCH'].includes(request.method)) {
      rawBody = await request.text()
      if (rawBody) {
        try {
          body = JSON.parse(rawBody)
        } catch {
          body = rawBody
        }
      }
    }
  } catch (err) {
    console.error('Error parsing webhook body:', err)
  }

  // Create webhook request
  const webhookRequest: WebhookRequest = {
    id: uuidv4(),
    method: request.method,
    path,
    headers,
    body,
    query,
    timestamp: Date.now(),
    statusCode: 200,
    rawBody,
  }

  // Store and notify listeners
  store.requests = [webhookRequest, ...store.requests].slice(0, 100)
  store.listeners.forEach((callback) => {
    try {
      callback(webhookRequest)
    } catch (err) {
      console.error('Error notifying listener:', err)
    }
  })

  console.log(`📨 Received webhook: ${request.method} ${path}`)

  return json({
    success: true,
    message: 'Webhook received',
    id: webhookRequest.id,
    timestamp: webhookRequest.timestamp,
  })
}

export const Route = createFileRoute('/api/webhook/$')({
  server: {
    handlers: {
      GET: async ({ request, params }) => handleWebhook(request, params),
      POST: async ({ request, params }) => handleWebhook(request, params),
      PUT: async ({ request, params }) => handleWebhook(request, params),
      PATCH: async ({ request, params }) => handleWebhook(request, params),
      DELETE: async ({ request, params }) => handleWebhook(request, params),
    },
  },
})

