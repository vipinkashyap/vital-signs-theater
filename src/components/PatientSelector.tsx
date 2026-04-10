import type { RosterEntry } from '../fhir/types'
import './PatientSelector.css'

interface Props {
  roster: RosterEntry[]
  selectedId: string | null
  onSelect: (id: string) => void
  loading: boolean
  error: string | null
}

export function PatientSelector({ roster, selectedId, onSelect, loading, error }: Props) {
  if (loading) {
    return <aside className="patient-selector"><p className="status">Loading patients…</p></aside>
  }
  if (error) {
    return <aside className="patient-selector"><p className="status error">{error}</p></aside>
  }

  return (
    <aside className="patient-selector">
      <h2>Patients</h2>
      <ul>
        {roster.map(p => (
          <li key={p.id}>
            <button
              className={p.id === selectedId ? 'selected' : ''}
              onClick={() => onSelect(p.id)}
            >
              <span className="name">{p.name}</span>
              <span className="meta">
                {p.gender === 'male' ? 'M' : 'F'} · {p.age}y · {p.conditionCount} dx
              </span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  )
}
