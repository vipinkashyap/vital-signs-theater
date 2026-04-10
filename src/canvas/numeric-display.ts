/**
 * Numeric display renderer for the monitor's right-side panels
 * and bottom strip. Draws large/small numbers with units.
 */

export interface NumericValue {
  value: number | null
  unit?: string
}

/**
 * Draw a large numeric value in a monitor region (HR, SpO2, RESP).
 * Shows the value bottom-right aligned with the label top-left (drawn by chrome).
 */
export function drawLargeNumeric(
  ctx: CanvasRenderingContext2D,
  region: { x: number; y: number; w: number; h: number },
  value: number | null,
  color: string,
  unit?: string,
) {
  const text = value !== null ? Math.round(value).toString() : '---'

  ctx.fillStyle = color
  ctx.font = 'bold 52px "JetBrains Mono", "SF Mono", monospace'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'bottom'
  ctx.fillText(text, region.x + region.w - 12, region.y + region.h - 8)

  // Unit label (smaller, dimmer)
  if (unit && value !== null) {
    ctx.font = '12px "JetBrains Mono", "SF Mono", monospace'
    ctx.globalAlpha = 0.5
    ctx.fillText(unit, region.x + region.w - 12, region.y + region.h - 64)
    ctx.globalAlpha = 1
  }

  ctx.textAlign = 'left'
}

/**
 * Draw a small numeric value in the bottom strip (BP, TEMP, BMI).
 */
export function drawSmallNumeric(
  ctx: CanvasRenderingContext2D,
  region: { x: number; y: number; w: number; h: number },
  value: string,
  color: string,
  unit?: string,
) {
  ctx.fillStyle = color
  ctx.font = 'bold 28px "JetBrains Mono", "SF Mono", monospace'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'bottom'
  ctx.fillText(value, region.x + region.w - 8, region.y + region.h - 6)

  if (unit) {
    ctx.font = '10px "JetBrains Mono", "SF Mono", monospace'
    ctx.globalAlpha = 0.5
    ctx.fillText(unit, region.x + region.w - 8, region.y + region.h - 38)
    ctx.globalAlpha = 1
  }

  ctx.textAlign = 'left'
}

/**
 * Format blood pressure as "sys/dia" string.
 */
export function formatBP(systolic: number | null, diastolic: number | null): string {
  if (systolic === null && diastolic === null) return '---/---'
  const sys = systolic !== null ? Math.round(systolic).toString() : '---'
  const dia = diastolic !== null ? Math.round(diastolic).toString() : '---'
  return `${sys}/${dia}`
}

/**
 * Format temperature with one decimal place.
 */
export function formatTemp(value: number | null): string {
  if (value === null) return '---'
  return value.toFixed(1)
}

/**
 * Format BMI with one decimal place.
 */
export function formatBMI(value: number | null): string {
  if (value === null) return '---'
  return value.toFixed(1)
}
