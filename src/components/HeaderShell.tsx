import React from 'react';
import { Activity, Atom, Building2, Hexagon, Moon, Pause, Play, Sun, Syringe } from 'lucide-react';
import { useShowcase } from '../context/ShowcaseContext';
import type { ViewTab } from '../types/process';

const TABS: Array<{ id: ViewTab; label: string; sub: string; icon: React.ReactNode }> = [
  { id: 'hex-wall', label: 'Hex Process Wall', sub: '21-Step Digital Twin', icon: <Hexagon className="h-3.5 w-3.5" /> },
  { id: 'facility-3d', label: '3D Facility Ops', sub: 'Live Operators', icon: <Building2 className="h-3.5 w-3.5" /> },
  { id: 'bioprocess-3d', label: '3D Bioprocess Lab', sub: 'Drug Substance', icon: <Atom className="h-3.5 w-3.5" /> },
  { id: 'autoinjector-3d', label: '3D Autoinjector', sub: 'Drug Product & Fire', icon: <Syringe className="h-3.5 w-3.5" /> },
  { id: 'batch-monitor', label: 'Live Batch & QC', sub: 'Telemetry & Vision', icon: <Activity className="h-3.5 w-3.5" /> },
];

export const HeaderShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeTab,
    setActiveTab,
    theme,
    toggleTheme,
    tourPlaying,
    setTourPlaying,
    selectedStep,
    driftActive,
  } = useShowcase();

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Backlit Showcase Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-[1640px] items-center justify-between gap-3 px-4 lg:px-6">
          {/* Brand Emblem */}
          <button
            onClick={() => setActiveTab('hex-wall')}
            className="flex shrink-0 items-center gap-3 text-left"
          >
            <div className="relative flex h-10 w-10 items-center justify-center">
              <svg viewBox="0 0 40 40" className="h-10 w-10">
                <polygon
                  points="20,2 36,11 36,29 20,38 4,29 4,11"
                  fill="rgba(120,240,56,0.12)"
                  stroke="var(--bio-lime)"
                  strokeWidth="2"
                />
                <polygon
                  points="20,10 29,15 29,25 20,30 11,25 11,15"
                  fill="var(--bio-lime)"
                  opacity="0.92"
                />
                <circle cx="20" cy="20" r="3.5" fill="var(--bio-lime-ink)" />
              </svg>
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-extrabold tracking-tight">CYLTEZO®</span>
                <span className="hidden rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--bio-lime)] 2xl:inline">
                  adalimumab-adbm
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Boehringer Ingelheim · 3D Manufacturing Exhibit
              </div>
            </div>
          </button>

          {/* Primary 5 Interactive Views */}
          <nav className="hidden items-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-1 xl:flex">
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition 2xl:px-3 2xl:py-2 2xl:text-xs ${
                    active
                      ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)] shadow-lg shadow-[var(--bio-glow)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-3)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Live Batch Status Pill */}
            <button
              onClick={() => setActiveTab('batch-monitor')}
              className={`hidden items-center gap-2 whitespace-nowrap rounded-xl border px-3 py-1.5 font-mono-num text-[11px] font-semibold 2xl:flex ${
                driftActive
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                  : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  driftActive ? 'animate-ping bg-amber-400' : 'bg-[var(--bio-lime)]'
                }`}
              />
              {driftActive ? 'IPC AUTO-CORRECTING' : 'BATCH #CYL-0418 · LIVE'}
            </button>

            {/* Quick Auto-Tour Toggle */}
            <button
              onClick={() => {
                if (activeTab !== 'hex-wall') setActiveTab('hex-wall');
                setTourPlaying(!tourPlaying);
              }}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold transition ${
                tourPlaying
                  ? 'bg-[var(--bio-cyan)] text-slate-950 shadow-lg shadow-[var(--cyan-glow)]'
                  : 'border border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--text-primary)] hover:border-[var(--bio-lime)]'
              }`}
            >
              {tourPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{tourPlaying ? `Tour · Step ${selectedStep.number}/21` : 'Auto-Tour'}</span>
            </button>

            {/* Dark Exhibit / Light Lab Mode */}
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to Bright Lab Mode' : 'Switch to Dark Exhibit Wall Mode'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] transition hover:border-[var(--bio-lime)] hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Compact Tab Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-[var(--border-subtle)] px-4 py-2 xl:hidden">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[var(--bio-lime)] text-[var(--bio-lime-ink)]'
                    : 'bg-[var(--surface-2)] text-[var(--text-secondary)]'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1640px] flex-1 p-4 lg:p-6">{children}</main>
    </div>
  );
};
