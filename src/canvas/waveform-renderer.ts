/**
 * Generic scrolling waveform renderer.
 * Reusable for SpO2 pleth, respiratory, and potentially ECG.
 * Takes a waveform function (phase → y) and color config.
 */

import { CircularBuffer } from '../utils/circular-buffer'

const PIXELS_PER_SECOND = 100

export interface WaveformConfig {
  /** Main trace color, e.g. '#00ffff' */
  color: string
  /** Glow color with alpha, e.g. 'rgba(0, 255, 255, 0.15)' */
  glowColor: string
  /** Line width for the main trace */
  lineWidth?: number
  /** Amplitude scaling relative to available draw height (0–1) */
  amplitudeScale?: number
  /** Vertical center as fraction of draw height (0 = top, 1 = bottom) */
  centerOffset?: number
}

export class WaveformRenderer {
  private buffer: CircularBuffer
  private phase: number = 0
  private cyclesPerSecond: number = 1
  private waveformFn: (phase: number) => number
  private config: Required<WaveformConfig>
  width: number

  constructor(
    width: number,
    waveformFn: (phase: number) => number,
    config: WaveformConfig,
  ) {
    this.width = width
    this.buffer = new CircularBuffer(width, 0)
    this.waveformFn = waveformFn
    this.config = {
      lineWidth: 2,
      amplitudeScale: 0.4,
      centerOffset: 0.5,
      ...config,
    }
  }

  /** Set the waveform frequency in cycles per second (Hz) */
  setRate(cyclesPerSecond: number) {
    this.cyclesPerSecond = Math.max(0.05, cyclesPerSecond)
  }

  update(deltaTime: number) {
    const pixelsToAdvance = PIXELS_PER_SECOND * deltaTime
    const pixelsPerCycle = PIXELS_PER_SECOND / this.cyclesPerSecond
    const phasePerPixel = 1 / pixelsPerCycle

    const wholeSamples = Math.floor(pixelsToAdvance)
    for (let i = 0; i < wholeSamples; i++) {
      const y = this.waveformFn(this.phase)
      this.buffer.push(y)
      this.phase = (this.phase + phasePerPixel) % 1
    }
  }

  draw(
    ctx: CanvasRenderingContext2D,
    region: { x: number; y: number; w: number; h: number },
  ) {
    const { x, y, w, h } = region
    const padTop = 22
    const padBottom = 4
    const drawH = h - padTop - padBottom
    const centerY = y + padTop + drawH * this.config.centerOffset
    const amplitude = drawH * this.config.amplitudeScale
    const { color, glowColor, lineWidth } = this.config

    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, w, h)
    ctx.clip()

    const bufLen = this.buffer.length
    const startIdx = Math.max(0, bufLen - w)

    // Glow layer
    ctx.beginPath()
    ctx.strokeStyle = glowColor
    ctx.lineWidth = lineWidth + 4
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    for (let i = startIdx; i < bufLen; i++) {
      const px = x + (i - startIdx)
      const py = centerY - this.buffer.get(i) * amplitude
      if (i === startIdx) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()

    // Main trace
    ctx.beginPath()
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    for (let i = startIdx; i < bufLen; i++) {
      const px = x + (i - startIdx)
      const py = centerY - this.buffer.get(i) * amplitude
      if (i === startIdx) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()

    // Leading dot
    if (bufLen > 0) {
      const lastVal = this.buffer.get(bufLen - 1)
      const dotX = x + Math.min(bufLen - 1 - startIdx, w - 1)
      const dotY = centerY - lastVal * amplitude
      ctx.beginPath()
      ctx.arc(dotX, dotY, 3, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
      ctx.beginPath()
      ctx.arc(dotX, dotY, 8, 0, Math.PI * 2)
      ctx.fillStyle = glowColor
      ctx.fill()
    }

    ctx.restore()
  }

  reset() {
    this.buffer.clear(0)
    this.phase = 0
  }
}
