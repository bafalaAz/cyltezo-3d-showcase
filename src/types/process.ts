export type PhaseId = 'drug-substance' | 'drug-product';
export type ViewTab = 'hex-wall' | 'facility-3d' | 'step-explainer' | 'bioprocess-3d' | 'autoinjector-3d' | 'batch-monitor';
export type BioSceneId = 'dna-cell' | 'bioreactor' | 'chromatography' | 'tff-formulation';
export type AutoMode = 'assembly' | 'cutaway' | 'finished-kit';
export type ThemeMode = 'dark' | 'light';

export interface ProcessMetric {
  label: string;
  value: string;
}

export interface MicroPhase {
  title: string;
  detail: string;
}

export interface ProcessStep {
  id: string;
  number: number; // 1..21
  phase: PhaseId;
  substage: 'Upstream' | 'Harvest' | 'Purification' | 'Formulation' | 'Fill-Finish' | 'Device Assembly' | 'Packaging';
  title: string;
  wallCaption: string;
  shortLabel: string;
  scaleText: string;
  scaleProgress: number; // 0..100 for visual volume/progress bar
  summary: string;
  whyItMatters: string;
  howItWorks?: [MicroPhase, MicroPhase, MicroPhase];
  gmpClass: string;
  duration: string;
  metrics: ProcessMetric[];
  iconType:
    | 'dna'
    | 'cell'
    | 'vial'
    | 'flask'
    | 'wavebag'
    | 'bioreactor'
    | 'centrifuge'
    | 'chrom3'
    | 'viral'
    | 'hic'
    | 'tff'
    | 'finalds'
    | 'pfs'
    | 'ipc'
    | 'inspection'
    | 'lsa'
    | 'core'
    | 'shells'
    | 'label'
    | 'cutaway'
    | 'finished';
  // Coordinates on the SVG Hex Wall (0..1000 x 0..560)
  wallX: number;
  wallY: number;
  accent: 'lime' | 'cyan' | 'amber';
  // Linked interactive 3D module jump
  linkedTab: ViewTab;
  linkedBioScene?: BioSceneId;
  linkedAssemblyStep?: number;
}

export interface TelemetryPoint {
  time: string;
  temp: number;
  ph: number;
  doPct: number;
  fillMl: number;
}

export interface IpcParameter {
  id: string;
  parameter: string;
  stage: string;
  target: string;
  current: string;
  status: 'in_spec' | 'adjusting';
  method: 'Optical' | 'Gravimetric' | 'Dimensional' | 'Inline Probe';
}
