import { useState, useEffect } from 'react'
import type { SlimPatient } from '../fhir/types'

const BASE = import.meta.env.BASE_URL
const cache = new Map<string, SlimPatient>()

export function usePatientLoader(patientId: string | null) {
  const [patient, setPatient] = useState<SlimPatient | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!patientId) {
      setPatient(null)
      return
    }

    const cached = cache.get(patientId)
    if (cached) {
      setPatient(cached)
      return
    }

    setLoading(true)
    setError(null)

    fetch(`${BASE}data/patients/${patientId}.json`)
      .then(res => {
        if (!res.ok) throw new Error(`Failed to load patient: ${res.status}`)
        return res.json()
      })
      .then((data: SlimPatient) => {
        cache.set(patientId, data)
        setPatient(data)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [patientId])

  return { patient, loading, error }
}
