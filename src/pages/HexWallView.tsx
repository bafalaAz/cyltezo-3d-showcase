import React, { useMemo } from 'react';
import {
  ArrowRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CYLTEZO_OVERVIEW, PROCESS_STEPS } from '../data/cyltezoProcess';
import { useShowcase } from '../context/ShowcaseContext';
import { HexGlyph } from '../components/HexIconGlyphs';
import type { PhaseId, ProcessStep } from '../types/process';

function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (Math.PI / 180) * (60 * i);
    pts.push(`${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function buildCircuitPath(steps: ProcessStep[]): string {
  if (steps.length === 0) return '';
  let d = `M ${steps[0].wallX} ${steps[0].wallY}`;
  for (let i = 1; i < steps.length; i++) {
    const prev = steps[i - 1];
    const curr = steps[i];
    if (Math.abs(prev.wallY - curr.wallY) < 20) {
      d += ` L ${curr.wallX} ${curr.wallY}`;
    } else {
      // Crisp 45-degree / octagonal exhibit wall routing just like the physical backlit board
      const midY = (prev.wallY + curr.wallY) / 2;
      d += ` L ${prev.wallX + (curr.wallX > prev.wallX ? 34 : -34)} ${midY} L ${curr.wallX} ${curr.wallY}`;
    }
  }
  return d;
}

const ACCENT_HEX: Record<ProcessStep['accent'], string> = {
  lime: '#78f038',
  cyan: '#22d3ee',
  amber: '#facc15',
};

const HexWallPanel: React.FC<{
  title: string;
  subtitle: string;
  phase: PhaseId;
  steps: ProcessStep[];
  selectedId: string;
  onSelect: (id: string) => void;
  onHover: (id: string) => void;
}> = ({ title, subtitle, phase, steps, selectedId, onSelect, onHover }) => {
  const pathD = useMemo(() => buildCircuitPath(steps), [steps]);
  const selectedIdx = steps.findIndex((s) => s.id === selectedId);
  const activeColor = phase === 'drug-substance' ? '#78f038' : '#22d3ee';

  return (
    <div className="exhibit-card exhibit-card-glow relative overflow-hidden p-4 sm:p-5">
      {/* Subtle Neon Wall Edge Glow */}
      <div
        className="pointer-events-none absolute top-0 bottom-0 left-0 w-1"
        style={{
          background:
            phase === 'drug-substance'
              ? 'linear-gradient(180deg, #78f038, #10b981, #22d3ee)'
              : 'linear-gradient(180deg, #22d3ee, #78f038, #facc15)',
          boxShadow: `0 0 18px ${activeColor}`,
        }}
      />

      <div className="mb-3 flex flex-wrap items-end justify-between gap-2 pl-2">
        <div>
          <div className="font-display text-lg font-extrabold tracking-tight sm:text-xl">
            Manufacturing of <span className="text-[var(--bio-lime)]">Cyltezo®</span>
          </div>
          <div className="font-mono-num text-xs font-semibold uppercase tracking-[0.2em] text-[var(--text-secondary)]">
            {subtitle}
          </div>
        </div>
        <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-mono-num text-[11px] font-semibold text-[var(--text-secondary)]">
          {title} · {steps.length} Steps
        </span>
      </div>

      {/* Interactive SVG Hexagonal Backlit Wall */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#070d11] dark:bg-[#05090c]">
        <svg viewBox="0 0 1000 585" className="block h-auto w-full select-none">
          <defs>
            <filter id={`glow-${phase}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id={`circuit-grad-${phase}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#78f038" />
              <stop offset="50%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#facc15" />
            </linearGradient>
            <radialGradient id={`hex-diffuser-${phase}`} cx="50%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="72%" stopColor="#eef5f4" />
              <stop offset="100%" stopColor="#cfdce0" />
            </radialGradient>
            <linearGradient id={`hex-bevel-${phase}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#081014" />
              <stop offset="50%" stopColor="#1c2c35" />
              <stop offset="100%" stopColor="#0a1217" />
            </linearGradient>
          </defs>

          {/* Subtle Blueprint Dot Grid */}
          <g opacity="0.16">
            {Array.from({ length: 16 }).map((_, r) =>
              Array.from({ length: 28 }).map((__, c) => (
                <circle key={`${r}-${c}`} cx={24 + c * 35} cy={22 + r * 36} r="1" fill="#94a3b8" />
              )),
            )}
          </g>

          {/* Glowing Base Circuit Trace */}
          <path
            d={pathD}
            fill="none"
            stroke={`url(#circuit-grad-${phase})`}
            strokeWidth="4.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity="0.32"
          />

          {/* Flowing Animated Neon Energy Pulse */}
          <path
            d={pathD}
            fill="none"
            stroke={`url(#circuit-grad-${phase})`}
            strokeWidth="3.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            className="animate-circuit"
            filter={`url(#glow-${phase})`}
          />

          {/* Two Traveling Energy Photons */}
          <circle r="5.5" fill="#ffffff" filter={`url(#glow-${phase})`}>
            <animateMotion dur="9s" repeatCount="indefinite" path={pathD} />
          </circle>
          <circle r="4.5" fill="#78f038" filter={`url(#glow-${phase})`}>
            <animateMotion dur="9s" begin="-4.5s" repeatCount="indefinite" path={pathD} />
          </circle>

          {/* Hexagonal Backlit Pods */}
          {steps.map((step, idx) => {
            const isSelected = step.id === selectedId;
            const isPast = selectedIdx >= 0 && idx < selectedIdx;
            const radius = step.iconType === 'bioreactor' || step.iconType === 'inspection' ? 54 : 46;
            const strokeHex = isSelected ? '#ffffff' : ACCENT_HEX[step.accent];

            return (
              <g
                key={step.id}
                onClick={() => onSelect(step.id)}
                onMouseEnter={() => onHover(step.id)}
                className="cursor-pointer transition-transform duration-200"
                style={{ transformOrigin: `${step.wallX}px ${step.wallY}px` }}
              >
                {/* Pulsing Selection Halo */}
                {isSelected && (
                  <polygon
                    points={hexPoints(step.wallX, step.wallY, radius + 12)}
                    fill="none"
                    stroke={ACCENT_HEX[step.accent]}
                    strokeWidth="2.8"
                    filter={`url(#glow-${phase})`}
                    opacity="0.95"
                  />
                )}

                {/* Outer Backlit 3D Shadowbox Bevel Rim */}
                <polygon
                  points={hexPoints(step.wallX, step.wallY, radius + 7)}
                  fill={`url(#hex-bevel-${phase})`}
                  stroke={strokeHex}
                  strokeWidth={isSelected ? '3.4' : isPast ? '2.4' : '1.9'}
                  filter={isSelected ? `url(#glow-${phase})` : undefined}
                />

                {/* Recessed Inner Shadow Wall */}
                <polygon
                  points={hexPoints(step.wallX, step.wallY, radius + 1)}
                  fill="#132028"
                  opacity="0.9"
                />

                {/* Illuminated Backlit Diffuser Pod Interior */}
                <polygon
                  points={hexPoints(step.wallX, step.wallY + 1.5, radius - 4)}
                  fill={`url(#hex-diffuser-${phase})`}
                  stroke={isSelected ? ACCENT_HEX[step.accent] : 'rgba(15,23,42,0.22)'}
                  strokeWidth="1.4"
                />

                {/* Real Exhibit Mounting Corner Pins (matching the real backlit acrylic hexagons!) */}
                <circle cx={step.wallX - radius + 11} cy={step.wallY} r="2.1" fill="#334155" opacity="0.65" />
                <circle cx={step.wallX + radius - 11} cy={step.wallY} r="2.1" fill="#334155" opacity="0.65" />

                {/* Technical Schematic Glyph */}
                <g transform={`translate(${step.wallX}, ${step.wallY})`}>
                  <HexGlyph type={step.iconType} />
                </g>

                {/* Step Number Badge */}
                <g transform={`translate(${step.wallX + radius - 6}, ${step.wallY - radius + 12})`}>
                  <circle
                    r="12"
                    fill={isSelected ? ACCENT_HEX[step.accent] : '#0b141a'}
                    stroke={ACCENT_HEX[step.accent]}
                    strokeWidth="1.6"
                  />
                  <text
                    textAnchor="middle"
                    y="3.8"
                    fontSize="10.5"
                    fontWeight="800"
                    fontFamily="var(--font-mono)"
                    fill={isSelected ? '#051108' : '#f8fafc'}
                  >
                    {step.number}
                  </text>
                </g>

                {/* Crisp Label Beneath Hexagon */}
                <g transform={`translate(${step.wallX}, ${step.wallY + radius + 21})`}>
                  <rect
                    x="-78"
                    y="-12"
                    width="156"
                    height="20"
                    rx="6"
                    fill={isSelected ? 'rgba(120,240,56,0.2)' : 'rgba(5,9,12,0.82)'}
                    stroke={isSelected ? '#78f038' : 'rgba(255,255,255,0.08)'}
                    strokeWidth="1"
                  />
                  <text
                    textAnchor="middle"
                    y="1.5"
                    fontSize="10.8"
                    fontWeight={isSelected ? '700' : '600'}
                    fontFamily="var(--font-sans)"
                    fill={isSelected ? '#ffffff' : '#d5e3e8'}
                  >
                    {step.shortLabel}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export const HexWallView: React.FC = () => {
  const {
    wallFilter,
    setWallFilter,
    selectedStep,
    selectStep,
    nextStep,
    prevStep,
    tourPlaying,
    setTourPlaying,
    openStepExplainer,
    openFacilityForStep,
  } = useShowcase();

  const substanceSteps = useMemo(() => PROCESS_STEPS.filter((s) => s.phase === 'drug-substance'), []);
  const productSteps = useMemo(() => PROCESS_STEPS.filter((s) => s.phase === 'drug-product'), []);

  const showSubstance = wallFilter === 'all' || wallFilter === 'drug-substance';
  const showProduct = wallFilter === 'all' || wallFilter === 'drug-product';

  return (
    <div className="space-y-5 animate-stage">
      {/* Exhibit Hero Overview Banner (Matches Center Wall Description) */}
      <div className="exhibit-card exhibit-card-glow relative overflow-hidden p-5 lg:p-6">
        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bio-lime)] px-3 py-1 font-mono-num text-[11px] font-extrabold text-[var(--bio-lime-ink)]">
                <ShieldCheck className="h-3.5 w-3.5" /> FDA INTERCHANGEABLE BIOSIMILAR
              </span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-mono-num text-[11px] font-semibold text-[var(--text-secondary)]">
                {CYLTEZO_OVERVIEW.dosage} · Combination Product
              </span>
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {CYLTEZO_OVERVIEW.brand}{' '}
              <span className="font-semibold text-[var(--bio-lime)]">({CYLTEZO_OVERVIEW.generic})</span>{' '}
              End-to-End Manufacturing
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {CYLTEZO_OVERVIEW.description}{' '}
              <strong className="text-[var(--bio-lime)]">
                Click any glowing hexagon below to open its dedicated live 3D animation explaining how it works.
              </strong>
            </p>
          </div>

          {/* Phase Filter & Guided Auto-Tour Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-1 text-xs">
              {(
                [
                  ['all', 'Full 21-Step Wall'],
                  ['drug-substance', 'Drug Substance (1–12)'],
                  ['drug-product', 'Drug Product (13–21)'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => {
                    setWallFilter(id);
                    if (id === 'drug-substance' && selectedStep.phase !== 'drug-substance') {
                      selectStep('ds-01');
                    } else if (id === 'drug-product' && selectedStep.phase !== 'drug-product') {
                      selectStep('dp-01');
                    }
                  }}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-semibold transition ${
                    wallFilter === id
                      ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setTourPlaying(!tourPlaying)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                tourPlaying
                  ? 'bg-[var(--bio-cyan)] text-slate-950 shadow-lg shadow-[var(--cyan-glow)]'
                  : 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)] shadow-lg shadow-[var(--bio-glow)] hover:brightness-110'
              }`}
            >
              {tourPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {tourPlaying ? 'Pause Guided Tour' : 'Start Guided Auto-Tour'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Glowing Hexagonal Walls + Synchronized Stage Inspector */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Hexagonal Backlit Wall Column */}
        <div className="space-y-5 xl:col-span-8">
          {showSubstance && (
            <HexWallPanel
              title="Phase I"
              subtitle="DRUG SUBSTANCE · Click Any Hexagon for Live 3D Explanation"
              phase="drug-substance"
              steps={substanceSteps}
              selectedId={selectedStep.id}
              onSelect={(id) => openStepExplainer(id)}
              onHover={(id) => {
                if (!tourPlaying) selectStep(id);
              }}
            />
          )}
          {showProduct && (
            <HexWallPanel
              title="Phase II"
              subtitle="DRUG PRODUCT · Click Any Hexagon for Live 3D Explanation"
              phase="drug-product"
              steps={productSteps}
              selectedId={selectedStep.id}
              onSelect={(id) => openStepExplainer(id)}
              onHover={(id) => {
                if (!tourPlaying) selectStep(id);
              }}
            />
          )}
        </div>

        {/* Sticky Live Stage Inspector Panel */}
        <div className="xl:col-span-4">
          <div
            key={selectedStep.id}
            className="exhibit-card exhibit-card-glow sticky top-20 flex flex-col justify-between p-5 animate-stage"
          >
            <div>
              {/* Step Breadcrumb & Progress */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bio-lime)]/15 px-2.5 py-1 font-mono-num text-xs font-extrabold text-[var(--bio-lime)]">
                  STEP {String(selectedStep.number).padStart(2, '0')} / 21
                </span>
                <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2.5 py-1 font-mono-num text-[11px] font-semibold text-[var(--text-secondary)]">
                  {selectedStep.phase === 'drug-substance' ? 'Drug Substance' : 'Drug Product'} · {selectedStep.substage}
                </span>
              </div>

              {/* Step Progress Bar */}
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#78f038] via-[#22d3ee] to-[#facc15] transition-all duration-500"
                  style={{ width: `${(selectedStep.number / 21) * 100}%` }}
                />
              </div>

              {/* Exact Title & Wall Caption */}
              <h2 className="mt-4 font-display text-xl font-extrabold tracking-tight">{selectedStep.title}</h2>
              <div className="mt-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 font-mono-num text-[11px] text-[var(--text-secondary)]">
                Exhibit label: "{selectedStep.wallCaption}"
              </div>

              {/* Scale / Process Progression Readout */}
              <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
                    <Layers className="h-3.5 w-3.5 text-[var(--bio-cyan)]" /> Process Scale / Stage
                  </span>
                  <span className="font-mono-num font-extrabold text-[var(--bio-lime)]">{selectedStep.scaleText}</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                  <div
                    className="h-full rounded-full bg-[var(--bio-cyan)] transition-all duration-500"
                    style={{ width: `${selectedStep.scaleProgress}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between font-mono-num text-[10px] text-[var(--text-muted)]">
                  <span>{selectedStep.gmpClass}</span>
                  <span>{selectedStep.duration}</span>
                </div>
              </div>

              {/* Plain-English Explanation */}
              <div className="mt-4 space-y-3 text-sm leading-relaxed">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    What Happens Here
                  </div>
                  <p className="mt-1 text-[var(--text-primary)]">{selectedStep.summary}</p>
                </div>

                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" /> Why It Matters for Patients
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {selectedStep.whyItMatters}
                  </p>
                </div>
              </div>

              {/* 3 Critical Parameters */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                {selectedStep.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-2.5"
                  >
                    <div className="text-[10px] text-[var(--text-muted)]">{m.label}</div>
                    <div className="mt-1 font-mono-num text-xs font-bold leading-snug">{m.value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Launch Live 3D CTA + Stepper Controls */}
            <div className="mt-5 space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
              <button
                onClick={() => openStepExplainer(selectedStep.id)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--bio-lime)] py-3 text-xs font-extrabold text-[var(--bio-lime-ink)] shadow-lg shadow-[var(--bio-glow)] transition hover:brightness-110"
              >
                <span>Watch Live 3D Animation: Step {selectedStep.number}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                onClick={() => openFacilityForStep(selectedStep.id)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--bio-cyan)]/45 bg-[var(--bio-cyan)]/10 py-2.5 text-xs font-bold text-[var(--bio-cyan)] transition hover:bg-[var(--bio-cyan)]/20"
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>Watch Operators Working in 3D Facility</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setTourPlaying(false);
                    prevStep();
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] py-2 text-xs font-semibold hover:border-[var(--bio-lime)]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Previous Step
                </button>
                <button
                  onClick={() => {
                    setTourPlaying(false);
                    nextStep();
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] py-2 text-xs font-semibold hover:border-[var(--bio-lime)]"
                >
                  Next Step <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
