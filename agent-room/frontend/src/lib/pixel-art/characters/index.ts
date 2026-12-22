import { baCharacter } from './ba'
import { devLeadCharacter } from './dev-lead'
import { devCharacter } from './dev'
import { testerCharacter } from './tester'
import { devopsCharacter } from './devops'
import { uiUxDesignerCharacter } from './ui-ux-designer'
import type { AgentId, CharacterData } from '../types'

// BA variants — reuse BA character with different palettes
const baLeadCharacter: CharacterData = {
  ...baCharacter,
  agentId: 'ba-lead' as AgentId,
  displayName: 'BA Lead',
  palette: [
    '#F5D0B5', // 0: skin light
    '#E8A87C', // 1: skin shadow
    '#2563EB', // 2: deeper blue blouse (was #4A90D9)
    '#1D4ED8', // 3: dark blue trim (was #2C5F8A)
    '#1A1A2E', // 4: navy hair dark
    '#FFFFFF', // 5: white
    '#3D2B1F', // 6: dark brown hair
    '#F59E0B', // 7: gold accessory
    '#EF4444', // 8: red error
    '#000000', // 9: black
  ],
}
const baBeCharacter: CharacterData = {
  ...baCharacter,
  agentId: 'ba-be' as AgentId,
  displayName: 'BA BE',
  palette: [
    '#F5D0B5', // 0: skin light
    '#E8A87C', // 1: skin shadow
    '#7C3AED', // 2: purple blouse
    '#6D28D9', // 3: dark purple trim
    '#1A1A2E', // 4: navy hair dark
    '#FFFFFF', // 5: white
    '#3D2B1F', // 6: dark brown hair
    '#F0C040', // 7: gold accessory
    '#EF4444', // 8: red error
    '#000000', // 9: black
  ],
}
const baFeCharacter: CharacterData = {
  ...baCharacter,
  agentId: 'ba-fe' as AgentId,
  displayName: 'BA FE',
  palette: [
    '#F5D0B5', // 0: skin light
    '#E8A87C', // 1: skin shadow
    '#EC4899', // 2: pink blouse
    '#DB2777', // 3: dark pink trim
    '#1A1A2E', // 4: navy hair dark
    '#FFFFFF', // 5: white
    '#3D2B1F', // 6: dark brown hair
    '#F0C040', // 7: gold accessory
    '#EF4444', // 8: red error
    '#000000', // 9: black
  ],
}
const baMobileCharacter: CharacterData = {
  ...baCharacter,
  agentId: 'ba-mobile' as AgentId,
  displayName: 'BA Mobile',
  palette: [
    '#F5D0B5', // 0: skin light
    '#E8A87C', // 1: skin shadow
    '#F97316', // 2: orange blouse
    '#EA580C', // 3: dark orange trim
    '#1A1A2E', // 4: navy hair dark
    '#FFFFFF', // 5: white
    '#3D2B1F', // 6: dark brown hair
    '#F0C040', // 7: gold accessory
    '#EF4444', // 8: red error
    '#000000', // 9: black
  ],
}

// dev-be reuses dev character with different display name
const devBeCharacter: CharacterData = { ...devCharacter, agentId: 'dev-be' as AgentId, displayName: 'Dev BE' }
// dev-fe: create a cyan-tinted variant of dev character
const devFeCharacter: CharacterData = {
  ...devCharacter,
  agentId: 'dev-fe' as AgentId,
  displayName: 'Dev FE',
  palette: [
    '#F5D0B5', // 0: skin light
    '#D4A574', // 1: skin shadow
    '#06B6D4', // 2: cyan main (was green)
    '#0891B2', // 3: dark cyan (was dark green)
    '#5B3A1A', // 4: hair brown
    '#FFFFFF', // 5: white
    '#374151', // 6: dark gray
    '#1F2937', // 7: glasses frame
    '#EF4444', // 8: red error
    '#000000', // 9: black
  ],
}
const devMobileCharacter: CharacterData = {
  ...devCharacter,
  agentId: 'dev-mobile' as AgentId,
  displayName: 'Dev Mobile',
  palette: [
    '#F5D0B5', // 0: skin light
    '#D4A574', // 1: skin shadow
    '#84CC16', // 2: lime main
    '#65A30D', // 3: dark lime
    '#5B3A1A', // 4: hair brown
    '#FFFFFF', // 5: white
    '#374151', // 6: dark gray
    '#1F2937', // 7: glasses frame
    '#EF4444', // 8: red error
    '#000000', // 9: black
  ],
}

export const CHARACTER_MAP: Partial<Record<AgentId, CharacterData>> = {
  'ba-lead': baLeadCharacter,
  'ba-be': baBeCharacter,
  'ba-fe': baFeCharacter,
  'ba-mobile': baMobileCharacter,
  'dev-lead': devLeadCharacter,
  'dev-be': devBeCharacter,
  'dev-fe': devFeCharacter,
  'dev-mobile': devMobileCharacter,
  'tester': testerCharacter,
  'devops': devopsCharacter,
  'ui-ux-designer': uiUxDesignerCharacter,
}

export type { AgentId, CharacterData }
