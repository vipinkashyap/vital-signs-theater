/**
 * Respiratory waveform.
 *
 * A smooth sinusoidal-like wave with a slightly steeper
 * inspiration (upstroke) than expiration (downstroke),
 * mimicking real impedance pneumography traces.
 */

import { WaveformRenderer } from './waveform-renderer'

function respWaveform(t: number): number {
  // Inspiration phase (0 – 0.4): slightly faster rise
  if (t < 0.4) {
    return Math.sin(t / 0.4 * Math.PI / 2)
  }
  // Expiration phase (0.4 – 1.0): slower decay
  const p = (t - 0.4) / 0.6
  return Math.cos(p * Math.PI / 2)
}

export function createRespRenderer(width: number): WaveformRenderer {
  return new WaveformRenderer(width, respWaveform, {
    color: '#ffff00',
    glowColor: 'rgba(255, 255, 0, 0.12)',
    lineWidth: 1.5,
    amplitudeScale: 0.35,
    centerOffset: 0.5,
  })
}
