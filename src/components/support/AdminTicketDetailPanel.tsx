import { useState } from 'react'
import Button from '../ui/Button'
import { useAuth } from '../../auth/AuthContext'
import TicketConversation from './TicketConversation'
import TicketIssueDetails from './TicketIssueDetails'
import TicketTimeline from './TicketTimeline'
import { ticketCardClass } from './TicketDetailPanel'
import { LastUpdatedCard, PersonCard, TicketIdentity } from './parts'

/**
 * Ticket detail as the support desk sees it — who raised it, who owns it and
 * the two controls that move it along. Data and actions come from the page.
 */
export default function AdminTicketDetailPanel({
  ticket,
  onMarkPending,
  onClose,
  onAssign,
  onSend,
  onDownloadAttachment,
}: {
  ticket: any
  onMarkPending: () => void
  onClose: () => void
  onAssign: (assigneeId: string) => Promise<void>
  onSend: (text: string) => Promise<void>
  onDownloadAttachment: (attachment: any) => void
}) {
  const { can } = useAuth()
  const canManage = can('support', 'Manage Tickets')
  const closed = ticket.status === 'Closed'
  const [assigneeId, setAssigneeId] = useState('')
  const [assigning, setAssigning] = useState(false)

  const submitAssign = async () => {
    const value = assigneeId.trim()
    if (!value) return
    setAssigning(true)
    try {
      await onAssign(value)
      setAssigneeId('')
    } catch {
      // The page shows the error banner and keeps the typed value for a retry.
    } finally {
      setAssigning(false)
    }
  }

  return (
    <div className="flex flex-col gap-[16px] pb-[22px]">
      <div className={ticketCardClass}>
        <div className="flex flex-wrap items-start justify-between gap-[16px]">
          <TicketIdentity ticket={ticket} />

          {canManage && (
          <div className="flex flex-wrap items-center gap-[10px]">
            <input
              type="text"
              aria-label="Assignee ID"
              placeholder="Assignee ID"
              value={assigneeId}
              maxLength={100}
              disabled={closed || assigning}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="h-[36px] w-[160px] rounded-[8px] border border-line bg-white px-[10px] text-[13px] text-ink outline-none focus:border-brand disabled:opacity-60"
            />
            <Button variant="ghost" onClick={submitAssign} disabled={closed || assigning || !assigneeId.trim()}>
              {assigning ? 'Assigning…' : 'Assign'}
            </Button>
            <Button variant="warning" onClick={onMarkPending} disabled={closed}>
              Mark as Pending
            </Button>
            <Button variant="success" onClick={onClose} disabled={closed}>
              {closed ? 'Ticket Closed' : 'Close Ticket'}
            </Button>
          </div>
          )}
        </div>

        <div className="mt-[16px] grid grid-cols-3 gap-[16px]">
          <PersonCard label="Raised By" idLabel="User Code" person={ticket.raisedBy} stretch />
          <PersonCard label="Assigned To" person={ticket.assignedTo} stretch showId={!ticket.assignedTo.userId} />
          <LastUpdatedCard update={ticket.lastUpdate} stretch />
        </div>

        <div className="mt-[16px]">
          <TicketIssueDetails description={ticket.description} attachments={ticket.attachments} />
        </div>
      </div>

      <div className="grid grid-cols-[1.9fr_1fr] items-stretch gap-[16px]">
        <TicketConversation
          violationId={ticket.violationId}
          messages={ticket.conversation}
          onSend={onSend}
          onDownloadAttachment={onDownloadAttachment}
        />
        <TicketTimeline steps={ticket.timeline} />
      </div>
    </div>
  )
}
