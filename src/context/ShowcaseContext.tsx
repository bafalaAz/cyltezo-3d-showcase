import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { PROCESS_STEPS } from '../data/cyltezoProcess';
import type { SuiteId } from '../data/facilityData';
import type {
  AutoMode,
  BioSceneId,
  IpcParameter,
  PhaseId,
  ProcessStep,
  TelemetryPoint,
  ThemeMode,
  ViewTab,
} from '../types/process';

interface ShowcaseContextValue {
  activeTab: ViewTab;
  setActiveTab: (t: ViewTab) => void;
  theme: ThemeMode;
  toggleTheme: (e?: React.MouseEvent) => void;

  // Hex Wall & Guided Auto-Tour
  wallFilter: 'all' | PhaseId;
  setWallFilter: (f: 'all' | PhaseId) => void;
  selectedStepId: string;
  selectedStep: ProcessStep;
  selectStep: (id: string) => void;
  nextStep: () => void;
  prevStep: () => void;
  tourPlaying: boolean;
  setTourPlaying: (v: boolean) => void;

  // 3D Bioprocess Lab state
  bioScene: BioSceneId;
  setBioScene: (s: BioSceneId) => void;

  // 3D Autoinjector state
  autoMode: AutoMode;
  setAutoMode: (m: AutoMode) => void;
  assemblyStage: number; // 0..4
  setAssemblyStage: (n: number) => void;

  // Jump from Hex Wall directly into dedicated 3D Step Explainer or 3D Facility Ops!
  openStepExplainer: (stepId: string) => void;
  launch3DForStep: (step: ProcessStep) => void;
  focusedSuiteId: SuiteId | null;
  setFocusedSuiteId: (s: SuiteId | null) => void;
  openFacilityForStep: (stepId: string) => void;

  // Live Simulated Batch Telemetry
  telemetryHistory: TelemetryPoint[];
  liveTemp: number;
  livePh: number;
  liveDo: number;
  liveYield: number;
  liveFillMl: number;
  inspectedCount: number;
  rejectedCount: number;
  driftActive: boolean;
  triggerSimulatedDrift: () => void;
  ipcParams: IpcParameter[];
}

const ShowcaseContext = createContext<ShowcaseContextValue | null>(null);

const INITIAL_HISTORY: TelemetryPoint[] = Array.from({ length: 18 }).map((_, i) => ({
  time: `T-${18 - i}m`,
  temp: +(37.0 + Math.sin(i * 0.5) * 0.06).toFixed(2),
  ph: +(7.08 + Math.cos(i * 0.4) * 0.02).toFixed(2),
  doPct: +(42.4 + Math.sin(i * 0.6) * 0.8).toFixed(1),
  fillMl: +(0.801 + Math.sin(i * 0.7) * 0.002).toFixed(3),
}));

export function stepIdToSuiteId(stepId: string): SuiteId {
  if (stepId === 'ds-06') return 'bioreactor';
  if (stepId === 'ds-07' || stepId === 'ds-08' || stepId === 'ds-09' || stepId === 'ds-10') return 'purification';
  if (stepId === 'ds-11' || stepId === 'ds-12') return 'tff';
  if (stepId === 'dp-01' || stepId === 'dp-02' || stepId === 'dp-03') return 'fill-finish';
  if (stepId.startsWith('dp-')) return 'assembly-dock';
  return 'upstream';
}

export const ShowcaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<ViewTab>('hex-wall');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [wallFilter, setWallFilter] = useState<'all' | PhaseId>('all');
  const [selectedStepId, setSelectedStepId] = useState<string>('ds-01');
  const [tourPlaying, setTourPlaying] = useState<boolean>(false);
  const [focusedSuiteId, setFocusedSuiteId] = useState<SuiteId | null>(null);

  const [bioScene, setBioScene] = useState<BioSceneId>('bioreactor');
  const [autoMode, setAutoMode] = useState<AutoMode>('cutaway');
  const [assemblyStage, setAssemblyStage] = useState<number>(4);

  // Live GMP Telemetry State
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryPoint[]>(INITIAL_HISTORY);
  const [liveTemp, setLiveTemp] = useState<number>(37.01);
  const [livePh, setLivePh] = useState<number>(7.08);
  const [liveDo, setLiveDo] = useState<number>(42.5);
  const [liveYield, setLiveYield] = useState<number>(94.8);
  const [liveFillMl, setLiveFillMl] = useState<number>(0.802);
  const [inspectedCount, setInspectedCount] = useState<number>(14820);
  const [rejectedCount, setRejectedCount] = useState<number>(38);
  const [driftActive, setDriftActive] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(theme);
  }, [theme]);

  const toggleTheme = useCallback((e?: React.MouseEvent) => {
    const root = document.documentElement;
    root.style.setProperty('--reveal-x', e ? `${e.clientX}px` : '90%');
    root.style.setProperty('--reveal-y', e ? `${e.clientY}px` : '34px');
    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    const flip = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
    if (typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(flip);
    } else {
      flip();
    }
  }, []);

  const selectedStep = PROCESS_STEPS.find((s) => s.id === selectedStepId) ?? PROCESS_STEPS[0];

  const selectStep = useCallback((id: string) => {
    setSelectedStepId(id);
  }, []);

  const nextStep = useCallback(() => {
    setSelectedStepId((curr) => {
      const idx = PROCESS_STEPS.findIndex((s) => s.id === curr);
      return PROCESS_STEPS[(idx + 1) % PROCESS_STEPS.length].id;
    });
  }, []);

  const prevStep = useCallback(() => {
    setSelectedStepId((curr) => {
      const idx = PROCESS_STEPS.findIndex((s) => s.id === curr);
      return PROCESS_STEPS[(idx - 1 + PROCESS_STEPS.length) % PROCESS_STEPS.length].id;
    });
  }, []);

  // Guided Cinematic Auto-Tour
  useEffect(() => {
    if (!tourPlaying) return;
    const id = window.setInterval(() => {
      nextStep();
    }, 3400);
    return () => window.clearInterval(id);
  }, [tourPlaying, nextStep]);

  // Live GMP Telemetry Tick
  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveTemp((t) => {
        const target = driftActive ? 37.42 : 37.0;
        return +(t + (target - t) * 0.25 + (Math.random() - 0.5) * 0.04).toFixed(2);
      });
      setLivePh((p) => {
        const target = driftActive ? 7.24 : 7.08;
        return +(p + (target - p) * 0.25 + (Math.random() - 0.5) * 0.015).toFixed(2);
      });
      setLiveDo((d) => +(Math.max(38, Math.min(46, d + (Math.random() - 0.5) * 0.5))).toFixed(1));
      setLiveYield((y) => +(Math.max(93.8, Math.min(95.9, y + (Math.random() - 0.5) * 0.08))).toFixed(1));
      setLiveFillMl(() => +(0.8 + (Math.random() - 0.45) * 0.005).toFixed(3));
      setInspectedCount((c) => c + 4);
      if (Math.random() < 0.08) setRejectedCount((r) => r + 1);

      setTelemetryHistory((prev) => [
        ...prev.slice(1),
        {
          time: 'Now',
          temp: +(37.0 + (driftActive ? 0.35 : 0) + (Math.random() - 0.5) * 0.06).toFixed(2),
          ph: +(7.08 + (driftActive ? 0.14 : 0) + (Math.random() - 0.5) * 0.02).toFixed(2),
          doPct: +(42.4 + (Math.random() - 0.5) * 0.9).toFixed(1),
          fillMl: +(0.8 + (Math.random() - 0.5) * 0.004).toFixed(3),
        },
      ]);
    }, 1100);
    return () => window.clearInterval(id);
  }, [driftActive]);

  const triggerSimulatedDrift = useCallback(() => {
    setDriftActive(true);
    window.setTimeout(() => {
      setDriftActive(false);
    }, 5500);
  }, []);

  const openStepExplainer = useCallback((stepId: string) => {
    setTourPlaying(false);
    setSelectedStepId(stepId);
    setActiveTab('step-explainer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openFacilityForStep = useCallback((stepId: string) => {
    setTourPlaying(false);
    setFocusedSuiteId(stepIdToSuiteId(stepId));
    setActiveTab('facility-3d');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const launch3DForStep = useCallback((step: ProcessStep) => {
    setTourPlaying(false);
    if (step.linkedTab === 'bioprocess-3d') {
      if (step.linkedBioScene) setBioScene(step.linkedBioScene);
      setActiveTab('bioprocess-3d');
    } else if (step.linkedTab === 'autoinjector-3d') {
      if (step.iconType === 'cutaway') {
        setAutoMode('cutaway');
      } else if (step.iconType === 'finished') {
        setAutoMode('finished-kit');
      } else {
        setAutoMode('assembly');
        setAssemblyStage(Math.min(4, step.linkedAssemblyStep ?? 0));
      }
      setActiveTab('autoinjector-3d');
    } else {
      setActiveTab('batch-monitor');
    }
  }, []);

  const ipcParams: IpcParameter[] = [
    {
      id: 'ipc-1',
      parameter: 'Bioreactor Temperature',
      stage: 'Bioreactor (12,000 L)',
      target: '36.8 – 37.2 °C',
      current: `${liveTemp.toFixed(2)} °C`,
      status: liveTemp > 37.25 ? 'adjusting' : 'in_spec',
      method: 'Inline Probe',
    },
    {
      id: 'ipc-2',
      parameter: 'Culture Medium pH',
      stage: 'Bioreactor (12,000 L)',
      target: '7.00 – 7.15 pH',
      current: `${livePh.toFixed(2)} pH`,
      status: livePh > 7.16 ? 'adjusting' : 'in_spec',
      method: 'Inline Probe',
    },
    {
      id: 'ipc-3',
      parameter: 'Syringe Fill Volume (PFS)',
      stage: 'Filling of Syringe',
      target: '0.790 – 0.815 mL',
      current: `${liveFillMl.toFixed(3)} mL`,
      status: 'in_spec',
      method: 'Gravimetric',
    },
    {
      id: 'ipc-4',
      parameter: 'Plunger Stopper Depth',
      stage: 'In-Process Checks',
      target: '11.2 ± 0.3 mm',
      current: '11.18 mm',
      status: 'in_spec',
      method: 'Dimensional',
    },
    {
      id: 'ipc-5',
      parameter: 'Particulate & Glass Integrity',
      stage: 'Visual Inspection',
      target: '0 Visible > 50 µm',
      current: `${(((inspectedCount - rejectedCount) / inspectedCount) * 100).toFixed(2)}% Pass`,
      status: 'in_spec',
      method: 'Optical',
    },
    {
      id: 'ipc-6',
      parameter: 'TSA + LSA Core Lock Force',
      stage: 'Device Assembly',
      target: '45 – 65 N',
      current: '54.2 N',
      status: 'in_spec',
      method: 'Dimensional',
    },
  ];

  return (
    <ShowcaseContext.Provider
      value={{
        activeTab,
        setActiveTab,
        theme,
        toggleTheme,
        wallFilter,
        setWallFilter,
        selectedStepId,
        selectedStep,
        selectStep,
        nextStep,
        prevStep,
        tourPlaying,
        setTourPlaying,
        bioScene,
        setBioScene,
        autoMode,
        setAutoMode,
        assemblyStage,
        setAssemblyStage,
        openStepExplainer,
        launch3DForStep,
        focusedSuiteId,
        setFocusedSuiteId,
        openFacilityForStep,
        telemetryHistory,
        liveTemp,
        livePh,
        liveDo,
        liveYield,
        liveFillMl,
        inspectedCount,
        rejectedCount,
        driftActive,
        triggerSimulatedDrift,
        ipcParams,
      }}
    >
      {children}
    </ShowcaseContext.Provider>
  );
};

export function useShowcase(): ShowcaseContextValue {
  const ctx = useContext(ShowcaseContext);
  if (!ctx) throw new Error('useShowcase must be used within ShowcaseProvider');
  return ctx;
}
