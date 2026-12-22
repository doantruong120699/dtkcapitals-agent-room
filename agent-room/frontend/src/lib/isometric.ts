import type { AgentId } from '../types'

export const TILE_WIDTH = 64
export const TILE_HEIGHT = 32
export const ROOM_WIDTH = 16   // tiles
export const ROOM_HEIGHT = 10  // tiles

// Convert cartesian grid coords to isometric screen pixels
export function cartToIso(x: number, y: number): { isoX: number; isoY: number } {
  return {
    isoX: (x - y) * (TILE_WIDTH / 2),
    isoY: (x + y) * (TILE_HEIGHT / 2),
  }
}

// Convert isometric screen pixels back to cartesian grid coords
export function isoToCart(isoX: number, isoY: number): { x: number; y: number } {
  return {
    x: (isoX / (TILE_WIDTH / 2) + isoY / (TILE_HEIGHT / 2)) / 2,
    y: (isoY / (TILE_HEIGHT / 2) - isoX / (TILE_WIDTH / 2)) / 2,
  }
}

// Offset to center the room in the canvas
export function getRoomOffset(canvasWidth: number, canvasHeight: number): { x: number; y: number } {
  const roomPixelWidth = (ROOM_WIDTH + ROOM_HEIGHT) * (TILE_WIDTH / 2)
  const roomPixelHeight = (ROOM_WIDTH + ROOM_HEIGHT) * (TILE_HEIGHT / 2)
  return {
    x: (canvasWidth - roomPixelWidth) / 2 + roomPixelWidth / 2,
    y: (canvasHeight - roomPixelHeight) / 2 + TILE_HEIGHT,
  }
}

// Desk positions grouped by team role
// Room layout (16x10):
//   BA Team (top-left)     Conference (center)     Dev Team (top-right)
//   ba-lead  ba-be                     dev-mobile  dev-lead  dev-be
//   ba-fe    ba-mobile   ui-ux-designer             dev-fe
//
//                    tester          devops
//                         Ops Team (bottom)

export const DESK_POSITIONS: Record<AgentId, { x: number; y: number }> = {
  // BA Team — top-left cluster
  'ba-lead': { x: 3, y: 2 },
  'ba-be':   { x: 5, y: 2 },
  'ba-fe':   { x: 3, y: 4 },
  'ba-mobile': { x: 5, y: 4 },
  // Dev Team — top-right cluster
  'dev-lead': { x: 11, y: 2 },
  'dev-be':   { x: 13, y: 2 },
  'dev-fe':   { x: 11, y: 4 },
  'dev-mobile': { x: 9, y: 2 }, // (13, 4) is blocked by the arcade machine
  // Ops Team — bottom center
  'tester':   { x: 5, y: 7 },
  'devops':   { x: 10, y: 7 },
  // Design Team — center
  'ui-ux-designer': { x: 7, y: 4 },
}

// Agent sits in front of desk (offset in y toward camera)
// +1.3y places the character clearly in front, not overlapping
export const AGENT_POSITIONS: Record<AgentId, { x: number; y: number }> = Object.fromEntries(
  Object.entries(DESK_POSITIONS).map(([id, pos]) => [id, { x: pos.x + 0.3, y: pos.y + 1.3 }])
) as Record<AgentId, { x: number; y: number }>

// Convert desk tile position to screen pixels
export function deskToScreenPos(agentId: AgentId, canvasWidth: number, canvasHeight: number): { x: number; y: number } {
  const tilePos = DESK_POSITIONS[agentId]
  const { isoX, isoY } = cartToIso(tilePos.x, tilePos.y)
  const offset = getRoomOffset(canvasWidth, canvasHeight)
  return { x: offset.x + isoX, y: offset.y + isoY }
}

// Convert agent tile position to screen pixels (for CSS absolute positioning)
export function agentToScreenPos(agentId: AgentId, canvasWidth: number, canvasHeight: number): { x: number; y: number } {
  const tilePos = AGENT_POSITIONS[agentId]
  const { isoX, isoY } = cartToIso(tilePos.x, tilePos.y)
  const offset = getRoomOffset(canvasWidth, canvasHeight)
  return { x: offset.x + isoX, y: offset.y + isoY }
}
