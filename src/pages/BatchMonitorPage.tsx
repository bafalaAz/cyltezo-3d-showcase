import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Gauge,
  Ruler,
  Scale,
  ScanLine,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useShowcase } from '../context/ShowcaseContext';

const MiniSparkline: React.FC<{ values: number[]; color: string }> = ({ values, color }) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(0.0001, max - min);
  const pts = values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * 140;
      const y = 30 - ((v - min) / range) * 24;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox="0 0 140 34" className="h-9 w-full">
      <polyline fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
};

export const BatchMonitorPage: React.FC = () => {
  const {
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
  } = useShowcase();

  const passRate = (((inspectedCount - rejectedCount) / Math.max(1, inspectedCount)) * 100).toFixed(2);

  return (
    <div className="space-y-5 animate-stage">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
        <div>
          <div className="font-mono-num text-xs font-bold uppercase tracking-widest text-[var(--bio-lime)]">
            Steps 14 – 15 · Real-Time Monitoring + Feedback & Optical Inspection
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Live Batch Telemetry & Quality Monitor
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Simulated GMP Batch <span className="font-mono-num font-bold text-[var(--text-primary)]">#CYL-2026-0418</span> ·
            Continuous inline monitoring across 12,000 L upstream and Grade A syringe fill-finish
          </p>
        </div>

        <button
          onClick={triggerSimulatedDrift}
          disabled={driftActive}
          className={`flex items-center gap-2 self-start rounded-xl px-4 py-2.5 text-xs font-extrabold transition xl:self-auto ${
            driftActive
              ? 'border border-amber-400/50 bg-amber-500/15 text-amber-300'
              : 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)] shadow-lg shadow-[var(--bio-glow)] hover:brightness-110'
          }`}
        >
          <Zap className="h-4 w-4" />
          {driftActive ? 'Closed-Loop Auto-Correcting Drift...' : 'Simulate Parameter Drift (Test IPC)'}
        </button>
      </div>

      {/* Drift Auto-Correction Alert Banner */}
      {driftActive && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/50 bg-amber-500/12 px-4 py-3 text-xs animate-stage">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              <strong>Closed-Loop IPC Feedback Active:</strong> Detected transient Bioreactor temperature & pH drift — automated cooling jacket & CO₂ sparge PID controllers restoring target range.
            </span>
          </div>
          <span className="shrink-0 rounded-md bg-amber-400/20 px-2 py-0.5 font-mono-num font-bold text-amber-300">
            PID LOCKED
          </span>
        </div>
      )}

      {/* 6 Live Telemetry Cards with Rolling Sparklines */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="exhibit-card exhibit-card-glow p-4">
          <div className="text-[11px] font-semibold text-[var(--text-muted)]">Bioreactor Temp</div>
          <div
            className={`mt-1 font-mono-num text-xl font-extrabold ${
              liveTemp > 37.25 ? 'text-amber-400' : 'text-[var(--text-primary)]'
            }`}
          >
            {liveTemp.toFixed(2)} °C
          </div>
          <MiniSparkline values={telemetryHistory.map((p) => p.temp)} color={liveTemp > 37.25 ? '#fbbf24' : '#78f038'} />
          <div className="font-mono-num text-[10px] text-[var(--text-muted)]">Spec: 36.8 – 37.2 °C</div>
        </div>

        <div className="exhibit-card exhibit-card-glow p-4">
          <div className="text-[11px] font-semibold text-[var(--text-muted)]">Culture pH</div>
          <div
            className={`mt-1 font-mono-num text-xl font-extrabold ${
              livePh > 7.16 ? 'text-amber-400' : 'text-[var(--bio-lime)]'
            }`}
          >
            {livePh.toFixed(2)}
          </div>
          <MiniSparkline values={telemetryHistory.map((p) => p.ph)} color={livePh > 7.16 ? '#fbbf24' : '#22d3ee'} />
          <div className="font-mono-num text-[10px] text-[var(--text-muted)]">Spec: 7.00 – 7.15 pH</div>
        </div>

        <div className="exhibit-card exhibit-card-glow p-4">
          <div className="text-[11px] font-semibold text-[var(--text-muted)]">Dissolved O₂</div>
          <div className="mt-1 font-mono-num text-xl font-extrabold text-[var(--bio-cyan)]">{liveDo}%</div>
          <MiniSparkline values={telemetryHistory.map((p) => p.doPct)} color="#22d3ee" />
          <div className="font-mono-num text-[10px] text-[var(--text-muted)]">Target: 40 – 45% Sat</div>
        </div>

        <div className="exhibit-card exhibit-card-glow p-4">
          <div className="text-[11px] font-semibold text-[var(--text-muted)]">Purification Yield</div>
          <div className="mt-1 font-mono-num text-xl font-extrabold">{liveYield}%</div>
          <div className="my-3 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
            <div className="h-full rounded-full bg-[var(--bio-lime)]" style={{ width: `${liveYield}%` }} />
          </div>
          <div className="font-mono-num text-[10px] text-[var(--text-muted)]">Pro A · QSFF · CEX · HIC</div>
        </div>

        <div className="exhibit-card exhibit-card-glow p-4">
          <div className="text-[11px] font-semibold text-[var(--text-muted)]">PFS Fill Volume</div>
          <div className="mt-1 font-mono-num text-xl font-extrabold">{liveFillMl.toFixed(3)} mL</div>
          <MiniSparkline values={telemetryHistory.map((p) => p.fillMl)} color="#78f038" />
          <div className="font-mono-num text-[10px] text-[var(--text-muted)]">Target: 0.800 mL ±1%</div>
        </div>

        <div className="exhibit-card exhibit-card-glow p-4">
          <div className="text-[11px] font-semibold text-[var(--text-muted)]">Optical Pass Rate</div>
          <div className="mt-1 font-mono-num text-xl font-extrabold text-emerald-500 dark:text-emerald-400">
            {passRate}%
          </div>
          <div className="my-3 flex items-center justify-between font-mono-num text-[11px]">
            <span>{inspectedCount.toLocaleString()} OK</span>
            <span className="text-rose-400">{rejectedCount} rej</span>
          </div>
          <div className="font-mono-num text-[10px] text-[var(--text-muted)]">100% Syringe Vision</div>
        </div>
      </div>

      {/* Live Animated Visual Inspection Conveyor (Brings Step 15 Syringe Rack Hex to Life!) */}
      <div className="exhibit-card exhibit-card-glow overflow-hidden p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bio-cyan)]/15 text-[var(--bio-cyan)]">
              <ScanLine className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold">
                Automated Optical Visual Inspection Line (Prefilled Syringes)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                High-speed multi-camera gate inspecting every filled glass syringe for meniscus height, glass cracks & particles (&gt;50 µm)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 font-mono-num text-xs">
            <span className="flex items-center gap-1.5 text-[var(--bio-lime)]">
              <CheckCircle2 className="h-4 w-4" /> {inspectedCount.toLocaleString()} Passed
            </span>
            <span className="flex items-center gap-1.5 text-rose-400">
              <AlertTriangle className="h-4 w-4" /> {rejectedCount} Auto-Ejected
            </span>
          </div>
        </div>

        {/* Animated Syringe Conveyor Visualization */}
        <div className="relative h-44 overflow-hidden rounded-2xl border border-[var(--border)] bg-[#060d11]">
          {/* Center Glowing Vision Laser Gate */}
          <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 z-20 w-28 -translate-x-1/2 border-x border-[#22d3ee]/60 bg-[#22d3ee]/10">
            <div className="absolute top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#22d3ee] px-2 py-0.5 font-mono-num text-[9px] font-extrabold text-slate-950">
              OPTICAL SCAN
            </div>
            <div className="absolute top-0 bottom-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#78f038] shadow-[0_0_14px_#78f038]" />
          </div>

          {/* Moving Row of Prefilled Glass Syringes */}
          <div className="animate-conveyor absolute inset-y-0 left-0 flex items-center gap-10 pl-4" style={{ width: '1600px' }}>
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className="flex w-10 shrink-0 flex-col items-center">
                {/* Needle shield tip */}
                <div className="h-5 w-2.5 rounded-t-md bg-slate-400" />
                {/* Glass barrel with 0.8 mL liquid + grey stopper */}
                <div className="relative flex h-20 w-5 flex-col justify-between overflow-hidden rounded-sm border border-sky-300/70 bg-sky-200/15">
                  <div className="h-12 w-full bg-gradient-to-b from-cyan-300/60 to-lime-300/50" />
                  <div className="h-2.5 w-full bg-slate-500" />
                </div>
                {/* Flange + Holder */}
                <div className="h-1.5 w-8 rounded-full bg-slate-300" />
                <div className="mt-1.5 font-mono-num text-[9px] text-emerald-400">PASS</div>
              </div>
            ))}
          </div>

          {/* Conveyor Belt Base Track */}
          <div className="absolute right-0 bottom-0 left-0 h-3 border-t border-white/10 bg-slate-900/90" />
        </div>
      </div>

      {/* Bottom Split: In-Process Checks Table + The 3 Wall IPC Pillars (Eye / Scale / Ruler) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="exhibit-card exhibit-card-glow overflow-x-auto p-5 xl:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--bio-lime)]" />
              <h2 className="font-display text-base font-bold">Critical In-Process Parameters (IPC Matrix)</h2>
            </div>
            <span className="font-mono-num text-[11px] text-[var(--text-muted)]">Updated every 1.1s</span>
          </div>

          <table className="w-full min-w-[620px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="pb-2.5 font-semibold">Critical Parameter</th>
                <th className="pb-2.5 font-semibold">Manufacturing Stage</th>
                <th className="pb-2.5 font-semibold">Method</th>
                <th className="pb-2.5 font-semibold">Target Spec</th>
                <th className="pb-2.5 text-right font-semibold">Live Reading</th>
                <th className="pb-2.5 text-right font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {ipcParams.map((row) => (
                <tr key={row.id} className="hover:bg-[var(--surface-2)]/60">
                  <td className="py-3 font-semibold">{row.parameter}</td>
                  <td className="py-3 text-[var(--text-secondary)]">{row.stage}</td>
                  <td className="py-3">
                    <span className="rounded-md bg-[var(--surface-3)] px-2 py-0.5 font-mono-num text-[10px]">
                      {row.method}
                    </span>
                  </td>
                  <td className="py-3 font-mono-num text-[var(--text-muted)]">{row.target}</td>
                  <td className="py-3 text-right font-mono-num font-bold">{row.current}</td>
                  <td className="py-3 text-right">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase ${
                        row.status === 'in_spec'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {row.status === 'in_spec' ? 'IN SPEC' : 'ADJUSTING'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Exact 3 Icons From the Wall's "In-Process Checks" Hex (Eye, Scale, Ruler) */}
        <div className="exhibit-card exhibit-card-glow flex flex-col justify-between p-5 xl:col-span-4">
          <div>
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-[var(--bio-cyan)]" />
              <h2 className="font-display text-base font-bold">3 Pillars of In-Process Control</h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Matching the optical, gravimetric, and dimensional symbols on the Drug Product exhibit wall
            </p>

            <div className="mt-4 space-y-3">
              <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bio-lime)]/15 text-[var(--bio-lime)]">
                  <Eye className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold">Optical Vision Monitoring</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    High-speed cameras confirm clear liquid meniscus, zero visible particulates, and exact label alignment.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bio-cyan)]/15 text-[var(--bio-cyan)]">
                  <Scale className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold">Gravimetric Fill-Weight Check</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    Inline micro-balances verify tare-to-gross dose mass (0.80 mL) and auto-tune dosing pumps in real time.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
                  <Ruler className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold">Dimensional & Force Gauging</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    Laser micrometers verify plunger stopper depth (±0.2 mm) and autoinjector snap-fit closure forces.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            100% cGMP Electronic Batch Record Verified
          </div>
        </div>
      </div>
    </div>
  );
};
