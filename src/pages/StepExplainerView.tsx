import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { PROCESS_STEPS } from '../data/cyltezoProcess';
import { STEP_HOW_IT_WORKS } from '../data/stepExplainerData';
import { useShowcase } from '../context/ShowcaseContext';
import { DrugSubstanceStep3D } from '../components/three/DrugSubstanceStep3D';
import { DrugProductStep3D } from '../components/three/DrugProductStep3D';
import { Autoinjector3DCanvas } from '../components/three/Autoinjector3DCanvas';

export const StepExplainerView: React.FC = () => {
  const { selectedStep, selectStep, nextStep, prevStep, setActiveTab, openFacilityForStep, theme } = useShowcase();

  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 1.8>(1);
  const [activePhase, setActivePhase] = useState<0 | 1 | 2>(0);

  // Interactive fire state when viewing Step 20 (dp-08) Autoinjector Cutaway
  const [fireProgress, setFireProgress] = useState(0);
  const [firing, setFiring] = useState(false);

  const isCutawayStep = selectedStep.id === 'dp-08';
  const microPhases = STEP_HOW_IT_WORKS[selectedStep.id];

  // Reset phase & cutaway fire state on step change
  useEffect(() => {
    setActivePhase(0);
    setPlaying(true);
    setFiring(false);
    setFireProgress(0);
  }, [selectedStep.id]);

  // Smooth spring-fire animation for Step 20
  useEffect(() => {
    if (!firing) return;
    let raf = 0;
    const step = () => {
      setFireProgress((prev) => {
        const next = Math.min(1, prev + 0.016 * speed);
        if (next < 0.28) setActivePhase(0);
        else if (next < 0.84) setActivePhase(1);
        else setActivePhase(2);
        if (next >= 1) {
          setFiring(false);
          return 1;
        }
        raf = requestAnimationFrame(step);
        return next;
      });
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [firing, speed]);

  const handleFireButton = () => {
    if (fireProgress >= 0.98) {
      setFireProgress(0);
      setActivePhase(0);
      window.setTimeout(() => setFiring(true), 60);
    } else {
      setFiring(true);
    }
  };

  return (
    <div key={selectedStep.id} className="space-y-5 animate-stage">
      {/* Top Breadcrumb + Step Switcher Bar */}
      <div className="exhibit-card exhibit-card-glow flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setActiveTab('hex-wall')}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-bold transition hover:border-[var(--bio-lime)] hover:text-[var(--bio-lime)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Hex Wall
          </button>

          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[var(--bio-lime)] px-2.5 py-1 font-mono-num text-xs font-extrabold text-[var(--bio-lime-ink)]">
              STEP {String(selectedStep.number).padStart(2, '0')} / 21
            </span>
            <span className="hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2.5 py-1 font-mono-num text-xs font-semibold text-[var(--text-secondary)] sm:inline">
              {selectedStep.phase === 'drug-substance' ? 'Phase I · Drug Substance' : 'Phase II · Drug Product'} ·{' '}
              {selectedStep.substage}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => openFacilityForStep(selectedStep.id)}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--bio-cyan)]/45 bg-[var(--bio-cyan)]/10 px-3 py-2 text-xs font-bold text-[var(--bio-cyan)] transition hover:bg-[var(--bio-cyan)]/20"
          >
            <Building2 className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Watch Operators in 3D Facility</span>
            <span className="md:hidden">3D Ops</span>
          </button>
          <button
            onClick={prevStep}
            className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-bold hover:border-[var(--bio-lime)]"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <button
            onClick={nextStep}
            className="flex items-center gap-1 rounded-xl bg-[var(--bio-lime)] px-4 py-2 text-xs font-extrabold text-[var(--bio-lime-ink)] shadow-md shadow-[var(--bio-glow)] hover:brightness-110"
          >
            Next Step <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Split: Dedicated 60fps 3D Animation Stage + Synchronized "How It Works" Explainer */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left 8 Columns: Dedicated 3D Stage & Playback Controls */}
        <div className="space-y-4 xl:col-span-8">
          {isCutawayStep ? (
            <Autoinjector3DCanvas
              mode="cutaway"
              assemblyStage={4}
              exploded={false}
              fireProgress={fireProgress}
              theme={theme}
            />
          ) : selectedStep.phase === 'drug-substance' ? (
            <DrugSubstanceStep3D
              stepId={selectedStep.id}
              theme={theme}
              playing={playing}
              speed={speed}
              onPhaseChange={setActivePhase}
            />
          ) : (
            <DrugProductStep3D
              stepId={selectedStep.id}
              theme={theme}
              playing={playing}
              speed={speed}
              onPhaseChange={setActivePhase}
            />
          )}

          {/* Live 3D Playback / Interactive Fire Control Strip */}
          <div className="exhibit-card flex flex-wrap items-center justify-between gap-3 p-4">
            {isCutawayStep ? (
              <>
                <div className="flex items-center gap-2.5 text-xs">
                  <Zap className="h-4 w-4 text-[var(--bio-lime)]" />
                  <span className="font-mono-num font-bold">
                    {fireProgress === 0
                      ? 'State A · Before Button Activation'
                      : fireProgress >= 0.99
                        ? 'State B · After Activation (Shield Locked)'
                        : `Firing Mechanism · ${Math.round(fireProgress * 100)}%`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      setFiring(false);
                      setFireProgress(0);
                      setActivePhase(0);
                    }}
                    className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2 text-xs font-semibold hover:border-[var(--bio-lime)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset Pen
                  </button>
                  <button
                    onClick={handleFireButton}
                    disabled={firing}
                    className="flex items-center gap-2 rounded-xl bg-[var(--bio-lime)] px-5 py-2.5 text-xs font-extrabold text-[var(--bio-lime-ink)] shadow-lg shadow-[var(--bio-glow)] hover:brightness-110 disabled:opacity-60"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {fireProgress >= 0.98 ? 'Replay Button Activation' : 'Press Activation Button'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPlaying((p) => !p)}
                    className="flex items-center gap-2 rounded-xl bg-[var(--bio-lime)] px-4 py-2 text-xs font-extrabold text-[var(--bio-lime-ink)] shadow-md shadow-[var(--bio-glow)]"
                  >
                    {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {playing ? 'Pause 3D Animation' : 'Play 3D Animation'}
                  </button>
                  <span className="hidden text-xs text-[var(--text-muted)] sm:inline">
                    Drag on the 3D scene to inspect from any angle
                  </span>
                </div>

                <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-1 text-xs">
                  {([0.5, 1, 1.8] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSpeed(s)}
                      className={`rounded-lg px-2.5 py-1 font-mono-num font-bold transition ${
                        speed === s
                          ? 'bg-[var(--bio-cyan)] text-slate-950'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {s === 0.5 ? '0.5× Slow' : s === 1 ? '1× Normal' : '1.8× Fast'}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right 4 Columns: Synchronized "How It Works" Breakdown */}
        <div className="exhibit-card exhibit-card-glow flex flex-col justify-between p-5 xl:col-span-4">
          <div className="space-y-4">
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight">{selectedStep.title}</h1>
              <div className="mt-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 font-mono-num text-[11px] text-[var(--text-secondary)]">
                Wall Exhibit: "{selectedStep.wallCaption}"
              </div>
            </div>

            {/* Synchronized 3-Step "How It Works" Mechanism Cards */}
            {microPhases && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--bio-lime)]">
                  <span>How This Step Works (Live Sync)</span>
                  <span className="font-mono-num">Stage {activePhase + 1} / 3</span>
                </div>

                {microPhases.map((mp, idx) => {
                  const isLive = activePhase === idx;
                  return (
                    <div
                      key={mp.title}
                      className={`rounded-2xl border p-3.5 transition-all duration-300 ${
                        isLive
                          ? 'border-[var(--bio-lime)] bg-[var(--bio-lime)]/12 shadow-md shadow-[var(--bio-glow)]'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-2)]/70 opacity-75'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono-num text-xs font-extrabold ${
                            isLive
                              ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)]'
                              : 'bg-[var(--surface-3)] text-[var(--text-muted)]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="text-xs font-bold">{mp.title}</span>
                      </div>
                      <p className="mt-1.5 pl-8 text-xs leading-relaxed text-[var(--text-secondary)]">{mp.detail}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Why It Matters */}
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" /> Why It Matters
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{selectedStep.whyItMatters}</p>
            </div>

            {/* Process Specs & Scale */}
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2 text-xs">
                <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
                  <Layers className="h-3.5 w-3.5 text-[var(--bio-cyan)]" /> {selectedStep.gmpClass}
                </span>
                <span className="font-mono-num font-bold text-[var(--bio-lime)]">{selectedStep.scaleText}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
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
          </div>
        </div>
      </div>

      {/* Bottom 21-Step Quick Jump Strip */}
      <div className="exhibit-card p-4">
        <div className="mb-2.5 flex items-center justify-between text-xs">
          <span className="font-display font-bold">Jump to Any of the 21 3D Process Steps</span>
          <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
            1–12 Drug Substance · 13–21 Drug Product
          </span>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {PROCESS_STEPS.map((st) => {
            const active = st.id === selectedStep.id;
            return (
              <button
                key={st.id}
                onClick={() => selectStep(st.id)}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-[var(--bio-lime)] bg-[var(--bio-lime)] text-[var(--bio-lime-ink)] shadow-md shadow-[var(--bio-glow)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="font-mono-num font-extrabold">{st.number}.</span>
                <span>{st.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
