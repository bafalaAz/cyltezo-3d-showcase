export type SuiteId = 'upstream' | 'bioreactor' | 'purification' | 'tff' | 'fill-finish' | 'assembly-dock';

export interface FacilitySuite {
  id: SuiteId;
  code: string;
  name: string;
  phase: 'Drug Substance' | 'Drug Product';
  stepRange: string;
  primaryStepId: string;
  gmpGrade: string;
  tempLabel: string;
  statusText: string;
  progressPct: number;
  // Center coordinates on normalized facility floor (-1.6..1.6 x -1.1..1.1)
  cx: number;
  cz: number;
  w: number;
  d: number;
  accent: string;
  description: string;
}

export interface CleanroomOperator {
  id: string;
  name: string;
  initials: string;
  role: string;
  suiteId: SuiteId;
  suitColor: string; // Visor/trim color
  task: string;
  stepId: string;
  gmpCert: string;
  shift: string;
  tasksCompleted: number;
  // Waypoints inside/around their assigned suite (in world floor coords)
  waypoints: Array<{ x: number; z: number }>;
  speed: number;
}

export interface FacilityAgv {
  id: string;
  label: string;
  cargo: string;
  routeLabel: string;
  batteryPct: number;
  waypoints: Array<{ x: number; z: number }>;
  speed: number;
  accent: string;
}

export const FACILITY_SUITES: FacilitySuite[] = [
  {
    id: 'upstream',
    code: 'ST-01',
    name: 'Upstream Cell Culture',
    phase: 'Drug Substance',
    stepRange: 'Steps 1–5',
    primaryStepId: 'ds-05',
    gmpGrade: 'ISO 5 / Grade A Hoods',
    tempLabel: '37.0 °C · 5% CO₂',
    statusText: 'Expanding Seed Train',
    progressPct: 100,
    cx: -1.05,
    cz: -0.58,
    w: 0.88,
    d: 0.78,
    accent: '#78f038',
    description: 'Thawing 1 mL cell bank vials, incubating orbital shake flasks (250 mL–2 L) and rocking 50 L Wave Bags.',
  },
  {
    id: 'bioreactor',
    code: 'ST-02',
    name: '12,000 L Bioreactor Hall',
    phase: 'Drug Substance',
    stepRange: 'Step 6',
    primaryStepId: 'ds-06',
    gmpGrade: 'Closed SIP Vessel',
    tempLabel: '37.0 °C · pH 7.08',
    statusText: 'Active Fed-Batch Run',
    progressPct: 86,
    cx: 0.0,
    cz: -0.58,
    w: 0.94,
    d: 0.78,
    accent: '#22d3ee',
    description: 'Industrial 12,000 L stirred-tank bioreactors expressing monoclonal antibodies with continuous O₂ sparging.',
  },
  {
    id: 'purification',
    code: 'ST-03',
    name: 'Harvest & Chromatography',
    phase: 'Drug Substance',
    stepRange: 'Steps 7–10',
    primaryStepId: 'ds-08',
    gmpGrade: 'ISO 7 Downstream',
    tempLabel: '18.5 °C · >99.7% Pure',
    statusText: 'Pro A → QSFF → CEX → HIC',
    progressPct: 74,
    cx: 1.05,
    cz: -0.58,
    w: 0.88,
    d: 0.78,
    accent: '#a78bfa',
    description: 'Disc-stack harvest centrifuge, 3-step chromatography cascade, 20 nm viral nanofilter & HIC polishing.',
  },
  {
    id: 'tff',
    code: 'ST-04',
    name: 'TFF & Bulk Drug Substance',
    phase: 'Drug Substance',
    stepRange: 'Steps 11–12',
    primaryStepId: 'ds-11',
    gmpGrade: 'Grade A Sterile Fill',
    tempLabel: '4.2 °C · 50 mg/mL',
    statusText: 'Concentrating & Bagging',
    progressPct: 68,
    cx: -1.05,
    cz: 0.56,
    w: 0.88,
    d: 0.78,
    accent: '#10b981',
    description: 'Tangential Flow Filtration concentrating to 50 mg/mL citrate-free buffer into sterile bulk storage bags.',
  },
  {
    id: 'fill-finish',
    code: 'ST-05',
    name: 'Grade A Fill & Vision QC',
    phase: 'Drug Product',
    stepRange: 'Steps 13–15',
    primaryStepId: 'dp-01',
    gmpGrade: 'Grade A Isolator',
    tempLabel: '0.80 mL · 99.74% Pass',
    statusText: 'Filling & Optical Scan',
    progressPct: 62,
    cx: 0.0,
    cz: 0.56,
    w: 0.94,
    d: 0.78,
    accent: '#38bdf8',
    description: 'Aseptic robotic syringe filling (PFS), real-time gravimetric IPC checks, and 100% optical camera inspection.',
  },
  {
    id: 'assembly-dock',
    code: 'ST-06',
    name: 'Pen Assembly & Cold Dock',
    phase: 'Drug Product',
    stepRange: 'Steps 16–21',
    primaryStepId: 'dp-08',
    gmpGrade: 'ISO 7 + 2–8 °C Dock',
    tempLabel: '5.0 °C Cold-Chain',
    statusText: 'Snapping Shells & Loading',
    progressPct: 54,
    cx: 1.05,
    cz: 0.56,
    w: 0.88,
    d: 0.78,
    accent: '#facc15',
    description: 'Automated LSA+PFS, TSA core lock, ergonomic grip shells, UDI labeling, cartoning & refrigerated truck loading.',
  },
];

export const CLEANROOM_OPERATORS: CleanroomOperator[] = [
  {
    id: 'OP-01',
    name: 'Dr. Elena Chen',
    initials: 'EC',
    role: 'Upstream Scientist',
    suiteId: 'upstream',
    suitColor: '#78f038',
    task: 'Thawing 1 mL WCB cryovial & inoculating shake flask',
    stepId: 'ds-03',
    gmpCert: 'Grade A Biosafety',
    shift: '06:00 – 14:00',
    tasksCompleted: 14,
    waypoints: [
      { x: -1.32, z: -0.76 },
      { x: -1.04, z: -0.76 },
      { x: -1.04, z: -0.44 },
      { x: -1.32, z: -0.44 },
    ],
    speed: 0.24,
  },
  {
    id: 'OP-02',
    name: 'Marcus Vance',
    initials: 'MV',
    role: 'Cell Culture Specialist',
    suiteId: 'upstream',
    suitColor: '#22d3ee',
    task: 'Monitoring 50 L rocking Wave Bag O₂ saturation',
    stepId: 'ds-05',
    gmpCert: 'ISO 5 Cleanroom',
    shift: '06:00 – 14:00',
    tasksCompleted: 19,
    waypoints: [
      { x: -0.76, z: -0.72 },
      { x: -0.76, z: -0.34 },
      { x: -0.96, z: -0.34 },
    ],
    speed: 0.21,
  },
  {
    id: 'OP-03',
    name: 'Priya Nair',
    initials: 'PN',
    role: 'Lead Bioreactor Engineer',
    suiteId: 'bioreactor',
    suitColor: '#22d3ee',
    task: 'Verifying 12,000 L pH 7.08 & nutrient feed profile',
    stepId: 'ds-06',
    gmpCert: 'SIP Automation Lead',
    shift: '06:00 – 14:00',
    tasksCompleted: 28,
    waypoints: [
      { x: -0.32, z: -0.74 },
      { x: 0.32, z: -0.74 },
      { x: 0.32, z: -0.32 },
      { x: -0.32, z: -0.32 },
    ],
    speed: 0.26,
  },
  {
    id: 'OP-04',
    name: 'Kenji Sato',
    initials: 'KS',
    role: 'Bioprocess Operator',
    suiteId: 'bioreactor',
    suitColor: '#78f038',
    task: 'Pulling sterile inline viability & titer sample',
    stepId: 'ds-06',
    gmpCert: 'Grade C Closed Ops',
    shift: '06:00 – 14:00',
    tasksCompleted: 22,
    waypoints: [
      { x: 0.28, z: -0.4 },
      { x: 0.0, z: -0.26 },
      { x: -0.26, z: -0.4 },
    ],
    speed: 0.22,
  },
  {
    id: 'OP-05',
    name: 'Sofia Morales',
    initials: 'SM',
    role: 'Downstream Specialist',
    suiteId: 'purification',
    suitColor: '#a78bfa',
    task: 'Running Pro A / QSFF / CEX chromatography elution',
    stepId: 'ds-08',
    gmpCert: 'Purification Lead',
    shift: '06:00 – 14:00',
    tasksCompleted: 17,
    waypoints: [
      { x: 0.74, z: -0.74 },
      { x: 1.32, z: -0.74 },
      { x: 1.32, z: -0.42 },
      { x: 0.74, z: -0.42 },
    ],
    speed: 0.25,
  },
  {
    id: 'OP-06',
    name: 'Liam O’Connor',
    initials: 'LO',
    role: 'Viral Safety Technician',
    suiteId: 'purification',
    suitColor: '#facc15',
    task: 'Verifying 20 nm hollow-fiber viral filter integrity',
    stepId: 'ds-09',
    gmpCert: 'Post-Viral Clean Suite',
    shift: '06:00 – 14:00',
    tasksCompleted: 16,
    waypoints: [
      { x: 1.24, z: -0.3 },
      { x: 0.86, z: -0.3 },
      { x: 0.86, z: -0.52 },
    ],
    speed: 0.2,
  },
  {
    id: 'OP-07',
    name: 'Amara Okafor',
    initials: 'AO',
    role: 'Formulation Specialist',
    suiteId: 'tff',
    suitColor: '#10b981',
    task: 'Controlling TFF diafiltration to 50 mg/mL citrate-free',
    stepId: 'ds-11',
    gmpCert: 'UFDF & Sterile Fill',
    shift: '06:00 – 14:00',
    tasksCompleted: 21,
    waypoints: [
      { x: -1.32, z: 0.34 },
      { x: -0.76, z: 0.34 },
      { x: -0.76, z: 0.76 },
      { x: -1.32, z: 0.76 },
    ],
    speed: 0.23,
  },
  {
    id: 'OP-08',
    name: 'Hannah Kim',
    initials: 'HK',
    role: 'Aseptic Fill Operator',
    suiteId: 'fill-finish',
    suitColor: '#38bdf8',
    task: 'Operating Grade A syringe isolator (0.80 mL PFS fill)',
    stepId: 'dp-01',
    gmpCert: 'Grade A Isolator Cert',
    shift: '06:00 – 14:00',
    tasksCompleted: 34,
    waypoints: [
      { x: -0.32, z: 0.34 },
      { x: 0.28, z: 0.34 },
      { x: 0.28, z: 0.68 },
    ],
    speed: 0.24,
  },
  {
    id: 'OP-09',
    name: 'Noah Lindqvist',
    initials: 'NL',
    role: 'Optical Vision QA Lead',
    suiteId: 'fill-finish',
    suitColor: '#78f038',
    task: 'Auditing 100% camera syringe inspection rejects (99.74%)',
    stepId: 'dp-03',
    gmpCert: 'Qualified Visual Inspector',
    shift: '06:00 – 14:00',
    tasksCompleted: 41,
    waypoints: [
      { x: 0.32, z: 0.78 },
      { x: -0.28, z: 0.78 },
      { x: -0.28, z: 0.56 },
    ],
    speed: 0.22,
  },
  {
    id: 'OP-10',
    name: 'Chloe Laurent',
    initials: 'CL',
    role: 'Device Assembly Engineer',
    suiteId: 'assembly-dock',
    suitColor: '#facc15',
    task: 'Monitoring LSA+TSA core lock & ergonomic grip snap-fit',
    stepId: 'dp-06',
    gmpCert: 'ISO 7 Device Assembly',
    shift: '06:00 – 14:00',
    tasksCompleted: 38,
    waypoints: [
      { x: 0.74, z: 0.34 },
      { x: 1.24, z: 0.34 },
      { x: 1.24, z: 0.64 },
      { x: 0.74, z: 0.64 },
    ],
    speed: 0.26,
  },
  {
    id: 'OP-11',
    name: 'Devon Brooks',
    initials: 'DB',
    role: 'Cold-Chain Release Lead',
    suiteId: 'assembly-dock',
    suitColor: '#78f038',
    task: 'Staging serialized Cyltezo® Pen cartons into 2–8 °C dock',
    stepId: 'dp-09',
    gmpCert: 'Cold-Chain Logistics',
    shift: '06:00 – 14:00',
    tasksCompleted: 26,
    waypoints: [
      { x: 1.32, z: 0.78 },
      { x: 1.62, z: 0.78 },
      { x: 1.62, z: 0.42 },
      { x: 1.32, z: 0.42 },
    ],
    speed: 0.25,
  },
];

export const FACILITY_AGVS: FacilityAgv[] = [
  {
    id: 'AGV-01',
    label: 'Sterile Bulk DS Shuttle',
    cargo: '50 mg/mL Drug Substance Bag',
    routeLabel: 'Suite 4 (TFF) ↔ Suite 5 (Grade A Fill)',
    batteryPct: 92,
    waypoints: [
      { x: -0.68, z: 0.0 },
      { x: -0.02, z: 0.0 },
      { x: -0.02, z: 0.22 },
      { x: -0.68, z: 0.22 },
    ],
    speed: 0.32,
    accent: '#78f038',
  },
  {
    id: 'AGV-02',
    label: 'Inspected Syringe Carrier',
    cargo: '480× Verified PFS Tray',
    routeLabel: 'Suite 5 (Vision QC) ↔ Suite 6 (Pen Assembly)',
    batteryPct: 84,
    waypoints: [
      { x: 0.22, z: 0.0 },
      { x: 0.88, z: 0.0 },
      { x: 0.88, z: 0.22 },
      { x: 0.22, z: 0.22 },
    ],
    speed: 0.34,
    accent: '#22d3ee',
  },
  {
    id: 'AGV-03',
    label: 'Cold-Chain Pallet Mover',
    cargo: 'Cyltezo® Pen Cartons (2–8 °C)',
    routeLabel: 'Suite 6 (Packaging) ↔ Cold-Chain Truck Bay',
    batteryPct: 79,
    waypoints: [
      { x: 1.28, z: 0.56 },
      { x: 1.76, z: 0.56 },
    ],
    speed: 0.3,
    accent: '#facc15',
  },
];
