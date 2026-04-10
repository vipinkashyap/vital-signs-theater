import { useMemo } from 'react'
import type { SlimPatient } from '../fhir/types'
import { encounterDates, activeConditionsAtDate } from '../fhir/parser'
import './TimelineScrubber.css'

interface Props {
  patient: SlimPatient
  currentDate: string | null   // null = latest
  onDateChange: (date: string | null) => void
}

export function TimelineScrubber({ patient, currentDate, onDateChange }: Props) {
  const dates = useMemo(() => encounterDates(patient), [patient])

  const dateRange = useMemo(() => {
    if (dates.length === 0) return null
    return { min: dates[0], max: dates[dates.length - 1] }
  }, [dates])

  if (!dateRange || dates.length < 2) {
    return (
      <div className="timeline-scrubber">
        <span className="timeline-label">Not enough data for timeline</span>
      </div>
    )
  }

  // Convert current slider position to index
  const currentIdx = currentDate
    ? dates.findIndex(d => d >= currentDate)
    : dates.length - 1
  const effectiveIdx = currentIdx === -1 ? dates.length - 1 : currentIdx

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = parseInt(e.target.value, 10)
    if (idx >= dates.length - 1) {
      onDateChange(null) // null = latest
    } else {
      onDateChange(dates[idx])
    }
  }

  const displayDate = dates[effectiveIdx]
  const activeDx = activeConditionsAtDate(patient, displayDate)
  const isLatest = currentDate === null

  return (
    <div className="timeline-scrubber">
      <span className="timeline-label">TIMELINE</span>
      <span className="timeline-date-start">{dateRange.min}</span>
      <input
        type="range"
        className="timeline-slider"
        min={0}
        max={dates.length - 1}
        value={effectiveIdx}
        onChange={handleChange}
      />
      <span className="timeline-date-end">{dateRange.max}</span>
      <span className="timeline-current">
        {displayDate} {isLatest ? '(latest)' : ''} · {activeDx} active dx
      </span>
    </div>
  )
}
