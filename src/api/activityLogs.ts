/**
 * Activity Log Service API client
 * Microservice endpoint: /api/activity-logs (port 8912)
 */

import { authFetch } from '../auth/session'
import { API_BASE_URL, ENDPOINTS } from '../config/api'

const ACTIVITY_LOG_API_URL = API_BASE_URL.activityLog

export type ActivityLogQueryParams = {
  search?: string
  action?: string
  category?: string
  module?: string
  actorUserId?: string
  actorRole?: string
  targetId?: string
  outcome?: string
  fromDate?: string
  toDate?: string
  page?: number
  size?: number
}

export type ActivityLogItem = {
  id: number
  logId?: string
  occurredAt?: string
  member?: string
  targetType?: string
  targetId?: string
  action?: string
  actionLabel?: string
  category?: string
  categoryLabel?: string
  outcome?: string
  changeDescription?: string
  module?: string
  performedBy?: string
  actorUserId?: string
  actorUserCode?: string
  actorEmail?: string
  actorRole?: string
  serviceName?: string
  httpMethod?: string
  endpoint?: string
  statusCode?: number
  durationMs?: number
  ipAddress?: string
  userAgent?: string
  requestPayload?: string
}

export type PagedResponse<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type ActivitySummaryResponse = {
  totalLogs: number
  roleChanges: number
  userActions: number
  statusChanges: number
}

export type ActionOption = {
  value: string
  label: string
}

export type CategoryOption = {
  value: string
  label: string
  blurb?: string
}

export type ActivityMetadataResponse = {
  actions: ActionOption[]
  categories: CategoryOption[]
  modules: string[]
  roles: string[]
}

export type ActivityEventPayload = {
  serviceName: string
  action: string
  category?: string
  module?: string
  description?: string
  actorUserId?: string
  actorUserCode?: string
  actorName?: string
  actorEmail?: string
  actorRole?: string
  targetType?: string
  targetId?: string
  targetName?: string
  httpMethod?: string
  endpoint?: string
  queryString?: string
  statusCode?: number
  durationMs?: number
  ipAddress?: string
  userAgent?: string
  requestPayload?: string
  occurredAt?: string
  outcome?: string
}

type ApiResponseEnvelope<T> = {
  success: boolean
  status: number
  message: string
  data: T
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${ACTIVITY_LOG_API_URL}${path}`
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers || {}),
  }

  const response = await authFetch(url, { ...options, headers })
  const text = await response.text()

  let payload: ApiResponseEnvelope<T> | null = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      // Non-JSON response
    }
  }

  if (!response.ok) {
    const errorMsg =
      payload?.message ||
      (payload as any)?.error ||
      `Request failed with status ${response.status}: ${response.statusText}`
    throw new Error(errorMsg)
  }

  if (payload && typeof payload === 'object' && 'data' in payload) {
    return payload.data
  }

  return payload as unknown as T
}

function buildQueryString(params?: ActivityLogQueryParams): string {
  if (!params) return ''
  const search = new URLSearchParams()
  if (params.search?.trim()) search.set('search', params.search.trim())
  if (params.action && params.action !== 'All Actions') search.set('action', params.action)
  if (params.category && params.category !== 'All Categories') search.set('category', params.category)
  if (params.module && params.module !== 'All Modules') search.set('module', params.module)
  if (params.actorUserId) search.set('actorUserId', params.actorUserId)
  if (params.actorRole && params.actorRole !== 'All Roles') search.set('actorRole', params.actorRole)
  if (params.targetId) search.set('targetId', params.targetId)
  if (params.outcome && params.outcome !== 'All') search.set('outcome', params.outcome)
  if (params.fromDate) search.set('fromDate', params.fromDate)
  if (params.toDate) search.set('toDate', params.toDate)
  if (typeof params.page === 'number' && params.page > 0) search.set('page', String(params.page))
  if (typeof params.size === 'number' && params.size > 0) search.set('size', String(params.size))

  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

/**
 * GET /api/activity-logs - Paginated list of activity logs with filters and search
 */
export async function fetchActivityLogs(
  params?: ActivityLogQueryParams,
): Promise<PagedResponse<ActivityLogItem>> {
  const qs = buildQueryString(params)
  return request<PagedResponse<ActivityLogItem>>(`${ENDPOINTS.activityLogs.base}${qs}`)
}

/**
 * GET /api/activity-logs/summary - Dashboard summary metrics matching top 4 cards
 */
export async function fetchActivitySummary(
  params?: Partial<ActivityLogQueryParams>,
): Promise<ActivitySummaryResponse> {
  const qs = buildQueryString(params)
  return request<ActivitySummaryResponse>(`${ENDPOINTS.activityLogs.summary}${qs}`)
}

/**
 * GET /api/activity-logs/metadata - Dropdown options for actions, categories, modules, roles
 */
export async function fetchActivityMetadata(): Promise<ActivityMetadataResponse> {
  return request<ActivityMetadataResponse>(ENDPOINTS.activityLogs.metadata)
}

/**
 * GET /api/activity-logs/{id} - Full technical details of a single audit log entry
 */
export async function fetchActivityLogById(id: number | string): Promise<ActivityLogItem> {
  return request<ActivityLogItem>(ENDPOINTS.activityLogs.byId(id))
}

/**
 * POST /api/activity-logs/events - Record a single user activity event
 */
export async function recordActivityEvent(event: ActivityEventPayload): Promise<void> {
  await request<void>(ENDPOINTS.activityLogs.events, {
    method: 'POST',
    body: JSON.stringify(event),
  })
}

/**
 * POST /api/activity-logs/events/batch - Record multiple user activity events
 */
export async function recordActivityEventsBatch(events: ActivityEventPayload[]): Promise<void> {
  await request<void>(ENDPOINTS.activityLogs.batchEvents, {
    method: 'POST',
    body: JSON.stringify(events),
  })
}
