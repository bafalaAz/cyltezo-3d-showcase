import React, { useState } from 'react';
import { ArrowRight, Atom, Filter, FlaskConical, Gauge, Layers } from 'lucide-react';
import { useShowcase } from '../context/ShowcaseContext';
import { Bioprocess3DCanvas } from '../components/three/Bioprocess3DCanvas';
import type { BioSceneId } from '../types/process';

const SCENES: Array<{
  id: BioSceneId;
  stepRange: string;
  title: string;
  desc: string;
  icon: React.ReactNode;
  highlights: Array<{ label: string; value: string }>;
}> = [
  {
    id: 'dna-cell',
    stepRange: 'Steps 1 – 2',
    title: 'Recombinant DNA & CHO Host Cell',
    desc: 'The adalimumab-adbm gene plasmid enters mammalian CHO host cells, instructing them to fold and secrete fully human IgG1 monoclonal antibodies.',
    icon: <Atom className="h-4 w-4" />,
    highlights: [
      { label: 'Antibody Class', value: 'Human IgG1 mAb' },
      { label: 'Molecular Weight', value: '~148 kDa' },
      { label: 'Host Cell Line', value: 'Mammalian CHO' },
    ],
  },
  {
    id: 'bioreactor',
    stepRange: 'Steps 3 – 6',
    title: 'Scale-Up & 12,000 L Production Bioreactor',
    desc: 'Cells expand from a 1 mL frozen cell bank vial through shake flasks (250 mL–2 L) and rocking wave bags (10–50 L) into a 12,000 L stirred production bioreactor.',
    icon: <FlaskConical className="h-4 w-4" />,
    highlights: [
      { label: 'Scale Expansion', value: '1 mL → 12,000 L' },
      { label: 'Culture Temp / pH', value: '37.0 °C · pH 7.08' },
      { label: 'Dissolved O₂', value: '42% Air Sat.' },
    ],
  },
  {
    id: 'chromatography',
    stepRange: 'Steps 7 – 10',
    title: 'Purification Cascade (Pro A · QSFF · CEX · Viral · HIC)',
    desc: 'After harvest centrifugation & filtration, four orthogonal chromatography steps plus 20 nm hollow-fiber viral nanofiltration achieve >99.7% monomer purity.',
    icon: <Filter className="h-4 w-4" />,
    highlights: [
      { label: '3-Step Core', value: 'Pro A → QSFF → CEX' },
      { label: 'Viral Clearance', value: '20 nm Hollow Fiber' },
      { label: 'Final Polishing', value: 'HIC (>99.7% Pure)' },
    ],
  },
  {
    id: 'tff-formulation',
    stepRange: 'Steps 11 – 12',
    title: 'Tangential Flow Filtration (TFF) & Final Drug Substance',
    desc: 'Cross-flow ultrafiltration/diafiltration concentrates antibodies to 50 mg/mL in final citrate-free buffer before sterile bulk filling for Drug Product.',
    icon: <Layers className="h-4 w-4" />,
    highlights: [
      { label: 'Concentration', value: '50.0 mg/mL' },
      { label: 'Formulation', value: 'Citrate-Free pH 5.2' },
      { label: 'Sterile Filter', value: '0.22 µm Redundant' },
    ],
  },
];

const SCALE_LABELS = ['1 mL Vial', '2 L Flask', '50 L Wave Bag', '12,000 L Bioreactor'];

export const BioprocessLabPage: React.FC = () => {
  const { bioScene, setBioScene, theme, setActiveTab, liveTemp, livePh, liveDo } = useShowcase();
  const [rpm, setRpm] = useState(135);
  const [scaleStage, setScaleStage] = useState(3);
  const [flowRate, setFlowRate] = useState(1.2);
  const [autoOrbit, setAutoOrbit] = useState(true);

  const active = SCENES.find((s) => s.id === bioScene) ?? SCENES[0];

  return (
    <div className="space-y-5 animate-stage">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="font-mono-num text-xs font-bold uppercase tracking-widest text-[var(--bio-lime)]">
            Phase I · Drug Substance (Steps 1–12)
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Live 3D Bioprocess Lab
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Orbit any 3D module, adjust bioreactor scale & impeller speed, and watch real-time purification in action
          </p>
        </div>

        <button
          onClick={() => setActiveTab('autoinjector-3d')}
          className="flex items-center gap-2 self-start rounded-xl bg-[var(--bio-lime)] px-4 py-2.5 text-xs font-extrabold text-[var(--bio-lime-ink)] shadow-lg shadow-[var(--bio-glow)] sm:self-auto"
        >
          Continue to Phase II: 3D Autoinjector <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 4 Scene Selector Tabs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SCENES.map((s) => {
          const isCur = s.id === bioScene;
          return (
            <button
              key={s.id}
              onClick={() => setBioScene(s.id)}
              className={`exhibit-card flex items-start gap-3 p-4 text-left transition ${
                isCur
                  ? 'border-[var(--bio-lime)] bg-[var(--bio-lime)]/10 shadow-lg shadow-[var(--bio-glow)]'
                  : 'hover:border-[var(--border-strong)]'
              }`}
            >
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isCur
                    ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)]'
                    : 'bg-[var(--surface-2)] text-[var(--bio-cyan)]'
                }`}
              >
                {s.icon}
              </span>
              <div className="min-w-0">
                <div className="font-mono-num text-[10px] font-bold uppercase text-[var(--bio-lime)]">
                  {s.stepRange}
                </div>
                <div className="mt-0.5 text-sm font-bold leading-snug">{s.title}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 3D Viewport + Interactive Controls Sidebar */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <Bioprocess3DCanvas
            scene={bioScene}
            theme={theme}
            rpm={rpm}
            scaleStage={scaleStage}
            flowRate={flowRate}
            autoOrbit={autoOrbit}
            onToggleOrbit={() => setAutoOrbit((v) => !v)}
          />
        </div>

        <div className="exhibit-card exhibit-card-glow flex flex-col justify-between p-5 xl:col-span-4">
          <div className="space-y-4">
            <div>
              <span className="rounded-lg bg-[var(--bio-lime)]/15 px-2.5 py-1 font-mono-num text-[11px] font-bold text-[var(--bio-lime)]">
                {active.stepRange}
              </span>
              <h2 className="mt-2.5 font-display text-lg font-extrabold">{active.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{active.desc}</p>
            </div>

            {/* Scene-Specific Interactive Controls */}
            <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--bio-cyan)]">
                <Gauge className="h-3.5 w-3.5" /> Interactive 3D Controls
              </div>

              {bioScene === 'bioreactor' ? (
                <>
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold">Seed Train Scale</span>
                      <span className="font-mono-num font-bold text-[var(--bio-lime)]">
                        {SCALE_LABELS[scaleStage]}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                      {SCALE_LABELS.map((lbl, idx) => (
                        <button
                          key={lbl}
                          onClick={() => setScaleStage(idx)}
                          className={`rounded-lg py-1.5 font-mono-num text-[10px] font-bold transition ${
                            scaleStage === idx
                              ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)]'
                              : 'bg-[var(--surface-3)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {lbl.split(' ')[0]} {lbl.split(' ')[1]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold">Impeller Agitation Speed</span>
                      <span className="font-mono-num font-bold text-[var(--bio-cyan)]">{rpm} RPM</span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={240}
                      step={5}
                      value={rpm}
                      onChange={(e) => setRpm(Number(e.target.value))}
                      className="mt-2 w-full accent-[#78f038]"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">Simulation Flow Velocity</span>
                    <span className="font-mono-num font-bold text-[var(--bio-lime)]">{flowRate.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={flowRate}
                    onChange={(e) => setFlowRate(Number(e.target.value))}
                    className="mt-2 w-full accent-[#78f038]"
                  />
                </div>
              )}

              {/* Live Sensor Bar */}
              <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3 text-center">
                <div>
                  <div className="text-[10px] text-[var(--text-muted)]">Temp</div>
                  <div className="font-mono-num text-xs font-bold">{liveTemp.toFixed(2)} °C</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--text-muted)]">pH</div>
                  <div className="font-mono-num text-xs font-bold text-[var(--bio-lime)]">{livePh.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--text-muted)]">Dissolved O₂</div>
                  <div className="font-mono-num text-xs font-bold text-[var(--bio-cyan)]">{liveDo}%</div>
                </div>
              </div>
            </div>

            {/* Key Specs */}
            <div className="grid grid-cols-3 gap-2">
              {active.highlights.map((h) => (
                <div
                  key={h.label}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-2.5"
                >
                  <div className="text-[10px] text-[var(--text-muted)]">{h.label}</div>
                  <div className="mt-1 font-mono-num text-xs font-bold">{h.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Live UV280 Chromatogram Strip when on Purification */}
          {bioScene === 'chromatography' && (
            <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[var(--bio-lime)]">Live UV280 Elution Peak</span>
                <span className="font-mono-num text-[var(--text-muted)]">Purity: 99.7% Monomer</span>
              </div>
              <svg viewBox="0 0 260 54" className="mt-1.5 h-12 w-full">
                <path
                  d="M 4 48 L 48 47 Q 72 46, 86 30 Q 100 48, 134 47 Q 156 45, 174 8 Q 190 46, 214 47 L 256 48"
                  fill="rgba(120,240,56,0.16)"
                  stroke="#78f038"
                  strokeWidth="2.2"
                />
                <text x="174" y="24" textAnchor="middle" fontSize="9" fill="#ffffff" fontFamily="var(--font-mono)">
                  mAb Peak
                </text>
              </svg>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
