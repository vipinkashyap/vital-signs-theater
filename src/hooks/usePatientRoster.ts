import { useState, useEffect } from 'react'
import type { RosterEntry } from '../fhir/types'

const BASE = import.meta.env.BASE_URL

export function usePatientRoster() {
  const [roster, setRoster] = useState<RosterEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`${BASE}data/index.json`)
      .then(res => {
        if (!res.ok) throw new Error(`Failed to load roster: ${res.status}`)
        return res.json()
      })
      .then(setRoster)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  return { roster, loading, error }
}
