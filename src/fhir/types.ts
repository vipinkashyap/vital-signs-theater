export interface SlimVital {
  code: string
  display: string
  value: number
  unit: string
  dateTime: string
}

export interface SlimCondition {
  code: string
  display: string
  onsetDateTime: string
  abatementDateTime: string | null
}

export interface SlimPatient {
  id: string
  name: string
  gender: string
  birthDate: string
  vitals: SlimVital[]
  conditions: SlimCondition[]
}

export interface RosterEntry {
  id: string
  name: string
  gender: string
  birthDate: string
  age: number
  conditionCount: number
}

/** LOINC codes for the vitals we display on the monitor */
export const VITAL_CODES = {
  HEART_RATE: '8867-4',
  SYSTOLIC_BP: '8480-6',
  DIASTOLIC_BP: '8462-4',
  RESPIRATORY_RATE: '9279-1',
  O2_SAT: '2708-6',
  BODY_TEMP: '8310-5',
  BODY_TEMP_ORAL: '8331-1',
  BMI: '39156-5',
} as const
