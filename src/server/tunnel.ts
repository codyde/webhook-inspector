import { createServerFn } from '@tanstack/react-start'
import { spawn, type ChildProcess } from 'child_process'

interface TunnelState {
  isConnected: boolean
  url: string | null
  error: string | null
}

export interface WebhookRequest {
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

// In-memory tunnel state
let tunnelState: TunnelState = {
  isConnected: false,
  url: null,
  error: null,
}

let ngrokProcess: ChildProcess | null = null

// Shared webhook store (same as API routes)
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

export const getTunnelStatus = createServerFn({
  method: 'GET',
}).handler(async () => {
  return tunnelState
})

export const startTunnel = createServerFn({
  method: 'POST',
}).handler(async () => {
  try {
    // If already connected, return current state
    if (tunnelState.isConnected && ngrokProcess) {
      return tunnelState
    }

    // Get the local server port
    const localPort = process.env.PORT || 3011

    return new Promise<TunnelState>((resolve) => {
      // Start ngrok using the CLI
      ngrokProcess = spawn('ngrok', ['http', String(localPort), '--log', 'stdout'], {
        stdio: ['ignore', 'pipe', 'pipe'],
      })

      let urlFound = false

      ngrokProcess.stdout?.on('data', (data: Buffer) => {
        const output = data.toString()
        console.log('[ngrok]', output)

        // Look for the URL in ngrok output
        // ngrok outputs URLs in format: url=https://xxxx.ngrok-free.app
        const urlMatch = output.match(/url=(https:\/\/[^\s]+)/i)
        if (urlMatch && !urlFound) {
          urlFound = true
          const url = urlMatch[1]
          tunnelState = {
            isConnected: true,
            url: url,
            error: null,
          }
          console.log(`🚀 ngrok tunnel started: ${url}`)
          console.log(`📡 Send webhooks to: ${url}/api/webhook`)
          resolve(tunnelState)
        }
      })

      ngrokProcess.stderr?.on('data', (data: Buffer) => {
        console.error('[ngrok error]', data.toString())
      })

      ngrokProcess.on('error', (err) => {
        console.error('Failed to start ngrok:', err)
        tunnelState = {
          isConnected: false,
          url: null,
          error: `Failed to start ngrok: ${err.message}. Make sure ngrok is installed and available in your PATH.`,
        }
        ngrokProcess = null
        resolve(tunnelState)
      })

      ngrokProcess.on('close', (code) => {
        console.log(`ngrok process exited with code ${code}`)
        if (!urlFound) {
          tunnelState = {
            isConnected: false,
            url: null,
            error: 'ngrok process exited unexpectedly. Make sure ngrok is installed and configured.',
          }
          resolve(tunnelState)
        }
        ngrokProcess = null
      })

      // Timeout after 15 seconds
      setTimeout(() => {
        if (!urlFound) {
          tunnelState = {
            isConnected: false,
            url: null,
            error: 'Timeout waiting for ngrok to start. Make sure ngrok is installed and your authtoken is configured.',
          }
          if (ngrokProcess) {
            ngrokProcess.kill()
            ngrokProcess = null
          }
          resolve(tunnelState)
        }
      }, 15000)
    })
  } catch (err) {
    console.error('Failed to start ngrok tunnel:', err)
    tunnelState = {
      isConnected: false,
      url: null,
      error: err instanceof Error ? err.message : 'Failed to start tunnel',
    }
    return tunnelState
  }
})

export const stopTunnel = createServerFn({
  method: 'POST',
}).handler(async () => {
  try {
    if (ngrokProcess) {
      ngrokProcess.kill()
      ngrokProcess = null
    }

    tunnelState = {
      isConnected: false,
      url: null,
      error: null,
    }

    console.log('🛑 ngrok tunnel stopped')

    return tunnelState
  } catch (err) {
    console.error('Failed to stop ngrok tunnel:', err)
    tunnelState = {
      isConnected: false,
      url: null,
      error: err instanceof Error ? err.message : 'Failed to stop tunnel',
    }
    return tunnelState
  }
})

export const getWebhookRequests = createServerFn({
  method: 'GET',
}).handler(async () => {
  return store.requests
})

export const clearWebhookRequests = createServerFn({
  method: 'POST',
}).handler(async () => {
  store.requests = []
  return store.requests
})
