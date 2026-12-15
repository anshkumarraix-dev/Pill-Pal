# PillPal — Global Medicine Safety Guide

PillPal helps people anywhere in the world understand printed medicine labels in their own language, with voice playback, conservative expiry checks, drug-interaction warnings, and a daily dose schedule. It works across countries and scripts without requiring user accounts, logins, or country-specific assumptions.

## Safety Boundaries & Honest Limits

- **AI is OCR & classification-only**:
  - When you scan a photo, Google's Gemini API is called server-side strictly to transcribe printed text (`brandName`, `ingredients[]`, `strengthRaw`, `expiryRaw`, `detectedLanguage`, `legibility`).
  - When Ask PillPal is enabled (`CHAT_ENABLED="true"`), Gemini is called strictly as a JSON classifier (`intent`, `medicineMentions`, `topics`, `urgentCategory`, `outOfScopeReason`). It never writes any user-visible text; every answer comes from `data/medicines.json`, `data/interactions.json`, or fixed i18n strings.
- **Local knowledge base only**: All medicine explanations come exclusively from `data/medicines.json`, matched by active ingredient (WHO INN and regional aliases).
- **Combination-medicine safety gate**: If a scanned product contains multiple active ingredients and **any** ingredient is not in the local knowledge base, PillPal refuses to show partial guidance as complete advice and directs the user to a doctor or pharmacist.
- **Verification transparency**:
  - Every medicine entry currently carries `"verified": false` until clinically reviewed.
  - Non-English translations carry `"translationReviewed": false` and display a caution banner alongside the English reference text.
  - Every drug-interaction rule carries `"sources": []` and `"sourceStatus": "needs-verification"`, with a visible notice on every alert.
- **No counterfeit verification**: PillPal cannot detect counterfeit, tampered, or compromised medicines.
- **Global emergency wording**: PillPal never hardcodes single-country emergency phone numbers.
- **Privacy**: Uploaded photos are resized in the browser (up to 25 MB input, <= 3 MB compressed JPEG), held in server memory only for the duration of the OCR request, never stored by PillPal, and never logged. On the free Gemini tier, Google may use submitted content to improve its products and human reviewers may read it, so do not scan labels showing your name or personal details — use the demo samples for demos. Saved medicines and daily check-offs stay in browser `localStorage` only (no user accounts or cloud database).

## Screenshots

> Add demo screenshots here:
> - `docs/screenshots/scan-home.png` — Modern Clinic home screen with PillPal brand header, viewfinder scan area, interactive Label Anatomy guide, Demo samples, and manual search
> - `docs/screenshots/result-voice.png` — Medicine result leaflet with At-a-glance Purpose + Expiry cards, instruction pictograms, voice controls, and side-by-side English reference
> - `docs/screenshots/my-medicines-interactions.png` — My Medicines table with Red/Yellow interaction diagrams and inline expiry editing
> - `docs/screenshots/schedule-rtl.png` — Daily schedule in Arabic (RTL) with Morning/Afternoon/Night scenes and expiry alert banners

## Local Setup

### Prerequisites

- Node.js 22+
- A Gemini API key (`GEMINI_API_KEY`) for live photo OCR (Demo samples, manual search, voice playback, My Medicines, interactions, and daily schedule all work even without a key)

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` from `.env.example` (note: `.env*` files are git-ignored; never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
3. Set your environment variables in `.env.local`:
   - `GEMINI_API_KEY` — Server-only secret key used exclusively by `services/gemini.ts`. Never expose with `NEXT_PUBLIC_`.
   - `GEMINI_MODEL` — Optional model override (defaults to `gemini-4-hydrogen` in `server/config.ts`).
   - `APP_URL` — Optional origin URL used for same-origin checks when deployed.
4. Start the development server on port 3000:
   ```bash
   npm run dev
   ```

## Running Tests & Verification

```bash
# Unit tests for ingredient normalization/matching and global expiry date parsing
npm test

# ESLint validation
npm run lint

# Production build check
npm run build

# Reproducible matcher & expiry evaluation harness
npm run eval
```

## Evaluation

Run `npm run eval` (offline, no Gemini calls) to evaluate `matchExtractedLabel` against `evals/matcher-cases.json`, `parseExpiryDate` against `evals/expiry-cases.json`, and any logged real-photo trials in `evals/photo-trials.csv`.

The harness writes `evals/results.json` (read at build time by the **Accuracy and testing** table in About) and `evals/RESULTS.md`, reporting:
- Per-category pass/fail counts and overall **correct-status rate**
- **WRONG MATCH** count (`matched` status with the wrong active ingredient)
- **FALSE SAFE** count (expected `unknown`, `partial-combo`, or `unreadable`, but returned `matched`)
- Failing case IDs with expected vs actual output

`npm run eval` exits with code `1` whenever `WRONG MATCH > 0` or `FALSE SAFE > 0`.

## Architecture Overview

PillPal is a Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 application built with the **Modern Clinic** design system (cool mint canvas `#F3F9F8`, crisp white surfaces `#FFFFFF`, deep teal `#0B6E6E`, Figtree / Public Sans / IBM Plex Mono / Noto Devanagari & Arabic, `A A A` text-size scaling, 4 opaque semantic alert blocks, React Portal dialogs and language picker, and `motion` transitions respecting `prefers-reduced-motion`):

- **Client (`components/`, `components/visuals/`, `hooks/`, `lib/`, `i18n/`)**:
  - `TopBar` provides a single-row sticky navigation bar with the PillPal brand logo, route tabs, persistent `A A A` text-size control (`18px / 21px / 24px`), and an accessible React Portal `LanguagePicker`.
  - `ScannerPanel` captures via live camera (`getUserMedia`) or file picker, validates MIME type (`jpeg/png/webp`) and 25 MB max source size before reading, and compresses to max ~1600px JPEG (<= 3 MB) via offscreen canvas (`lib/imageProcessor.ts`).
  - `ManualSearch` debounces queries (300ms) against `GET /api/medicines/search` with automatic offline fallback to the on-device catalog.
  - `ResultView` displays INN, WHO ATC code, verbatim strength, `ScanReadback` preview, an At-a-glance 2-card row (Purpose + Expiry), grounded `PictogramGrid` instruction pictograms, 4 expandable leaflet sections, unreviewed-translation side-by-side English reference, Web Speech API playback (`hooks/useSpeech.ts`), and `SaveMedicineForm`.
  - `MyMedicinesView` & `ScheduleView` persist text-only records in `localStorage` (`lib/storage.ts`) with strict schema validation, corruption recovery, blocked-storage fallback, inline expiry editing, midnight date rollover, and live interaction checking with `InteractionPair` diagrams and `TimeOfDayScene` banners.
  - **Original Inline SVG Visual Layer (`components/visuals/`)**: Modular flat 2px rounded-stroke line-art components (each `< 6 KB`) covering 16 instruction pictograms (`InstructionPictogram`, `PictogramGrid`), interactive `LabelAnatomy` hotspots, 4-tab `PhotoGuide`, `ScanReadback`, 8 `DosageFormIcon` shapes, `TimeOfDayScene`, `InteractionPair`, `PeopleIllustrations`, `LanguageBubbles`, `HowItWorksScenes`, `MedicineShelf`, `DayArc`, `WelcomeTour`, `KnowCheckAsk`, and `StateIllustrations`.
  - 6 UI locales (`en`, `es`, `fr`, `pt`, `hi`, `ar`) with 100% key parity (380 keys each), automatic browser detection, RTL mirroring for Arabic, localized `app/not-found.tsx`, and Devanagari/Arabic typography rules (no italics, uppercase, or letter-spacing).
- **Server (`app/api/`, `server/`, `services/`)**:
  - `POST /api/scan` — Same-origin check, sliding-window IP rate limit (10 req/min), bounded JSON body, MIME/base64/5 MB/magic-byte verification, Gemini Vision OCR (`services/gemini.ts`), deterministic INN/alias matching (`services/matcher.ts`), and conservative expiry parsing (`services/expiry.ts`).
  - `POST /api/demo-sample` — Runs 4 predefined extracted-label presets through the exact same matcher and expiry parser without calling Gemini.
  - `GET /api/medicines/search` & `GET /api/medicines/[id]` — Local knowledge base lookups.
  - `POST /api/interactions/check` — Pairwise interaction evaluation sorted Red first, then Yellow.
  - `GET /api/health` — Lightweight service status (never exposes secrets).
  - `next.config.ts` isolates development output into `.next-dev` (`PHASE_DEVELOPMENT_SERVER`) while production builds write to `.next`, preventing manifest collisions when building alongside a running dev server.

## Data Model

### `data/medicines.json` (`MedicineEntry`)

```ts
{
  id: string;                 // lowercase slug (e.g. "paracetamol")
  inn: string;                // WHO International Nonproprietary Name
  aliases: string[];          // regional INN aliases (e.g. "acetaminophen")
  brandExamples: string[];    // common international brand names
  atcCode: string;            // WHO ATC code
  purpose: LocalizedText;     // en, es, fr, pt, hi, ar
  howToTake: LocalizedText;
  avoid: LocalizedText;
  sideEffects: LocalizedText;
  seeDoctorIf: LocalizedText;
  translationReviewed: Record<SupportedLanguage, boolean>;
  sources: string[];          // e.g. ["WHO Essential Medicines List", "WHO ATC"]
  verified: boolean;          // false until clinically signed off
  instructionIcons?: InstructionIconKey[]; // grounded visual pictograms (only icons backed by guidance text)
  forms?: DosageFormKey[];                 // known pharmaceutical dosage forms
  visualsReviewed?: boolean;               // false until pictograms are clinically signed off
}
```

### `data/interactions.json` (`InteractionRule`)

```ts
{
  id: string;
  a: string;                  // medicine id
  b: string;                  // medicine id
  severity: "red" | "yellow";
  message: LocalizedText;     // en, es, fr, pt, hi, ar
  sources: string[];          // [] until clinically verified
  sourceStatus: "needs-verification" | "verified";
}
```

### On-Device `localStorage` (`SavedMedicine`)

Stored under `pillpal_saved_medicines_v1` as text-only JSON (never images):

```ts
{
  savedId: string;
  medicineId: string;
  inn: string;
  brandLabel: string | null;
  strength: string | null;
  expiryRaw: string | null;
  expiryISO: string | null;
  slots: ("morning" | "afternoon" | "night")[];
  takenDates: Record<string, ("morning" | "afternoon" | "night")[]>;
  addedAt: string;
}
```

## Accessibility & WCAG 2.1 Contrast

Every foreground/background pairing in the Modern Clinic palette exceeds WCAG 2.1 AA (`>= 4.5:1`), with 11 of 15 pairings achieving AAA (`>= 7.0:1`):

| Token Pair | Contrast Ratio | WCAG Level |
| --- | --- | --- |
| `--ink` (`#0B1F24`) on `--bg` (`#F3F9F8`) | **15.96:1** | AAA |
| `--ink` (`#0B1F24`) on `--surface` (`#FFFFFF`) | **16.99:1** | AAA |
| `--ink` (`#0B1F24`) on `--surface-tint` (`#E3F4F2`) | **14.96:1** | AAA |
| `--ink` (`#0B1F24`) on `--primary-soft` (`#CFEFEA`) | **13.91:1** | AAA |
| `--muted` (`#3F5A60`) on `--bg` (`#F3F9F8`) | **6.94:1** | AA |
| `--muted` (`#3F5A60`) on `--surface` (`#FFFFFF`) | **7.39:1** | AAA |
| `--primary` (`#0B6E6E`) on `--surface` (`#FFFFFF`) | **6.05:1** | AA |
| `--primary` (`#0B6E6E`) on `--bg` (`#F3F9F8`) | **5.68:1** | AA |
| `#FFFFFF` on `--primary` (`#0B6E6E`) | **6.05:1** | AA |
| `#FFFFFF` on `--primary-hover` (`#085858`) | **8.24:1** | AAA |
| `#FFFFFF` on `--primary-press` (`#064646`) | **10.65:1** | AAA |
| `--danger-ink` (`#9B1C1C`) on `--danger-bg` (`#FDECEC`) | **7.14:1** | AAA |
| `--caution-ink` (`#7A4200`) on `--caution-bg` (`#FFF4DB`) | **7.37:1** | AAA |
| `--safe-ink` (`#14532D`) on `--safe-bg` (`#E7F6EC`) | **8.15:1** | AAA |
| `--info-ink` (`#064646`) on `--info-bg` (`#E3F4F2`) | **9.37:1** | AAA |

## How to Add a Medicine or Translation

1. Add a new entry to `data/medicines.json` using the WHO INN as `inn`, lowercase slug as `id`, and real WHO ATC code in `atcCode`.
2. Populate all 6 languages (`en`, `es`, `fr`, `pt`, `hi`, `ar`) for `purpose`, `howToTake`, `avoid`, `sideEffects`, and `seeDoctorIf`.
3. Keep `"verified": false` and set `"translationReviewed"` to `false` for any language not yet reviewed by a qualified medical translator.
4. Only include real, verifiable reference frameworks in `sources` (never invent citations or links).
5. If adding an interaction rule in `data/interactions.json`, reference valid `id` values from `data/medicines.json` and keep `"sourceStatus": "needs-verification"` and `"sources": []` until clinically verified.
6. Run `npm test` and `npm run build` to verify catalog loading and matching.

## Known Limitations

- **Catalog size**: The MVP includes 17 essential global medicines and 12 interaction pairs. Medicines outside this list cleanly display a "Not in our database" notice.
- **Clinical review pending**: Medicine guidance, non-English translations, and interaction rules are prototypes and have not yet undergone formal pharmacist/physician sign-off.
- **Voice availability depends on the device**: Browser `speechSynthesis` voices vary by OS; when no voice exists for the active language, PillPal displays a caution notice and offers to read the English reference text instead.
- **In-memory rate limiting**: The 10 req/min rate limiter on `/api/scan` lives in server memory and resets on server restart (suitable for single-instance hackathon deployment).
- **Offline scanning**: Live photo OCR requires internet access to reach the Gemini API; manual search, saved medicines, and the daily schedule continue working offline.

## Deploy on Vercel

1. Push the repository to GitHub/GitLab/Bitbucket and import it in [Vercel](https://vercel.com/). `bun.lock` is detected automatically.
2. Set **Node.js Version** to **22.x** in **Project Settings → General → Node.js Version**.
3. Add environment variables in **Project Settings → Environment Variables**:
   - `GEMINI_API_KEY` — Your server-only Google AI Studio Gemini API key.
   - `GEMINI_MODEL` — Optional model override (defaults to `gemini-4-hydrogen`).
4. Deploy. `next build` and all API routes run out of the box with no database or auth setup required.

## AI Assistance

Google AI Studio and Gemini models were used during development to assist with code generation, refactoring, and multi-language draft copy. All medical safety rules, OCR-only runtime boundaries, matching logic, and unit tests were explicitly specified and verified against the project's safety requirements.
