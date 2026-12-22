import React, { useEffect, useState } from 'react';
import {
  Box,
  CheckCircle2,
  Eye,
  Layers,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useShowcase } from '../context/ShowcaseContext';
import { Autoinjector3DCanvas } from '../components/three/Autoinjector3DCanvas';

const ASSEMBLY_STEPS = [
  {
    idx: 0,
    tag: 'Step 13 · PFS',
    title: 'Prefilled Syringe (PFS)',
    detail: 'Borosilicate glass barrel filled with 40 mg / 0.8 mL adalimumab-adbm, grey plunger stopper, and rigid needle shield.',
  },
  {
    idx: 1,
    tag: 'Step 16 · LSA',
    title: 'Insert PFS into Lower Sub Assembly (LSA)',
    detail: 'Inspected syringe seats cleanly inside the Lower Sub Assembly housing with its passive needle guard tube.',
  },
  {
    idx: 2,
    tag: 'Step 17 · Core',
    title: 'Assembled Core Device (TSA + LSA)',
    detail: 'Spring-loaded Top Sub Assembly (TSA) mates with the LSA, locking the pre-tensioned steel drive spring and green button.',
  },
  {
    idx: 3,
    tag: 'Step 18 · Shells',
    title: 'Snap Grip Shells Over Core Device',
    detail: 'Two ergonomic white-and-green Cyltezo® grip shells snap together from both sides to create an arthritis-friendly handle.',
  },
  {
    idx: 4,
    tag: 'Step 19 · Label',
    title: 'Device Labeling & Serialization',
    detail: 'Precision wrap-around label aligns with the viewing window and carries lot number, expiry, dosage, and UDI barcode.',
  },
];

const KIT_ITEMS = [
  {
    id: 'carton',
    name: 'Tamper-Evident Folding Box',
    badge: 'Outer Carton',
    desc: 'Serialized cold-chain carton displaying CYLTEZO® Pen (adalimumab-adbm) 40 mg/0.8 mL, FDA interchangeable marking, and 2–8 °C storage instructions.',
  },
  {
    id: 'pens',
    name: '2× Blistered Cyltezo® Pens',
    badge: 'Single-Dose AI',
    desc: 'Two fully assembled, visually inspected single-dose autoinjectors sealed in protective thermoformed blister trays.',
  },
  {
    id: 'ifu',
    name: 'IFU (Instruction for Use Leaflet)',
    badge: 'Step-by-Step Guide',
    desc: 'Illustrated patient guide walking through inspection window checks, skin prep, pressing the green activation button, and listening for Click 1 & Click 2.',
  },
  {
    id: 'medguide',
    name: 'Medication Guide Leaflet',
    badge: 'FDA Safety Info',
    desc: 'Patient-friendly safety summary covering approved inflammatory indications, precautions, and safe sharps disposal.',
  },
  {
    id: 'pi',
    name: 'PI (Prescribing Information)',
    badge: 'Healthcare Insert',
    desc: 'Complete clinical pharmacology, biosimilar interchangeability data, dosing regimens, and full package insert for healthcare providers.',
  },
  {
    id: 'swabs',
    name: 'Pair of Sterile Alcohol Swabs',
    badge: 'Prep Supplies',
    desc: 'Two sterile 70% isopropyl alcohol prep pads included right inside the box so patients can sanitize the injection site before each dose.',
  },
];

export const AutoinjectorStudioPage: React.FC = () => {
  const { autoMode, setAutoMode, assemblyStage, setAssemblyStage, theme } = useShowcase();
  const [exploded, setExploded] = useState(false);
  const [fireProgress, setFireProgress] = useState(0);
  const [firing, setFiring] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [selectedKitId, setSelectedKitId] = useState('pens');

  useEffect(() => {
    if (!firing) return;
    const speed = slowMo ? 0.008 : 0.022;
    let raf = 0;
    const step = () => {
      setFireProgress((prev) => {
        const next = Math.min(1, prev + speed);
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
  }, [firing, slowMo]);

  const handleActivate = () => {
    if (fireProgress >= 0.99) {
      setFireProgress(0);
      window.setTimeout(() => setFiring(true), 60);
    } else {
      setFiring(true);
    }
  };

  const handleResetPen = () => {
    setFiring(false);
    setFireProgress(0);
  };

  const activeKit = KIT_ITEMS.find((k) => k.id === selectedKitId) ?? KIT_ITEMS[0];

  const activationPhaseLabel =
    fireProgress === 0
      ? 'Ready · Before Button Activation'
      : fireProgress < 0.25
        ? 'CLICK 1 · Activation Button Depressed & Needle Deploying'
        : fireProgress < 0.82
          ? 'Drive Spring Uncoiling · Delivering 0.80 mL Dose...'
          : fireProgress < 1
            ? 'CLICK 2 · Locking Passive Needle Safety Shield'
            : 'Complete · After Button Activation (Shield Locked)';

  return (
    <div className="space-y-5 animate-stage">
      {/* Header + 3 Mode Switcher */}
      <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
        <div>
          <div className="font-mono-num text-xs font-bold uppercase tracking-widest text-[var(--bio-cyan)]">
            Phase II · Drug Product (Steps 13–21)
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            3D Cyltezo® Pen Autoinjector Studio
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Assemble every component in 3D, press the green activation button in X-Ray Cutaway mode, and explore the finished patient box
          </p>
        </div>

        <div className="flex flex-wrap rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-1 text-xs">
          <button
            onClick={() => setAutoMode('cutaway')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-bold transition ${
              autoMode === 'cutaway'
                ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)] shadow-md shadow-[var(--bio-glow)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Zap className="h-3.5 w-3.5" /> Before / After Fire Cutaway
          </button>
          <button
            onClick={() => {
              setAutoMode('assembly');
              setFireProgress(0);
            }}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-bold transition ${
              autoMode === 'assembly'
                ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)] shadow-md shadow-[var(--bio-glow)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" /> 3D Step-by-Step Assembly
          </button>
          <button
            onClick={() => setAutoMode('finished-kit')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-bold transition ${
              autoMode === 'finished-kit'
                ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)] shadow-md shadow-[var(--bio-glow)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Box className="h-3.5 w-3.5" /> Finished Product Box
          </button>
        </div>
      </div>

      {/* MODE A & B: LIVE 3D CANVAS (Cutaway Fire Simulator or Assembly Builder) */}
      {autoMode !== 'finished-kit' ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-8">
            <Autoinjector3DCanvas
              mode={autoMode}
              assemblyStage={assemblyStage}
              exploded={exploded}
              fireProgress={autoMode === 'cutaway' ? fireProgress : 0}
              theme={theme}
            />

            {/* Bottom Interactive Action Bar */}
            {autoMode === 'cutaway' ? (
              <div className="exhibit-card exhibit-card-glow flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--bio-lime)]" />
                    <span className="font-mono-num text-xs font-bold">{activationPhaseLabel}</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#22d3ee] via-[#78f038] to-[#10b981] transition-all duration-100"
                      style={{ width: `${Math.round(fireProgress * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    onClick={() => setSlowMo((s) => !s)}
                    className={`rounded-xl border px-3 py-2 font-mono-num text-xs font-bold ${
                      slowMo
                        ? 'border-[var(--bio-cyan)] bg-[var(--bio-cyan)]/15 text-[var(--bio-cyan)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {slowMo ? '0.3× Slow-Mo' : '1.0× Speed'}
                  </button>
                  <button
                    onClick={handleResetPen}
                    className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2 text-xs font-semibold hover:border-[var(--bio-lime)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </button>
                  <button
                    onClick={handleActivate}
                    disabled={firing}
                    className="flex items-center gap-2 rounded-xl bg-[var(--bio-lime)] px-5 py-2.5 text-xs font-extrabold text-[var(--bio-lime-ink)] shadow-lg shadow-[var(--bio-glow)] transition hover:brightness-110 disabled:opacity-60"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {fireProgress >= 0.99 ? 'Replay Activation' : 'Press Activation Button'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="exhibit-card flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex flex-wrap gap-1.5">
                  {ASSEMBLY_STEPS.map((st) => (
                    <button
                      key={st.idx}
                      onClick={() => setAssemblyStage(st.idx)}
                      className={`rounded-xl px-3 py-2 font-mono-num text-xs font-bold transition ${
                        assemblyStage === st.idx
                          ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)]'
                          : 'bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {st.idx + 1}. {st.tag.split('· ')[1]}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setExploded((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                    exploded
                      ? 'border-[var(--bio-cyan)] bg-[var(--bio-cyan)]/15 text-[var(--bio-cyan)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-primary)]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" /> {exploded ? 'Collapse Parts' : 'Exploded View'}
                </button>
              </div>
            )}
          </div>

          {/* Right Explainer Panel */}
          <div className="exhibit-card exhibit-card-glow flex flex-col justify-between p-5 xl:col-span-4">
            {autoMode === 'cutaway' ? (
              <div className="space-y-4">
                <div>
                  <span className="rounded-lg bg-[var(--bio-lime)]/15 px-2.5 py-1 font-mono-num text-[11px] font-bold text-[var(--bio-lime)]">
                    EXHIBIT STEP 20 · CROSS-SECTION
                  </span>
                  <h2 className="mt-2.5 font-display text-lg font-extrabold">
                    Before vs. After Button Activation
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                    Directly recreating the twin cross-section hex pods on your wall: inspect the internal spring & syringe mechanism before firing and after complete delivery.
                  </p>
                </div>

                {/* Instant Before / After Snapshot Jump Cards */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => {
                      setFiring(false);
                      setFireProgress(0);
                    }}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      fireProgress < 0.5
                        ? 'border-[var(--bio-cyan)] bg-[var(--bio-cyan)]/10'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-2)]'
                    }`}
                  >
                    <div className="font-mono-num text-[10px] font-bold uppercase text-[var(--bio-cyan)]">
                      State A · Armed
                    </div>
                    <div className="mt-1 text-xs font-bold">Before Activation</div>
                    <ul className="mt-2 space-y-1 text-[11px] text-[var(--text-secondary)]">
                      <li>• Drive spring compressed</li>
                      <li>• 0.8 mL clear dose visible</li>
                      <li>• Needle hidden inside guard</li>
                    </ul>
                  </button>

                  <button
                    onClick={() => {
                      setFiring(false);
                      setFireProgress(1);
                    }}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      fireProgress >= 0.5
                        ? 'border-[var(--bio-lime)] bg-[var(--bio-lime)]/10'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-2)]'
                    }`}
                  >
                    <div className="font-mono-num text-[10px] font-bold uppercase text-[var(--bio-lime)]">
                      State B · Fired
                    </div>
                    <div className="mt-1 text-xs font-bold">After Activation</div>
                    <ul className="mt-2 space-y-1 text-[11px] text-[var(--text-secondary)]">
                      <li>• Spring fully uncoiled</li>
                      <li>• Green indicator fills window</li>
                      <li>• Needle guard permanently locked</li>
                    </ul>
                  </button>
                </div>

                {/* Manual Scrub Slider */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">Scrub Mechanism Manually</span>
                    <span className="font-mono-num font-bold text-[var(--bio-lime)]">
                      {Math.round(fireProgress * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(fireProgress * 100)}
                    onChange={(e) => {
                      setFiring(false);
                      setFireProgress(Number(e.target.value) / 100);
                    }}
                    className="mt-2 w-full accent-[#78f038]"
                  />
                </div>

                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-300">
                    <ShieldCheck className="h-4 w-4" /> Built-In Patient Safety
                  </div>
                  <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                    Two audible clicks confirm start and finish of the 40 mg/0.8 mL dose, while the passive shield eliminates accidental needlestick exposure after use.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="font-mono-num text-xs font-bold uppercase text-[var(--bio-lime)]">
                  Automated Device Assembly Line
                </div>
                <h2 className="font-display text-lg font-extrabold">
                  {ASSEMBLY_STEPS[assemblyStage].title}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {ASSEMBLY_STEPS[assemblyStage].detail}
                </p>
                <div className="mt-3 space-y-2">
                  {ASSEMBLY_STEPS.map((st) => (
                    <button
                      key={st.idx}
                      onClick={() => setAssemblyStage(st.idx)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                        assemblyStage === st.idx
                          ? 'border-[var(--bio-lime)] bg-[var(--bio-lime)]/10'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-2)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono-num text-xs font-extrabold ${
                          st.idx <= assemblyStage
                            ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)]'
                            : 'bg-[var(--surface-3)] text-[var(--text-muted)]'
                        }`}
                      >
                        {st.idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold">{st.title}</div>
                        <div className="text-[10px] text-[var(--text-muted)]">{st.tag}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* MODE C: BACKLIT FINISHED PRODUCT BOX EXPLORER (Directly matching 00:45 in the video!) */
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="exhibit-card exhibit-card-glow p-6 xl:col-span-8">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-extrabold">
                  Backlit Finished Product Display Case
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Click any component inside the patient carton to inspect its contents & regulatory purpose
                </p>
              </div>
              <span className="rounded-full bg-[var(--bio-lime)]/15 px-3 py-1 font-mono-num text-xs font-bold text-[var(--bio-lime)]">
                2–8 °C Cold Chain
              </span>
            </div>

            {/* Illuminated White Display Case Visual */}
            <div className="grid grid-cols-1 gap-4 rounded-2xl border-2 border-[var(--bio-lime)]/40 bg-gradient-to-br from-slate-50 via-white to-sky-50 p-6 text-slate-900 shadow-inner sm:grid-cols-3">
              {/* Folding Carton */}
              <button
                onClick={() => setSelectedKitId('carton')}
                className={`flex flex-col justify-between rounded-2xl border-2 bg-white p-4 text-left shadow-md transition hover:-translate-y-1 ${
                  selectedKitId === 'carton' ? 'border-[#65a30d] ring-4 ring-[#78f038]/30' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-extrabold text-emerald-800">CYLTEZO® Pen</span>
                    <span className="rounded bg-sky-100 px-1.5 py-0.5 font-mono-num text-[9px] font-bold text-sky-800">
                      Rx ONLY
                    </span>
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">adalimumab-adbm injection</div>
                  <div className="mt-2 font-mono-num text-xs font-extrabold text-slate-900">40 mg / 0.8 mL</div>
                </div>
                <div className="mt-5 rounded-xl bg-gradient-to-r from-sky-600 to-emerald-600 px-3 py-2 text-[10px] font-bold text-white">
                  2 Single-Dose Autoinjectors · Folding Box
                </div>
              </button>

              {/* 2x Blistered Autoinjector Pens */}
              <button
                onClick={() => setSelectedKitId('pens')}
                className={`flex flex-col items-center justify-between rounded-2xl border-2 bg-gradient-to-b from-slate-50 to-slate-100 p-4 shadow-md transition hover:-translate-y-1 ${
                  selectedKitId === 'pens' ? 'border-[#65a30d] ring-4 ring-[#78f038]/30' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center gap-4 py-2">
                  {[0, 1].map((idx) => (
                    <div
                      key={idx}
                      className="flex h-36 w-11 flex-col items-center justify-between rounded-2xl border border-slate-300 bg-white p-1.5 shadow-sm"
                    >
                      <div className="h-4 w-7 rounded-t-lg bg-[#65a30d]" />
                      <div className="h-14 w-6 rounded-md bg-gradient-to-b from-lime-500 to-emerald-700" />
                      <div className="h-7 w-4 rounded-full border border-sky-400 bg-sky-100" />
                      <div className="h-4 w-6 rounded-b-md bg-slate-300" />
                    </div>
                  ))}
                </div>
                <div className="mt-2 text-center text-xs font-bold text-slate-800">2× Blistered Devices</div>
              </button>

              {/* Leaflets + Alcohol Swabs */}
              <div className="flex flex-col justify-between gap-2.5">
                <button
                  onClick={() => setSelectedKitId('ifu')}
                  className={`rounded-xl border-2 bg-sky-700 p-3 text-left text-white shadow-sm transition hover:-translate-y-0.5 ${
                    selectedKitId === 'ifu' ? 'border-[#78f038] ring-4 ring-[#78f038]/30' : 'border-sky-800'
                  }`}
                >
                  <div className="text-xs font-extrabold">IFU · Instruction for Use</div>
                  <div className="text-[10px] text-sky-100">Illustrated self-injection guide</div>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setSelectedKitId('medguide')}
                    className={`rounded-xl border-2 bg-teal-700 p-2.5 text-left text-white transition ${
                      selectedKitId === 'medguide' ? 'border-[#78f038]' : 'border-teal-800'
                    }`}
                  >
                    <div className="text-[11px] font-bold">Med Guide</div>
                    <div className="text-[9px] text-teal-100">Safety leaflet</div>
                  </button>
                  <button
                    onClick={() => setSelectedKitId('pi')}
                    className={`rounded-xl border-2 bg-slate-800 p-2.5 text-left text-white transition ${
                      selectedKitId === 'pi' ? 'border-[#78f038]' : 'border-slate-900'
                    }`}
                  >
                    <div className="text-[11px] font-bold">PI Insert</div>
                    <div className="text-[9px] text-slate-300">Clinical data</div>
                  </button>
                </div>

                <button
                  onClick={() => setSelectedKitId('swabs')}
                  className={`flex items-center justify-between rounded-xl border-2 bg-white px-3 py-2.5 text-left shadow-sm transition ${
                    selectedKitId === 'swabs' ? 'border-[#65a30d] ring-2 ring-[#78f038]/40' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">2× Alcohol Swabs</div>
                    <div className="text-[10px] text-slate-500">70% Isopropyl Prep Pads</div>
                  </div>
                  <span className="rounded-md bg-sky-100 px-2 py-0.5 font-mono-num text-[10px] font-bold text-sky-800">
                    STERILE
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Kit Component Inspector */}
          <div className="exhibit-card exhibit-card-glow flex flex-col justify-between p-5 xl:col-span-4">
            <div>
              <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--bio-lime)]/15 px-2.5 py-1 font-mono-num text-[11px] font-bold text-[var(--bio-lime)]">
                <Sparkles className="h-3 w-3" /> {activeKit.badge}
              </span>
              <h3 className="mt-2.5 font-display text-xl font-extrabold">{activeKit.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{activeKit.desc}</p>

              <div className="mt-5 space-y-2">
                {KIT_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedKitId(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                      selectedKitId === item.id
                        ? 'border-[var(--bio-lime)] bg-[var(--bio-lime)]/10 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span>{item.name}</span>
                    <CheckCircle2
                      className={`h-4 w-4 ${selectedKitId === item.id ? 'text-[var(--bio-lime)]' : 'opacity-30'}`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
