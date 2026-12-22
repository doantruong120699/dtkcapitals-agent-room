import type { AgentId } from '../types'

export const AGENT_COLORS: Record<AgentId, string> = {
  'ba-lead': '#2563EB',
  'ba-be': '#7C3AED',
  'ba-fe': '#EC4899',
  'ba-mobile': '#F97316',
  'dev-lead': '#8B5CF6',
  'dev-be': '#10B981',
  'dev-fe': '#06B6D4',
  'dev-mobile': '#84CC16',
  'tester': '#F59E0B',
  'devops': '#EF4444',
  'ui-ux-designer': '#A855F7',
}

export const AGENT_NAMES: Record<AgentId, string> = {
  'ba-lead': 'BA Lead',
  'ba-be': 'BA BE',
  'ba-fe': 'BA FE',
  'ba-mobile': 'BA Mobile',
  'dev-lead': 'Dev Lead',
  'dev-be': 'Dev BE',
  'dev-fe': 'Dev FE',
  'dev-mobile': 'Dev Mobile',
  'tester': 'Tester',
  'devops': 'DevOps',
  'ui-ux-designer': 'UI/UX Designer',
}

export const AGENT_ICONS: Record<AgentId, string> = {
  'ba-lead': 'UserCheck',
  'ba-be': 'Database',
  'ba-fe': 'Layout',
  'ba-mobile': 'Smartphone',
  'dev-lead': 'GitBranch',
  'dev-be': 'Code2',
  'dev-fe': 'Palette',
  'dev-mobile': 'TabletSmartphone',
  'tester': 'TestTube',
  'devops': 'Server',
  'ui-ux-designer': 'Figma',
}

export const PRIORITY_COLORS: Record<string, string> = {
  'P1': 'bg-red-600',
  'P2': 'bg-orange-500',
  'P3': 'bg-yellow-500',
  'P4': 'bg-gray-500',
}

export const EVENT_TYPE_ICONS: Record<string, string> = {
  'chat': 'MSG',
  'tool_use': 'TOOL',
  'task_claim': 'CLAIM',
  'task_complete': 'DONE',
  'error': 'ERR',
  'state_change': 'STATE',
}

export const WS_RECONNECT_MAX_DELAY = 10000
export const TASK_REFRESH_INTERVAL = 30000
export const SPEECH_BUBBLE_DURATION = 5000
export const TOAST_DURATION = 5000
