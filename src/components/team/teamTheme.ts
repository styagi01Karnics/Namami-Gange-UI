import { ico } from '../ui/Ico'

/**
 * One accent colour per Team Management tab, driving the tab pill and the
 * heading tile beneath it — same idea as STP Management's section theme.
 */
export const TEAM_THEME = {
  'User Management': {
    color: '#0768D2',
    icon: ico('fluent:people-team-16-filled'),
    blurb: 'Manage user accounts, roles, access, and verification details',
  },
  'Role Management': {
    color: '#7C3AED',
    icon: ico('fluent:person-ribbon-16-filled'),
    blurb: 'Define roles, permissions, and access levels for different users.',
  },
  'Audit Logs': {
    color: '#EA580C',
    icon: ico('fluent:history-24-filled'),
    blurb: 'Track all team management activities, role changes, and member updates for complete accountability',
  },
}

export const teamTheme = (tab: string) => TEAM_THEME[tab] ?? TEAM_THEME['User Management']

/** Accent at a given opacity, as an 8-digit hex suffix. */
export const tint = (color: string, alpha: number) =>
  `${color}${Math.round(alpha * 255).toString(16).padStart(2, '0').toUpperCase()}`

/** Role and action labels carry a pill tone of their own. */
export const ROLE_TONE = {
  'Super Admin': 'ok',
  'Content Manager': 'violet',
  Vendor: 'warn',
  'Field Volunteer': 'brand',
  Viewer: 'slate',
}

export const ACTION_TONE: Record<string, 'ok' | 'warn' | 'danger' | 'slate' | 'brand' | 'orange' | 'violet'> = {
  // UI Display labels
  'Role Updated': 'violet',
  'Role Change': 'violet',
  'Permission Change': 'violet',
  'User Removed': 'danger',
  'User Deleted': 'danger',
  'Status Change': 'warn',
  'Member Added': 'ok',
  'User Created': 'ok',
  'Login': 'brand',
  'Logout': 'slate',
  'Login Failed': 'danger',
  'Password Change': 'warn',
  'Create': 'ok',
  'Update': 'violet',
  'Delete': 'danger',
  'View': 'slate',
  'Export': 'brand',
  'Assign': 'brand',
  // Backend Enum values
  ROLE_CHANGE: 'violet',
  PERMISSION_CHANGE: 'violet',
  STATUS_CHANGE: 'warn',
  CREATE: 'ok',
  UPDATE: 'violet',
  DELETE: 'danger',
  LOGIN: 'brand',
  LOGOUT: 'slate',
  LOGIN_FAILED: 'danger',
  PASSWORD_CHANGE: 'warn',
  VIEW: 'slate',
  EXPORT: 'brand',
  ASSIGN: 'brand',
  OTHER: 'slate',
}

export const getActionTone = (action?: string) => {
  if (!action) return 'slate'
  return ACTION_TONE[action] || ACTION_TONE[action.toUpperCase()] || 'slate'
}
