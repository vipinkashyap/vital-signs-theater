# Vital Signs Theater

A data-driven hospital bedside monitor rendered in HTML Canvas, powered by [Synthea](https://synthetichealth.github.io/synthea/) synthetic patient data. Select a patient, watch their vitals come alive.

**[Live Demo](https://vipinkashyap.github.io/vital-signs-theater/)**

## What it does

- Renders a pixel-perfect hospital bedside monitor using the raw Canvas 2D API
- Scrolling ECG waveform with a parameterized PQRST model, cycle duration driven by heart rate
- SpO2 plethysmograph with systolic upstroke and dicrotic notch
- Respiratory trace with asymmetric inspiration/expiration
- Numeric displays for HR, SpO2, RESP, blood pressure, temperature, and BMI
- All values sourced from Synthea FHIR R4 patient observations
- Timeline scrubber to move through a patient's medical history and watch vitals change
- Phosphor-green-on-black aesthetic with glow effects

## Tech stack

- **Vite + React + TypeScript** -- static site, no backend
- **Raw Canvas 2D API** -- no PixiJS, no Konva. Just `getContext('2d')`, `requestAnimationFrame`, and a circular buffer
- **Synthea FHIR R4 JSON** -- preprocessed into slim per-patient JSON files
- **GitHub Pages** -- deployed via GitHub Actions on push to `main`

## Getting started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

## Loading patient data

The repo ships with 10 preprocessed patients in `public/data/`. To use your own:

1. Download Synthea FHIR R4 bundles (one JSON per patient) into `synthea-raw/`:
   ```bash
   curl -LO https://synthetichealth.github.io/synthea-sample-data/downloads/synthea_sample_data_fhir_r4_sep2019.zip
   unzip synthea_sample_data_fhir_r4_sep2019.zip
   mv fhir/*.json synthea-raw/
   ```

2. Run the preprocessing script:
   ```bash
   npx tsx scripts/preprocess-synthea.ts
   ```

   This extracts Patient demographics, vital-sign Observations, and Conditions into slim JSON files in `public/data/patients/`, plus a roster index at `public/data/index.json`.

## Project structure

```
src/
  components/       React components (PatientSelector, Monitor, TimelineScrubber)
  canvas/           Canvas 2D renderers (monitor chrome, ECG, SpO2, resp, numerics)
  fhir/             Data types and query utilities
  hooks/            usePatientRoster, usePatientLoader, useAnimationLoop
  utils/            PQRST waveform model, circular buffer
scripts/            Synthea FHIR preprocessing pipeline
public/data/        Pre-processed patient JSON (committed to repo)
```

## How the waveforms work

The ECG uses a parameterized PQRST model built from Gaussian bumps placed at the timing of each wave component. Heart rate from the patient's observations controls cycle duration. The SpO2 plethysmograph models the systolic upstroke, dicrotic notch, and diastolic decay of a real pulse waveform. The respiratory trace uses an asymmetric sinusoid (faster inspiration, slower expiration).

All waveforms use a circular buffer that scrolls left at 100 px/s via `requestAnimationFrame`, with delta-time smoothing to stay frame-rate independent.

## License

MIT
