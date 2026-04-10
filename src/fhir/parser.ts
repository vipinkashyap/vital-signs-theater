/**
 * Utilities for querying patient vitals at a specific point in time.
 */

import type { SlimPatient, SlimVital } from './types'

/**
 * Get the most recent vital of each code at or before the given date.
 * Returns a Map of code → SlimVital.
 */
export function vitalsAtDate(patient: SlimPatient, date: string): Map<string, SlimVital> {
  const result = new Map<string, SlimVital>()

  // Vitals are sorted chronologically.
  // Walk forward, overwriting each code — after the loop, we have
  // the latest value at or before `date` for each code.
  for (const v of patient.vitals) {
    if (v.dateTime.localeCompare(date) > 0) break
    result.set(v.code, v)
  }

  return result
}

/**
 * Get the date range of all vitals for a patient.
 */
export function vitalDateRange(patient: SlimPatient): { min: string; max: string } | null {
  if (patient.vitals.length === 0) return null
  return {
    min: patient.vitals[0].dateTime,
    max: patient.vitals[patient.vitals.length - 1].dateTime,
  }
}

/**
 * Get unique encounter dates from vitals (date portion only).
 */
export function encounterDates(patient: SlimPatient): string[] {
  const seen = new Set<string>()
  for (const v of patient.vitals) {
    seen.add(v.dateTime.slice(0, 10))
  }
  return Array.from(seen).sort()
}

/**
 * Get active conditions at a given date.
 */
export function activeConditionsAtDate(patient: SlimPatient, date: string): number {
  let count = 0
  for (const c of patient.conditions) {
    if (c.onsetDateTime.localeCompare(date) <= 0) {
      if (!c.abatementDateTime || c.abatementDateTime.localeCompare(date) > 0) {
        count++
      }
    }
  }
  return count
}
