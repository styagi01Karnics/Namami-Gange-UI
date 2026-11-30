import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import SearchInput from './SearchInput'
import ExportButton from './ExportButton'
import Pagination from './Pagination'
import type { TableColumn } from '../../types'

type DataRow = {
  id: string | number
  [key: string]: any
}

type CellApi = {
  expanded: boolean
  toggleExpanded: () => void
}

type DataTableProps<T extends DataRow> = {
  columns: TableColumn[]
  rows: T[]
  searchKeys?: string[]
  renderCell?: (row: T, col: TableColumn, api: CellApi) => ReactNode
  renderExpanded?: (row: T) => ReactNode
  filters?: ReactNode
  onExportPdf?: (rows: T[]) => void
  onExportCsv?: (rows: T[]) => void
  emptyMessage?: string
  minWidth?: number
  pageSize?: number
  page?: number
  total?: number
  onPageChange?: (page: number) => void
  pageSizeOptions?: number[]
  onPageSizeChange?: (size: number) => void
  /** When provided, the parent owns search (e.g. server-side) and rows are not filtered locally. */
  onSearchChange?: (query: string) => void
  toolbarFill?: boolean
}

export default function DataTable<T extends DataRow>({
  columns,
  rows,
  searchKeys = [],
  renderCell,
  renderExpanded,
  filters,
  onExportPdf,
  onExportCsv,
  emptyMessage = 'Nothing matches the current filters.',
  minWidth = 980,
  pageSize: initialPageSize = 6,
  page: controlledPage,
  total: serverTotal,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  onSearchChange,
  toolbarFill = false,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' }>({ key: null, dir: 'asc' })
  const [internalPage, setInternalPage] = useState(1)
  const [internalPageSize, setInternalPageSize] = useState(initialPageSize)
  const pageSize = onPageSizeChange ? initialPageSize : internalPageSize
  const [expanded, setExpanded] = useState<string | number | null>(null)

  const activePage = controlledPage !== undefined ? controlledPage : internalPage

  const handlePageChange = (next: number) => {
    if (controlledPage === undefined) setInternalPage(next)
    onPageChange?.(next)
  }

  const toggleSort = (key: string) =>
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))

  const filtered = useMemo(() => {
    const q = onSearchChange ? '' : query.trim().toLowerCase()
    const list = q
      ? rows.filter((r) => searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(q)))
      : rows

    if (!sort.key) return list
    return [...list].sort((a, b) => {
      const cmp = String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''), undefined, { numeric: true })
      return sort.dir === 'asc' ? cmp : -cmp
    })
  }, [rows, query, sort, searchKeys, onSearchChange])

  const pageCount = serverTotal != null ? Math.max(1, Math.ceil(serverTotal / pageSize)) : Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(activePage, pageCount)
  const slice = serverTotal != null ? filtered : filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const onSearch = (value: string) => {
    setQuery(value)
    if (controlledPage === undefined) setInternalPage(1)
    onPageChange?.(1)
    onSearchChange?.(value)
  }

  const handlePageSizeChange = (size: number) => {
    if (!onPageSizeChange) setInternalPageSize(size)
    if (controlledPage === undefined) setInternalPage(1)
    onPageChange?.(1)
    onPageSizeChange?.(size)
  }

  const toggleExpanded = (id: string | number) => setExpanded((prev) => (prev === id ? null : id))

  const cell = (row: T, col: TableColumn) => {
    const custom = renderCell?.(row, col, { expanded: expanded === row.id, toggleExpanded: () => toggleExpanded(row.id) })
    return custom === undefined ? row[col.key] : custom
  }

  return (
    <div className="overflow-hidden rounded-[10px] border border-[#C7DDFB] bg-white/80">
      <div
        className={`flex items-center gap-[12px] px-[15px] pb-[16px] pt-[16px] ${
          toolbarFill ? '' : filters ? 'flex-wrap justify-between' : 'flex-wrap justify-end'
        }`}
      >
        <div className={`flex items-center gap-[12px] ${toolbarFill ? 'min-w-0 flex-1' : 'flex-wrap'}`}>
          <SearchInput
            value={query}
            onChange={onSearch}
            placeholder="Search"
            size={toolbarFill ? 'comfortable' : 'default'}
            className={
              toolbarFill ? 'min-w-0 flex-1' : filters ? 'w-[260px] max-w-full' : 'w-[350px] max-w-full'
            }
          />
          {toolbarFill ? <div className="flex min-w-0 flex-1 items-center gap-[12px]">{filters}</div> : filters}
        </div>

        {(onExportPdf || onExportCsv) && (
          <div className="flex shrink-0 items-center gap-[12px]">
            {onExportPdf && <ExportButton label="PDF" onClick={() => onExportPdf(filtered)} />}
            {onExportCsv && <ExportButton label="CSV" onClick={() => onExportCsv(filtered)} />}
          </div>
        )}
      </div>

      <div className="scroll-thin table-scroll">
        <table className="w-full table-fixed border-collapse" style={{ minWidth }}>
          <colgroup>
            {columns.map((c) => (
              <col key={c.key} style={{ width: c.width }} />
            ))}
          </colgroup>

          <thead className="sticky top-0 z-[1]">
            <tr className="border-y border-[#D8EDFF] bg-[#EFF7FF]">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className="bg-[#EFF7FF] px-[16px] py-[16px] text-left text-[14px] font-semibold leading-[22px] text-[#363636]"
                >
                  {c.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(c.key)}
                      className="flex items-center gap-[5px] transition-colors hover:text-[#0768D2]"
                    >
                      {c.label}
                      <ChevronDown
                        size={14}
                        className={`transition-transform ${
                          sort.key === c.key && sort.dir === 'desc' ? 'rotate-180' : ''
                        } ${sort.key === c.key ? 'text-[#0768D2]' : ''}`}
                      />
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {slice.map((row, index) => (
              <Fragment key={row.id}>
                <tr
                  className={`border border-[#D8EDFF] ${
                    index % 2 === 1 ? 'bg-[rgba(248,248,248,0.9)]' : 'bg-white'
                  }`}
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className="px-[16px] py-[18px] align-middle text-[14px] font-medium leading-[22px] text-[#07121E]"
                    >
                      {cell(row, c)}
                    </td>
                  ))}
                </tr>

                {expanded === row.id && renderExpanded && (
                  <tr className="border border-[#D8EDFF]">
                    <td colSpan={columns.length} className="px-[16px] pb-[18px] pt-[16px]">
                      {renderExpanded(row)}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}

            {slice.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-[16px] py-[48px] text-center text-[14px] text-[#646464]"
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={safePage}
        pageSize={pageSize}
        total={serverTotal ?? filtered.length}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
        pageSizeOptions={pageSizeOptions}
      />
    </div>
  )
}
