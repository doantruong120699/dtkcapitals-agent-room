// @refresh reset
import React, { useRef, useState, useEffect } from 'react'
import RoomBackground from './RoomBackground'
import AgentCharacter from './AgentCharacter'
import SpeechBubble from './SpeechBubble'
import ActivityLog from './ActivityLog'
import TaskDelivery from './TaskDelivery'
import { useAgentState } from '../../hooks/useAgentState'
import { agentToScreenPos, cartToIso, getRoomOffset } from '../../lib/isometric'
import { AGENT_COLORS, AGENT_NAMES } from '../../lib/constants'
import type { AgentId, AgentState } from '../../types'

// CSS transition duration for agent position animations (ms)
const WALK_TRANSITION_MS = 1800

export default function IsometricRoom() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 })
  const { agents, speechBubbles, activeDelivery, toggleActivityLog, activityLogs, openLogs, wanderPositions, idleActivities, workMode, bossState } = useAgentState()

  // Real-time clock
  const [clock, setClock] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  // Display state per agent: lags behind actual state when agent is walking back to desk
  const [displayStates, setDisplayStates] = useState<Partial<Record<AgentId, AgentState>>>({})
  const displayStateTimers = useRef<Map<AgentId, ReturnType<typeof setTimeout>>>(new Map())

  useEffect(() => {
    Object.entries(agents).forEach(([agentId, agentState]) => {
      const id = agentId as AgentId
      const prevDisplay = displayStates[id]
      const actualState = agentState?.state

      if (prevDisplay === 'wandering' && (actualState === 'working' || actualState === 'waiting')) {
        if (!displayStateTimers.current.has(id)) {
          const timer = setTimeout(() => {
            setDisplayStates(prev => ({ ...prev, [id]: actualState }))
            displayStateTimers.current.delete(id)
          }, WALK_TRANSITION_MS)
          displayStateTimers.current.set(id, timer)
        }
      } else if (actualState !== prevDisplay) {
        const pending = displayStateTimers.current.get(id)
        if (pending) {
          clearTimeout(pending)
          displayStateTimers.current.delete(id)
        }
        setDisplayStates(prev => ({ ...prev, [id]: actualState }))
      }
    })
  }, [agents]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      displayStateTimers.current.forEach(clearTimeout)
      displayStateTimers.current.clear()
    }
  }, [])

  useEffect(() => {
    if (!containerRef.current) return
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      setDimensions({ width, height })
    })
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  const agentIds: AgentId[] = ['ba-lead', 'ba-be', 'ba-fe', 'ba-mobile', 'dev-lead', 'dev-be', 'dev-fe', 'dev-mobile', 'tester', 'devops', 'ui-ux-designer']

  function getAgentPos(agentId: AgentId) {
    const wanderTarget = wanderPositions[agentId]
    if (wanderTarget) {
      const { isoX, isoY } = cartToIso(wanderTarget.x, wanderTarget.y)
      const offset = getRoomOffset(dimensions.width, dimensions.height)
      return { x: offset.x + isoX, y: offset.y + isoY }
    }
    return agentToScreenPos(agentId, dimensions.width, dimensions.height)
  }

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', backgroundColor: '#1a1d30' }}>
      {/* Layer 1: Canvas background */}
      <RoomBackground width={dimensions.width} height={dimensions.height} />

      {/* Layer 2: Agent characters */}
      {agentIds.map(agentId => {
        const pos = getAgentPos(agentId)
        const agentState = agents[agentId]
        const displayState = displayStates[agentId] ?? agentState?.state ?? 'idle'
        const activity = idleActivities[agentId]
        const hasWorkLabel = agentState?.detail && (displayState === 'working' || displayState === 'waiting')
        const hasActivityLabel = displayState === 'wandering' && activity

        return (
          <React.Fragment key={agentId}>
            <div style={{
              position: 'absolute',
              left: pos.x,
              top: pos.y,
              transition: 'left 1.8s cubic-bezier(0.25, 0.1, 0.25, 1), top 1.8s cubic-bezier(0.25, 0.1, 0.25, 1)',
              zIndex: Math.round(pos.y),
              pointerEvents: 'none',
              transform: 'translate(-50%, -100%)',
            }}>
              <AgentCharacter
                agentId={agentId}
                state={displayState}
                position={{ x: 0, y: 0 }}
                color={AGENT_COLORS[agentId]}
                name={AGENT_NAMES[agentId]}
                onClick={() => toggleActivityLog(agentId)}
              />
            </div>

            {/* Layer A: Work status label */}
            {hasWorkLabel && (
              <div style={{
                position: 'absolute',
                left: pos.x,
                top: pos.y - 115,
                transform: 'translateX(-50%)',
                transition: 'left 1.8s cubic-bezier(0.25, 0.1, 0.25, 1), top 1.8s cubic-bezier(0.25, 0.1, 0.25, 1)',
                pointerEvents: 'none',
                maxWidth: 220,
                zIndex: Math.round(pos.y) + 1,
                animation: 'fadeSlideIn 0.3s ease-out',
              }}>
                <div style={{
                  background: 'rgba(17,24,39,0.95)',
                  border: `1px solid ${AGENT_COLORS[agentId]}50`,
                  borderRadius: 8,
                  padding: '5px 10px',
                  fontSize: 11,
                  color: '#e5e7eb',
                  textAlign: 'center',
                  boxShadow: `0 2px 12px ${AGENT_COLORS[agentId]}25`,
                  backdropFilter: 'blur(4px)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center' }}>
                    <span style={{
                      display: 'inline-block',
                      width: 6, height: 6,
                      borderRadius: '50%',
                      backgroundColor: AGENT_COLORS[agentId],
                      animation: 'pulse 1.5s ease-in-out infinite',
                      boxShadow: `0 0 6px ${AGENT_COLORS[agentId]}`,
                    }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>
                      {agentState!.detail}
                    </span>
                  </div>
                </div>
                <div style={{ width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: `5px solid ${AGENT_COLORS[agentId]}50`, margin: '0 auto' }} />
              </div>
            )}

            {/* Layer A-alt: Idle activity — floating emoji + label */}
            {hasActivityLabel && (
              <>
                {/* Big bouncing emoji */}
                <div style={{
                  position: 'absolute',
                  left: pos.x,
                  top: pos.y - 120,
                  transform: 'translateX(-50%)',
                  transition: 'left 1.8s cubic-bezier(0.25, 0.1, 0.25, 1), top 1.8s cubic-bezier(0.25, 0.1, 0.25, 1)',
                  pointerEvents: 'none',
                  zIndex: Math.round(pos.y) + 2,
                  fontSize: 22,
                  textAlign: 'center',
                  animation: 'activityBounce 1.5s ease-in-out infinite',
                  filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.5))',
                }}>
                  {activity!.emoji}
                </div>
                {/* Label */}
                <div style={{
                  position: 'absolute',
                  left: pos.x,
                  top: pos.y - 95,
                  transform: 'translateX(-50%)',
                  transition: 'left 1.8s cubic-bezier(0.25, 0.1, 0.25, 1), top 1.8s cubic-bezier(0.25, 0.1, 0.25, 1)',
                  pointerEvents: 'none',
                  zIndex: Math.round(pos.y) + 1,
                }}>
                  <div style={{
                    background: 'rgba(17,24,39,0.9)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: 10,
                    padding: '2px 8px',
                    fontSize: 10,
                    color: '#d1d5db',
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                  }}>
                    {activity!.label}
                  </div>
                </div>
              </>
            )}

            {/* Layer B: Speech bubble */}
            <SpeechBubble
              content={speechBubbles[agentId]?.content ?? ''}
              visible={!!speechBubbles[agentId]?.visible}
              position={{ x: pos.x, y: pos.y - (hasWorkLabel ? 150 : 95) }}
            />
            <ActivityLog
              agentId={agentId}
              events={activityLogs[agentId] ?? []}
              visible={openLogs.has(agentId)}
              position={pos}
            />
          </React.Fragment>
        )
      })}

      {/* Layer 3: Active delivery animation */}
      {activeDelivery && (
        <TaskDelivery
          fromAgent={activeDelivery.from}
          toAgent={activeDelivery.to}
          color={AGENT_COLORS[activeDelivery.from]}
          name={AGENT_NAMES[activeDelivery.from]}
          canvasWidth={dimensions.width}
          canvasHeight={dimensions.height}
          onComplete={activeDelivery.onComplete}
        />
      )}

      {/* Layer 4: Boss "Thuan Nguyen" — walks in to deliver tasks */}
      {bossState.visible && (() => {
        const { isoX, isoY } = cartToIso(bossState.position.x, bossState.position.y)
        const off = getRoomOffset(dimensions.width, dimensions.height)
        const bx = off.x + isoX, by = off.y + isoY
        return (
          <>
            {/* Boss character */}
            <div style={{
              position: 'absolute',
              left: bx,
              top: by,
              transform: 'translate(-50%, -100%)',
              transition: 'left 4s cubic-bezier(0.25, 0.1, 0.25, 1), top 4s cubic-bezier(0.25, 0.1, 0.25, 1)',
              zIndex: 9000,
              pointerEvents: 'none',
            }}>
              {/* Boss body — suited figure */}
              <div style={{
                width: 48, height: 64,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end',
              }}>
                {/* Head */}
                <div style={{
                  width: 20, height: 20, borderRadius: '50%',
                  background: '#FBBF24',
                  border: '2px solid #F59E0B',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, fontWeight: 900, color: '#78350F',
                }}>TN</div>
                {/* Body (suit) */}
                <div style={{
                  width: 28, height: 28, marginTop: -2,
                  background: 'linear-gradient(180deg, #1E293B, #0F172A)',
                  borderRadius: '6px 6px 2px 2px',
                  border: '1px solid #334155',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {/* Tie */}
                  <div style={{
                    width: 0, height: 0,
                    borderLeft: '3px solid transparent', borderRight: '3px solid transparent',
                    borderTop: '10px solid #DC2626',
                  }} />
                </div>
                {/* Legs */}
                <div style={{ display: 'flex', gap: 4, marginTop: -1 }}>
                  <div style={{ width: 8, height: 12, background: '#1E293B', borderRadius: '0 0 2px 2px' }} />
                  <div style={{ width: 8, height: 12, background: '#1E293B', borderRadius: '0 0 2px 2px' }} />
                </div>
              </div>
              {/* Name label */}
              <div style={{
                textAlign: 'center', fontSize: 9, fontWeight: 700,
                color: '#FBBF24',
                background: 'rgba(15,23,42,0.85)',
                borderRadius: 4, padding: '1px 6px', marginTop: 2,
                whiteSpace: 'nowrap',
              }}>
                👔 Thuan Nguyen
              </div>
            </div>

            {/* Task delivery bubble (when at desk) */}
            {bossState.phase === 'at-desk' && bossState.message && (
              <div style={{
                position: 'absolute',
                left: bx,
                top: by - 90,
                transform: 'translateX(-50%)',
                transition: 'left 4s cubic-bezier(0.25, 0.1, 0.25, 1), top 4s cubic-bezier(0.25, 0.1, 0.25, 1)',
                zIndex: 9001,
                pointerEvents: 'none',
                animation: 'fadeSlideIn 0.3s ease-out',
              }}>
                <div style={{
                  background: 'rgba(245,158,11,0.95)',
                  borderRadius: 10,
                  padding: '5px 12px',
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#1E293B',
                  maxWidth: 200,
                  textAlign: 'center',
                  boxShadow: '0 4px 16px rgba(245,158,11,0.3)',
                }}>
                  📋 {bossState.message}...
                </div>
                <div style={{
                  width: 0, height: 0, margin: '0 auto',
                  borderLeft: '6px solid transparent', borderRight: '6px solid transparent',
                  borderTop: '6px solid rgba(245,158,11,0.95)',
                }} />
              </div>
            )}

            {/* Entering/leaving indicator */}
            {bossState.phase === 'entering' && (
              <div style={{
                position: 'absolute', left: bx, top: by - 80,
                transform: 'translateX(-50%)',
                zIndex: 9001, pointerEvents: 'none',
                fontSize: 16,
                animation: 'activityBounce 1s ease-in-out infinite',
              }}>
                🚶
              </div>
            )}
          </>
        )
      })()}

      {/* Layer 5: Clock + Work mode indicator (top-right corner) */}
      <div style={{
        position: 'absolute', top: 12, right: 12,
        display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6,
        pointerEvents: 'none', zIndex: 9999,
      }}>
        {/* Digital clock */}
        <div style={{
          background: 'rgba(15,23,42,0.9)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 10,
          padding: '6px 14px',
          fontFamily: 'monospace',
          fontSize: 20,
          fontWeight: 700,
          color: '#e2e8f0',
          letterSpacing: 2,
          textShadow: '0 0 8px rgba(99,102,241,0.4)',
        }}>
          {clock.getHours().toString().padStart(2, '0')}
          <span style={{ opacity: clock.getSeconds() % 2 === 0 ? 1 : 0.3 }}>:</span>
          {clock.getMinutes().toString().padStart(2, '0')}
        </div>
        {/* Work mode badge */}
        <div style={{
          background: workMode ? 'rgba(16,185,129,0.15)' : 'rgba(139,92,246,0.15)',
          border: `1px solid ${workMode ? 'rgba(16,185,129,0.4)' : 'rgba(139,92,246,0.4)'}`,
          borderRadius: 8,
          padding: '3px 10px',
          fontSize: 11,
          fontWeight: 600,
          color: workMode ? '#6ee7b7' : '#c4b5fd',
          display: 'flex', alignItems: 'center', gap: 5,
        }}>
          <span style={{
            width: 6, height: 6, borderRadius: '50%',
            backgroundColor: workMode ? '#10B981' : '#8B5CF6',
            boxShadow: `0 0 6px ${workMode ? '#10B981' : '#8B5CF6'}`,
            animation: workMode ? 'none' : 'pulse 2s ease-in-out infinite',
          }} />
          {workMode ? '🏢 Working Hours (9-18h)' : '🌙 Off Hours'}
        </div>
      </div>
    </div>
  )
}
