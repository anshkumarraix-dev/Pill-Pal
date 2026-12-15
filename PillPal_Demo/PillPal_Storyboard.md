# PillPal — Hackathon Demo Video Storyboard

- **Title:** PillPal — Global Medicine Safety Guide
- **Tagline:** Scan. Understand. Stay Safe.
- **Format:** MP4 (H.264 + AAC Stereo), 1920×1080 (16:9), 30 fps
- **Target Duration:** ~2:35 (155 seconds)
- **Design System:** Modern Clinic (`#F3F9F8` canvas, `#FFFFFF` surfaces, `#0B6E6E` deep teal, `#F4B84A` amber accent, Figtree / Public Sans / IBM Plex Mono)

---

## Scene Breakdown

| Scene | Timecode | Duration | Visuals & UI Action | Audio / Voiceover | On-Screen Captions & Callouts |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Opening** | `0:00 – 0:15` | 15s | Animated PillPal brand mark (teal rounded square, white cross, amber capsule), ECG pulse line, title & tagline reveal on `#F3F9F8` canvas. | *"Medicines are everywhere. But understanding their labels isn't always easy..."* | `PILLPAL` · `Global Medicine Safety Guide` · `Scan. Understand. Stay Safe.` |
| **2. The Problem** | `0:15 – 0:30` | 15s | 3-panel editorial visual: (1) Elderly person with small-print label, (2) Unfamiliar generic/brand terminology, (3) Traveler reading foreign-language packaging. | *"Whether you're traveling, managing multiple medicines, or helping an elderly family member..."* | `Small Print & Complex Terms` · `Unfamiliar Ingredients` · `Language Barriers` |
| **3. Introducing PillPal** | `0:30 – 0:45` | 15s | Live Next.js app (`http://localhost:3000`) home screen: camera scanner viewfinder, Demo samples, Manual medicine search, TopBar Language selector. | *"Meet PillPal, a global medicine safety guide designed to make printed medicine information more accessible..."* | Callouts: `Camera & Upload Scanner`, `Demo Samples`, `Manual Search`, `6-Language Picker` |
| **4. Medicine Scanning & OCR** | `0:45 – 1:10` | 25s | Live app: click `Tylenol Extra Strength` (`intl-acetaminophen`) demo sample. Show `ScanReadback` extracted fields: brand name, Acetaminophen 500 mg, expiry `MAR 28`, detected language. | *"With PillPal, you can scan a medicine label or test with built-in demo samples. Gemini powers text extraction only..."* | Banner: `Gemini = OCR text extraction only` · `Deterministic WHO INN matching` |
| **5. Understanding Medicine Info** | `1:10 – 1:30` | 20s | Live app `ResultView`: WHO INN (`Paracetamol`), ATC `N02BE01`, At-a-glance Purpose + Expiry cards, Instruction Pictograms, expandable How to take / Avoid / Side effects / See doctor, Voice playback button, unverified caution banner. | *"Every result card shows the WHO International Nonproprietary Name, purpose, clear instruction pictograms..."* | Callouts: `Local Knowledge Base`, `Voice Playback`, `Verification Caution` |
| **6. Multilingual Experience** | `1:30 – 1:45` | 15s | Live app: open `LanguagePicker` showing English, Hindi, Spanish, French, Portuguese, Arabic. Switch to Hindi, then Arabic (`ar`) demonstrating full RTL layout mirroring. | *"With six supported languages—English, Hindi, Spanish, French, Portuguese, and Arabic—including full Arabic right-to-left layouts..."* | `6 Languages` · `Full Arabic RTL Support` |
| **7. Medicine Safety Features** | `1:45 – 2:05` | 20s | Live app: save `Warfarin` + `Ibuprofen` (`interacting-pair`) and `Amoxicillin` (`expired-amoxicillin`). Open **My Medicines** (Red/Yellow interaction warnings, Expiry alert, `needs-verification` notice), then **Schedule** (Morning/Afternoon/Night slots + daily check-offs). | *"Save medicines to your device to track expiry alerts, check red and yellow drug-interaction warnings, and organize your daily dose schedule..."* | Notice: `Prototype rules awaiting clinical verification` |
| **8. Privacy & Responsible AI** | `2:05 – 2:20` | 15s | Clean animated architecture flow: `USER → MEDICINE IMAGE → GEMINI OCR → INGREDIENT MATCHING → LOCAL KNOWLEDGE BASE → MEDICINE INFORMATION` + 6 privacy/safety principles. | *"We believe healthcare technology must be responsible. PillPal requires no login, processes images in memory..."* | `No Login` · `In-Memory OCR` · `Local Storage Only` · `Unknown-Ingredient Gate` |
| **9. Closing** | `2:20 – 2:35` | 15s | PillPal logo, live app preview frame, subtle global motif, closing tagline. | *"PillPal. Global Medicine Safety Guide. Scan. Understand. Stay Safe. Making medicine information more accessible, one label at a time."* | `PILLPAL` · `SCAN • UNDERSTAND • STAY SAFE` |
