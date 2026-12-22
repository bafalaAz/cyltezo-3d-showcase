import React, { useEffect, useRef } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import type { ThemeMode } from '../../types/process';
import {
  drawFloorShadow,
  drawGlossSphere,
  drawStudioBackdrop,
  drawStudioTag,
  drawStudioVCylinder,
} from './studioRender';

interface DrugProductStep3DProps {
  stepId: string;
  theme: ThemeMode;
  playing: boolean;
  speed: number;
  onPhaseChange?: (phaseIndex: 0 | 1 | 2) => void;
}

export const DrugProductStep3D: React.FC<DrugProductStep3DProps> = ({
  stepId,
  theme,
  playing,
  speed,
  onPhaseChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({ stepId, theme, playing, speed, onPhaseChange });
  useEffect(() => {
    propsRef.current = { stepId, theme, playing, speed, onPhaseChange };
  }, [stepId, theme, playing, speed, onPhaseChange]);

  const camRef = useRef({
    yaw: 0.36,
    targetYaw: 0.36,
    pitch: 0.22,
    targetPitch: 0.22,
    zoom: 1.0,
    targetZoom: 1.0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const clockRef = useRef(0);
  const lastPhaseRef = useRef(-1);

  useEffect(() => {
    camRef.current.targetYaw = 0.36;
    camRef.current.targetPitch = 0.22;
    camRef.current.targetZoom = 1.0;
    clockRef.current = 0;
  }, [stepId]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let width = 760;
    let height = 470;
    let raf = 0;
    let lastTs = performance.now();

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(300, rect.width);
      height = Math.max(280, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) * 0.001);
      lastTs = now;

      const { stepId: sid, theme: th, playing: play, speed: spd, onPhaseChange: reportPhase } = propsRef.current;
      if (play) clockRef.current += dt * spd;
      const t = clockRef.current;
      const cycle = (t % 7.5) / 7.5;
      const pIdx: 0 | 1 | 2 = cycle < 0.333 ? 0 : cycle < 0.666 ? 1 : 2;
      if (pIdx !== lastPhaseRef.current) {
        lastPhaseRef.current = pIdx;
        reportPhase?.(pIdx);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const isDark = th === 'dark';
      const cam = camRef.current;
      if (!cam.dragging && play) cam.targetYaw += 0.0026 * spd;
      cam.yaw += (cam.targetYaw - cam.yaw) * 0.1;
      cam.pitch += (cam.targetPitch - cam.pitch) * 0.1;
      cam.zoom += (cam.targetZoom - cam.zoom) * 0.1;

      const cosY = Math.cos(cam.yaw);
      const sinY = Math.sin(cam.yaw);
      const cosP = Math.cos(cam.pitch);
      const sinP = Math.sin(cam.pitch);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const f = Math.min(width, height) * 0.42 * cam.zoom;

      const proj = (x: number, y: number, z: number) => {
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        const y2 = y * cosP - z1 * sinP;
        const z2 = y * sinP + z1 * cosP;
        const p = 3.6 / (3.6 + z2);
        return { sx: cx + x1 * f * p, sy: cy - y2 * f * p, z: z2, p };
      };

      drawStudioBackdrop(ctx, width, height, isDark, t);
      drawFloorShadow(ctx, proj, 0, -0.84, 0, 140 * cam.zoom, 34 * cam.zoom, isDark);

      /** Reusable ribbed 3-ring grey medical elastomer stopper */
      const drawRibbedStopper = (x: number, z: number, y0: number, r: number) => {
        drawStudioVCylinder(ctx, proj, { x, z, y0, y1: y0 + 0.036, r, material: 'elastomer' });
        drawStudioVCylinder(ctx, proj, { x, z, y0: y0 + 0.044, y1: y0 + 0.08, r, material: 'elastomer' });
        drawStudioVCylinder(ctx, proj, { x, z, y0: y0 + 0.088, y1: y0 + 0.125, r, material: 'elastomer' });
      };

      // ---------------------------------------------------------------------
      // DP-01: GRADE A ASEPTIC SYRINGE FILLING (PFS)
      // ---------------------------------------------------------------------
      if (sid === 'dp-01') {
        const fillAmt = cycle < 0.55 ? Math.min(1, cycle / 0.48) : 1;
        const nozzleY = cycle < 0.52 ? 0.08 : 0.08 + Math.min(1, (cycle - 0.52) / 0.16) * 0.92;
        const stopperDrop = cycle < 0.65 ? 0 : Math.min(1, (cycle - 0.65) / 0.25);

        // Rigid Needle Shield + Machined Glass Barrel
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.82, y1: -0.45, r: 0.085, material: 'elastomer' });
        if (fillAmt > 0.02) {
          drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.43, y1: -0.43 + fillAmt * 0.66, r: 0.135, material: 'liquid', alpha: 0.88 });
        }
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.45, y1: 0.44, r: 0.16, material: 'glass' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.42, y1: 0.47, r: 0.25, material: 'glass' });

        // Stainless Dosing Needle & Luminous Stream
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: nozzleY, y1: nozzleY + 0.6, r: 0.036, material: 'steel' });
        if (cycle < 0.48) {
          const s1 = proj(0, nozzleY, 0);
          const s2 = proj(0, -0.43 + fillAmt * 0.66, 0);
          ctx.beginPath();
          ctx.moveTo(s1.sx, s1.sy);
          ctx.lineTo(s2.sx, s2.sy);
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 3.6;
          ctx.stroke();
          drawGlossSphere(ctx, s2.sx, s2.sy, 5.5, '#a3ff47', '#ffffff', '#0e7490');
        }

        // Ribbed Grey Stopper Seating
        if (stopperDrop > 0.01) {
          const stY = 0.88 - stopperDrop * 0.63;
          drawRibbedStopper(0, 0, stY, 0.142);
        }

        drawStudioTag(ctx, proj, 0, -0.96, 0, `GRADE A ASEPTIC FILL · ${(fillAmt * 0.8).toFixed(2)} mL / 0.80 mL`, '#78f038', isDark);
      }

      // ---------------------------------------------------------------------
      // DP-02: IN-PROCESS CHECKS (MICRO-BALANCE + LASER MICROMETER)
      // ---------------------------------------------------------------------
      if (sid === 'dp-02') {
        // Machined Brushed Steel Precision Micro-Balance Base
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.82, y1: -0.68, r: 0.56, material: 'dark-metal' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.68, y1: -0.64, r: 0.44, material: 'steel' });

        // Filled Glass PFS Standing on Balance
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.64, y1: -0.34, r: 0.075, material: 'elastomer' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.32, y1: 0.22, r: 0.125, material: 'liquid', alpha: 0.88 });
        drawRibbedStopper(0, 0, 0.22, 0.132);
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.34, y1: 0.46, r: 0.15, material: 'glass' });

        // Dual Brushed Steel Laser Micrometer Towers
        drawStudioVCylinder(ctx, proj, { x: -0.9, z: 0, y0: -0.65, y1: 0.54, r: 0.075, material: 'dark-metal' });
        drawStudioVCylinder(ctx, proj, { x: 0.9, z: 0, y0: -0.65, y1: 0.54, r: 0.075, material: 'dark-metal' });

        // Glowing Laser Curtain Sweeping Meniscus & Stopper
        const scanY = -0.3 + ((Math.sin(t * 2.8) + 1) * 0.5) * 0.72;
        const l1 = proj(-0.84, scanY, 0);
        const l2 = proj(0.84, scanY, 0);
        ctx.save();
        ctx.shadowColor = '#78f038';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(l1.sx, l1.sy);
        ctx.lineTo(l2.sx, l2.sy);
        ctx.strokeStyle = '#a3ff47';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();

        drawStudioTag(ctx, proj, -0.72, 0.76, 0, 'GRAVIMETRIC: 0.802 mL', '#78f038', isDark);
        drawStudioTag(ctx, proj, 0.72, 0.76, 0, 'STOPPER DEPTH: 11.18 mm', '#22d3ee', isDark);
        drawStudioTag(ctx, proj, 0, -0.96, 0, 'INLINE MONITORING + CLOSED-LOOP FEEDBACK', '#facc15', isDark);
      }

      // ---------------------------------------------------------------------
      // DP-03: 3D OPTICAL VISUAL INSPECTION CAROUSEL (8 SYRINGES)
      // ---------------------------------------------------------------------
      if (sid === 'dp-03') {
        const ringR = 0.66;
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.72, y1: -0.56, r: ringR + 0.16, material: 'steel' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.56, y1: 0.1, r: 0.24, material: 'dark-metal' });

        // Vision Camera Head & Glowing Laser Gate
        drawStudioVCylinder(ctx, proj, { x: ringR + 0.26, z: 0, y0: 0.25, y1: 0.58, r: 0.11, material: 'dark-metal' });
        const g1 = proj(ringR, 0.42, 0);
        const g2 = proj(ringR, -0.54, 0);
        ctx.save();
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(g1.sx, g1.sy);
        ctx.lineTo(g2.sx, g2.sy);
        ctx.strokeStyle = '#78f038';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        const syringes = Array.from({ length: 8 }).map((_, i) => {
          const ang = (i / 8) * Math.PI * 2 + t * 0.85;
          const sx = Math.cos(ang) * ringR;
          const sz = Math.sin(ang) * ringR;
          return { sx, sz, z: proj(sx, 0, sz).z };
        });

        syringes
          .sort((a, b) => b.z - a.z)
          .forEach((s) => {
            drawStudioVCylinder(ctx, proj, { x: s.sx, z: s.sz, y0: -0.54, y1: 0.08, r: 0.064, material: 'liquid', alpha: 0.85 });
            drawStudioVCylinder(ctx, proj, { x: s.sx, z: s.sz, y0: 0.08, y1: 0.16, r: 0.07, material: 'elastomer' });
            drawStudioVCylinder(ctx, proj, { x: s.sx, z: s.sz, y0: -0.56, y1: 0.26, r: 0.082, material: 'glass' });
          });

        drawStudioTag(ctx, proj, ringR, 0.78, 0, 'OPTICAL VISION GATE (50 µm)', '#78f038', isDark);
        drawStudioTag(ctx, proj, 0, -0.96, 0, '100% AUTOMATED VISUAL INSPECTION · 99.74% PASS', '#22d3ee', isDark);
      }

      // ---------------------------------------------------------------------
      // DP-04: ROBOTIC INSERTION OF PFS INTO LOWER SUB ASSEMBLY (LSA)
      // ---------------------------------------------------------------------
      if (sid === 'dp-04') {
        const insertP = cycle < 0.2 ? 0 : cycle < 0.72 ? (cycle - 0.2) / 0.52 : 1;
        const ease = 1 - Math.pow(1 - insertP, 3);
        const off = (1 - ease) * 0.76;

        // LSA Molded Base & Translucent Carrier Sleeve
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.82, y1: -0.52, r: 0.22, material: 'dark-metal' });

        // Descending Glass PFS
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.72 + off, y1: -0.4 + off, r: 0.065, material: 'elastomer' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.38 + off, y1: 0.12 + off, r: 0.105, material: 'liquid', alpha: 0.9 });
        drawRibbedStopper(0, 0, 0.12 + off, 0.114);
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.4 + off, y1: 0.28 + off, r: 0.132, material: 'glass' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.26 + off, y1: 0.31 + off, r: 0.22, material: 'white-polymer' });

        // Outer Translucent LSA Sleeve
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.52, y1: 0.25, r: 0.21, material: 'glass', alpha: 0.85 });

        if (ease > 0.94) {
          const lp = proj(0, 0.26, 0);
          ctx.beginPath();
          ctx.arc(lp.sx, lp.sy, 40, 0, Math.PI * 2);
          ctx.strokeStyle = '#78f038';
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }

        drawStudioTag(ctx, proj, 0, 0.92, 0, ease > 0.9 ? 'PFS FLANGE LOCKED IN LSA ✓' : 'ROBOTIC PFS INSERTION INTO LSA', '#78f038', isDark);
        drawStudioTag(ctx, proj, 0, -0.96, 0, 'LOWER SUB ASSEMBLY (LSA) + PASSIVE GUARD', '#22d3ee', isDark);
      }

      // ---------------------------------------------------------------------
      // DP-05: ASSEMBLED CORE DEVICE (TSA + LSA) WITH 3D METALLIC POWER SPRING
      // ---------------------------------------------------------------------
      if (sid === 'dp-05') {
        const mateP = cycle < 0.2 ? 0 : cycle < 0.72 ? (cycle - 0.2) / 0.52 : 1;
        const ease = 1 - Math.pow(1 - mateP, 3);
        const tsaOff = (1 - ease) * 0.66;

        // Bottom LSA + PFS
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.82, y1: -0.54, r: 0.21, material: 'dark-metal' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.45, y1: -0.04, r: 0.11, material: 'liquid', alpha: 0.88 });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.54, y1: 0.04, r: 0.2, material: 'glass' });

        // Top Sub Assembly (TSA) with Internal Helical Stainless Drive Spring
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.04 + tsaOff, y1: 0.66 + tsaOff, r: 0.21, material: 'dark-metal', alpha: 0.62 });
        ctx.beginPath();
        for (let i = 0; i <= 76; i++) {
          const fr = i / 76;
          const sy = 0.12 + tsaOff + fr * 0.48;
          const ang = fr * 8.5 * Math.PI * 2;
          const pt = proj(Math.cos(ang) * 0.115, sy, Math.sin(ang) * 0.115);
          if (i === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Glossy Green Activation Button Cap
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.66 + tsaOff, y1: 0.81 + tsaOff, r: 0.195, material: 'green-polymer' });

        if (ease > 0.94) drawStudioTag(ctx, proj, 0, 0.04, 0.3, 'CORE LATCH LOCKED ✓', '#78f038', isDark);
        drawStudioTag(ctx, proj, 0, -0.96, 0, 'CORE DEVICE: TOP SUB ASSEMBLY (TSA) + LSA', '#78f038', isDark);
      }

      // ---------------------------------------------------------------------
      // DP-06: SNAP GLOSSY ERGONOMIC GRIP SHELLS OVER CORE DEVICE
      // ---------------------------------------------------------------------
      if (sid === 'dp-06') {
        const snapP = cycle < 0.2 ? 0 : cycle < 0.72 ? (cycle - 0.2) / 0.52 : 1;
        const ease = 1 - Math.pow(1 - snapP, 3);
        const sepX = (1 - ease) * 0.64;

        // Center Core Device
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.78, y1: -0.48, r: 0.17, material: 'dark-metal' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.48, y1: 0.05, r: 0.16, material: 'steel' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.05, y1: 0.66, r: 0.17, material: 'dark-metal' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.66, y1: 0.81, r: 0.165, material: 'green-polymer' });

        // Left & Right Ergonomic White & Cyltezo Green Polymer Shells
        drawStudioVCylinder(ctx, proj, { x: -0.18 - sepX, z: 0, y0: -0.52, y1: 0.66, r: 0.105, material: 'white-polymer' });
        drawStudioVCylinder(ctx, proj, { x: -0.24 - sepX, z: 0, y0: 0.02, y1: 0.58, r: 0.065, material: 'green-polymer' });
        drawStudioVCylinder(ctx, proj, { x: 0.18 + sepX, z: 0, y0: -0.52, y1: 0.66, r: 0.105, material: 'white-polymer' });
        drawStudioVCylinder(ctx, proj, { x: 0.24 + sepX, z: 0, y0: 0.02, y1: 0.58, r: 0.065, material: 'green-polymer' });

        drawStudioTag(ctx, proj, 0, 0.94, 0, ease > 0.92 ? 'GRIP SHELLS SNAPPED PERMANENTLY ✓' : 'CLOSING LEFT & RIGHT ERGONOMIC SHELLS', '#78f038', isDark);
        drawStudioTag(ctx, proj, 0, -0.96, 0, 'ARTHRITIS-FRIENDLY NON-SLIP GRIP DESIGN', '#22d3ee', isDark);
      }

      // ---------------------------------------------------------------------
      // DP-07: DEVICE LABELING & 2D UDI BARCODE LASER SCAN
      // ---------------------------------------------------------------------
      if (sid === 'dp-07') {
        const wrapP = Math.min(1, cycle / 0.68);
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.78, y1: -0.48, r: 0.18, material: 'steel' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.48, y1: 0.68, r: 0.24, material: 'white-polymer' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.68, y1: 0.83, r: 0.205, material: 'green-polymer' });

        // Recessed Oval Viewing Window
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0.12, y0: -0.4, y1: -0.1, r: 0.1, material: 'liquid', alpha: 0.92 });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0.13, y0: -0.4, y1: -0.1, r: 0.105, material: 'glass' });

        // Glossy Wrap Label Band
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0.02, y0: 0.02, y1: 0.54, r: 0.248, material: 'green-polymer', alpha: wrapP * 0.28 });

        // Laser Scanner Unit + Beam
        drawStudioVCylinder(ctx, proj, { x: -0.9, z: 0.3, y0: 0.28, y1: 0.52, r: 0.09, material: 'dark-metal' });
        const l1 = proj(-0.84, 0.4, 0.3);
        const l2 = proj(0, 0.28 + Math.sin(t * 6.5) * 0.14, 0.24);
        ctx.save();
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(l1.sx, l1.sy);
        ctx.lineTo(l2.sx, l2.sy);
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();

        drawStudioTag(ctx, proj, 0, 0.94, 0, 'CYLTEZO® Pen 40 mg/0.8 mL · UDI SCAN VERIFIED', '#78f038', isDark);
        drawStudioTag(ctx, proj, 0, -0.96, 0, 'OCR + 2D DATAMATRIX SERIALIZATION', '#22d3ee', isDark);
      }

      // ---------------------------------------------------------------------
      // DP-09: STUDIO 3D OPENING FINISHED PRODUCT CARTON + FLOATING KIT
      // ---------------------------------------------------------------------
      if (sid === 'dp-09') {
        const floatAmt = 0.45 + Math.sin(t * 1.4) * 0.12;
        const bw = 0.68;
        const bh = 0.44;
        const bd = 0.36;

        const c = [
          proj(-bw, -0.1, -bd), proj(bw, -0.1, -bd), proj(bw, -0.1, bd), proj(-bw, -0.1, bd),
          proj(-bw, -0.1 - bh * 1.5, -bd), proj(bw, -0.1 - bh * 1.5, -bd), proj(bw, -0.1 - bh * 1.5, bd), proj(-bw, -0.1 - bh * 1.5, bd),
        ];
        const drawFace = (idxs: number[], fill: string | CanvasGradient, stroke: string) => {
          ctx.beginPath();
          ctx.moveTo(c[idxs[0]].sx, c[idxs[0]].sy);
          idxs.slice(1).forEach((id) => ctx.lineTo(c[id].sx, c[id].sy));
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        };

        const frontG = ctx.createLinearGradient(c[3].sx, c[3].sy, c[6].sx, c[6].sy);
        frontG.addColorStop(0, '#ffffff');
        frontG.addColorStop(1, '#e2e8f0');
        drawFace([3, 2, 6, 7], frontG, '#cbd5e1');
        drawFace([1, 2, 6, 5], '#cbd5e1', '#94a3b8');
        drawFace([0, 1, 2, 3], 'rgba(2,132,199,0.22)', '#38bdf8');

        // Brand typography band on front of 3D carton
        const bx = (c[3].sx + c[2].sx) * 0.5;
        const by = (c[3].sy + c[7].sy) * 0.5;
        ctx.fillStyle = '#0f766e';
        ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CYLTEZO® Pen', bx, by - 4);
        ctx.fillStyle = '#334155';
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillText('40 mg / 0.8 mL · 2 Pens', bx, by + 12);

        // Open Blue Top Lid Flap
        const lidL = proj(-bw, 0.34, -bd - 0.18);
        const lidR = proj(bw, 0.34, -bd - 0.18);
        ctx.beginPath();
        ctx.moveTo(c[0].sx, c[0].sy);
        ctx.lineTo(c[1].sx, c[1].sy);
        ctx.lineTo(lidR.sx, lidR.sy);
        ctx.lineTo(lidL.sx, lidL.sy);
        ctx.closePath();
        ctx.fillStyle = '#0284c7';
        ctx.fill();

        // 2x Blistered Glossy Cyltezo® Pens Floating Upward
        [-0.32, -0.04].forEach((px) => {
          drawStudioVCylinder(ctx, proj, { x: px, z: 0, y0: -0.05 + floatAmt * 0.55, y1: 0.42 + floatAmt * 0.55, r: 0.085, material: 'white-polymer' });
          drawStudioVCylinder(ctx, proj, { x: px, z: 0, y0: 0.15 + floatAmt * 0.55, y1: 0.44 + floatAmt * 0.55, r: 0.09, material: 'green-polymer' });
        });

        // Blue IFU / Med Guide / PI Booklet Stack
        const lf1 = proj(0.28, 0.2 + floatAmt * 0.5, 0);
        const lf2 = proj(0.56, 0.2 + floatAmt * 0.5, 0);
        const lf3 = proj(0.56, -0.18 + floatAmt * 0.5, 0);
        const lf4 = proj(0.28, -0.18 + floatAmt * 0.5, 0);
        ctx.beginPath();
        ctx.moveTo(lf1.sx, lf1.sy);
        ctx.lineTo(lf2.sx, lf2.sy);
        ctx.lineTo(lf3.sx, lf3.sy);
        ctx.lineTo(lf4.sx, lf4.sy);
        ctx.closePath();
        ctx.fillStyle = '#0369a1';
        ctx.fill();
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Foil Sterile Alcohol Swab Sachets
        const sw = proj(0.78, 0.04 + floatAmt * 0.45, 0.12);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#78f038';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(sw.sx - 21, sw.sy - 16, 42, 32, 6);
        ctx.fill();
        ctx.stroke();

        drawStudioTag(ctx, proj, -0.18, 0.88, 0, '2× BLISTERED CYLTEZO® PENS', '#78f038', isDark);
        drawStudioTag(ctx, proj, 0.56, 0.68, 0, 'IFU · MED GUIDE · PI · 2× SWABS', '#22d3ee', isDark);
        drawStudioTag(ctx, proj, 0, -0.96, 0, 'FINISHED PATIENT CARTON · 2–8 °C COLD CHAIN', '#facc15', isDark);
      }

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-[470px] w-full overflow-hidden rounded-2xl border border-[var(--border)] select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          camRef.current.dragging = true;
          camRef.current.lastX = e.clientX;
          camRef.current.lastY = e.clientY;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!camRef.current.dragging) return;
          const dx = e.clientX - camRef.current.lastX;
          const dy = e.clientY - camRef.current.lastY;
          camRef.current.lastX = e.clientX;
          camRef.current.lastY = e.clientY;
          camRef.current.targetYaw += dx * 0.009;
          camRef.current.targetPitch = Math.max(-0.5, Math.min(0.85, camRef.current.targetPitch + dy * 0.006));
        }}
        onPointerUp={() => (camRef.current.dragging = false)}
        onPointerLeave={() => (camRef.current.dragging = false)}
        onWheel={(e) => {
          e.preventDefault();
          camRef.current.targetZoom = Math.max(0.7, Math.min(1.6, camRef.current.targetZoom - e.deltaY * 0.001));
        }}
        className="block h-full w-full cursor-grab active:cursor-grabbing"
      />

      <div className="pointer-events-none absolute top-3.5 left-3.5 flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-glass)] px-3 py-1.5 text-xs backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-[var(--bio-cyan)]" />
        <span className="font-mono-num font-bold">3D STUDIO MECHANISM</span>
        <span className="hidden text-[var(--text-muted)] sm:inline">· Drag to rotate 360°</span>
      </div>

      <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
        <button
          onClick={() => (camRef.current.targetZoom = Math.min(1.6, camRef.current.targetZoom + 0.15))}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-glass)] backdrop-blur-md hover:border-[var(--bio-lime)]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => (camRef.current.targetZoom = Math.max(0.7, camRef.current.targetZoom - 0.15))}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-glass)] backdrop-blur-md hover:border-[var(--bio-lime)]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => {
            camRef.current.targetYaw = 0.36;
            camRef.current.targetPitch = 0.22;
            camRef.current.targetZoom = 1.0;
          }}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-glass)] backdrop-blur-md hover:border-[var(--bio-lime)]"
          title="Reset camera"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
