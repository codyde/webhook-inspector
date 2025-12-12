import { useState, useCallback, useEffect, useRef } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import {
  Radio,
  Copy,
  Check,
  Trash2,
  RefreshCw,
  ChevronRight,
  Globe,
  Clock,
  ArrowRight,
  Zap,
  ZapOff,
  ExternalLink,
  Terminal,
} from 'lucide-react'
import {
  getTunnelStatus,
  startTunnel,
  stopTunnel,
  getWebhookRequests,
  clearWebhookRequests,
} from '../server/tunnel'
import { useWebhookStore, type WebhookRequest } from '../store/webhookStore'

export const Route = createFileRoute('/')({
  component: Dashboard,
  loader: async () => {
    const [tunnel, requests] = await Promise.all([
      getTunnelStatus(),
      getWebhookRequests(),
    ])
    return { tunnel, requests }
  },
})

function Dashboard() {
  const router = useRouter()
  const data = Route.useLoaderData()
  const {
    tunnel,
    setTunnel,
    requests,
    setRequests,
    addRequest,
    selectedRequestId,
    selectRequest,
    isLoading,
    setLoading,
  } = useWebhookStore()

  const [copied, setCopied] = useState(false)
  const eventSourceRef = useRef<EventSource | null>(null)

  // Initialize store from loader data
  useEffect(() => {
    setTunnel(data.tunnel)
    setRequests(data.requests)
  }, [data, setTunnel, setRequests])

  // Set up SSE connection for real-time updates
  useEffect(() => {
    if (typeof window === 'undefined') return

    const connectSSE = () => {
      const eventSource = new EventSource('/api/events')
      eventSourceRef.current = eventSource

      eventSource.addEventListener('webhook', (event) => {
        try {
          const webhookData = JSON.parse(event.data) as WebhookRequest
          addRequest(webhookData)
        } catch (err) {
          console.error('Error parsing webhook event:', err)
        }
      })

      eventSource.addEventListener('error', () => {
        eventSource.close()
        // Reconnect after a delay
        setTimeout(connectSSE, 3000)
      })
    }

    connectSSE()

    return () => {
      eventSourceRef.current?.close()
    }
  }, [addRequest])

  const handleStartTunnel = useCallback(async () => {
    setLoading(true)
    try {
      const result = await startTunnel()
      setTunnel(result)
    } catch (err) {
      console.error('Failed to start tunnel:', err)
    }
    setLoading(false)
  }, [setLoading, setTunnel])

  const handleStopTunnel = useCallback(async () => {
    setLoading(true)
    try {
      const result = await stopTunnel()
      setTunnel(result)
    } catch (err) {
      console.error('Failed to stop tunnel:', err)
    }
    setLoading(false)
  }, [setLoading, setTunnel])

  const handleClearRequests = useCallback(async () => {
    await clearWebhookRequests()
    setRequests([])
    selectRequest(null)
  }, [setRequests, selectRequest])

  const handleRefresh = useCallback(async () => {
    await router.invalidate()
  }, [router])

  const copyToClipboard = useCallback(async (text: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [])

  const selectedRequest = requests.find((req) => req.id === selectedRequestId)
  const webhookUrl = tunnel.url ? `${tunnel.url}/api/webhook` : null

  return (
    <div className="flex h-[calc(100vh-56px)] flex-col" style={{ backgroundColor: '#000' }}>
      {/* Header Controls */}
      <div
        className="flex items-center justify-between px-6 py-4 border-b"
        style={{ borderColor: '#222', backgroundColor: '#0a0a0a' }}
      >
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div
              className={`status-dot ${tunnel.isConnected ? 'status-success' : 'status-error'}`}
            />
            <span className="text-sm font-medium" style={{ color: tunnel.isConnected ? '#50e3c2' : '#888' }}>
              {tunnel.isConnected ? 'Tunnel Active' : 'Disconnected'}
            </span>
          </div>
          {webhookUrl && (
            <div
              className="flex items-center gap-2 rounded-lg px-3 py-2"
              style={{ backgroundColor: '#111', border: '1px solid #333' }}
            >
              <Globe className="h-4 w-4" style={{ color: '#666' }} />
              <code className="text-sm" style={{ color: '#ededed', fontFamily: "'JetBrains Mono', monospace" }}>
                {webhookUrl}
              </code>
              <button
                onClick={() => copyToClipboard(webhookUrl)}
                className="ml-1 rounded p-1.5 transition-colors"
                style={{ backgroundColor: 'transparent' }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#222')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                title="Copy URL"
              >
                {copied ? (
                  <Check className="h-4 w-4" style={{ color: '#50e3c2' }} />
                ) : (
                  <Copy className="h-4 w-4" style={{ color: '#666' }} />
                )}
              </button>
              <a
                href={webhookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded p-1.5 transition-colors"
                style={{ backgroundColor: 'transparent' }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#222')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                title="Open in browser"
              >
                <ExternalLink className="h-4 w-4" style={{ color: '#666' }} />
              </a>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            className="btn-secondary flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          {tunnel.isConnected ? (
            <button
              onClick={handleStopTunnel}
              disabled={isLoading}
              className="btn-danger flex items-center gap-2 rounded-lg px-4 py-2 text-sm"
            >
              <ZapOff className="h-4 w-4" />
              {isLoading ? 'Stopping...' : 'Stop Tunnel'}
            </button>
          ) : (
            <button
              onClick={handleStartTunnel}
              disabled={isLoading}
              className="btn-accent flex items-center gap-2 rounded-lg px-4 py-2 text-sm"
            >
              <Zap className="h-4 w-4" />
              {isLoading ? 'Starting...' : 'Start Tunnel'}
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Request List */}
        <div
          className="flex w-[380px] flex-col border-r"
          style={{ borderColor: '#222', backgroundColor: '#0a0a0a' }}
        >
          <div
            className="flex items-center justify-between px-4 py-3 border-b"
            style={{ borderColor: '#222' }}
          >
            <h2 className="text-sm font-semibold" style={{ color: '#ededed' }}>
              Requests
              <span
                className="ml-2 rounded-full px-2 py-0.5 text-xs"
                style={{ backgroundColor: '#222', color: '#888' }}
              >
                {requests.length}
              </span>
            </h2>
            {requests.length > 0 && (
              <button
                onClick={handleClearRequests}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors"
                style={{ color: '#666' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#1a1a1a'
                  e.currentTarget.style.color = '#ee5549'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent'
                  e.currentTarget.style.color = '#666'
                }}
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>
          <div className="custom-scrollbar flex-1 overflow-y-auto">
            {requests.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center empty-state">
                <Terminal className="mb-4 h-16 w-16" style={{ color: '#333' }} />
                <p className="text-sm font-medium" style={{ color: '#666' }}>
                  No requests yet
                </p>
                <p className="mt-2 text-xs px-8" style={{ color: '#444' }}>
                  {tunnel.isConnected
                    ? 'Send a webhook to the URL above'
                    : 'Start the tunnel to begin receiving webhooks'}
                </p>
              </div>
            ) : (
              <ul>
                {requests.map((request, index) => (
                  <RequestListItem
                    key={request.id}
                    request={request}
                    isSelected={selectedRequestId === request.id}
                    isNew={index === 0}
                    onClick={() => selectRequest(request.id)}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Request Detail */}
        <div className="flex-1 overflow-hidden" style={{ backgroundColor: '#000' }}>
          {selectedRequest ? (
            <RequestDetail request={selectedRequest} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-center empty-state">
              <ArrowRight className="mb-4 h-16 w-16" style={{ color: '#222' }} />
              <p className="text-sm font-medium" style={{ color: '#666' }}>
                Select a request to view details
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function RequestListItem({
  request,
  isSelected,
  isNew,
  onClick,
}: {
  request: WebhookRequest
  isSelected: boolean
  isNew: boolean
  onClick: () => void
}) {
  const methodClass = getMethodClass(request.method)
  const time = new Date(request.timestamp).toLocaleTimeString()

  return (
    <li className={isNew ? 'animate-slide-in' : ''}>
      <button
        onClick={onClick}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-all border-b"
        style={{
          borderColor: '#1a1a1a',
          backgroundColor: isSelected ? '#111' : 'transparent',
        }}
        onMouseEnter={(e) => {
          if (!isSelected) e.currentTarget.style.backgroundColor = '#0d0d0d'
        }}
        onMouseLeave={(e) => {
          if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent'
        }}
      >
        <span
          className={`${methodClass} rounded px-2 py-0.5 text-xs font-semibold`}
        >
          {request.method}
        </span>
        <span
          className="flex-1 truncate text-sm"
          style={{ color: '#ededed', fontFamily: "'JetBrains Mono', monospace" }}
        >
          {request.path}
        </span>
        <div className="flex items-center gap-2 text-xs" style={{ color: '#555' }}>
          <Clock className="h-3 w-3" />
          {time}
        </div>
        <ChevronRight
          className="h-4 w-4"
          style={{ color: isSelected ? '#ededed' : '#333' }}
        />
      </button>
    </li>
  )
}

function RequestDetail({ request }: { request: WebhookRequest }) {
  const [copied, setCopied] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'body' | 'headers' | 'query'>('body')

  const copyToClipboard = useCallback(async (text: string, key: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }, [])

  const formattedBody =
    typeof request.body === 'string'
      ? request.body
      : JSON.stringify(request.body, null, 2)

  const hasQuery = Object.keys(request.query || {}).length > 0

  return (
    <div className="custom-scrollbar flex h-full flex-col overflow-y-auto">
      {/* Request Header */}
      <div
        className="border-b px-6 py-4"
        style={{ borderColor: '#222', backgroundColor: '#0a0a0a' }}
      >
        <div className="flex items-center gap-3">
          <span
            className={`${getMethodClass(request.method)} rounded px-2.5 py-1 text-sm font-semibold`}
          >
            {request.method}
          </span>
          <code
            className="text-sm"
            style={{ color: '#ededed', fontFamily: "'JetBrains Mono', monospace" }}
          >
            {request.path}
          </code>
        </div>
        <div className="mt-3 flex items-center gap-4 text-xs" style={{ color: '#666' }}>
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            {new Date(request.timestamp).toLocaleString()}
          </span>
          {request.statusCode && (
            <span className={`${getStatusClass(request.statusCode)} rounded px-2 py-0.5 font-medium`}>
              {request.statusCode}
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div
        className="flex border-b"
        style={{ borderColor: '#222', backgroundColor: '#0a0a0a' }}
      >
        <button
          onClick={() => setActiveTab('body')}
          className={`tab-button px-4 py-3 text-sm font-medium ${activeTab === 'body' ? 'active' : ''}`}
        >
          Body
        </button>
        <button
          onClick={() => setActiveTab('headers')}
          className={`tab-button px-4 py-3 text-sm font-medium ${activeTab === 'headers' ? 'active' : ''}`}
        >
          Headers
          <span
            className="ml-1.5 rounded-full px-1.5 py-0.5 text-xs"
            style={{ backgroundColor: '#222', color: '#888' }}
          >
            {Object.keys(request.headers).length}
          </span>
        </button>
        {hasQuery && (
          <button
            onClick={() => setActiveTab('query')}
            className={`tab-button px-4 py-3 text-sm font-medium ${activeTab === 'query' ? 'active' : ''}`}
          >
            Query
            <span
              className="ml-1.5 rounded-full px-1.5 py-0.5 text-xs"
              style={{ backgroundColor: '#222', color: '#888' }}
            >
              {Object.keys(request.query || {}).length}
            </span>
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div className="flex-1 p-6">
        {activeTab === 'body' ? (
          <div className="card overflow-hidden">
            <div
              className="flex items-center justify-between border-b px-4 py-2"
              style={{ borderColor: '#222' }}
            >
              <span className="text-xs font-medium" style={{ color: '#666' }}>
                {typeof request.body === 'object' ? 'JSON' : 'Raw'}
              </span>
              <button
                onClick={() => copyToClipboard(formattedBody, 'body')}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors"
                style={{ color: '#666' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#1a1a1a'
                  e.currentTarget.style.color = '#ededed'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent'
                  e.currentTarget.style.color = '#666'
                }}
              >
                {copied === 'body' ? (
                  <>
                    <Check className="h-3 w-3" style={{ color: '#50e3c2' }} />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <pre
              className="custom-scrollbar overflow-x-auto p-4 text-sm"
              style={{ fontFamily: "'JetBrains Mono', monospace", lineHeight: 1.6 }}
            >
              {formattedBody ? (
                <JsonHighlight json={formattedBody} />
              ) : (
                <span style={{ color: '#444' }}>No body content</span>
              )}
            </pre>
          </div>
        ) : activeTab === 'headers' ? (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead style={{ backgroundColor: '#0a0a0a' }}>
                <tr className="border-b" style={{ borderColor: '#222' }}>
                  <th
                    className="px-4 py-3 text-left font-medium"
                    style={{ color: '#666' }}
                  >
                    Header
                  </th>
                  <th
                    className="px-4 py-3 text-left font-medium"
                    style={{ color: '#666' }}
                  >
                    Value
                  </th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody>
                {Object.entries(request.headers).map(([key, value]) => (
                  <tr
                    key={key}
                    className="border-b last:border-0"
                    style={{ borderColor: '#1a1a1a' }}
                  >
                    <td
                      className="px-4 py-3 font-medium"
                      style={{ color: '#7dd3fc', fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      {key}
                    </td>
                    <td
                      className="max-w-md truncate px-4 py-3"
                      style={{ color: '#888', fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      {value}
                    </td>
                    <td className="px-2">
                      <button
                        onClick={() => copyToClipboard(value, key)}
                        className="rounded p-1.5 transition-colors"
                        style={{ backgroundColor: 'transparent' }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1a1a1a')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        {copied === key ? (
                          <Check className="h-3 w-3" style={{ color: '#50e3c2' }} />
                        ) : (
                          <Copy className="h-3 w-3" style={{ color: '#444' }} />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead style={{ backgroundColor: '#0a0a0a' }}>
                <tr className="border-b" style={{ borderColor: '#222' }}>
                  <th
                    className="px-4 py-3 text-left font-medium"
                    style={{ color: '#666' }}
                  >
                    Parameter
                  </th>
                  <th
                    className="px-4 py-3 text-left font-medium"
                    style={{ color: '#666' }}
                  >
                    Value
                  </th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody>
                {Object.entries(request.query || {}).map(([key, value]) => (
                  <tr
                    key={key}
                    className="border-b last:border-0"
                    style={{ borderColor: '#1a1a1a' }}
                  >
                    <td
                      className="px-4 py-3 font-medium"
                      style={{ color: '#c4b5fd', fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      {key}
                    </td>
                    <td
                      className="max-w-md truncate px-4 py-3"
                      style={{ color: '#888', fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      {value}
                    </td>
                    <td className="px-2">
                      <button
                        onClick={() => copyToClipboard(value, key)}
                        className="rounded p-1.5 transition-colors"
                        style={{ backgroundColor: 'transparent' }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1a1a1a')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        {copied === key ? (
                          <Check className="h-3 w-3" style={{ color: '#50e3c2' }} />
                        ) : (
                          <Copy className="h-3 w-3" style={{ color: '#444' }} />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function JsonHighlight({ json }: { json: string }) {
  // Simple JSON syntax highlighting
  const highlighted = json
    .replace(
      /"([^"]+)":/g,
      '<span class="json-key">"$1"</span>:'
    )
    .replace(
      /: "([^"]*)"/g,
      ': <span class="json-string">"$1"</span>'
    )
    .replace(
      /: (-?\d+\.?\d*)/g,
      ': <span class="json-number">$1</span>'
    )
    .replace(
      /: (true|false)/g,
      ': <span class="json-boolean">$1</span>'
    )
    .replace(/: (null)/g, ': <span class="json-null">$1</span>')

  return <code dangerouslySetInnerHTML={{ __html: highlighted }} />
}

function getMethodClass(method: string): string {
  switch (method.toUpperCase()) {
    case 'GET':
      return 'method-get'
    case 'POST':
      return 'method-post'
    case 'PUT':
    case 'PATCH':
      return 'method-put'
    case 'DELETE':
      return 'method-delete'
    default:
      return 'method-get'
  }
}

function getStatusClass(status: number): string {
  if (status >= 200 && status < 300) return 'status-2xx'
  if (status >= 300 && status < 400) return 'status-3xx'
  if (status >= 400 && status < 500) return 'status-4xx'
  if (status >= 500) return 'status-5xx'
  return 'status-2xx'
}
