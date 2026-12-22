import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BatteryCharging,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Home,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Tag,
  ThermometerSnowflake,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  CLEANROOM_OPERATORS,
  FACILITY_AGVS,
  FACILITY_SUITES,
  type SuiteId,
} from '../data/facilityData';
import { useShowcase } from '../context/ShowcaseContext';
import {
  FacilityOps3DCanvas,
  type FacilityOps3DHandle,
  type FacilitySelection,
} from '../components/three/FacilityOps3DCanvas';

type FloorTab = 'suites' | 'operators' | 'agvs';

export const FacilityOpsPage: React.FC = () => {
  const { theme, inspectedCount, openStepExplainer, focusedSuiteId, setFocusedSuiteId } = useShowcase();

  const canvasRef = useRef<FacilityOps3DHandle | null>(null);

  const [selection, setSelection] = useState<FacilitySelection>(null);
  const [followSelected, setFollowSelected] = useState<boolean>(false);
  const [simSpeed, setSimSpeed] = useState<0 | 1 | 2 | 4>(1);
  const [pausedOperatorIds, setPausedOperatorIds] = useState<Set<string>>(() => new Set());
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [floorTab, setFloorTab] = useState<FloorTab>('operators');
  const [floorPanelOpen, setFloorPanelOpen] = useState<boolean>(true);

  // Sync deep-link from Hex Wall or 21-Step Explainer (e.g. "Watch Operators in 3D Facility")
  useEffect(() => {
    if (focusedSuiteId) {
      setSelection({ kind: 'suite', id: focusedSuiteId });
      setFollowSelected(false);
      // Slight defer to ensure canvas ref is ready on mount
      const t = window.setTimeout(() => {
        canvasRef.current?.focusSuite(focusedSuiteId);
      }, 60);
      setFocusedSuiteId(null);
      return () => window.clearTimeout(t);
    }
  }, [focusedSuiteId, setFocusedSuiteId]);

  const activeOperatorCount = CLEANROOM_OPERATORS.length - pausedOperatorIds.size;

  const selectedSuite = useMemo(
    () => (selection?.kind === 'suite' ? FACILITY_SUITES.find((s) => s.id === selection.id) ?? null : null),
    [selection],
  );
  const selectedOperator = useMemo(
    () => (selection?.kind === 'operator' ? CLEANROOM_OPERATORS.find((o) => o.id === selection.id) ?? null : null),
    [selection],
  );
  const selectedAgv = useMemo(
    () => (selection?.kind === 'agv' ? FACILITY_AGVS.find((a) => a.id === selection.id) ?? null : null),
    [selection],
  );

  const activeSuiteId: SuiteId | null = useMemo(() => {
    if (selectedSuite) return selectedSuite.id;
    if (selectedOperator) return selectedOperator.suiteId;
    return null;
  }, [selectedSuite, selectedOperator]);

  const toggleOperatorPause = (opId: string) => {
    setPausedOperatorIds((prev) => {
      const next = new Set(prev);
      if (next.has(opId)) next.delete(opId);
      else next.add(opId);
      return next;
    });
  };

  const handleSelectSuite = (suiteId: SuiteId) => {
    setFollowSelected(false);
    setSelection({ kind: 'suite', id: suiteId });
    canvasRef.current?.focusSuite(suiteId);
  };

  const handleSelectOperator = (opId: string) => {
    setSelection({ kind: 'operator', id: opId });
    setFollowSelected(true);
  };

  const handleSelectAgv = (agvId: string) => {
    setSelection({ kind: 'agv', id: agvId });
    setFollowSelected(true);
  };

  const handleResetView = () => {
    setFollowSelected(false);
    setSelection(null);
    canvasRef.current?.resetView();
  };

  const glassCard =
    'border border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-2xl shadow-[0_14px_38px_-12px_rgba(2,6,23,0.45)]';

  return (
    <div className="animate-stage relative h-[calc(100vh-110px)] min-h-[610px] w-full overflow-hidden rounded-3xl border border-[var(--border)] shadow-2xl">
      {/* FULL-BLEED 60FPS ISOMETRIC 3D CLEANROOM CAMPUS */}
      <FacilityOps3DCanvas
        ref={canvasRef}
        theme={theme}
        selection={selection}
        onSelect={(sel) => {
          setSelection(sel);
          if (!sel || sel.kind === 'suite') setFollowSelected(false);
        }}
        followSelected={followSelected}
        simSpeed={simSpeed}
        pausedOperatorIds={pausedOperatorIds}
        showLabels={showLabels}
      />

      {/* ================================================================
          TOP-LEFT FLOATING HUD: KPI PILLS + CONTEXTUAL INSPECTOR
          ================================================================ */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 z-20 flex flex-col gap-2.5">
        {/* Compact Stowbay-Style KPI Row */}
        <div className="pointer-events-auto flex flex-wrap items-stretch gap-2.5">
          {/* KPI 1: Active Operators */}
          <div className={`${glassCard} flex items-center gap-3 rounded-2xl px-3.5 py-2.5`}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bio-lime)]/15 text-[var(--bio-lime)]">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div className="leading-tight">
              <div className="text-[11px] font-medium text-[var(--text-muted)]">Operators on floor</div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
                  {activeOperatorCount}/{CLEANROOM_OPERATORS.length}
                </span>
                <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-emerald-500 dark:text-emerald-400">
                  LIVE
                </span>
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">6 GMP Suites · Shift A</div>
            </div>
          </div>

          {/* KPI 2: Batch #CYL-0418 Output & Cold-Chain Dock */}
          <div className={`${glassCard} flex items-center gap-3 rounded-2xl px-3.5 py-2.5`}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bio-cyan)]/15 text-[var(--bio-cyan)]">
              <ThermometerSnowflake className="h-4.5 w-4.5" />
            </div>
            <div className="leading-tight">
              <div className="text-[11px] font-medium text-[var(--text-muted)]">Batch #CYL-0418</div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
                  {inspectedCount.toLocaleString()}
                </span>
                <span className="font-mono-num text-[10px] font-bold text-[var(--bio-cyan)]">pens</span>
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">Reefer Dock 5.0 °C · 3 AGVs</div>
            </div>
          </div>
        </div>

        {/* CONTEXTUAL FLOATING INSPECTOR CARD (Operator / Suite / AGV) */}
        {selectedOperator && (
          <div className={`${glassCard} pointer-events-auto w-[312px] rounded-2xl p-3.5 animate-stage`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono-num text-xs font-extrabold text-slate-950 shadow-sm"
                  style={{ backgroundColor: selectedOperator.suitColor }}
                >
                  {selectedOperator.initials}
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-display text-sm font-extrabold">{selectedOperator.name}</span>
                    <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[var(--text-secondary)]">
                      {selectedOperator.id}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{selectedOperator.role}</div>
                </div>
              </div>
              <button
                onClick={() => {
                  setFollowSelected(false);
                  setSelection(null);
                }}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
                aria-label="Close inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/80 p-2.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <span>Active Cleanroom Task</span>
                <span
                  className={
                    pausedOperatorIds.has(selectedOperator.id)
                      ? 'text-amber-500'
                      : 'text-emerald-500 dark:text-emerald-400'
                  }
                >
                  {pausedOperatorIds.has(selectedOperator.id) ? 'PAUSED' : 'WORKING'}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium leading-snug text-[var(--text-primary)]">
                {selectedOperator.task}
              </p>
              <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-1.5 font-mono-num text-[10px] text-[var(--text-muted)]">
                <span>{selectedOperator.gmpCert}</span>
                <span>{selectedOperator.tasksCompleted} ops logged</span>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setFollowSelected((f) => !f)}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold transition ${
                  followSelected
                    ? 'bg-[var(--bio-cyan)] text-slate-950 shadow-sm'
                    : 'border border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-primary)] hover:border-[var(--bio-cyan)]'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
                {followSelected ? 'Following' : 'Follow Cam'}
              </button>

              <button
                onClick={() => toggleOperatorPause(selectedOperator.id)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2.5 py-2 text-[11px] font-bold text-[var(--text-primary)] transition hover:border-[var(--bio-lime)]"
              >
                {pausedOperatorIds.has(selectedOperator.id) ? (
                  <>
                    <Play className="h-3.5 w-3.5 text-[var(--bio-lime)]" /> Resume Op
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-amber-400" /> Pause Op
                  </>
                )}
              </button>
            </div>

            <button
              onClick={() => openStepExplainer(selectedOperator.stepId)}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--bio-lime)] py-2 text-xs font-extrabold text-[var(--bio-lime-ink)] shadow-md shadow-[var(--bio-glow)] transition hover:brightness-110"
            >
              <span>Open 3D Step Close-Up</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {selectedSuite && (
          <div className={`${glassCard} pointer-events-auto w-[312px] rounded-2xl p-3.5 animate-stage`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="rounded-md px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-slate-950"
                    style={{ backgroundColor: selectedSuite.accent }}
                  >
                    {selectedSuite.code}
                  </span>
                  <span className="font-mono-num text-[10px] font-semibold text-[var(--text-muted)]">
                    {selectedSuite.stepRange} · {selectedSuite.phase}
                  </span>
                </div>
                <h2 className="mt-1 font-display text-sm font-extrabold">{selectedSuite.name}</h2>
              </div>
              <button
                onClick={() => setSelection(null)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
                aria-label="Close inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              {selectedSuite.description}
            </p>

            <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/80 px-2.5 py-2 font-mono-num text-[10px]">
              <span className="font-semibold text-[var(--text-secondary)]">{selectedSuite.gmpGrade}</span>
              <span className="font-bold text-[var(--bio-lime)]">{selectedSuite.tempLabel}</span>
            </div>

            {/* Assigned Operators inside this suite */}
            <div className="mt-2.5">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Operators Assigned Here
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CLEANROOM_OPERATORS.filter((o) => o.suiteId === selectedSuite.id).map((op) => (
                  <button
                    key={op.id}
                    onClick={() => handleSelectOperator(op.id)}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2 py-1 text-[11px] font-semibold transition hover:border-[var(--bio-lime)]"
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: op.suitColor }} />
                    <span>{op.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => openStepExplainer(selectedSuite.primaryStepId)}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--bio-lime)] py-2 text-xs font-extrabold text-[var(--bio-lime-ink)] shadow-md shadow-[var(--bio-glow)] transition hover:brightness-110"
            >
              <span>Inspect Process in 3D Close-Up</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {selectedAgv && (
          <div className={`${glassCard} pointer-events-auto w-[300px] rounded-2xl p-3.5 animate-stage`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-950"
                  style={{ backgroundColor: selectedAgv.accent }}
                >
                  <Truck className="h-4.5 w-4.5" />
                </div>
                <div className="leading-tight">
                  <div className="font-display text-sm font-extrabold">
                    {selectedAgv.id} · {selectedAgv.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{selectedAgv.routeLabel}</div>
                </div>
              </div>
              <button
                onClick={() => {
                  setFollowSelected(false);
                  setSelection(null);
                }}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/80 px-2.5 py-2 text-xs">
              <span className="font-medium text-[var(--text-primary)]">{selectedAgv.cargo}</span>
              <span className="flex items-center gap-1 font-mono-num text-[11px] font-bold text-emerald-500">
                <BatteryCharging className="h-3.5 w-3.5" /> {selectedAgv.batteryPct}%
              </span>
            </div>
            <button
              onClick={() => setFollowSelected((f) => !f)}
              className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
                followSelected
                  ? 'bg-[var(--bio-cyan)] text-slate-950'
                  : 'border border-[var(--border-subtle)] bg-[var(--surface-2)] hover:border-[var(--bio-cyan)]'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              {followSelected ? 'Following Shuttle Camera' : 'Follow AGV Camera'}
            </button>
          </div>
        )}
      </div>

      {/* ================================================================
          TOP-RIGHT FLOATING HUD: SPEED CONTROLS + VERTICAL CAMERA BAR
          ================================================================ */}
      <div className="pointer-events-none absolute top-3.5 right-3.5 z-20 flex items-start gap-2.5">
        {/* Simulation Speed & Label Visibility Pill */}
        <div className={`${glassCard} pointer-events-auto flex items-center gap-1 rounded-2xl p-1`}>
          {([0, 1, 2, 4] as const).map((sp) => (
            <button
              key={sp}
              onClick={() => setSimSpeed(sp)}
              className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-mono-num text-[11px] font-bold transition ${
                simSpeed === sp
                  ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]'
              }`}
              title={sp === 0 ? 'Pause Facility Simulation' : `Run at ${sp}× speed`}
            >
              {sp === 0 ? <Pause className="h-3 w-3" /> : `${sp}×`}
            </button>
          ))}
          <div className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" />
          <button
            onClick={() => setShowLabels((v) => !v)}
            className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition ${
              showLabels
                ? 'bg-[var(--bio-cyan)]/20 text-[var(--bio-cyan)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]'
            }`}
            title="Toggle operator & AGV floor badges"
          >
            <Tag className="h-3 w-3" />
            <span className="hidden sm:inline">Tags</span>
          </button>
        </div>

        {/* Stowbay-Style Vertical Camera Control Stack */}
        <div className={`${glassCard} pointer-events-auto flex flex-col gap-1 rounded-2xl p-1.5`}>
          <button
            onClick={() => canvasRef.current?.zoomIn()}
            title="Zoom In"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            onClick={() => canvasRef.current?.zoomOut()}
            title="Zoom Out"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="mx-1.5 h-px bg-[var(--border-subtle)]" />
          <button
            onClick={() => canvasRef.current?.rotateLeft()}
            title="Orbit Left"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            onClick={() => canvasRef.current?.rotateRight()}
            title="Orbit Right"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
          >
            <RotateCw className="h-4 w-4" />
          </button>
          <div className="mx-1.5 h-px bg-[var(--border-subtle)]" />
          <button
            onClick={handleResetView}
            title="Whole Facility Overview"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--bio-lime)] transition hover:bg-[var(--bio-lime)]/15"
          >
            <Home className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ================================================================
          BOTTOM-LEFT FLOATING HUD: 6-SUITE BATCH JOURNEY STEPPER
          ================================================================ */}
      <div className="pointer-events-none absolute right-3.5 bottom-3.5 left-3.5 z-20 flex flex-col items-start justify-between gap-2.5 lg:flex-row lg:items-end">
        <div className={`${glassCard} pointer-events-auto max-w-full overflow-x-auto rounded-2xl px-4 py-3 lg:max-w-[calc(100%-345px)]`}>
          <div className="mb-2 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Building2 className="h-3.5 w-3.5 text-[var(--bio-lime)]" />
              <span>Cyltezo® Cleanroom Batch Journey</span>
            </div>
            <span className="hidden font-mono-num text-[10px] text-[var(--text-muted)] sm:inline">
              Click any suite to fly camera · Drag scene to orbit
            </span>
          </div>

          <div className="flex items-center gap-1">
            {FACILITY_SUITES.map((suite, idx) => {
              const isActive = activeSuiteId === suite.id;
              return (
                <React.Fragment key={suite.id}>
                  <button
                    onClick={() => handleSelectSuite(suite.id)}
                    className={`group flex shrink-0 flex-col items-center rounded-xl px-2 py-1.5 transition ${
                      isActive ? 'bg-[var(--surface-2)] ring-1 ring-[var(--bio-lime)]/70' : 'hover:bg-[var(--surface-2)]/70'
                    }`}
                  >
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full font-mono-num text-[11px] font-extrabold transition ${
                        isActive ? 'scale-110 text-slate-950 shadow-md' : 'border border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--text-primary)]'
                      }`}
                      style={isActive ? { backgroundColor: suite.accent, boxShadow: `0 0 14px ${suite.accent}88` } : undefined}
                    >
                      {suite.progressPct === 100 ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                    </div>
                    <span
                      className={`mt-1 whitespace-nowrap text-[10px] font-bold ${
                        isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {suite.id === 'upstream'
                        ? 'Upstream'
                        : suite.id === 'bioreactor'
                          ? 'Bioreactor'
                          : suite.id === 'purification'
                            ? 'Purification'
                            : suite.id === 'tff'
                              ? 'TFF / DS'
                              : suite.id === 'fill-finish'
                                ? 'Fill & QC'
                                : 'Assembly & Dock'}
                    </span>
                    <span className="font-mono-num text-[9px] text-[var(--text-muted)]">{suite.stepRange}</span>
                  </button>
                  {idx < FACILITY_SUITES.length - 1 && (
                    <div className="mb-4 h-0.5 w-3 shrink-0 rounded-full bg-gradient-to-r from-[var(--bio-lime)]/60 to-[var(--bio-cyan)]/60 sm:w-5" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* ================================================================
            BOTTOM-RIGHT FLOATING HUD: "ON THE FLOOR NOW" LIVE DIRECTORY
            ================================================================ */}
        <div className={`${glassCard} pointer-events-auto w-full rounded-2xl lg:w-[328px]`}>
          {/* Header Tabs */}
          <div className="flex items-center justify-between gap-1 border-b border-[var(--border-subtle)] px-2.5 py-2">
            <div className="flex items-center gap-1">
              {(
                [
                  ['operators', `Operators ${activeOperatorCount}`],
                  ['suites', `Suites ${FACILITY_SUITES.length}`],
                  ['agvs', `AGVs ${FACILITY_AGVS.length}`],
                ] as const
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  onClick={() => {
                    setFloorTab(tabId);
                    setFloorPanelOpen(true);
                  }}
                  className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition ${
                    floorTab === tabId
                      ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setFloorPanelOpen((o) => !o)}
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
              title={floorPanelOpen ? 'Collapse floor roster' : 'Expand floor roster'}
            >
              {floorPanelOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </button>
          </div>

          {/* Scrollable Directory List */}
          {floorPanelOpen && (
            <div className="max-h-[176px] space-y-1 overflow-y-auto p-2">
              {floorTab === 'operators' &&
                CLEANROOM_OPERATORS.map((op) => {
                  const active = selection?.kind === 'operator' && selection.id === op.id;
                  const paused = pausedOperatorIds.has(op.id);
                  const suite = FACILITY_SUITES.find((s) => s.id === op.suiteId);
                  return (
                    <button
                      key={op.id}
                      onClick={() => handleSelectOperator(op.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition ${
                        active
                          ? 'bg-[var(--bio-lime)]/15 ring-1 ring-[var(--bio-lime)]/70'
                          : 'hover:bg-[var(--surface-2)]/80'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: paused ? '#f59e0b' : op.suitColor }}
                        />
                        <div className="min-w-0 leading-tight">
                          <div className="truncate text-xs font-bold text-[var(--text-primary)]">{op.name}</div>
                          <div className="truncate text-[10px] text-[var(--text-muted)]">
                            {suite?.code} · {op.role}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono-num text-[10px] font-bold ${
                          paused
                            ? 'bg-amber-500/15 text-amber-500'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {paused ? 'Paused' : 'Active'}
                      </span>
                    </button>
                  );
                })}

              {floorTab === 'suites' &&
                FACILITY_SUITES.map((st) => {
                  const active = selection?.kind === 'suite' && selection.id === st.id;
                  return (
                    <button
                      key={st.id}
                      onClick={() => handleSelectSuite(st.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition ${
                        active
                          ? 'bg-[var(--bio-lime)]/15 ring-1 ring-[var(--bio-lime)]/70'
                          : 'hover:bg-[var(--surface-2)]/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: st.accent }}
                          />
                          <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                            {st.code} · {st.name}
                          </span>
                        </div>
                        <div className="truncate pl-3.5 text-[10px] text-[var(--text-muted)]">{st.statusText}</div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-mono-num text-[10px] font-bold text-[var(--text-primary)]">
                          {st.progressPct}%
                        </div>
                        <div className="mt-0.5 h-1 w-12 overflow-hidden rounded-full bg-[var(--surface-3)]">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${st.progressPct}%`, backgroundColor: st.accent }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}

              {floorTab === 'agvs' &&
                FACILITY_AGVS.map((agv) => {
                  const active = selection?.kind === 'agv' && selection.id === agv.id;
                  return (
                    <button
                      key={agv.id}
                      onClick={() => handleSelectAgv(agv.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition ${
                        active
                          ? 'bg-[var(--bio-cyan)]/15 ring-1 ring-[var(--bio-cyan)]/70'
                          : 'hover:bg-[var(--surface-2)]/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: agv.accent }} />
                          <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                            {agv.id} · {agv.label}
                          </span>
                        </div>
                        <div className="truncate pl-3.5 text-[10px] text-[var(--text-muted)]">{agv.cargo}</div>
                      </div>
                      <span className="shrink-0 font-mono-num text-[10px] font-bold text-emerald-500">
                        {agv.batteryPct}%
                      </span>
                    </button>
                  );
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
