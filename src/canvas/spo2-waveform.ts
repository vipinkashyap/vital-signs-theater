/**
 * SpO2 plethysmograph waveform.
 *
 * The pleth wave has a characteristic shape:
 * - Sharp systolic upstroke
 * - Rounded peak
 * - Dicrotic notch (small dip on the downslope)
 * - Gradual diastolic decay
 */

import { WaveformRenderer } from './waveform-renderer'

function plethWaveform(t: number): number {
  // Systolic upstroke and peak (0.0 – 0.25)
  if (t < 0.15) {
    // Sharp rise
    return Math.sin(t / 0.15 * Math.PI / 2) * 0.95
  }
  if (t < 0.25) {
    // Rounded peak descending
    const p = (t - 0.15) / 0.10
    return 0.95 - p * 0.25
  }
  // Dicrotic notch (0.25 – 0.35)
  if (t < 0.30) {
    const p = (t - 0.25) / 0.05
    return 0.70 - Math.sin(p * Math.PI) * 0.12
  }
  if (t < 0.35) {
    const p = (t - 0.30) / 0.05
    return 0.58 + (1 - p) * 0.04
  }
  // Diastolic decay (0.35 – 1.0)
  const p = (t - 0.35) / 0.65
  return 0.58 * Math.exp(-3 * p)
}

export function createSpo2Renderer(width: number): WaveformRenderer {
  return new WaveformRenderer(width, plethWaveform, {
    color: '#00ffff',
    glowColor: 'rgba(0, 255, 255, 0.15)',
    amplitudeScale: 0.42,
    centerOffset: 0.55,
  })
}
