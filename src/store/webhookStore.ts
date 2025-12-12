import { create } from 'zustand'

export interface WebhookRequest {
  id: string
  method: string
  path: string
  headers: Record<string, string>
  body: unknown
  query?: Record<string, string>
  timestamp: number
  statusCode?: number
  rawBody?: string
}

interface TunnelState {
  isConnected: boolean
  url: string | null
  error: string | null
}

interface WebhookStore {
  tunnel: TunnelState
  requests: WebhookRequest[]
  selectedRequestId: string | null
  isLoading: boolean

  setTunnel: (tunnel: TunnelState) => void
  setRequests: (requests: WebhookRequest[]) => void
  addRequest: (request: WebhookRequest) => void
  selectRequest: (id: string | null) => void
  clearRequests: () => void
  removeRequest: (id: string) => void
  setLoading: (loading: boolean) => void
}

export const useWebhookStore = create<WebhookStore>((set, get) => ({
  tunnel: {
    isConnected: false,
    url: null,
    error: null,
  },
  requests: [],
  selectedRequestId: null,
  isLoading: false,

  setTunnel: (tunnel) => set({ tunnel }),

  setRequests: (requests) => set({ requests }),

  addRequest: (request) => {
    const currentRequests = get().requests
    // Don't add duplicate requests (by id)
    if (currentRequests.some((r) => r.id === request.id)) {
      return
    }
    set({
      requests: [request, ...currentRequests].slice(0, 100),
    })
  },

  selectRequest: (id) => set({ selectedRequestId: id }),

  clearRequests: () => set({ requests: [], selectedRequestId: null }),

  removeRequest: (id) =>
    set((state) => ({
      requests: state.requests.filter((req) => req.id !== id),
      selectedRequestId:
        state.selectedRequestId === id ? null : state.selectedRequestId,
    })),

  setLoading: (isLoading) => set({ isLoading }),
}))
