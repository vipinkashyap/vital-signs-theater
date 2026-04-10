import { useRef, useEffect, useMemo } from 'react'
import type { SlimPatient } from '../fhir/types'
import { VITAL_CODES } from '../fhir/types'
import { vitalsAtDate } from '../fhir/parser'
import { computeLayout, drawChrome, COLORS } from '../canvas/monitor-chrome'
import { EcgRenderer } from '../canvas/ecg-waveform'
import { createSpo2Renderer } from '../canvas/spo2-waveform'
import { createRespRenderer } from '../canvas/resp-waveform'
import { drawLargeNumeric, drawSmallNumeric, formatBP, formatTemp, formatBMI } from '../canvas/numeric-display'
import { useAnimationLoop } from '../hooks/useAnimationLoop'
import './Monitor.css'

const CANVAS_W = 960
const CANVAS_H = 540

interface Props {
  patient: SlimPatient
  timelineDate: string | null  // null = latest
}

/**
 * Look up vitals either at a specific date or using the latest values.
 * Returns a code → value map.
 */
function resolveVitals(patient: SlimPatient, date: string | null): Map<string, number> {
  if (date) {
    // Get vitals at the specified timeline date
    const atDate = vitalsAtDate(patient, date + 'T99:99:99') // ensure we include the whole day
    const result = new Map<string, number>()
    for (const [code, vital] of atDate) {
      result.set(code, vital.value)
    }
    return result
  }

  // Latest: walk backwards for each code
  const result = new Map<string, number>()
  for (let i = patient.vitals.length - 1; i >= 0; i--) {
    const v = patient.vitals[i]
    if (!result.has(v.code)) result.set(v.code, v.value)
  }
  return result
}

function getVal(vitals: Map<string, number>, ...codes: string[]): number | null {
  for (const code of codes) {
    const v = vitals.get(code)
    if (v !== undefined) return v
  }
  return null
}

export function Monitor({ patient, timelineDate }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const layoutRef = useRef(computeLayout(CANVAS_W, CANVAS_H))

  const renderers = useMemo(() => {
    const layout = computeLayout(CANVAS_W, CANVAS_H)
    return {
      ecg: new EcgRenderer(layout.ecg.w, layout.ecg.h),
      spo2: createSpo2Renderer(layout.spo2.w),
      resp: createRespRenderer(layout.resp.w),
    }
  }, [])

  // Cache vitals for the animation loop
  const vitalsRef = useRef({
    hr: null as number | null,
    spo2: null as number | null,
    resp: null as number | null,
    sysBP: null as number | null,
    diaBP: null as number | null,
    temp: null as number | null,
    bmi: null as number | null,
  })

  // Update vitals + waveform rates when patient or timeline date changes
  useEffect(() => {
    const vitals = resolveVitals(patient, timelineDate)

    const hr = getVal(vitals, VITAL_CODES.HEART_RATE)
    const rr = getVal(vitals, VITAL_CODES.RESPIRATORY_RATE)
    const spo2 = getVal(vitals, VITAL_CODES.O2_SAT)
    const sysBP = getVal(vitals, VITAL_CODES.SYSTOLIC_BP)
    const diaBP = getVal(vitals, VITAL_CODES.DIASTOLIC_BP)
    const temp = getVal(vitals, VITAL_CODES.BODY_TEMP, VITAL_CODES.BODY_TEMP_ORAL)
    const bmi = getVal(vitals, VITAL_CODES.BMI)

    // Derive plausible defaults for vitals missing from the dataset
    const derivedHR = hr ?? (sysBP ? Math.round(60 + (sysBP - 100) * 0.3) : 72)
    const derivedSpo2 = spo2 ?? (sysBP && sysBP > 140 ? 94 : 97)
    const derivedRR = rr ?? (sysBP && sysBP > 140 ? 20 : 16)

    vitalsRef.current = { hr: derivedHR, spo2: derivedSpo2, resp: derivedRR, sysBP, diaBP, temp, bmi }

    // Update waveform rates (don't reset — let them smoothly transition)
    renderers.ecg.setHeartRate(derivedHR)
    renderers.spo2.setRate(derivedHR / 60)
    renderers.resp.setRate(derivedRR / 60)
  }, [patient, timelineDate, renderers])

  // Reset waveforms only on patient change
  useEffect(() => {
    renderers.ecg.reset()
    renderers.spo2.reset()
    renderers.resp.reset()
  }, [patient, renderers])

  useAnimationLoop((dt) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const layout = layoutRef.current
    const info = `${patient.gender} · DOB ${patient.birthDate}`
    const v = vitalsRef.current

    // Redraw chrome (clears canvas)
    drawChrome(ctx, layout, patient.name, info)

    // Update and draw all waveforms
    renderers.ecg.update(dt)
    renderers.ecg.draw(ctx, layout.ecg)

    renderers.spo2.update(dt)
    renderers.spo2.draw(ctx, layout.spo2)

    renderers.resp.update(dt)
    renderers.resp.draw(ctx, layout.resp)

    // Draw numeric displays
    drawLargeNumeric(ctx, layout.hrNum, v.hr, COLORS.labelEcg, 'bpm')
    drawLargeNumeric(ctx, layout.spo2Num, v.spo2, COLORS.labelSpo2, '%')
    drawLargeNumeric(ctx, layout.respNum, v.resp, COLORS.labelResp, '/min')

    drawSmallNumeric(ctx, layout.bpNum, formatBP(v.sysBP, v.diaBP), COLORS.labelBp, 'mmHg')
    drawSmallNumeric(ctx, layout.tempNum, formatTemp(v.temp), COLORS.labelTemp, '°C')
    drawSmallNumeric(ctx, layout.bmiNum, formatBMI(v.bmi), COLORS.labelBmi, 'kg/m²')
  })

  return (
    <div className="monitor-wrapper">
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="monitor-canvas"
      />
    </div>
  )
}
