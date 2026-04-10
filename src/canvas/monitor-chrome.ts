/**
 * Monitor chrome — bezel, layout grid, labels, patient header.
 *
 * Layout (approximate proportions of the canvas):
 *
 *  ┌──────────────────────────────────────────────────────┐
 *  │  PATIENT HEADER (name, gender, DOB)                  │
 *  ├────────────────────────────────┬─────────────────────┤
 *  │  ECG waveform                  │  HR   (large num)   │
 *  │                                │                     │
 *  ├────────────────────────────────┼─────────────────────┤
 *  │  SpO2 pleth waveform           │  SpO2 (large num)   │
 *  │                                │                     │
 *  ├────────────────────────────────┼─────────────────────┤
 *  │  Resp waveform                 │  RESP (large num)   │
 *  │                                │                     │
 *  ├────────────────────────────────┼─────────────────────┤
 *  │  NIBP    │  TEMP   │  BMI      │                     │
 *  └──────────────────────────────────────────────────────┘
 */

export interface MonitorLayout {
  /** Full canvas dimensions */
  width: number
  height: number

  /** Patient header bar */
  header: { x: number; y: number; w: number; h: number }

  /** Waveform regions (left side) */
  ecg:  { x: number; y: number; w: number; h: number }
  spo2: { x: number; y: number; w: number; h: number }
  resp: { x: number; y: number; w: number; h: number }

  /** Numeric readout regions (right side) */
  hrNum:   { x: number; y: number; w: number; h: number }
  spo2Num: { x: number; y: number; w: number; h: number }
  respNum: { x: number; y: number; w: number; h: number }

  /** Bottom numeric strip */
  bpNum:   { x: number; y: number; w: number; h: number }
  tempNum: { x: number; y: number; w: number; h: number }
  bmiNum:  { x: number; y: number; w: number; h: number }
}

const BEZEL = 8
const HEADER_H = 40
const BOTTOM_H = 64
const DIVIDER = 1

export const COLORS = {
  background: '#000000',
  bezel: '#1a1a1a',
  bezelHighlight: '#2a2a2a',
  divider: '#1a3a1a',
  headerBg: '#0a0a0a',
  labelEcg: '#00ff00',
  labelSpo2: '#00ffff',
  labelResp: '#ffff00',
  labelBp: '#ff4444',
  labelTemp: '#ff8800',
  labelBmi: '#aaaaaa',
  text: '#33ff33',
  textDim: '#1a5a1a',
}

export function computeLayout(width: number, height: number): MonitorLayout {
  const innerX = BEZEL
  const innerY = BEZEL
  const innerW = width - BEZEL * 2
  const innerH = height - BEZEL * 2

  const headerY = innerY
  const bodyY = headerY + HEADER_H + DIVIDER
  const bodyH = innerH - HEADER_H - DIVIDER - BOTTOM_H - DIVIDER

  const waveformW = Math.floor(innerW * 0.72)
  const numericW = innerW - waveformW - DIVIDER

  const rowH = Math.floor(bodyH / 3)

  const numericX = innerX + waveformW + DIVIDER

  return {
    width,
    height,
    header: { x: innerX, y: headerY, w: innerW, h: HEADER_H },
    ecg:    { x: innerX, y: bodyY, w: waveformW, h: rowH },
    spo2:   { x: innerX, y: bodyY + rowH + DIVIDER, w: waveformW, h: rowH },
    resp:   { x: innerX, y: bodyY + (rowH + DIVIDER) * 2, w: waveformW, h: rowH },
    hrNum:   { x: numericX, y: bodyY, w: numericW, h: rowH },
    spo2Num: { x: numericX, y: bodyY + rowH + DIVIDER, w: numericW, h: rowH },
    respNum: { x: numericX, y: bodyY + (rowH + DIVIDER) * 2, w: numericW, h: rowH },
    bpNum:   { x: innerX, y: innerY + innerH - BOTTOM_H, w: Math.floor(innerW / 3), h: BOTTOM_H },
    tempNum: { x: innerX + Math.floor(innerW / 3) + DIVIDER, y: innerY + innerH - BOTTOM_H, w: Math.floor(innerW / 3), h: BOTTOM_H },
    bmiNum:  { x: innerX + Math.floor(innerW / 3) * 2 + DIVIDER * 2, y: innerY + innerH - BOTTOM_H, w: innerW - Math.floor(innerW / 3) * 2 - DIVIDER * 2, h: BOTTOM_H },
  }
}

export function drawChrome(
  ctx: CanvasRenderingContext2D,
  layout: MonitorLayout,
  patientName?: string,
  patientInfo?: string,
) {
  const { width, height } = layout

  // Background
  ctx.fillStyle = COLORS.background
  ctx.fillRect(0, 0, width, height)

  // Outer bezel
  ctx.fillStyle = COLORS.bezel
  ctx.fillRect(0, 0, width, BEZEL) // top
  ctx.fillRect(0, height - BEZEL, width, BEZEL) // bottom
  ctx.fillRect(0, 0, BEZEL, height) // left
  ctx.fillRect(width - BEZEL, 0, BEZEL, height) // right

  // Bezel highlight (subtle 3D effect on top-left)
  ctx.fillStyle = COLORS.bezelHighlight
  ctx.fillRect(0, 0, width, 2)
  ctx.fillRect(0, 0, 2, height)

  // Header background
  const h = layout.header
  ctx.fillStyle = COLORS.headerBg
  ctx.fillRect(h.x, h.y, h.w, h.h)

  // Patient name
  if (patientName) {
    ctx.fillStyle = COLORS.text
    ctx.font = 'bold 16px "JetBrains Mono", "SF Mono", monospace'
    ctx.textBaseline = 'middle'
    ctx.fillText(patientName, h.x + 12, h.y + h.h / 2)
  }

  // Patient info (right-aligned)
  if (patientInfo) {
    ctx.fillStyle = COLORS.textDim
    ctx.font = '12px "JetBrains Mono", "SF Mono", monospace'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(patientInfo, h.x + h.w - 12, h.y + h.h / 2)
    ctx.textAlign = 'left'
  }

  // Dividers
  ctx.fillStyle = COLORS.divider

  // Header bottom divider
  ctx.fillRect(h.x, h.y + h.h, h.w, DIVIDER)

  // Waveform row dividers
  ctx.fillRect(layout.ecg.x, layout.ecg.y + layout.ecg.h, layout.ecg.w + DIVIDER + layout.hrNum.w, DIVIDER)
  ctx.fillRect(layout.spo2.x, layout.spo2.y + layout.spo2.h, layout.spo2.w + DIVIDER + layout.spo2Num.w, DIVIDER)
  ctx.fillRect(layout.resp.x, layout.resp.y + layout.resp.h, layout.resp.w + DIVIDER + layout.respNum.w, DIVIDER)

  // Vertical divider between waveforms and numerics
  ctx.fillRect(layout.ecg.x + layout.ecg.w, layout.ecg.y, DIVIDER, layout.ecg.h + layout.spo2.h + layout.resp.h + DIVIDER * 2)

  // Bottom strip dividers
  ctx.fillRect(layout.bpNum.x + layout.bpNum.w, layout.bpNum.y, DIVIDER, layout.bpNum.h)
  ctx.fillRect(layout.tempNum.x + layout.tempNum.w, layout.tempNum.y, DIVIDER, layout.tempNum.h)

  // --- Waveform labels (top-left of each region) ---
  ctx.font = 'bold 11px "JetBrains Mono", "SF Mono", monospace'
  ctx.textBaseline = 'top'

  ctx.fillStyle = COLORS.labelEcg
  ctx.fillText('II', layout.ecg.x + 6, layout.ecg.y + 6)

  ctx.fillStyle = COLORS.labelSpo2
  ctx.fillText('PLETH', layout.spo2.x + 6, layout.spo2.y + 6)

  ctx.fillStyle = COLORS.labelResp
  ctx.fillText('RESP', layout.resp.x + 6, layout.resp.y + 6)

  // --- Numeric labels (top of each numeric region) ---
  ctx.font = 'bold 11px "JetBrains Mono", "SF Mono", monospace'

  ctx.fillStyle = COLORS.labelEcg
  ctx.fillText('HR', layout.hrNum.x + 8, layout.hrNum.y + 6)

  ctx.fillStyle = COLORS.labelSpo2
  ctx.fillText('SpO2', layout.spo2Num.x + 8, layout.spo2Num.y + 6)

  ctx.fillStyle = COLORS.labelResp
  ctx.fillText('RESP', layout.respNum.x + 8, layout.respNum.y + 6)

  // Bottom strip labels
  ctx.fillStyle = COLORS.labelBp
  ctx.fillText('NIBP', layout.bpNum.x + 8, layout.bpNum.y + 6)

  ctx.fillStyle = COLORS.labelTemp
  ctx.fillText('TEMP', layout.tempNum.x + 8, layout.tempNum.y + 6)

  ctx.fillStyle = COLORS.labelBmi
  ctx.fillText('BMI', layout.bmiNum.x + 8, layout.bmiNum.y + 6)

  // Numeric values are drawn separately by numeric-display.ts
}
