import { useState, useEffect } from 'react'
import { PatientSelector } from './components/PatientSelector'
import { Monitor } from './components/Monitor'
import { TimelineScrubber } from './components/TimelineScrubber'
import { usePatientRoster } from './hooks/usePatientRoster'
import { usePatientLoader } from './hooks/usePatientLoader'
import './App.css'

function App() {
  const { roster, loading: rosterLoading, error: rosterError } = usePatientRoster()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { patient, loading: patientLoading } = usePatientLoader(selectedId)
  const [timelineDate, setTimelineDate] = useState<string | null>(null)

  // Reset timeline when patient changes
  useEffect(() => {
    setTimelineDate(null)
  }, [selectedId])

  return (
    <div className="app">
      <PatientSelector
        roster={roster}
        selectedId={selectedId}
        onSelect={setSelectedId}
        loading={rosterLoading}
        error={rosterError}
      />
      <div className="main-column">
        <main className="monitor-area">
          {!selectedId && (
            <p className="monitor-placeholder">Select a patient to begin monitoring</p>
          )}
          {selectedId && patientLoading && (
            <p className="monitor-placeholder">Loading patient data…</p>
          )}
          {patient && !patientLoading && (
            <Monitor patient={patient} timelineDate={timelineDate} />
          )}
        </main>
        {patient && !patientLoading && (
          <TimelineScrubber
            patient={patient}
            currentDate={timelineDate}
            onDateChange={setTimelineDate}
          />
        )}
      </div>
    </div>
  )
}

export default App
