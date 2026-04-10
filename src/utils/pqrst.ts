/**
 * Parameterized PQRST waveform model.
 *
 * Generates a single ECG cycle (one heartbeat) as a function of
 * phase t ∈ [0, 1), returning a Y-value in the range [-1, 1].
 *
 * The waveform is built from Gaussian-like bumps placed at the
 * approximate timing of each PQRST component in a normal sinus rhythm.
 *
 * Reference timings (as fraction of cycle):
 *   P-wave:  0.10 – 0.18
 *   Q-wave:  0.20
 *   R-wave:  0.24  (the big spike)
 *   S-wave:  0.28
 *   T-wave:  0.38 – 0.50
 */

interface WaveComponent {
  center: number    // phase center [0,1]
  amplitude: number // peak amplitude
  width: number     // Gaussian width (σ)
}

const NORMAL_COMPONENTS: WaveComponent[] = [
  // P-wave: small positive bump
  { center: 0.14, amplitude: 0.12, width: 0.035 },
  // Q-wave: small negative dip
  { center: 0.21, amplitude: -0.08, width: 0.012 },
  // R-wave: tall positive spike
  { center: 0.25, amplitude: 0.95, width: 0.015 },
  // S-wave: moderate negative dip
  { center: 0.29, amplitude: -0.20, width: 0.015 },
  // T-wave: broad positive bump
  { center: 0.42, amplitude: 0.22, width: 0.055 },
]

function gaussian(t: number, center: number, width: number): number {
  const d = t - center
  return Math.exp(-(d * d) / (2 * width * width))
}

/**
 * Returns the ECG Y-value for a given phase within one heartbeat cycle.
 * @param t Phase in [0, 1)
 * @returns Y-value roughly in [-0.3, 1.0]
 */
export function pqrstSample(t: number): number {
  let y = 0
  for (const comp of NORMAL_COMPONENTS) {
    y += comp.amplitude * gaussian(t, comp.center, comp.width)
  }
  return y
}

/**
 * Calculate how many canvas pixels one heartbeat cycle spans,
 * given heart rate and scroll speed.
 * @param heartRate BPM
 * @param pixelsPerSecond Horizontal scroll speed in px/s
 */
export function cycleWidthPixels(heartRate: number, pixelsPerSecond: number): number {
  const secondsPerBeat = 60 / heartRate
  return secondsPerBeat * pixelsPerSecond
}
