import { useRef, useEffect } from 'react'
import { cartToIso, TILE_WIDTH, TILE_HEIGHT, ROOM_WIDTH, ROOM_HEIGHT, getRoomOffset, DESK_POSITIONS } from '../../lib/isometric'
import { AGENT_COLORS } from '../../lib/constants'

interface Props { width: number; height: number }

const WALL_HEIGHT = 80 // pixels tall

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number,
  tw: number, th: number, h: number,
  topColor: string, leftColor: string, rightColor: string,
) {
  ctx.beginPath()
  ctx.moveTo(cx, cy - th); ctx.lineTo(cx + tw, cy); ctx.lineTo(cx, cy + th); ctx.lineTo(cx - tw, cy)
  ctx.closePath(); ctx.fillStyle = topColor; ctx.fill()
  ctx.beginPath()
  ctx.moveTo(cx - tw, cy); ctx.lineTo(cx, cy + th); ctx.lineTo(cx, cy + th + h); ctx.lineTo(cx - tw, cy + h)
  ctx.closePath(); ctx.fillStyle = leftColor; ctx.fill()
  ctx.beginPath()
  ctx.moveTo(cx, cy + th); ctx.lineTo(cx + tw, cy); ctx.lineTo(cx + tw, cy + h); ctx.lineTo(cx, cy + th + h)
  ctx.closePath(); ctx.fillStyle = rightColor; ctx.fill()
}

function drawPlant(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, v: number) {
  const s = size
  ctx.fillStyle = v % 2 === 0 ? '#78350F' : '#4A2810'
  ctx.beginPath()
  ctx.moveTo(cx - s * 0.35, cy + s * 0.1); ctx.lineTo(cx + s * 0.35, cy + s * 0.1)
  ctx.lineTo(cx + s * 0.25, cy + s * 0.6); ctx.lineTo(cx - s * 0.25, cy + s * 0.6)
  ctx.closePath(); ctx.fill()
  ctx.fillStyle = v % 2 === 0 ? '#92400E' : '#5C3310'
  ctx.fillRect(cx - s * 0.4, cy + s * 0.05, s * 0.8, s * 0.1)
  ctx.fillStyle = '#3E2723'
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.13, s * 0.3, s * 0.06, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#5D4037'
  ctx.fillRect(cx - 1.2, cy - s * 0.45, 2.4, s * 0.55)
  const greens = ['#1B5E20', '#2E7D32', '#43A047', '#66BB6A', '#81C784']
  const layers = [{ r: s * 0.6, dy: -s * 0.35 }, { r: s * 0.45, dy: -s * 0.55 }, { r: s * 0.3, dy: -s * 0.72 }]
  layers.forEach((l, i) => {
    ctx.fillStyle = greens[i + v % 2]
    ctx.beginPath(); ctx.ellipse(cx, cy + l.dy, l.r, l.r * 0.7, 0, 0, Math.PI * 2); ctx.fill()
  })
  ctx.fillStyle = greens[4] + '80'
  ctx.beginPath(); ctx.ellipse(cx - s * 0.12, cy - s * 0.68, s * 0.12, s * 0.1, -0.3, 0, Math.PI * 2); ctx.fill()
}

export default function RoomBackground({ width, height }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, width, height)
    const offset = getRoomOffset(width, height)

    function toScreen(x: number, y: number) {
      const { isoX, isoY } = cartToIso(x, y)
      return { x: offset.x + isoX, y: offset.y + isoY }
    }

    // ==========================================
    // 1. WALLS (draw first, behind everything)
    // ==========================================

    // RIGHT WALL (y=0 edge — the top-right edge going down-right)
    {
      const pts: { sx: number; sy: number }[] = []
      for (let x = 0; x <= ROOM_WIDTH; x++) {
        const { x: sx, y: sy } = toScreen(x, 0)
        pts.push({ sx, sy })
      }
      // Wall face
      ctx.beginPath()
      ctx.moveTo(pts[0].sx, pts[0].sy - WALL_HEIGHT)
      pts.forEach(p => ctx.lineTo(p.sx, p.sy - WALL_HEIGHT))
      for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].sx, pts[i].sy)
      ctx.closePath()
      ctx.fillStyle = '#353862'
      ctx.fill()
      // Baseboard
      ctx.beginPath()
      pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy) })
      pts.slice().reverse().forEach((p, i) => {
        if (i === 0) ctx.lineTo(p.sx, p.sy - 8); else ctx.lineTo(p.sx, p.sy - 8)
      })
      ctx.closePath()
      ctx.fillStyle = '#4D5078'
      ctx.fill()
      // Wall panel lines
      for (let x = 0; x <= ROOM_WIDTH; x += 2) {
        const { x: sx, y: sy } = toScreen(x, 0)
        ctx.strokeStyle = '#40436C'
        ctx.lineWidth = 0.5
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - WALL_HEIGHT); ctx.stroke()
      }
      // Top edge trim
      ctx.strokeStyle = '#5A5D80'
      ctx.lineWidth = 2
      ctx.beginPath()
      pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.sx, p.sy - WALL_HEIGHT); else ctx.lineTo(p.sx, p.sy - WALL_HEIGHT) })
      ctx.stroke()
    }

    // LEFT WALL (x=0 edge — the top-left edge going down-left)
    {
      const pts: { sx: number; sy: number }[] = []
      for (let y = 0; y <= ROOM_HEIGHT; y++) {
        const { x: sx, y: sy } = toScreen(0, y)
        pts.push({ sx, sy })
      }
      ctx.beginPath()
      ctx.moveTo(pts[0].sx, pts[0].sy - WALL_HEIGHT)
      pts.forEach(p => ctx.lineTo(p.sx, p.sy - WALL_HEIGHT))
      for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].sx, pts[i].sy)
      ctx.closePath()
      ctx.fillStyle = '#2E3058'
      ctx.fill()
      // Baseboard
      ctx.beginPath()
      pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy) })
      pts.slice().reverse().forEach((p, i) => {
        if (i === 0) ctx.lineTo(p.sx, p.sy - 8); else ctx.lineTo(p.sx, p.sy - 8)
      })
      ctx.closePath()
      ctx.fillStyle = '#454870'
      ctx.fill()
      // Wall panel lines
      for (let y = 0; y <= ROOM_HEIGHT; y += 2) {
        const { x: sx, y: sy } = toScreen(0, y)
        ctx.strokeStyle = '#3A3D60'
        ctx.lineWidth = 0.5
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - WALL_HEIGHT); ctx.stroke()
      }
      // Top edge trim
      ctx.strokeStyle = '#555880'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.sx, p.sy - WALL_HEIGHT); else ctx.lineTo(p.sx, p.sy - WALL_HEIGHT) })
      ctx.stroke()
    }

    // ==========================================
    // 2. WALL DECORATIONS (on the walls)
    // ==========================================

    // WINDOWS on right wall (y=0 edge) — 3 large windows
    {
      const windowTiles = [3, 7, 11]
      windowTiles.forEach(x => {
        const { x: wx, y: wy } = toScreen(x, 0)
        const ww = TILE_WIDTH * 0.8, wh = 36
        const wy0 = wy - WALL_HEIGHT + 16
        // Window frame
        ctx.fillStyle = '#334155'
        ctx.beginPath()
        ctx.roundRect(wx - ww / 2 - 2, wy0 - 2, ww + 4, wh + 4, 2)
        ctx.fill()
        // Sky / night scene
        const grad = ctx.createLinearGradient(wx, wy0, wx, wy0 + wh)
        grad.addColorStop(0, '#0C1445')
        grad.addColorStop(0.6, '#162050')
        grad.addColorStop(1, '#1A2744')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.roundRect(wx - ww / 2, wy0, ww, wh, 1)
        ctx.fill()
        // Moon
        if (x === 7) {
          ctx.fillStyle = '#FDE68A'
          ctx.beginPath(); ctx.arc(wx + 8, wy0 + 8, 4, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#FEF3C7'
          ctx.beginPath(); ctx.arc(wx + 7.5, wy0 + 7.5, 3, 0, Math.PI * 2); ctx.fill()
        }
        // Stars
        const starPositions = [[-10, 6], [-5, 14], [3, 4], [10, 10], [-8, 22], [6, 20], [12, 16], [-3, 28]]
        starPositions.forEach(([dx, dy]) => {
          ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.5})`
          ctx.beginPath(); ctx.arc(wx + dx, wy0 + dy, 0.5 + Math.random() * 0.5, 0, Math.PI * 2); ctx.fill()
        })
        // City skyline silhouette
        ctx.fillStyle = '#0F172A'
        const skyline = wy0 + wh - 8
        ctx.fillRect(wx - ww / 2 + 2, skyline, 4, 8)
        ctx.fillRect(wx - ww / 2 + 8, skyline - 3, 3, 11)
        ctx.fillRect(wx - ww / 2 + 13, skyline + 2, 5, 6)
        ctx.fillRect(wx + 2, skyline - 5, 3, 13)
        ctx.fillRect(wx + 7, skyline - 1, 4, 9)
        ctx.fillRect(wx + 13, skyline + 1, 3, 7)
        // Building windows (tiny yellow dots)
        ctx.fillStyle = '#FDE047'
        ;[[-ww / 2 + 3, skyline + 2], [-ww / 2 + 9, skyline - 1], [3, skyline - 3], [8, skyline + 1]].forEach(([dx, dy]) => {
          ctx.fillRect(wx + dx, dy, 1, 1)
        })
        // Window cross frame
        ctx.strokeStyle = '#475569'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(wx, wy0); ctx.lineTo(wx, wy0 + wh) // vertical
        ctx.moveTo(wx - ww / 2, wy0 + wh / 2); ctx.lineTo(wx + ww / 2, wy0 + wh / 2) // horizontal
        ctx.stroke()
      })
    }

    // CLOCK on back wall
    {
      const { x: cx, y: cy } = toScreen(0, 2)
      const clockY = cy - WALL_HEIGHT + 25
      // Clock face
      ctx.fillStyle = '#F1F5F9'
      ctx.beginPath(); ctx.arc(cx, clockY, 10, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#334155'
      ctx.lineWidth = 1.5
      ctx.stroke()
      // Hour marks
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2
        ctx.fillStyle = '#1F2937'
        ctx.beginPath()
        ctx.arc(cx + Math.cos(a) * 7.5, clockY + Math.sin(a) * 7.5, 0.8, 0, Math.PI * 2)
        ctx.fill()
      }
      // Hands
      const now = new Date()
      const hAngle = ((now.getHours() % 12) / 12) * Math.PI * 2 - Math.PI / 2
      const mAngle = (now.getMinutes() / 60) * Math.PI * 2 - Math.PI / 2
      ctx.strokeStyle = '#1F2937'
      ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.moveTo(cx, clockY); ctx.lineTo(cx + Math.cos(hAngle) * 5, clockY + Math.sin(hAngle) * 5); ctx.stroke()
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(cx, clockY); ctx.lineTo(cx + Math.cos(mAngle) * 7, clockY + Math.sin(mAngle) * 7); ctx.stroke()
      ctx.fillStyle = '#EF4444'
      ctx.beginPath(); ctx.arc(cx, clockY, 1.2, 0, Math.PI * 2); ctx.fill()
    }

    // COMPANY LOGO / poster on left wall
    {
      const { x: cx, y: cy } = toScreen(0, 6)
      const py = cy - WALL_HEIGHT + 20
      // Frame
      ctx.fillStyle = '#475569'
      ctx.beginPath(); ctx.roundRect(cx - 13, py - 1, 26, 20, 3); ctx.fill()
      ctx.fillStyle = '#0F172A'
      ctx.beginPath(); ctx.roundRect(cx - 12, py, 24, 18, 2); ctx.fill()
      ctx.fillStyle = '#3B82F6'
      ctx.font = 'bold 8px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText('AI', cx - 3, py + 10)
      ctx.fillStyle = '#A78BFA'
      ctx.fillText('STACK', cx + 2, py + 17)
    }

    // WC DOOR on left wall (between y=4 and y=5)
    {
      const { x: cx, y: cy } = toScreen(0, 4.5)
      const doorTop = cy - WALL_HEIGHT + 12
      const doorH = WALL_HEIGHT - 18
      const doorW = 18
      // Door frame (bright to stand out)
      ctx.fillStyle = '#64748B'
      ctx.fillRect(cx - doorW / 2 - 3, doorTop - 3, doorW + 6, doorH + 6)
      // Door panel
      const dGrad = ctx.createLinearGradient(cx - doorW / 2, doorTop, cx + doorW / 2, doorTop)
      dGrad.addColorStop(0, '#4B5563')
      dGrad.addColorStop(0.5, '#6B7280')
      dGrad.addColorStop(1, '#4B5563')
      ctx.fillStyle = dGrad
      ctx.beginPath(); ctx.roundRect(cx - doorW / 2, doorTop, doorW, doorH, 1); ctx.fill()
      // Door panels (raised rectangles)
      ctx.fillStyle = '#5B6577'
      ctx.beginPath(); ctx.roundRect(cx - doorW / 2 + 2, doorTop + 4, doorW - 4, doorH / 2 - 6, 1); ctx.fill()
      ctx.beginPath(); ctx.roundRect(cx - doorW / 2 + 2, doorTop + doorH / 2 + 2, doorW - 4, doorH / 2 - 6, 1); ctx.fill()
      // Handle
      ctx.fillStyle = '#D1D5DB'
      ctx.beginPath(); ctx.roundRect(cx + doorW / 2 - 5, doorTop + doorH / 2 - 3, 2, 6, 1); ctx.fill()
      // WC sign
      ctx.fillStyle = '#1D4ED8'
      ctx.beginPath(); ctx.roundRect(cx - 6, doorTop + 6, 12, 10, 2); ctx.fill()
      ctx.fillStyle = '#FFFFFF'
      ctx.font = 'bold 6px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText('🚻', cx, doorTop + 13)
      ctx.font = 'bold 4px system-ui'
      ctx.fillText('WC', cx, doorTop + 18)
    }

    // ==========================================
    // 3. CEILING (top edge connecting walls)
    // ==========================================
    {
      // Ceiling is a thin strip connecting the two wall tops
      const corner = toScreen(0, 0)
      const leftEnd = toScreen(0, ROOM_HEIGHT)
      const rightEnd = toScreen(ROOM_WIDTH, 0)
      // Ceiling plane (subtle)
      ctx.beginPath()
      ctx.moveTo(corner.x, corner.y - WALL_HEIGHT)
      ctx.lineTo(rightEnd.x, rightEnd.y - WALL_HEIGHT)
      ctx.lineTo(rightEnd.x + 2, rightEnd.y - WALL_HEIGHT - 3) // tiny thickness
      ctx.lineTo(corner.x, corner.y - WALL_HEIGHT - 3)
      ctx.lineTo(leftEnd.x, leftEnd.y - WALL_HEIGHT - 3)
      ctx.lineTo(leftEnd.x, leftEnd.y - WALL_HEIGHT)
      ctx.closePath()
      ctx.fillStyle = '#2A2D50'
      ctx.fill()

      // Fluorescent lights (hanging from ceiling)
      const lightTiles = [4, 8, 12]
      lightTiles.forEach(x => {
        const { x: lx, y: ly } = toScreen(x, 0)
        const lightY = ly - WALL_HEIGHT + 4
        // Light fixture
        ctx.fillStyle = '#E2E8F0'
        ctx.beginPath(); ctx.roundRect(lx - 18, lightY, 36, 5, 2); ctx.fill()
        // Bright glow
        ctx.fillStyle = 'rgba(255,255,230,0.1)'
        ctx.beginPath(); ctx.ellipse(lx, lightY + 35, 50, 30, 0, 0, Math.PI * 2); ctx.fill()
        // Light beam cone
        ctx.beginPath()
        ctx.moveTo(lx - 18, lightY + 5)
        ctx.lineTo(lx - 40, lightY + 80)
        ctx.lineTo(lx + 40, lightY + 80)
        ctx.lineTo(lx + 18, lightY + 5)
        ctx.closePath()
        ctx.fillStyle = 'rgba(255,255,240,0.025)'
        ctx.fill()
      })
    }

    // ==========================================
    // 4. FLOOR
    // ==========================================
    for (let x = 0; x < ROOM_WIDTH; x++) {
      for (let y = 0; y < ROOM_HEIGHT; y++) {
        const { isoX, isoY } = cartToIso(x, y)
        const sx = offset.x + isoX
        const sy = offset.y + isoY
        ctx.beginPath()
        ctx.moveTo(sx, sy); ctx.lineTo(sx + TILE_WIDTH / 2, sy + TILE_HEIGHT / 2)
        ctx.lineTo(sx, sy + TILE_HEIGHT); ctx.lineTo(sx - TILE_WIDTH / 2, sy + TILE_HEIGHT / 2)
        ctx.closePath()
        const isEven = (x + y) % 2 === 0
        ctx.fillStyle = isEven ? '#353350' : '#3B395A'
        ctx.fill()
        ctx.strokeStyle = '#4A4868'
        ctx.lineWidth = 0.3
        ctx.stroke()
      }
    }

    // Carpet under conference area
    for (let x = 6; x <= 10; x++) {
      for (let y = 4; y <= 6; y++) {
        const { isoX, isoY } = cartToIso(x, y)
        const sx = offset.x + isoX
        const sy = offset.y + isoY
        ctx.beginPath()
        ctx.moveTo(sx, sy); ctx.lineTo(sx + TILE_WIDTH / 2, sy + TILE_HEIGHT / 2)
        ctx.lineTo(sx, sy + TILE_HEIGHT); ctx.lineTo(sx - TILE_WIDTH / 2, sy + TILE_HEIGHT / 2)
        ctx.closePath()
        ctx.fillStyle = (x + y) % 2 === 0 ? '#2D3855' : '#28334D'
        ctx.fill()
        ctx.strokeStyle = '#384565'
        ctx.lineWidth = 0.3
        ctx.stroke()
      }
    }

    // ==========================================
    // 5. FURNITURE
    // ==========================================

    // CONFERENCE TABLE (8, 5)
    {
      const { x: cx, y: cy } = toScreen(8, 5)
      const tw = TILE_WIDTH * 0.7, th = TILE_HEIGHT * 0.55
      drawIsoBox(ctx, cx, cy + 2, tw * 0.5, th * 0.5, 10, '#4B5563', '#374151', '#2D3748')
      // Glass top
      ctx.beginPath()
      ctx.moveTo(cx, cy - th); ctx.lineTo(cx + tw, cy); ctx.lineTo(cx, cy + th); ctx.lineTo(cx - tw, cy)
      ctx.closePath()
      ctx.fillStyle = 'rgba(59,130,246,0.1)'; ctx.fill()
      ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.lineWidth = 1; ctx.stroke()
      // Chairs
      ;[[-28, -2], [28, -2], [-28, 10], [28, 10], [0, -16], [0, 22]].forEach(([dx, dy]) => {
        ctx.fillStyle = '#334155'
        ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#1E293B'
        ctx.fillRect(cx + dx - 4, cy + dy - 5, 8, 5)
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy - 5, 4, Math.PI, 0); ctx.fill()
      })
    }

    // COFFEE BAR (13, 7)
    {
      const { x: cx, y: cy } = toScreen(13, 7)
      drawIsoBox(ctx, cx, cy, TILE_WIDTH * 0.45, TILE_HEIGHT * 0.3, 14, '#64748B', '#475569', '#334155')
      // Espresso machine
      const mx = cx - 4, my = cy - TILE_HEIGHT * 0.3 - 18
      ctx.fillStyle = '#1F2937'
      ctx.beginPath(); ctx.roundRect(mx - 5, my, 14, 16, 2); ctx.fill()
      ctx.fillStyle = '#374151'
      ctx.beginPath(); ctx.roundRect(mx - 4, my + 1, 12, 8, 1); ctx.fill()
      ctx.fillStyle = '#94A3B8'; ctx.fillRect(mx - 2, my + 10, 8, 1.5)
      ctx.fillStyle = '#EF4444'
      ctx.beginPath(); ctx.arc(mx + 6, my + 13, 1.2, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#F5F5F4'
      ctx.beginPath(); ctx.roundRect(mx, my + 12, 5, 4, 1); ctx.fill()
      // Steam
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.8
      for (let i = 0; i < 3; i++) {
        ctx.beginPath()
        ctx.moveTo(mx + 2 + i, my + 11)
        ctx.quadraticCurveTo(mx + 2 + i + (i - 1) * 2, my + 5, mx + 2 + i - 1, my - 1)
        ctx.stroke()
      }
      ctx.fillStyle = '#94A3B8'; ctx.font = '600 6px system-ui'; ctx.textAlign = 'center'
      ctx.fillText('☕ CAFÉ', cx, cy + 20)
    }

    // ARCADE (14, 5)
    {
      const { x: cx, y: cy } = toScreen(14, 5)
      ctx.fillStyle = '#312E81'
      ctx.beginPath(); ctx.roundRect(cx - 8, cy - 26, 16, 28, 3); ctx.fill()
      ctx.fillStyle = '#1E1B4B'
      ctx.beginPath(); ctx.roundRect(cx - 6, cy - 24, 12, 13, 2); ctx.fill()
      const sg = ctx.createLinearGradient(cx - 5, cy - 23, cx + 5, cy - 13)
      sg.addColorStop(0, '#0F0A3D'); sg.addColorStop(1, '#1A0F5E')
      ctx.fillStyle = sg; ctx.fillRect(cx - 5, cy - 23, 10, 11)
      const gc = ['#22C55E', '#EAB308', '#EF4444', '#3B82F6', '#A855F7', '#EC4899']
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        ctx.fillStyle = gc[(r * 3 + c) % gc.length]
        ctx.fillRect(cx - 4 + c * 3, cy - 22 + r * 3.5, 2, 2)
      }
      ctx.fillStyle = '#FDE047'; ctx.font = 'bold 3px monospace'; ctx.textAlign = 'center'
      ctx.fillText('99999', cx, cy - 13)
      ctx.fillStyle = '#1E293B'
      ctx.beginPath(); ctx.roundRect(cx - 6, cy - 9, 12, 7, 1); ctx.fill()
      ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(cx - 2, cy - 5.5, 2.5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#3B82F6'; ctx.beginPath(); ctx.arc(cx + 2, cy - 5.5, 1.8, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#22C55E'; ctx.beginPath(); ctx.arc(cx + 5, cy - 5.5, 1.8, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#A78BFA'; ctx.font = 'bold 5px system-ui'; ctx.textAlign = 'center'
      ctx.fillText('🕹️ ARCADE', cx, cy + 8)
    }

    // SOFA (5, 8.5)
    {
      const { x: cx, y: cy } = toScreen(5, 8.5)
      drawIsoBox(ctx, cx, cy, TILE_WIDTH * 0.55, TILE_HEIGHT * 0.35, 6, '#4C1D95', '#3B0764', '#2E0554')
      ctx.fillStyle = '#581C87'
      ctx.beginPath(); ctx.roundRect(cx - TILE_WIDTH * 0.55 - 2, cy - TILE_HEIGHT * 0.35 - 4, TILE_WIDTH * 0.55 * 0.6, 10, 2); ctx.fill()
      ctx.fillStyle = '#7C3AED'
      ctx.beginPath(); ctx.ellipse(cx - 6, cy - 1, 5, 3.5, 0.1, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#8B5CF6'
      ctx.beginPath(); ctx.ellipse(cx + 6, cy - 1, 5, 3.5, -0.1, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#F59E0B'
      ctx.beginPath(); ctx.roundRect(cx - 12, cy - 4, 5, 5, 1.5); ctx.fill()
      ctx.fillStyle = '#EC4899'
      ctx.beginPath(); ctx.roundRect(cx + 8, cy - 4, 5, 5, 1.5); ctx.fill()
      // Coffee table
      drawIsoBox(ctx, cx + 18, cy + 4, 10, 6, 5, '#78716C', '#57534E', '#44403C')
    }

    // VENDING MACHINE (0.5, 7)
    {
      const { x: cx, y: cy } = toScreen(0.5, 7)
      ctx.fillStyle = '#1E293B'
      ctx.beginPath(); ctx.roundRect(cx - 8, cy - 28, 16, 30, 3); ctx.fill()
      ctx.fillStyle = '#0F172A'
      ctx.beginPath(); ctx.roundRect(cx - 6, cy - 26, 12, 15, 2); ctx.fill()
      const snacks = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#EC4899', '#A855F7', '#06B6D4', '#F97316']
      for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
        ctx.fillStyle = snacks[r * 2 + c]
        ctx.beginPath(); ctx.roundRect(cx - 5 + c * 5.5, cy - 25 + r * 3.5, 4, 2.5, 0.5); ctx.fill()
      }
      ctx.fillStyle = '#22C55E'; ctx.font = 'bold 4px monospace'; ctx.textAlign = 'center'
      ctx.fillText('$1.50', cx, cy - 8)
      ctx.fillStyle = '#0F172A'
      ctx.beginPath(); ctx.roundRect(cx - 5, cy - 4, 10, 4, 1); ctx.fill()
      ctx.fillStyle = '#64748B'; ctx.font = '600 5px system-ui'; ctx.textAlign = 'center'
      ctx.fillText('🍫 SNACKS', cx, cy + 7)
    }

    // WHITEBOARD (13, 2) — on left wall
    {
      const { x: cx, y: cy } = toScreen(13, 2)
      const bw = 36, bh = 24, bx = cx - bw / 2, by = cy - bh - 6
      ctx.fillStyle = '#64748B'
      ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 3); ctx.fill()
      ctx.fillStyle = '#F1F5F9'
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 2); ctx.fill()
      ctx.fillStyle = '#475569'; ctx.font = 'bold 4px system-ui'; ctx.textAlign = 'center'
      ctx.fillText('TODO', bx + 6, by + 5); ctx.fillText('DOING', bx + 18, by + 5); ctx.fillText('DONE', bx + 30, by + 5)
      ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 0.5; ctx.beginPath()
      ctx.moveTo(bx + 12, by + 7); ctx.lineTo(bx + 12, by + bh - 2)
      ctx.moveTo(bx + 24, by + 7); ctx.lineTo(bx + 24, by + bh - 2)
      ctx.stroke()
      ;[
        { x: 3, y: 8, w: 8, h: 6, c: '#FDE047' }, { x: 3, y: 15, w: 8, h: 6, c: '#FCA5A5' },
        { x: 15, y: 8, w: 8, h: 6, c: '#93C5FD' }, { x: 15, y: 15, w: 8, h: 6, c: '#86EFAC' },
        { x: 26, y: 8, w: 8, h: 6, c: '#D8B4FE' },
      ].forEach(s => {
        ctx.fillStyle = s.c; ctx.beginPath(); ctx.roundRect(bx + s.x, by + s.y, s.w, s.h, 1); ctx.fill()
        ctx.fillStyle = 'rgba(0,0,0,0.15)'
        ctx.fillRect(bx + s.x + 1.5, by + s.y + 2, s.w - 3, 0.8)
        ctx.fillRect(bx + s.x + 1.5, by + s.y + 4, s.w * 0.6, 0.8)
      })
      // Marker tray
      ctx.fillStyle = '#94A3B8'
      ctx.beginPath(); ctx.roundRect(bx, by + bh + 2, bw, 3, 1); ctx.fill()
      ;['#EF4444', '#3B82F6', '#22C55E', '#1F2937'].forEach((c, i) => {
        ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(bx + 4 + i * 7, by + bh + 2.5, 5, 2, 0.5); ctx.fill()
      })
    }

    // BOOKSHELF (2, 2)
    {
      const { x: cx, y: cy } = toScreen(2, 2)
      const sw = TILE_WIDTH * 0.5, sh = TILE_HEIGHT * 0.25
      drawIsoBox(ctx, cx, cy, sw, sh, 20, '#44403C', '#3B3834', '#292524')
      ctx.fillStyle = '#57534E'; ctx.fillRect(cx - sw, cy + sh + 6, sw, 1); ctx.fillRect(cx - sw, cy + sh + 13, sw, 1)
      ;[
        ['#DC2626', '#2563EB', '#16A34A', '#D97706', '#7C3AED'],
        ['#D97706', '#16A34A', '#DB2777', '#0891B2', '#4338CA'],
        ['#059669', '#E11D48', '#7C3AED', '#0284C7', '#B45309'],
      ].forEach((colors, row) => {
        const sp = (sw - 4) / colors.length
        colors.forEach((c, b) => {
          ctx.fillStyle = c
          ctx.fillRect(cx - sw + 3 + b * sp, cy + sh + row * 7 + 1 - (3 + b % 3), sp - 1, 4 + b % 3)
        })
      })
    }

    // WATER COOLER (2, 5)
    {
      const { x: cx, y: cy } = toScreen(2, 5)
      ctx.fillStyle = '#94A3B8'
      ctx.beginPath(); ctx.roundRect(cx - 5, cy - 2, 10, 14, 2); ctx.fill()
      ctx.fillStyle = '#CBD5E1'; ctx.fillRect(cx - 4, cy - 1, 8, 4)
      ctx.fillStyle = '#3B82F6'; ctx.beginPath(); ctx.arc(cx - 1.5, cy + 1, 1.2, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(cx + 1.5, cy + 1, 1.2, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#60A5FA'
      ctx.beginPath(); ctx.roundRect(cx - 3.5, cy - 14, 7, 12, 3); ctx.fill()
      ctx.fillStyle = '#93C5FD'
      ctx.beginPath(); ctx.roundRect(cx - 3, cy - 12, 6, 8, 2); ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(cx - 2, cy - 13, 1.5, 10)
    }

    // PLANTS — big & visible
    ;[
      { x: 14.5, y: 8.5, s: 16, v: 0 }, { x: 1.5, y: 8.5, s: 16, v: 1 },
      { x: 6.5, y: 0.3, s: 14, v: 2 }, { x: 9.5, y: 0.3, s: 14, v: 3 },
      { x: 15, y: 3, s: 13, v: 4 }, { x: 15, y: 7, s: 13, v: 5 },
    ].forEach(({ x, y, s, v }) => {
      const { x: px, y: py } = toScreen(x, y)
      drawPlant(ctx, px, py, s, v)
    })

    // DOOR MAT (8, 0)
    {
      const { x: cx, y: cy } = toScreen(8, 0.2)
      ctx.fillStyle = '#78350F'
      ctx.beginPath()
      ctx.moveTo(cx, cy - 3); ctx.lineTo(cx + 12, cy + 3); ctx.lineTo(cx, cy + 9); ctx.lineTo(cx - 12, cy + 3)
      ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#D97706'; ctx.font = '600 4px system-ui'; ctx.textAlign = 'center'
      ctx.fillText('WELCOME', cx, cy + 5)
    }

    // ==========================================
    // 6. DESK WORKSTATIONS — wide rectangular desks with ultrawide monitor
    // ==========================================
    Object.entries(DESK_POSITIONS).forEach(([agentId, pos]) => {
      const { isoX, isoY } = cartToIso(pos.x, pos.y)
      const sx = offset.x + isoX
      const sy = offset.y + isoY
      const accent = (AGENT_COLORS as Record<string, string>)[agentId] || '#666'
      // Wide rectangular desk (wider than tall)
      const tw = TILE_WIDTH * 0.9
      const th = TILE_HEIGHT * 0.45
      const deskH = 10

      // === OFFICE CHAIR (in front of desk, where agent will be) ===
      // Chair is drawn before desk so desk renders on top
      const { isoX: cIsoX, isoY: cIsoY } = cartToIso(pos.x + 0.3, pos.y + 1.3)
      const chairX = offset.x + cIsoX, chairY = offset.y + cIsoY
      // Wheel base
      ctx.fillStyle = '#374151'
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        ctx.beginPath()
        ctx.arc(chairX + Math.cos(a) * 8, chairY + 5 + Math.sin(a) * 4, 1.5, 0, Math.PI * 2)
        ctx.fill()
      }
      // Seat cushion
      ctx.fillStyle = '#1F2937'
      ctx.beginPath(); ctx.ellipse(chairX, chairY, 11, 7, 0, 0, Math.PI * 2); ctx.fill()
      // Chair back (semi-circle behind seat)
      ctx.fillStyle = '#111827'
      ctx.beginPath()
      ctx.roundRect(chairX - 9, chairY - 16, 18, 14, 5)
      ctx.fill()
      ctx.fillStyle = '#1E293B'
      ctx.beginPath(); ctx.arc(chairX, chairY - 16, 9, Math.PI, 0); ctx.fill()
      // Armrests
      ctx.fillStyle = '#4B5563'
      ctx.fillRect(chairX - 13, chairY - 4, 5, 2)
      ctx.fillRect(chairX + 8, chairY - 4, 5, 2)

      // === DESK TABLE (wide rectangle) ===
      drawIsoBox(ctx, sx, sy, tw, th, deskH, '#57534E', '#44403C', '#3B3834')
      // Desk edge highlight (top edges)
      ctx.strokeStyle = '#78736E'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(sx - tw, sy); ctx.lineTo(sx, sy - th); ctx.lineTo(sx + tw, sy)
      ctx.stroke()

      // === ULTRAWIDE MONITOR (single wide screen) ===
      const monW = 44, monH = 18
      const monY = sy - th - monH - 6
      // Thin bezel
      ctx.fillStyle = '#111827'
      ctx.beginPath(); ctx.roundRect(sx - monW / 2, monY, monW, monH, 3); ctx.fill()
      // Screen
      ctx.fillStyle = '#080C18'
      ctx.beginPath(); ctx.roundRect(sx - monW / 2 + 1.5, monY + 1.5, monW - 3, monH - 3, 2); ctx.fill()
      // Screen glow (accent tint)
      ctx.fillStyle = accent + '10'
      ctx.fillRect(sx - monW / 2 + 2, monY + 2, monW - 4, monH - 4)
      // Code editor (left half)
      ctx.fillStyle = accent + '60'
      for (let i = 0; i < 7; i++) {
        const lw = 3 + Math.random() * (monW * 0.3)
        ctx.fillRect(sx - monW / 2 + 4, monY + 4 + i * 1.7, lw, 0.8)
      }
      // Terminal (right half)
      ctx.fillStyle = '#4ADE80' + '45'
      for (let i = 0; i < 5; i++) {
        const lw = 2 + Math.random() * (monW * 0.25)
        ctx.fillRect(sx + 2, monY + 4 + i * 2.2, lw, 0.8)
      }
      // Separator line between panels
      ctx.strokeStyle = '#334155'
      ctx.lineWidth = 0.5
      ctx.beginPath(); ctx.moveTo(sx, monY + 3); ctx.lineTo(sx, monY + monH - 3); ctx.stroke()
      // Power LED
      ctx.fillStyle = '#4ADE80'
      ctx.beginPath(); ctx.arc(sx, monY + monH - 2, 1, 0, Math.PI * 2); ctx.fill()
      // Monitor stand (single center)
      ctx.fillStyle = '#374151'
      ctx.fillRect(sx - 2, monY + monH, 4, 5)
      ctx.beginPath(); ctx.ellipse(sx, monY + monH + 6, 8, 3, 0, 0, Math.PI * 2); ctx.fill()

      // === KEYBOARD (wide, centered on desk) ===
      ctx.fillStyle = '#1F2937'
      ctx.beginPath(); ctx.roundRect(sx - 14, sy - th + 1, 28, 7, 2); ctx.fill()
      // Keys
      ctx.fillStyle = '#374151'
      for (let r = 0; r < 3; r++) for (let k = 0; k < 11; k++)
        ctx.fillRect(sx - 13 + k * 2.4, sy - th + 2.2 + r * 1.8, 1.8, 1)

      // === MOUSE + PAD (right side of keyboard) ===
      ctx.fillStyle = '#1E293B'
      ctx.beginPath(); ctx.roundRect(sx + 16, sy - th + 0.5, 9, 8, 2); ctx.fill()
      ctx.fillStyle = '#475569'
      ctx.beginPath(); ctx.ellipse(sx + 20.5, sy - th + 4.5, 2.5, 3, 0, 0, Math.PI * 2); ctx.fill()

      // === COFFEE MUG ===
      ctx.fillStyle = '#F5F5F4'
      ctx.beginPath(); ctx.roundRect(sx - tw + 8, sy - th + 1.5, 5, 5, 1.5); ctx.fill()
      ctx.fillStyle = accent
      ctx.fillRect(sx - tw + 8.5, sy - th + 2.5, 4, 1.5)

      // === LED STRIP under desk ===
      ctx.save()
      ctx.shadowColor = accent; ctx.shadowBlur = 14
      ctx.strokeStyle = accent + '55'; ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(sx - tw, sy + deskH); ctx.lineTo(sx, sy + th + deskH); ctx.lineTo(sx + tw, sy + deskH)
      ctx.stroke()
      ctx.restore()
    })

    // ==========================================
    // 7. TEAM ZONE LABELS (floor signs)
    // ==========================================
    const teamZones: { label: string; emoji: string; x: number; y: number; color: string }[] = [
      { label: 'BA Team', emoji: '📋', x: 4, y: 1, color: '#2563EB' },
      { label: 'Dev Team', emoji: '💻', x: 12, y: 1, color: '#8B5CF6' },
      { label: 'Ops Team', emoji: '🔧', x: 7.5, y: 6, color: '#F59E0B' },
    ]
    teamZones.forEach(({ label, x, y, color }) => {
      const { x: zx, y: zy } = toScreen(x, y)
      // Background pill
      ctx.fillStyle = color + '20'
      ctx.beginPath(); ctx.roundRect(zx - 24, zy - 6, 48, 12, 6); ctx.fill()
      ctx.strokeStyle = color + '40'
      ctx.lineWidth = 0.8
      ctx.stroke()
      // Text
      ctx.fillStyle = color
      ctx.font = 'bold 7px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(label, zx, zy + 3)
    })

  }, [width, height])

  return <canvas ref={canvasRef} width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }} />
}
