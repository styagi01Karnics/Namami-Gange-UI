import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, ChevronDown, RefreshCw } from 'lucide-react'
import Avatar from '../ui/Avatar'
import DataTable from '../ui/DataTable'
import Select from '../ui/Select'
import SoftStatCardsRow from '../ui/SoftStatCard'
import StatusPill from '../ui/StatusPill'
import TeamSectionHeader from './TeamSectionHeader'
import { getActionTone } from './teamTheme'
import { auditLogs as mockAuditLogs } from '../../data/mockData'
import {
  fetchActivityLogs,
  fetchActivitySummary,
  fetchActivityMetadata,
  type ActivityLogItem,
  type ActivitySummaryResponse,
  type ActivityMetadataResponse,
} from '../../api/activityLogs'

export const auditLogColumns = [
  { key: 'logId', label: 'Log ID', width: '9%' },
  { key: 'timestamp', label: 'Timestamp', width: '13%' },
  { key: 'member', label: 'Member', width: '16%' },
  { key: 'action', label: 'Action', width: '12%', sortable: true },
  { key: 'change', label: 'Change Description', width: '20%' },
  { key: 'module', label: 'Module', width: '12%', sortable: true },
  { key: 'performedBy', label: 'Performed By', width: '14%' },
  { key: 'details', label: 'Details', width: '4%' },
]


function formatTimestamp(value?: string | null): string {
  if (!value) return '—'
  const raw = String(value)
  const parsed = new Date(raw.includes('T') ? raw : raw.replace(' ', 'T'))
  if (Number.isNaN(parsed.getTime())) return raw

  const date = parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
  const time = parsed.toLocaleTimeString('en-GB', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
  return `${date}, ${time}`
}

function formatPayload(payload?: string): string {
  if (!payload) return ''
  try {
    const obj = JSON.parse(payload)
    return JSON.stringify(obj, null, 2)
  } catch {
    return payload
  }
}

function transformApiItem(item: ActivityLogItem) {
  return {
    id: item.id,
    logId: item.logId || `LOG-${String(item.id).padStart(6, '0')}`,
    timestamp: formatTimestamp(item.occurredAt),
    rawTimestamp: item.occurredAt,
    member: item.member || 'System',
    memberId: item.targetId || '',
    action: item.actionLabel || item.action || 'Unknown',
    rawAction: item.action,
    change: item.changeDescription || '—',
    module: item.module || 'General',
    performedBy: item.performedBy || 'System',
    performedById: item.actorUserCode || item.actorEmail || item.actorUserId || '',
    outcome: item.outcome || 'SUCCESS',
    category: item.categoryLabel || item.category || '',
    serviceName: item.serviceName,
    httpMethod: item.httpMethod,
    endpoint: item.endpoint,
    statusCode: item.statusCode,
    durationMs: item.durationMs,
    ipAddress: item.ipAddress,
    userAgent: item.userAgent,
    requestPayload: item.requestPayload,
    targetType: item.targetType,
  }
}

function transformMockRow(m: any, idx: number) {
  return {
    id: idx + 1,
    logId: m.id || `LOG-${String(idx + 1).padStart(6, '0')}`,
    timestamp: m.timestamp || '—',
    rawTimestamp: null,
    member: m.member || 'System',
    memberId: m.memberId || '',
    action: m.action || 'Unknown',
    rawAction: m.action,
    change: m.change || '—',
    module: m.module || 'Team Management',
    performedBy: m.performedBy || 'System',
    performedById: m.performedById || '',
    outcome: 'SUCCESS',
    category: 'ROLE_CHANGE',
    serviceName: 'user-service',
    httpMethod: 'PATCH',
    endpoint: '/api/users',
    statusCode: 200,
    durationMs: 45,
    ipAddress: m.details?.find((d: any) => d.label === 'IP Address')?.value || '192.168.1.45',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    targetType: 'User',
    requestPayload: null,
  }
}

function Person({ name, id }: { name?: string; id?: string }) {
  const displayName = name || 'System'
  const subText = id ? (id.startsWith('#') ? id : `#${id}`) : ''
  return (
    <span className="flex min-w-0 items-center gap-[10px]">
      <Avatar size={30} />
      <span className="min-w-0 truncate">
        <span className="block truncate text-[14px] font-semibold leading-[22px] text-[#07121E]" title={displayName}>
          {displayName}
        </span>
        {subText && (
          <span className="block truncate text-[12px] font-medium leading-4 text-[#0768D2]" title={subText}>
            {subText}
          </span>
        )}
      </span>
    </span>
  )
}

function DetailTile({ label, value, sub }: { label: string; value?: string | number | null; sub?: string }) {
  return (
    <div className="rounded-[9px] border border-[#D8EDFF] bg-white p-[10px]">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">{label}</p>
      <p className="mt-[4px] truncate text-[13px] font-semibold text-[#07121E]" title={String(value ?? '—')}>
        {value ?? '—'}
      </p>
      {sub && (
        <p className="mt-[2px] truncate text-[11px] text-[#0768D2]" title={sub}>
          {sub}
        </p>
      )}
    </div>
  )
}

export default function AuditLogsTab() {
  const [logs, setLogs] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [summary, setSummary] = useState<ActivitySummaryResponse | null>(null)
  const [metadata, setMetadata] = useState<ActivityMetadataResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [usingFallback, setUsingFallback] = useState(false)

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [action, setAction] = useState('All Actions')
  const [selectedModule, setSelectedModule] = useState('All Modules')

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => window.clearTimeout(id)
  }, [search])

  // Load filter options from activity-log-service metadata endpoint
  useEffect(() => {
    let active = true
    const loadMetadata = async () => {
      try {
        const meta = await fetchActivityMetadata()
        if (active && meta) {
          setMetadata(meta)
        }
      } catch {
        // Fallback options will be generated in dropdowns
      }
    }
    loadMetadata()
    return () => {
      active = false
    }
  }, [])

  // Load paginated logs and summary metrics from activity-log-service
  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      setApiError(null)

      const queryParams = {
        page,
        size: pageSize,
        search: debouncedSearch || undefined,
        action: action !== 'All Actions' ? action : undefined,
        module: selectedModule !== 'All Modules' ? selectedModule : undefined,
      }

      const [logsRes, summaryRes] = await Promise.allSettled([
        fetchActivityLogs(queryParams),
        fetchActivitySummary(queryParams),
      ])

      if (logsRes.status === 'fulfilled' && logsRes.value?.content) {
        const items = logsRes.value.content.map(transformApiItem)
        setLogs(items)
        setTotal(logsRes.value.totalElements ?? items.length)
        setUsingFallback(false)
      } else {
        // If service returns empty or error, use fallback mock logs
        const reason = logsRes.status === 'rejected' ? logsRes.reason?.message : 'Failed to load activity logs'
        console.warn('Activity-log-service unavailable, loading fallback audit logs:', reason)
        const mockRows = mockAuditLogs.map(transformMockRow)
        const filtered = mockRows.filter((r) => {
          const q = debouncedSearch.toLowerCase()
          const matchSearch = !q || ['logId', 'member', 'action', 'change', 'module', 'performedBy'].some((k) =>
            String((r as any)[k] ?? '').toLowerCase().includes(q),
          )
          const matchAction = action === 'All Actions' || r.action === action || r.rawAction === action
          const matchModule = selectedModule === 'All Modules' || r.module === selectedModule
          return matchSearch && matchAction && matchModule
        })
        setLogs(filtered)
        setTotal(filtered.length)
        setUsingFallback(true)
        setApiError(reason)
      }

      if (summaryRes.status === 'fulfilled' && summaryRes.value) {
        setSummary(summaryRes.value)
      } else {
        setSummary(null)
      }
    } catch (err: any) {
      console.warn('Error fetching activity logs:', err)
      const mockRows = mockAuditLogs.map(transformMockRow)
      setLogs(mockRows)
      setTotal(mockRows.length)
      setUsingFallback(true)
      setApiError(err?.message || 'Activity-log-service connection error')
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, action, selectedModule, debouncedSearch])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Overview stats corresponding to the top 4 dashboard cards
  const stats = useMemo(() => {
    if (summary && summary.totalLogs > 0) {
      return [
        { key: 'total', label: 'Total Logs', value: summary.totalLogs, note: 'System events', tone: 'brand' as const },
        { key: 'roleUpdated', label: 'Role Changes', value: summary.roleChanges, note: 'Security updates', tone: 'violet' as const },
        { key: 'userActions', label: 'User Actions', value: summary.userActions, note: 'Membership changes', tone: 'ok' as const },
        { key: 'statusChanges', label: 'Status Changes', value: summary.statusChanges, note: 'State modifications', tone: 'danger' as const },
      ]
    }

    return [
      { key: 'total', label: 'Total Logs', value: total || logs.length, note: 'System events', tone: 'brand' as const },
      {
        key: 'roleUpdated',
        label: 'Role Changes',
        value: logs.filter(
          (i) => i.category === 'Role Changes' || i.category === 'ROLE_CHANGE' || i.rawAction === 'ROLE_CHANGE' || i.action === 'Role Updated',
        ).length,
        note: 'Security updates',
        tone: 'violet' as const,
      },
      {
        key: 'userActions',
        label: 'User Actions',
        value: logs.filter(
          (i) =>
            i.category === 'User Actions' ||
            i.category === 'USER_ACTION' ||
            i.rawAction === 'CREATE' ||
            i.rawAction === 'DELETE' ||
            i.action === 'Member Added' ||
            i.action === 'User Removed',
        ).length,
        note: 'Membership changes',
        tone: 'ok' as const,
      },
      {
        key: 'statusChanges',
        label: 'Status Changes',
        value: logs.filter(
          (i) => i.category === 'Status Changes' || i.category === 'STATUS_CHANGE' || i.rawAction === 'STATUS_CHANGE' || i.action === 'Status Change',
        ).length,
        note: 'State modifications',
        tone: 'danger' as const,
      },
    ]
  }, [summary, total, logs])

  // Build action filter options from metadata or standard choices
  const actionOptions = useMemo(() => {
    const list: { id: string; label: string }[] = [{ id: 'All Actions', label: 'All Actions' }]
    if (metadata?.actions?.length) {
      metadata.actions.forEach((a) => {
        list.push({ id: a.value, label: a.label })
      })
    } else {
      list.push(
        { id: 'ROLE_CHANGE', label: 'Role Updated' },
        { id: 'DELETE', label: 'User Removed' },
        { id: 'STATUS_CHANGE', label: 'Status Change' },
        { id: 'CREATE', label: 'Member Added' },
        { id: 'LOGIN', label: 'Login' },
      )
    }
    return list
  }, [metadata])

  // Build module filter options from metadata or standard choices
  const moduleOptions = useMemo(() => {
    const list = ['All Modules']
    if (metadata?.modules?.length) {
      metadata.modules.forEach((m) => {
        if (!list.includes(m)) list.push(m)
      })
    } else {
      list.push('Team Management', 'User Management', 'Role Management')
    }
    return list
  }, [metadata])

  const handleActionChange = (val: string) => {
    setAction(val)
    setPage(1)
  }

  const handleModuleChange = (val: string) => {
    setSelectedModule(val)
    setPage(1)
  }

  const renderCell = (row: any, col: any, { expanded, toggleExpanded }: any) => {
    if (col.key === 'logId') {
      return <span className="font-mono text-[13px] font-semibold tracking-tight text-[#0768D2]">{row.logId}</span>
    }

    if (col.key === 'timestamp') {
      return <span className="whitespace-nowrap text-[13px] font-medium leading-[20px] text-[#4B5563]">{row.timestamp}</span>
    }

    if (col.key === 'member') {
      return <Person name={row.member} id={row.memberId} />
    }

    if (col.key === 'performedBy') {
      return <Person name={row.performedBy} id={row.performedById} />
    }

    if (col.key === 'action') {
      return (
        <StatusPill
          tone={getActionTone(row.rawAction || row.action)}
          className="h-[30px] min-w-[84px] justify-center px-[8px] text-[13px] font-semibold leading-4"
        >
          {row.action}
        </StatusPill>
      )
    }

    if (col.key === 'module') {
      return (
        <StatusPill
          tone="violet"
          className="h-[30px] min-w-[84px] justify-center px-[8px] text-[13px] font-semibold leading-4"
        >
          {row.module}
        </StatusPill>
      )
    }

    if (col.key === 'change') {
      return (
        <span className="block truncate text-[14px] font-medium leading-[22px] text-[#07121E]" title={row.change}>
          {row.change}
        </span>
      )
    }

    if (col.key === 'details') {
      return (
        <button
          type="button"
          onClick={toggleExpanded}
          aria-expanded={expanded}
          aria-label={`Details for ${row.logId || row.id}`}
          className="inline-flex items-center justify-center rounded-[6px] border border-[rgba(7,104,210,0.3)] bg-[#D7EDFF] p-[6px] text-[#0768D2] transition hover:bg-[#c2e2ff]"
        >
          <ChevronDown
            size={18}
            strokeWidth={2.2}
            className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
      )
    }

    return undefined
  }

  const renderExpanded = (row: any) => (
    <div className="rounded-[14px] border border-[#C7DDFB] bg-[#F4F8FE] p-[18px] shadow-[0px_2px_8px_rgba(7,104,210,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-[12px] border-b border-[#D8EDFF] pb-[12px]">
        <div className="flex items-center gap-[10px]">
          <p className="text-[14px] font-bold text-[#0768D2]">Activity Audit Details</p>
          <span className="rounded bg-[#D8EDFF] px-[8px] py-[2px] font-mono text-[12px] font-semibold text-[#0768D2]">
            {row.logId}
          </span>
        </div>
        <div className="flex items-center gap-[8px]">
          {row.outcome && (
            <StatusPill
              tone={row.outcome === 'SUCCESS' ? 'ok' : 'danger'}
              className="px-[10px] py-[2px] text-[12px] font-bold"
            >
              {row.outcome}
            </StatusPill>
          )}
          {row.category && (
            <span className="rounded-[6px] border border-[#D8EDFF] bg-white px-[9px] py-[3px] text-[12px] font-medium text-[#4B5563]">
              Category: {row.category}
            </span>
          )}
        </div>
      </div>

      <div className="mt-[14px] grid grid-cols-1 gap-[12px] sm:grid-cols-2 lg:grid-cols-4">
        <DetailTile label="Target Member" value={row.member} sub={row.targetType ? `Type: ${row.targetType}` : undefined} />
        <DetailTile label="Performed By" value={row.performedBy} sub={row.performedById || undefined} />
        <DetailTile label="Timestamp" value={row.timestamp} />
        <DetailTile label="Module" value={row.module} />
        <DetailTile label="Action / Event" value={row.action} />
        <DetailTile
          label="Service & Endpoint"
          value={row.endpoint ? `${row.httpMethod || 'GET'} ${row.endpoint}` : row.serviceName || '—'}
          sub={row.serviceName ? `Service: ${row.serviceName}` : undefined}
        />
        <DetailTile
          label="Response Status & Latency"
          value={row.statusCode ? `${row.statusCode} ${row.statusCode >= 200 && row.statusCode < 300 ? 'OK' : ''}` : '—'}
          sub={typeof row.durationMs === 'number' ? `Latency: ${row.durationMs} ms` : undefined}
        />
        <DetailTile label="IP Address" value={row.ipAddress || '—'} />
      </div>

      {row.userAgent && (
        <div className="mt-[12px]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Client User Agent</p>
          <p className="mt-[4px] truncate rounded-[8px] border border-[#D8EDFF] bg-white px-[12px] py-[6px] font-mono text-[12px] text-[#334155]">
            {row.userAgent}
          </p>
        </div>
      )}

      {row.requestPayload && (
        <div className="mt-[12px]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Payload / Change Data</p>
          <pre className="mt-[4px] max-h-[180px] overflow-auto rounded-[8px] border border-[#D8EDFF] bg-white p-[12px] font-mono text-[12px] text-[#1E293B] whitespace-pre-wrap">
            {formatPayload(row.requestPayload)}
          </pre>
        </div>
      )}
    </div>
  )

  const filterControls = (
    <div className="flex flex-wrap items-center gap-[10px]">
      <Select
        options={actionOptions}
        value={action}
        onChange={handleActionChange}
        className="w-[180px]"
        buttonClassName="h-[34px] text-[13px]"
      />
      <Select
        options={moduleOptions}
        value={selectedModule}
        onChange={handleModuleChange}
        className="w-[180px]"
        buttonClassName="h-[34px] text-[13px]"
      />
      <button
        type="button"
        onClick={() => loadData()}
        disabled={loading}
        title="Refresh activity logs"
        className="inline-flex h-[34px] items-center gap-[6px] rounded-[8px] border border-[#C7DDFB] bg-white px-[12px] text-[13px] font-semibold text-[#0768D2] transition hover:bg-[#F0F7FF] active:scale-95 disabled:opacity-60"
      >
        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        <span>Refresh</span>
      </button>
    </div>
  )

  return (
    <div className="flex flex-col gap-[16px]">
      <TeamSectionHeader tab="Audit Logs" />

      {usingFallback && (
        <div className="flex items-center gap-[8px] rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] px-[14px] py-[8px] text-[13px] text-[#92400E]">
          <AlertCircle size={16} className="shrink-0 text-[#D97706]" />
          <span>
            Connected to offline audit trail. Showing cached records {apiError ? `(${apiError})` : ''}.
          </span>
        </div>
      )}

      <SoftStatCardsRow items={stats} columns={4} gap={14} />

      <DataTable
        columns={auditLogColumns}
        rows={logs}
        searchKeys={['logId', 'member', 'action', 'change', 'module', 'performedBy']}
        renderCell={renderCell}
        renderExpanded={renderExpanded}
        minWidth={1180}
        page={page}
        total={total}
        pageSize={pageSize}
        onPageChange={setPage}
        pageSizeOptions={[10, 20, 50]}
        onPageSizeChange={setPageSize}
        onSearchChange={setSearch}
        filters={filterControls}
        emptyMessage="No activity matches your filters."
      />
    </div>
  )
}
