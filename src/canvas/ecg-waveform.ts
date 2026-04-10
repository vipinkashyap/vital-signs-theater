/**
 * Scrolling ECG waveform renderer.
 *
 * Uses a circular buffer of Y-values that scrolls left each frame.
 * New samples are generated from the PQRST model at the write head.
 * The heart rate controls the cycle duration (samples per beat).
 */

import { CircularBuffer } from '../utils/circular-buffer'
import { pqrstSample, cycleWidthPixels } from '../utils/pqrst'

const PIXELS_PER_SECOND = 100  // horizontal scroll speed
const GLOW_COLOR = 'rgba(0, 255, 0, 0.15)'

export class EcgRenderer {
  private buffer: CircularBuffer
  private phase: number = 0        // current phase within one PQRST cycle [0,1)
  private heartRate: number = 72   // BPM
  width: number
  height: number

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.buffer = new CircularBuffer(width, 0)
  }

  setHeartRate(bpm: number) {
    this.heartRate = Math.max(30, Math.min(200, bpm))
  }

  /** Advance the waveform by deltaTime seconds, pushing new samples */
  update(deltaTime: number) {
    // How many pixels to advance this frame
    const pixelsToAdvance = PIXELS_PER_SECOND * deltaTime
    // Phase increment per pixel
    const cycleW = cycleWidthPixels(this.heartRate, PIXELS_PER_SECOND)
    const phasePerPixel = 1 / cycleW

    // Push one sample per pixel of advancement
    // For sub-pixel accuracy, accumulate fractional pixels
    const wholeSamples = Math.floor(pixelsToAdvance)
    for (let i = 0; i < wholeSamples; i++) {
      const y = pqrstSample(this.phase)
      this.buffer.push(y)
      this.phase = (this.phase + phasePerPixel) % 1
    }
  }

  /** Draw the waveform into the given canvas region */
  draw(
    ctx: CanvasRenderingContext2D,
    region: { x: number; y: number; w: number; h: number },
  ) {
    const { x, y, w, h } = region
    const padTop = 22    // space for label
    const padBottom = 4
    const drawH = h - padTop - padBottom
    const centerY = y + padTop + drawH * 0.55  // baseline slightly below center
    const amplitude = drawH * 0.45

    // Clip to region
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, w, h)
    ctx.clip()

    // Draw glow layer (thicker, blurred line underneath)
    ctx.beginPath()
    ctx.strokeStyle = GLOW_COLOR
    ctx.lineWidth = 6
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'

    const bufLen = this.buffer.length
    const startIdx = Math.max(0, bufLen - w)

    for (let i = startIdx; i < bufLen; i++) {
      const px = x + (i - startIdx)
      const py = centerY - this.buffer.get(i) * amplitude
      if (i === startIdx) {
        ctx.moveTo(px, py)
      } else {
        ctx.lineTo(px, py)
      }
    }
    ctx.stroke()

    // Draw main trace
    ctx.beginPath()
    ctx.strokeStyle = '#00ff00'
    ctx.lineWidth = 2
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'

    for (let i = startIdx; i < bufLen; i++) {
      const px = x + (i - startIdx)
      const py = centerY - this.buffer.get(i) * amplitude
      if (i === startIdx) {
        ctx.moveTo(px, py)
      } else {
        ctx.lineTo(px, py)
      }
    }
    ctx.stroke()

    // Bright dot at the leading edge
    if (bufLen > 0) {
      const lastVal = this.buffer.get(bufLen - 1)
      const dotX = x + Math.min(bufLen - 1 - startIdx, w - 1)
      const dotY = centerY - lastVal * amplitude
      ctx.beginPath()
      ctx.arc(dotX, dotY, 3, 0, Math.PI * 2)
      ctx.fillStyle = '#00ff00'
      ctx.fill()

      // Dot glow
      ctx.beginPath()
      ctx.arc(dotX, dotY, 8, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(0, 255, 0, 0.2)'
      ctx.fill()
    }

    ctx.restore()
  }

  reset() {
    this.buffer.clear(0)
    this.phase = 0
  }

  resize(width: number, height: number) {
    this.width = width
    this.height = height
    this.buffer = new CircularBuffer(width, 0)
    this.phase = 0
  }
}
