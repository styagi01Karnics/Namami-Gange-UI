import { useMemo, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import PrintDocument from '../components/export/PrintDocument'
import AuditLogsTab from '../components/team/AuditLogsTab'
import RoleManagementTab from '../components/team/RoleManagementTab'
import TeamTabs from '../components/team/TeamTabs'
import UserManagementTab from '../components/team/UserManagementTab'
const TEAM_TABS = ['User Management', 'Role Management', 'Audit Logs']
const ADMIN_ROLE_NAMES = ['Admin', 'Super Admin']
const ADMIN_ONLY_TABS = ['Audit Logs']

export default function TeamManagement() {
  const { can, role } = useAuth()
  const isAdmin = role !== null && ADMIN_ROLE_NAMES.includes(role)
  // Only show team tabs the user's role grants under the team module; admin-only tabs also need an admin role.
  const visibleTeamTabs = useMemo(
    () => TEAM_TABS.filter((label) => can('team', label) && (isAdmin || !ADMIN_ONLY_TABS.includes(label))),
    [can, isAdmin],
  )
  const [selectedTab, setTab] = useState(TEAM_TABS[0])
  const tab = visibleTeamTabs.includes(selectedTab) ? selectedTab : visibleTeamTabs[0]
  const [userRoleFilter, setUserRoleFilter] = useState('All Roles')
  const [printDoc, setPrintDoc] = useState(null)

  const exportPdf = (title, columns, rows) => setPrintDoc({ id: Date.now(), title, columns, rows })

  const viewRoleUsers = (roleName) => {
    setUserRoleFilter(roleName)
    setTab('User Management')
  }

  return (
    <div className="flex flex-col gap-[16px] pb-[22px]">
      <TeamTabs tabs={visibleTeamTabs} active={tab} onChange={setTab} />

      {tab === 'User Management' && (
        <UserManagementTab
          onExportPdf={exportPdf}
          roleFilter={userRoleFilter}
          onRoleFilterChange={setUserRoleFilter}
        />
      )}
      {tab === 'Role Management' && <RoleManagementTab onViewUsers={viewRoleUsers} />}
      {tab === 'Audit Logs' &&       <AuditLogsTab />}

      {printDoc && (
        <PrintDocument
          key={printDoc.id}
          title={printDoc.title}
          columns={printDoc.columns}
          rows={printDoc.rows}
          onDone={() => setPrintDoc(null)}
        />
      )}
    </div>
  )
}
