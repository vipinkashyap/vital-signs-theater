/**
 * Synthea FHIR R4 → Slim JSON preprocessor
 *
 * Reads raw FHIR bundles from ./synthea-raw/
 * Outputs:
 *   - public/data/patients/{id}.json  (one per patient)
 *   - public/data/index.json          (roster for patient selector)
 *
 * Usage: npx tsx scripts/preprocess-synthea.ts
 */

import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'fs'
import { join } from 'path'
import type { Bundle, BundleEntry, Patient, Observation, Condition } from 'fhir/r4'

// --- Output types ---

interface SlimVital {
  code: string       // LOINC code
  display: string    // Human-readable name
  value: number
  unit: string
  dateTime: string   // ISO 8601
}

interface SlimCondition {
  code: string       // SNOMED-CT code
  display: string
  onsetDateTime: string
  abatementDateTime: string | null
}

interface SlimPatient {
  id: string
  name: string
  gender: string
  birthDate: string
  vitals: SlimVital[]
  conditions: SlimCondition[]
}

interface RosterEntry {
  id: string
  name: string
  gender: string
  birthDate: string
  age: number
  conditionCount: number
}

// --- Helpers ---

function getPatientName(patient: Patient): string {
  const name = patient.name?.[0]
  if (!name) return 'Unknown'
  const given = name.given?.join(' ') ?? ''
  const family = name.family ?? ''
  return `${given} ${family}`.trim() || 'Unknown'
}

function calculateAge(birthDate: string): number {
  const birth = new Date(birthDate)
  const now = new Date()
  let age = now.getFullYear() - birth.getFullYear()
  const monthDiff = now.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age--
  }
  return age
}

function isVitalSignObservation(resource: Observation): boolean {
  return resource.category?.some(
    cat => cat.coding?.some(c => c.code === 'vital-signs')
  ) ?? false
}

function extractVital(obs: Observation): SlimVital | null {
  const coding = obs.code?.coding?.[0]
  if (!coding?.code) return null

  // Handle component-based observations (e.g., blood pressure has systolic + diastolic)
  if (obs.component && obs.component.length > 0) {
    // Return null here — we extract components separately below
    return null
  }

  const value = obs.valueQuantity?.value
  if (value === undefined) return null

  return {
    code: coding.code,
    display: coding.display ?? coding.code,
    value,
    unit: obs.valueQuantity?.unit ?? '',
    dateTime: obs.effectiveDateTime ?? '',
  }
}

function extractBPComponents(obs: Observation): SlimVital[] {
  if (!obs.component) return []
  const dateTime = obs.effectiveDateTime ?? ''
  const vitals: SlimVital[] = []

  for (const comp of obs.component) {
    const coding = comp.code?.coding?.[0]
    const value = comp.valueQuantity?.value
    if (!coding?.code || value === undefined) continue
    vitals.push({
      code: coding.code,
      display: coding.display ?? coding.code,
      value,
      unit: comp.valueQuantity?.unit ?? '',
      dateTime,
    })
  }
  return vitals
}

function extractCondition(cond: Condition): SlimCondition | null {
  const coding = cond.code?.coding?.[0]
  if (!coding?.code) return null

  return {
    code: coding.code,
    display: coding.display ?? coding.code,
    onsetDateTime: cond.onsetDateTime ?? '',
    abatementDateTime: cond.abatementDateTime ?? null,
  }
}

// --- Main ---

const RAW_DIR = join(process.cwd(), 'synthea-raw')
const OUT_DIR = join(process.cwd(), 'public', 'data', 'patients')
const INDEX_PATH = join(process.cwd(), 'public', 'data', 'index.json')

if (!existsSync(RAW_DIR)) {
  console.error(`Error: ${RAW_DIR} does not exist. Download Synthea FHIR bundles there first.`)
  process.exit(1)
}

mkdirSync(OUT_DIR, { recursive: true })

const files = readdirSync(RAW_DIR).filter(f => f.endsWith('.json'))
if (files.length === 0) {
  console.error(`No .json files found in ${RAW_DIR}`)
  process.exit(1)
}

console.log(`Processing ${files.length} FHIR bundles...`)

const roster: RosterEntry[] = []

for (const file of files) {
  const raw = readFileSync(join(RAW_DIR, file), 'utf-8')
  const bundle: Bundle = JSON.parse(raw)

  if (bundle.resourceType !== 'Bundle' || !bundle.entry) {
    console.warn(`Skipping ${file}: not a valid FHIR Bundle`)
    continue
  }

  // Find the Patient resource
  const patientEntry = bundle.entry.find(
    (e: BundleEntry) => e.resource?.resourceType === 'Patient'
  )
  if (!patientEntry?.resource) {
    console.warn(`Skipping ${file}: no Patient resource found`)
    continue
  }

  const patient = patientEntry.resource as Patient
  const patientId = patient.id ?? file.replace('.json', '')

  // Extract vital-sign observations
  const vitals: SlimVital[] = []
  for (const entry of bundle.entry) {
    if (entry.resource?.resourceType !== 'Observation') continue
    const obs = entry.resource as Observation
    if (!isVitalSignObservation(obs)) continue

    // Handle blood pressure (component-based)
    const bpComponents = extractBPComponents(obs)
    if (bpComponents.length > 0) {
      vitals.push(...bpComponents)
      continue
    }

    const vital = extractVital(obs)
    if (vital) vitals.push(vital)
  }

  // Sort vitals by date
  vitals.sort((a, b) => a.dateTime.localeCompare(b.dateTime))

  // Extract conditions
  const conditions: SlimCondition[] = []
  for (const entry of bundle.entry) {
    if (entry.resource?.resourceType !== 'Condition') continue
    const cond = extractCondition(entry.resource as Condition)
    if (cond) conditions.push(cond)
  }

  // Sort conditions by onset
  conditions.sort((a, b) => a.onsetDateTime.localeCompare(b.onsetDateTime))

  const slim: SlimPatient = {
    id: patientId,
    name: getPatientName(patient),
    gender: patient.gender ?? 'unknown',
    birthDate: patient.birthDate ?? '',
    vitals,
    conditions,
  }

  writeFileSync(join(OUT_DIR, `${patientId}.json`), JSON.stringify(slim, null, 2))

  roster.push({
    id: patientId,
    name: slim.name,
    gender: slim.gender,
    birthDate: slim.birthDate,
    age: slim.birthDate ? calculateAge(slim.birthDate) : 0,
    conditionCount: conditions.length,
  })

  console.log(`  ✓ ${slim.name} — ${vitals.length} vitals, ${conditions.length} conditions`)
}

// Sort roster by name
roster.sort((a, b) => a.name.localeCompare(b.name))

writeFileSync(INDEX_PATH, JSON.stringify(roster, null, 2))

console.log(`\nDone! ${roster.length} patients processed.`)
console.log(`  Patient files: ${OUT_DIR}/`)
console.log(`  Roster index:  ${INDEX_PATH}`)
