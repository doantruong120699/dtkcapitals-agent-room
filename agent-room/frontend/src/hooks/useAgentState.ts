// @refresh reset
import { useState, useEffect, useRef, useCallback } from 'react'
import { useAgentStore } from '../stores/agentStore'
import { useChatStore } from '../stores/chatStore'
import { AGENT_POSITIONS, DESK_POSITIONS } from '../lib/isometric'
import type { AgentId } from '../types'

interface SpeechBubbleState {
  content: string
  visible: boolean
}

interface DeliveryAnimation {
  from: AgentId
  to: AgentId
  onComplete: () => void
}

export interface IdleActivity {
  emoji: string
  label: string
  zone: string
}

const ALL_AGENT_IDS: AgentId[] = ['ba-lead', 'ba-be', 'ba-fe', 'ba-mobile', 'dev-lead', 'dev-be', 'dev-fe', 'dev-mobile', 'tester', 'devops', 'ui-ux-designer']

// Office zones — named locations agents can visit when idle
const OFFICE_ZONES: Record<string, { x: number; y: number }> = {
  'coffee-machine': { x: 13, y: 7 },
  'bathroom':       { x: 0.8, y: 4 },
  'arcade':         { x: 14, y: 5 },
  'sofa':           { x: 5, y: 8.5 },
  'vending':        { x: 0.8, y: 7 },
  'whiteboard':     { x: 13, y: 2 },
  'bookshelf':      { x: 2, y: 2 },
  'water-cooler':   { x: 2, y: 5 },
  'conference':     { x: 8, y: 5 },
  'window':         { x: 8, y: 9 },
}

// Idle activities with weighted probabilities
const IDLE_ACTIVITIES: { emoji: string; label: string; zone: string; weight: number }[] = [
  { emoji: '☕', label: 'Getting coffee',   zone: 'coffee-machine', weight: 20 },
  { emoji: '🚽', label: 'Bathroom break',   zone: 'bathroom',       weight: 10 },
  { emoji: '🎮', label: 'Playing arcade',   zone: 'arcade',         weight: 15 },
  { emoji: '🛋️', label: 'Chilling on sofa', zone: 'sofa',           weight: 12 },
  { emoji: '🍫', label: 'Getting snacks',   zone: 'vending',        weight: 10 },
  { emoji: '🤔', label: 'At whiteboard',    zone: 'whiteboard',     weight: 8 },
  { emoji: '📚', label: 'Reading',          zone: 'bookshelf',      weight: 8 },
  { emoji: '💧', label: 'Drinking water',   zone: 'water-cooler',   weight: 8 },
  { emoji: '💬', label: 'Chatting',         zone: 'colleague',      weight: 15 },
  { emoji: '🪟', label: 'Looking outside',  zone: 'window',         weight: 5 },
]

function pickActivity(): typeof IDLE_ACTIVITIES[0] {
  const totalWeight = IDLE_ACTIVITIES.reduce((s, a) => s + a.weight, 0)
  let roll = Math.random() * totalWeight
  for (const act of IDLE_ACTIVITIES) {
    roll -= act.weight
    if (roll <= 0) return act
  }
  return IDLE_ACTIVITIES[0]
}

function getActivityTarget(activity: typeof IDLE_ACTIVITIES[0], agentId: AgentId): { x: number; y: number } {
  if (activity.zone === 'colleague') {
    const others = ALL_AGENT_IDS.filter(id => id !== agentId)
    const target = others[Math.floor(Math.random() * others.length)]
    const pos = AGENT_POSITIONS[target]
    return { x: pos.x + (Math.random() - 0.5) * 0.6, y: pos.y + (Math.random() - 0.5) * 0.6 }
  }
  const zone = OFFICE_ZONES[activity.zone]
  return { x: zone.x + (Math.random() - 0.5) * 0.4, y: zone.y + (Math.random() - 0.5) * 0.4 }
}

// Work hours: 9:00 - 18:00
const WORK_START = 9
const WORK_END = 18

function isWorkHours(): boolean {
  const h = new Date().getHours()
  return h >= WORK_START && h < WORK_END
}

export function useAgentState() {
  const agents = useAgentStore(s => s.agents)
  const messages = useChatStore(s => s.messages)
  const [speechBubbles, setSpeechBubbles] = useState<Partial<Record<AgentId, SpeechBubbleState>>>({})
  const [activeDelivery, setActiveDelivery] = useState<DeliveryAnimation | null>(null)
  const [openLogs, setOpenLogs] = useState<Set<AgentId>>(new Set())
  const [activityLogs] = useState<Partial<Record<AgentId, any[]>>>({})
  const wanderTimers = useRef<Map<AgentId, ReturnType<typeof setTimeout>>>(new Map())
  const wanderPathTimers = useRef<Map<AgentId, ReturnType<typeof setTimeout>[]>>(new Map())
  const deliveryQueueRef = useRef<{ from: AgentId; targets: AgentId[] }>({ from: 'dev-lead', targets: [] })
  const [wanderPositions, setWanderPositions] = useState<Partial<Record<AgentId, { x: number; y: number }>>>({})
  const [idleActivities, setIdleActivities] = useState<Partial<Record<AgentId, IdleActivity>>>({})
  const [workMode, setWorkMode] = useState(isWorkHours)

  // Boss "Thuan Nguyen" — appears at door, walks to BA Lead to deliver task
  const [bossState, setBossState] = useState<{
    visible: boolean
    position: { x: number; y: number }
    phase: 'entering' | 'at-desk' | 'leaving' | 'hidden'
    message?: string
  }>({ visible: false, position: { x: 8, y: -0.5 }, phase: 'hidden' })
  const bossTimers = useRef<ReturnType<typeof setTimeout>[]>([])

  // Check work hours every minute
  useEffect(() => {
    const interval = setInterval(() => setWorkMode(isWorkHours()), 60_000)
    return () => clearInterval(interval)
  }, [])

  const advanceDeliveryQueue = useCallback(() => {
    const { from, targets } = deliveryQueueRef.current
    if (targets.length === 0) {
      setActiveDelivery(null)
      return
    }
    const [next, ...rest] = targets
    deliveryQueueRef.current = { from, targets: rest }
    setActiveDelivery({
      from,
      to: next,
      onComplete: advanceDeliveryQueue,
    })
  }, [])

  // Show speech bubble when new message arrives from an agent
  useEffect(() => {
    const lastMsg = messages[messages.length - 1]
    if (lastMsg && lastMsg.from !== 'user') {
      const agentId = lastMsg.from as AgentId
      setSpeechBubbles(prev => ({
        ...prev,
        [agentId]: { content: lastMsg.content, visible: true }
      }))
    }
  }, [messages])

  // Boss walks in when user sends a message
  const prevMsgCount = useRef(0)
  useEffect(() => {
    const userMsgs = messages.filter(m => m.from === 'user')
    if (userMsgs.length <= prevMsgCount.current) {
      prevMsgCount.current = userMsgs.length
      return
    }
    prevMsgCount.current = userMsgs.length
    // Don't interrupt ongoing boss animation
    if (bossState.phase !== 'hidden') return

    const lastUserMsg = userMsgs[userMsgs.length - 1]
    const baLeadDesk = DESK_POSITIONS['ba-lead'] ?? { x: 3, y: 2 }

    // Clear old timers
    bossTimers.current.forEach(clearTimeout)
    bossTimers.current = []

    // Phase 1: appear at door
    setBossState({
      visible: true,
      position: { x: 8, y: -0.5 },
      phase: 'entering',
      message: lastUserMsg?.content?.slice(0, 40) || 'New task',
    })

    // Phase 2: walk slowly to BA Lead desk
    bossTimers.current.push(setTimeout(() => {
      setBossState(prev => ({
        ...prev,
        position: { x: baLeadDesk.x + 0.5, y: baLeadDesk.y + 1.8 },
      }))
    }, 300))

    // Phase 3: arrive at desk — show delivery bubble, stay a while
    bossTimers.current.push(setTimeout(() => {
      setBossState(prev => ({ ...prev, phase: 'at-desk' }))
    }, 4500))

    // Phase 4: walk back to door (slowly)
    bossTimers.current.push(setTimeout(() => {
      setBossState(prev => ({
        ...prev,
        phase: 'leaving',
        position: { x: 8, y: -0.5 },
        message: undefined,
      }))
    }, 8000))

    // Phase 5: disappear after walking out
    bossTimers.current.push(setTimeout(() => {
      setBossState({ visible: false, position: { x: 8, y: -0.5 }, phase: 'hidden' })
    }, 12000))

    return () => {
      bossTimers.current.forEach(clearTimeout)
      bossTimers.current = []
    }
  }, [messages]) // eslint-disable-line react-hooks/exhaustive-deps

  // Detect delivering state -> parse comma-separated targets -> sequential queue
  useEffect(() => {
    Object.entries(agents).forEach(([agentId, state]) => {
      if (state.state === 'delivering' && state.detail?.startsWith('to:')) {
        const targetStr = state.detail.slice(3)
        const targets = targetStr.split(',').map(t => t.trim() as AgentId).filter(Boolean)
        if (targets.length === 0) return
        const from = agentId as AgentId
        const [first, ...rest] = targets
        deliveryQueueRef.current = { from, targets: rest }
        setActiveDelivery({
          from,
          to: first,
          onComplete: advanceDeliveryQueue,
        })
      }
    })
  }, [agents, advanceDeliveryQueue])

  const prevStates = useRef<Record<string, string>>({})

  // Idle activities: when agent becomes idle, after a pause pick an activity
  useEffect(() => {
    Object.entries(agents).forEach(([agentId, entry]) => {
      const id = agentId as AgentId
      const prevState = prevStates.current[id]
      const curState = entry.state

      if (prevState === curState) return
      prevStates.current[id] = curState

      if (curState === 'idle') {
        // During work hours: agents stay at desk, no wandering
        if (workMode) return

        if (!wanderTimers.current.has(id)) {
          const patience = 3000 + Math.random() * 7000
          const timer = setTimeout(() => {
            const current = useAgentStore.getState().agents[id]
            if (current?.state !== 'idle' || isWorkHours()) {
              wanderTimers.current.delete(id)
              return
            }

            // Pick an activity
            const activity = pickActivity()
            const target = getActivityTarget(activity, id)

            useAgentStore.getState().setState(id, 'wandering')
            setIdleActivities(prev => ({ ...prev, [id]: { emoji: activity.emoji, label: activity.label, zone: activity.zone } }))

            const pathTimers: ReturnType<typeof setTimeout>[] = []

            // Walk to activity location
            const walkTime = 1500 + Math.random() * 1000
            pathTimers.push(setTimeout(() => {
              setWanderPositions(prev => ({ ...prev, [id]: target }))
            }, 200))

            // Stay at location (doing the activity)
            const stayDuration = 4000 + Math.random() * 8000

            // Maybe do a second activity
            const doSecond = Math.random() < 0.35
            let totalTime = walkTime + stayDuration

            if (doSecond) {
              const activity2 = pickActivity()
              const target2 = getActivityTarget(activity2, id)
              pathTimers.push(setTimeout(() => {
                setIdleActivities(prev => ({ ...prev, [id]: { emoji: activity2.emoji, label: activity2.label, zone: activity2.zone } }))
                setWanderPositions(prev => ({ ...prev, [id]: target2 }))
              }, totalTime))
              totalTime += 1500 + 3000 + Math.random() * 5000
            }

            // Return home
            const returnDelay = totalTime + 800 + Math.random() * 1200
            pathTimers.push(setTimeout(() => {
              setWanderPositions(prev => {
                const next = { ...prev }
                delete next[id]
                return next
              })
              setIdleActivities(prev => {
                const next = { ...prev }
                delete next[id]
                return next
              })
              useAgentStore.getState().setState(id, 'idle')
              wanderPathTimers.current.delete(id)
            }, returnDelay))

            wanderPathTimers.current.set(id, pathTimers)
            wanderTimers.current.delete(id)
          }, patience)
          wanderTimers.current.set(id, timer)
        }
      } else if (curState === 'wandering') {
        // Managed by timer above
      } else {
        // Agent is working/waiting/delivering/error — cancel all wander stuff
        const timer = wanderTimers.current.get(id)
        if (timer) { clearTimeout(timer); wanderTimers.current.delete(id) }

        const pathTimers = wanderPathTimers.current.get(id)
        if (pathTimers) {
          pathTimers.forEach(clearTimeout)
          wanderPathTimers.current.delete(id)
        }

        setWanderPositions(prev => {
          if (!prev[id]) return prev
          const next = { ...prev }
          delete next[id]
          return next
        })
        setIdleActivities(prev => {
          if (!prev[id]) return prev
          const next = { ...prev }
          delete next[id]
          return next
        })
      }
    })
  }, [agents, workMode])

  // Team chatter: idle agents occasionally show chat bubbles with colleagues
  const TEAM_CHATS: Record<string, string[]> = {
    'ba-lead': ['@ba-be check backend APIs', '@ba-fe check the UI flow', 'Reviewing requirements...', 'Writing specs...'],
    'ba-be': ['Found the endpoint', 'Checking models...', 'API looks good 👍', '@ba-lead here\'s the report'],
    'ba-fe': ['UI components look clean', 'Checking styles...', '@ba-lead frontend ready', 'Running audit...'],
    'ba-mobile': ['Checking app screens 📱', 'Comparing with web...', '@ba-lead mobile report ready', 'Reading Expo docs...'],
    'dev-lead': ['@dev-be take this task', '@dev-fe fix the layout', 'Reviewing PRs...', 'Updating Beads...'],
    'dev-be': ['Writing tests...', 'API endpoint done ✅', 'Fixing migration...', '@dev-lead PR ready'],
    'dev-fe': ['Component built 🎨', 'Fixing responsive...', '@dev-lead pushed code', 'npm run build ✓'],
    'dev-mobile': ['Screen built 📱', 'Testing on Android...', '@dev-lead pushed code', 'expo-doctor ✓'],
    'tester': ['Running test suite...', 'All tests passing ✅', 'Found a bug 🐛', 'E2E looks good'],
    'devops': ['Pipeline green ✅', 'Deploying to dev...', 'PR merged 🎉', 'Checking CI...'],
    'ui-ux-designer': ['Designing UI...', 'Checking responsive...', 'Updating Beads...', 'Running audit...'],
  }
  const chatterTimers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => {
    chatterTimers.current.forEach(clearTimeout)
    chatterTimers.current = []

    ALL_AGENT_IDS.forEach(id => {
      const scheduleChat = () => {
        const delay = 8000 + Math.random() * 20000
        const timer = setTimeout(() => {
          const agent = useAgentStore.getState().agents[id]
          if (agent?.state === 'idle' || agent?.state === 'working') {
            const lines = TEAM_CHATS[id] || ['...']
            const line = lines[Math.floor(Math.random() * lines.length)]
            setSpeechBubbles(prev => ({ ...prev, [id]: { content: line, visible: true } }))
            // Hide after a few seconds
            const hideTimer = setTimeout(() => {
              setSpeechBubbles(prev => {
                if (prev[id]?.content !== line) return prev
                return { ...prev, [id]: { content: '', visible: false } }
              })
            }, 4000 + Math.random() * 3000)
            chatterTimers.current.push(hideTimer)
          }
          scheduleChat()
        }, delay)
        chatterTimers.current.push(timer)
      }
      scheduleChat()
    })
    return () => {
      chatterTimers.current.forEach(clearTimeout)
      chatterTimers.current = []
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleActivityLog = useCallback((agentId: AgentId) => {
    setOpenLogs(prev => {
      const next = new Set(prev)
      if (next.has(agentId)) next.delete(agentId)
      else next.add(agentId)
      return next
    })
  }, [])

  return { agents, speechBubbles, activeDelivery, toggleActivityLog, activityLogs, openLogs, wanderPositions, idleActivities, workMode, bossState }
}
