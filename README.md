# CYLTEZO® 3D Showcase — Interactive Biomanufacturing & Device Exhibit

![React 19 + TypeScript](https://img.shields.io/badge/Frontend-React%2019%20%2B%20TypeScript-78f038?style=flat-square&labelColor=081014)
![60fps Studio 3D Canvas](https://img.shields.io/badge/Graphics-60fps%20Studio%203D%20Canvas-22d3ee?style=flat-square&labelColor=081014)
![21 Process Steps](https://img.shields.io/badge/Process-21%20Interactive%203D%20Steps-facc15?style=flat-square&labelColor=081014)
![Tailwind CSS v4](https://img.shields.io/badge/Styling-Tailwind%20CSS%20v4-38bdf8?style=flat-square&labelColor=081014)
![License: MIT](https://img.shields.io/badge/License-MIT-eceae0?style=flat-square&labelColor=081014)

An interactive, museum-grade **3D Biomanufacturing & Autoinjector Digital Exhibit** visualizing the complete 21-step production journey of **Cyltezo® (adalimumab-adbm)** — from **Phase I: Drug Substance** (12 upstream, harvest, purification, and formulation steps) through **Phase II: Drug Product** (9 aseptic fill-finish, automated inspection, robotic autoinjector assembly, and cold-chain packaging steps).

Every single one of the **21 hexagonal exhibit pods** is clickable and launches its own dedicated **60fps studio-lit 3D animation** with drag-to-orbit rotation, synchronized 3-stage *"How This Step Works"* breakdowns, and interactive engineering controls.

> **Educational & Simulation Disclaimer**
> All live batch readings (`Temp`, `pH`, `Dissolved O₂`, fill weights, optical inspection counters, and simulated parameter drift events) in **Cyltezo® 3D Showcase** are **100% simulated client-side frontend data** created solely for interactive education, executive walkthroughs, and UI/UX visualization. This application does **not** connect to real manufacturing equipment, SCADA/DCS networks, or clinical systems.

---

## Visual Showcase

### 1. Glowing Hexagonal Process Wall (21-Step Digital Twin)
A backlit dark-mode digital twin of the physical hexagonal manufacturing exhibit with recessed 3D shadowbox pods, metallic corner mounting pins, flowing neon lime & cyan circuit animations, hover previews, a **Guided Auto-Tour**, and instant click-to-3D navigation across all 21 steps.

![Cyltezo Hexagonal Process Wall](screenshots/hex-process-wall.png)

### 2. Live 3D Isometric Facility Ops (Animated Cleanroom Operators & AGVs)
Click **`3D Facility Ops`** in the top bar (or **`Watch Operators Working in 3D Facility`** from any process step) to watch **11 animated cleanroom operators** in sterile bunny suits and **3 autonomous AGV shuttles** actively operating all 6 Cyltezo® cleanroom suites (`ST-01` Upstream through `ST-06` Pen Assembly & Cold-Chain Truck Dock). Supports drag-to-orbit, click-to-follow camera tracking, individual operator pause/resume, speed multiplier (`1× / 2× / 4×`), floating glass HUD panels, and instant deep-links back into each step's 3D close-up — in both **Dark Exhibit Mode** and **Bright Lab Mode**:

![Cyltezo 3D Facility Ops — Dark Exhibit Mode](screenshots/facility-3d-ops-dark.png)

![Cyltezo 3D Facility Ops — Bright Lab Mode](screenshots/facility-3d-ops-light.png)

### 3. Dedicated 3D Step Explainer — Production Bioreactor (Studio Render)
Clicking any hexagon launches its bespoke 60fps 3D scene rendered with brushed stainless-steel shading, borosilicate glass reflections, specular-lit particles, soft studio floor shadows, playback speed controls (`0.5× Slow`, `1× Normal`, `1.8× Fast`), and live-synced 3-stage *"How This Step Works"* cards.

![Cyltezo 12,000L Production Bioreactor 3D](screenshots/bioreactor-3d-studio.png)

### 4. 3D Autoinjector X-Ray Cutaway & Live Button Activation
Interactive 3D cutaway of the **Cyltezo® Pen (40 mg / 0.8 mL)** featuring ribbed elastomer stoppers, a compressed 3D helical stainless drive spring, glossy ergonomic polymer shells, and a live **Press Activation Button** simulator demonstrating *Before vs. After* activation (Click 1 spring release, dose delivery, green viewing window fill, and Click 2 passive safety shield lock).

![Cyltezo 3D Autoinjector Cutaway](screenshots/autoinjector-cutaway-3d.png)

### 5. Live Batch Telemetry & Automated Optical Inspection Line
Real-time simulated GMP control room tracking upstream bioreactor sensors, fill volume accuracy, closed-loop IPC drift auto-correction (**Simulate Parameter Drift**), the 3 In-Process Control pillars (*Optical*, *Gravimetric*, *Dimensional*), and an animated **Automated Optical Visual Inspection Line** scanning prefilled syringes.

![Cyltezo Live Batch & Optical QC Monitor](screenshots/live-batch-qc.png)

---

## Interactive Modules

| Module | Scope | Key Interactive Features |
| --- | --- | --- |
| **Hex Process Wall** | Full 21-Step Journey | Backlit 3D shadowbox hexagons, flowing circuit energy pulses, Phase I/II filter, hover Stage Inspector, **Guided Auto-Tour**, click any hexagon to launch its 3D explainer. |
| **3D Facility Ops** | Live 6-Suite Campus | Full-screen 60fps isometric 3D cleanroom floor with **11 animated GMP operators**, **3 AGV shuttles**, cutaway **2–8 °C reefer truck**, floating glass HUD panels, **Follow Camera**, speed controls (`1×/2×/4×`), and step deep-links. |
| **21-Step 3D Explainer** | Steps 1–21 Individually | 21 bespoke 60fps 3D studio renders (drag-to-orbit 360°, zoom, `0.5×/1×/1.8×` playback) paired with synchronized 3-phase *"How This Step Works"* cards and bottom 21-step switcher. |
| **3D Bioprocess Lab** | Drug Substance (1–12) | Deep-dive 3D lab with live **Seed Train Scale** switcher (`1 mL` → `2 L` → `50 L` → `12,000 L`), **Impeller RPM** slider, 5-stage chromatography cascade + UV280 chromatogram, and TFF membrane. |
| **3D Autoinjector Studio** | Drug Product (13–21) | **Before / After Fire Cutaway** with live spring activation & slow-mo, **3D Step-by-Step Assembly** (`PFS → LSA → TSA+LSA → Grip Shells → Label`) with Exploded View, and interactive **Finished Product Box** display case. |
| **Live Batch & QC** | Steps 14–15 + Telemetry | 6 live sparkline KPI cards, **Simulate Parameter Drift** closed-loop feedback demo, animated **Optical Syringe Inspection Conveyor**, and full IPC Matrix table. |

---

## Complete 21-Step 3D Process Map

### Phase I — Drug Substance (Steps 1–12)
1. **Recombinant DNA** — 3D double helix splicing antibody gene sequence into spinning expression plasmid
2. **Host Cell Line** — Fresnel-lit 3D mammalian CHO cell transcribing & secreting Y-shaped IgG1 antibodies
3. **Cell Bank Starting Vial (1 mL)** — Graduated borosilicate cryovial thawing from `-150 °C` LN₂ vapor to `37 °C`
4. **Cell Culture Expansion (Shake Flask: 250 mL–2 L)** — Conical glass flask orbiting on a brushed-aluminum shaker deck
5. **Wave Bioreactor Bag (10–50 L)** — Single-use glossy polymer pillow bag rocking on a heated stainless cradle
6. **Production Bioreactor (100–12,000 L)** — Industrial glass/steel vessel with dual spinning Rushton impellers & O₂ sparging
7. **Harvest Centrifuge + Filtration** — High-speed disc-stack centrifuge feeding a stainless depth-filter housing
8. **Three Chromatography Steps** — Sequential **1. Pro A** (affinity), **2. QSFF** (anion exchange), and **3. CEX** (cation exchange) columns
9. **Viral Nanofiltration** — Sanitary `20 nm` hollow-fiber cartridge physically blocking viral particles while IgG passes cleanly
10. **Additional Chromatography (HIC)** — Hydrophobic interaction resin beads trapping aggregates for `>99.7%` monomer purity
11. **Tangential Flow Filtration (TFF) + Formulation** — Cross-flow membrane cassette concentrating to `50 mg/mL` citrate-free buffer
12. **Final Drug Substance** — Dual redundant `0.22 µm` sterilizing filters filling chilled bulk storage vessel

### Phase II — Drug Product (Steps 13–21)
13. **Filling of Syringe (PFS)** — Grade A aseptic dosing needle dispensing `0.80 mL` and seating ribbed elastomer plunger stopper
14. **In-Process Checks** — Gravimetric micro-balance, optical laser micrometer curtain, and closed-loop servo feedback
15. **Visual Inspection of Prefilled Syringes** — High-speed 8-syringe rotating inspection carousel under optical vision gate
16. **Insert PFS in Lower Sub Assembly (LSA)** — Robotic insertion and flange lock inside passive needle-guard housing
17. **Assembled Core Device (TSA + LSA)** — Spring-loaded Top Sub Assembly mating cleanly onto LSA+PFS
18. **Snap Grip Shells Over Core Device** — Ergonomic white & Cyltezo®-green shells snapping around core body
19. **Device Labeling & Serialization** — Wrap-around labeling verified by overhead 2D DataMatrix UDI laser scanner
20. **Autoinjector Cross-Section (Before & After Activation)** — Interactive X-ray cutaway with live spring-firing & needle-guard lockout
21. **Finished Product Kit** — Opening 3D folding carton showcasing 2× blistered pens, IFU, Med Guide, PI insert, and 2× alcohol swabs

---

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/bafalaAz/cyltezo-3d-showcase.git
cd cyltezo-3d-showcase

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev

# 4. Build for production
npm run build
```

## Deploy to Netlify

This project includes [netlify.toml](netlify.toml) preconfigured with `command = "npm run build"`, `publish = "dist"`, and SPA redirects:

```bash
npx netlify-cli deploy --prod
```

---

## Architecture

```text
src/
├── components/
│   ├── HeaderShell.tsx              # Sticky backlit exhibit chrome + Light/Dark theme transition
│   ├── HexIconGlyphs.tsx            # 21 bespoke technical schematics matching the physical wall
│   └── three/
│       ├── studioRender.ts          # Studio lighting, brushed steel, borosilicate glass & glossy spheres
│       ├── DrugSubstanceStep3D.tsx  # 12 individual 60fps 3D animations (Steps 1–12)
│       ├── DrugProductStep3D.tsx    # 8 individual 60fps 3D animations (Steps 13–19, 21)
│       ├── Autoinjector3DCanvas.tsx # Interactive 3D cutaway spring-fire & assembly engine (Step 20)
│       ├── Bioprocess3DCanvas.tsx   # Multi-scene 3D Bioprocess Lab engine
│       └── FacilityOps3DCanvas.tsx  # 60fps isometric 3D cleanroom campus with animated operators & AGVs
├── context/
│   └── ShowcaseContext.tsx          # Unified tour, step navigation & live GMP simulation state
├── data/
│   ├── cyltezoProcess.ts            # Exact 21-step process catalog & exhibit coordinates
│   ├── facilityData.ts              # 6 cleanroom suites, 11 animated GMP operators & 3 AGV routes
│   └── stepExplainerData.ts         # Synchronized 3-stage "How It Works" breakdowns
└── pages/
    ├── HexWallView.tsx              # Recessed 3D shadowbox Hexagonal Process Wall twin
    ├── FacilityOpsPage.tsx          # Floating glass HUD 3D Facility Operations command view
    ├── StepExplainerView.tsx        # Dedicated full-screen 3D explainer for each clicked step
    ├── BioprocessLabPage.tsx        # Phase I interactive 3D Bioprocess Lab
    ├── AutoinjectorStudioPage.tsx   # Phase II 3D Assembly, Fire Cutaway & Finished Box Studio
    └── BatchMonitorPage.tsx         # Live GMP Telemetry & Optical Syringe Inspection Line
```

## License

Released under the [MIT License](LICENSE).
