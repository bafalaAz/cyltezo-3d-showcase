import React, { useEffect, useRef } from 'react';
import { Compass, Minus, Plus, RotateCcw } from 'lucide-react';
import type { BioSceneId, ThemeMode } from '../../types/process';

interface Bioprocess3DCanvasProps {
  scene: BioSceneId;
  theme: ThemeMode;
  rpm: number; // 40..240
  scaleStage: number; // 0: 1mL, 1: 2L, 2: 50L, 3: 12000L
  flowRate: number; // 0.5..2.5
  autoOrbit: boolean;
  onToggleOrbit: () => void;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const Bioprocess3DCanvas: React.FC<Bioprocess3DCanvasProps> = ({
  scene,
  theme,
  rpm,
  scaleStage,
  flowRate,
  autoOrbit,
  onToggleOrbit,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({ scene, theme, rpm, scaleStage, flowRate, autoOrbit });
  useEffect(() => {
    propsRef.current = { scene, theme, rpm, scaleStage, flowRate, autoOrbit };
  }, [scene, theme, rpm, scaleStage, flowRate, autoOrbit]);

  const camRef = useRef({
    yaw: 0.45,
    targetYaw: 0.45,
    pitch: 0.28,
    targetPitch: 0.28,
    zoom: 1.0,
    targetZoom: 1.0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let width = 760;
    let height = 480;
    let raf = 0;

    // Deterministic particle pool for bubbles, cells & antibodies
    const particles = Array.from({ length: 120 }).map((_, i) => ({
      angle: ((i * 137.5) % 360) * (Math.PI / 180),
      rad: 0.14 + ((i * 29) % 72) / 100,
      y: ((i * 19) % 100) / 50 - 1,
      speed: 0.25 + ((i * 13) % 50) / 100,
      kind: i % 3, // 0=bubble, 1=CHO cell, 2=antibody
      size: 2.2 + (i % 4) * 1.1,
    }));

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

    const draw = (ms: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const t = ms * 0.001;
      const { scene: sc, theme: th, rpm: curRpm, scaleStage: stg, flowRate: flw, autoOrbit: orb } =
        propsRef.current;
      const cam = camRef.current;
      const isDark = th === 'dark';

      if (orb && !cam.dragging) cam.targetYaw += 0.0045;
      cam.yaw += (cam.targetYaw - cam.yaw) * 0.1;
      cam.pitch += (cam.targetPitch - cam.pitch) * 0.1;
      cam.zoom += (cam.targetZoom - cam.zoom) * 0.1;

      const cosY = Math.cos(cam.yaw);
      const sinY = Math.sin(cam.yaw);
      const cosP = Math.cos(cam.pitch);
      const sinP = Math.sin(cam.pitch);
      const cx = width * 0.5;
      const cy = height * 0.52;
      const f = Math.min(width, height) * 0.42 * cam.zoom;

      const proj = (v: Vec3) => {
        const x1 = v.x * cosY - v.z * sinY;
        const z1 = v.x * sinY + v.z * cosY;
        const y2 = v.y * cosP - z1 * sinP;
        const z2 = v.y * sinP + z1 * cosP;
        const p = 3.2 / (3.2 + z2);
        return { sx: cx + x1 * f * p, sy: cy - y2 * f * p, z: z2, p };
      };

      // Background radial gradient
      const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, Math.max(width, height) * 0.72);
      if (isDark) {
        bg.addColorStop(0, '#0e1b22');
        bg.addColorStop(0.55, '#070e13');
        bg.addColorStop(1, '#04080a');
      } else {
        bg.addColorStop(0, '#f4fafc');
        bg.addColorStop(0.6, '#e3eff4');
        bg.addColorStop(1, '#d3e4ec');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Subtle holographic 3D base floor ring
      const drawRing3D = (y: number, radius: number, stroke: string, lineWidth = 1.2, dash?: number[]) => {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * Math.PI * 2;
          const pt = proj({ x: Math.cos(a) * radius, y, z: Math.sin(a) * radius });
          if (i === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.closePath();
        if (dash) ctx.setLineDash(dash);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
        ctx.restore();
      };

      drawRing3D(-1.05, 1.35, isDark ? 'rgba(120,240,56,0.16)' : 'rgba(5,150,105,0.2)', 1.2, [4, 6]);
      drawRing3D(-1.05, 0.92, isDark ? 'rgba(34,211,238,0.14)' : 'rgba(2,132,199,0.18)', 1);

      // =====================================================================
      // SCENE 1: 3D RECOMBINANT DNA DOUBLE HELIX & CHO HOST CELL
      // =====================================================================
      if (sc === 'dna-cell') {
        const renderQueue: Array<{ z: number; draw: () => void }> = [];

        // Left: Rotating 3D DNA Double Helix
        const steps = 26;
        const helixCenterX = -0.52;
        const strandA: Array<{ sx: number; sy: number; z: number; p: number }> = [];
        const strandB: Array<{ sx: number; sy: number; z: number; p: number }> = [];

        for (let i = 0; i < steps; i++) {
          const frac = i / (steps - 1);
          const y = (frac - 0.5) * 1.9;
          const ang = frac * Math.PI * 4.2 + t * 1.4 * flw;
          const r = 0.28;
          const pA = proj({ x: helixCenterX + Math.cos(ang) * r, y, z: Math.sin(ang) * r });
          const pB = proj({ x: helixCenterX + Math.cos(ang + Math.PI) * r, y, z: Math.sin(ang + Math.PI) * r });
          strandA.push(pA);
          strandB.push(pB);

          // Base-pair rung
          const midZ = (pA.z + pB.z) * 0.5;
          const rungColor = i % 2 === 0 ? '#78f038' : '#22d3ee';
          renderQueue.push({
            z: midZ,
            draw: () => {
              ctx.beginPath();
              ctx.moveTo(pA.sx, pA.sy);
              ctx.lineTo(pB.sx, pB.sy);
              ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.34)' : 'rgba(15,23,42,0.28)';
              ctx.lineWidth = 2 * pA.p;
              ctx.stroke();

              // Nucleotide spheres
              ctx.beginPath();
              ctx.arc(pA.sx, pA.sy, 5.2 * pA.p, 0, Math.PI * 2);
              ctx.fillStyle = '#78f038';
              ctx.fill();

              ctx.beginPath();
              ctx.arc(pB.sx, pB.sy, 5.2 * pB.p, 0, Math.PI * 2);
              ctx.fillStyle = rungColor;
              ctx.fill();
            },
          });
        }

        // Backbone curves
        renderQueue.push({
          z: 0.1,
          draw: () => {
            ctx.beginPath();
            strandA.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
            ctx.strokeStyle = '#78f038';
            ctx.lineWidth = 3.2;
            ctx.stroke();

            ctx.beginPath();
            strandB.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 3.2;
            ctx.stroke();
          },
        });

        // Right: Translucent 3D CHO Mammalian Host Cell + Nucleus + Secreting IgG Antibodies
        const cellCenter = proj({ x: 0.56, y: 0.05, z: 0 });
        renderQueue.push({
          z: cellCenter.z,
          draw: () => {
            const R = 96 * cellCenter.p * cam.zoom;
            const cellGrad = ctx.createRadialGradient(
              cellCenter.sx - R * 0.28,
              cellCenter.sy - R * 0.28,
              8,
              cellCenter.sx,
              cellCenter.sy,
              R,
            );
            cellGrad.addColorStop(0, isDark ? 'rgba(34,211,238,0.28)' : 'rgba(2,132,199,0.22)');
            cellGrad.addColorStop(0.65, isDark ? 'rgba(16,185,129,0.16)' : 'rgba(16,185,129,0.14)');
            cellGrad.addColorStop(1, isDark ? 'rgba(120,240,56,0.34)' : 'rgba(5,150,105,0.32)');
            ctx.beginPath();
            ctx.arc(cellCenter.sx, cellCenter.sy, R, 0, Math.PI * 2);
            ctx.fillStyle = cellGrad;
            ctx.fill();
            ctx.strokeStyle = '#78f038';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Glowing Nucleus
            const nucGrad = ctx.createRadialGradient(
              cellCenter.sx - 8,
              cellCenter.sy - 8,
              4,
              cellCenter.sx,
              cellCenter.sy,
              R * 0.42,
            );
            nucGrad.addColorStop(0, '#67e8f9');
            nucGrad.addColorStop(1, '#0e7490');
            ctx.beginPath();
            ctx.arc(cellCenter.sx, cellCenter.sy, R * 0.4, 0, Math.PI * 2);
            ctx.fillStyle = nucGrad;
            ctx.fill();

            // Transferring plasmid particles from DNA to CHO cell
            for (let k = 0; k < 5; k++) {
              const prog = ((t * 0.42 * flw + k * 0.2) % 1);
              const px = -0.22 + prog * 0.62;
              const py = Math.sin(prog * Math.PI) * 0.26;
              const pt = proj({ x: px, y: py, z: Math.sin(prog * 6) * 0.12 });
              ctx.beginPath();
              ctx.arc(pt.sx, pt.sy, 5.5 * pt.p, 0, Math.PI * 2);
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 2;
              ctx.stroke();
            }

            // Secreted Y-shaped monoclonal antibodies floating out
            for (let a = 0; a < 10; a++) {
              const ang = (a / 10) * Math.PI * 2 + t * 0.4;
              const dist = 0.56 + ((t * 0.25 + a * 0.13) % 0.42);
              const ab = proj({
                x: 0.56 + Math.cos(ang) * dist,
                y: 0.05 + Math.sin(ang) * dist * 0.72,
                z: Math.sin(ang * 2) * 0.28,
              });
              ctx.save();
              ctx.translate(ab.sx, ab.sy);
              ctx.rotate(ang);
              ctx.strokeStyle = a % 2 === 0 ? '#78f038' : '#22d3ee';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(0, 6);
              ctx.lineTo(0, 0);
              ctx.lineTo(-5, -5);
              ctx.moveTo(0, 0);
              ctx.lineTo(5, -5);
              ctx.stroke();
              ctx.restore();
            }
          },
        });

        renderQueue.sort((a, b) => b.z - a.z).forEach((q) => q.draw());

        // Labels
        const l1 = proj({ x: helixCenterX, y: -0.96, z: 0 });
        const l2 = proj({ x: 0.56, y: -0.96, z: 0 });
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isDark ? '#78f038' : '#15803d';
        ctx.fillText('RECOMBINANT DNA PLASMID', l1.sx, l1.sy);
        ctx.fillStyle = isDark ? '#22d3ee' : '#0284c7';
        ctx.fillText('CHO HOST CELL · mAb EXPRESSION', l2.sx, l2.sy);
      }

      // =====================================================================
      // SCENE 2: 3D PRODUCTION BIOREACTOR (1 mL -> 2 L -> 50 L -> 12,000 L)
      // =====================================================================
      if (sc === 'bioreactor') {
        const tankR = 0.46 + stg * 0.075;
        const tankTop = 0.84;
        const tankBot = -0.82;
        const liquidLevel = 0.48 + Math.sin(t * 2.2) * 0.015;

        // Back glass shell & liquid silhouette
        const topLeft = proj({ x: -tankR, y: tankTop, z: 0 });
        const topRight = proj({ x: tankR, y: tankTop, z: 0 });
        const botLeft = proj({ x: -tankR, y: tankBot, z: 0 });
        const botRight = proj({ x: tankR, y: tankBot, z: 0 });
        const liqLeft = proj({ x: -tankR, y: liquidLevel, z: 0 });
        const liqRight = proj({ x: tankR, y: liquidLevel, z: 0 });

        // Liquid fill gradient
        const liqGrad = ctx.createLinearGradient(0, liqLeft.sy, 0, botLeft.sy);
        liqGrad.addColorStop(0, isDark ? 'rgba(16, 185, 129, 0.24)' : 'rgba(16, 185, 129, 0.22)');
        liqGrad.addColorStop(0.5, isDark ? 'rgba(34, 211, 238, 0.2)' : 'rgba(2, 132, 199, 0.18)');
        liqGrad.addColorStop(1, isDark ? 'rgba(120, 240, 56, 0.28)' : 'rgba(5, 150, 105, 0.28)');

        ctx.beginPath();
        ctx.moveTo(liqLeft.sx, liqLeft.sy);
        ctx.lineTo(liqRight.sx, liqRight.sy);
        ctx.lineTo(botRight.sx, botRight.sy);
        ctx.quadraticCurveTo(cx, botRight.sy + 48 * cam.zoom, botLeft.sx, botLeft.sy);
        ctx.closePath();
        ctx.fillStyle = liqGrad;
        ctx.fill();

        // Swirling bubbles, CHO cells & antibodies inside tank
        const activeCount = 35 + stg * 28;
        const spinSpeed = (curRpm / 80) * 1.4;
        const particleItems: Array<{ z: number; draw: () => void }> = [];

        for (let i = 0; i < activeCount; i++) {
          const pt = particles[i];
          const swirlAng = pt.angle + t * spinSpeed * (0.7 + pt.rad * 0.6);
          const yRaw = ((pt.y + t * pt.speed * 0.45 + 2) % 1.25) - 0.78;
          const r = pt.rad * tankR * 0.92;
          const p3 = proj({ x: Math.cos(swirlAng) * r, y: yRaw, z: Math.sin(swirlAng) * r });
          particleItems.push({
            z: p3.z,
            draw: () => {
              ctx.beginPath();
              ctx.arc(p3.sx, p3.sy, pt.size * p3.p, 0, Math.PI * 2);
              if (pt.kind === 0) {
                // O2 Bubble
                ctx.strokeStyle = isDark ? 'rgba(186, 230, 253, 0.75)' : 'rgba(2, 132, 199, 0.65)';
                ctx.lineWidth = 1.1;
                ctx.stroke();
              } else if (pt.kind === 1) {
                // CHO Cell
                ctx.fillStyle = '#78f038';
                ctx.globalAlpha = 0.82;
                ctx.fill();
                ctx.globalAlpha = 1;
              } else {
                // Secreted Antibody
                ctx.fillStyle = '#22d3ee';
                ctx.globalAlpha = 0.8;
                ctx.fill();
                ctx.globalAlpha = 1;
              }
            },
          });
        }

        // Central Stainless Impeller Shaft & Spinning Rushton Blades
        const shaftTop = proj({ x: 0, y: tankTop + 0.24, z: 0 });
        const shaftBot = proj({ x: 0, y: tankBot + 0.12, z: 0 });
        particleItems.push({
          z: 0,
          draw: () => {
            ctx.beginPath();
            ctx.moveTo(shaftTop.sx, shaftTop.sy);
            ctx.lineTo(shaftBot.sx, shaftBot.sy);
            ctx.strokeStyle = isDark ? '#cbd5e1' : '#334155';
            ctx.lineWidth = 5 * cam.zoom;
            ctx.stroke();

            // 2 Impeller tiers (6 blades each rotating in 3D!)
            [-0.42, 0.08].forEach((iy) => {
              for (let b = 0; b < 6; b++) {
                const ba = (b / 6) * Math.PI * 2 + t * spinSpeed * 2.2;
                const inner = proj({ x: Math.cos(ba) * 0.06, y: iy, z: Math.sin(ba) * 0.06 });
                const outer = proj({ x: Math.cos(ba) * (tankR * 0.56), y: iy, z: Math.sin(ba) * (tankR * 0.56) });
                ctx.beginPath();
                ctx.moveTo(inner.sx, inner.sy);
                ctx.lineTo(outer.sx, outer.sy);
                ctx.strokeStyle = '#78f038';
                ctx.lineWidth = 4.2 * outer.p;
                ctx.lineCap = 'round';
                ctx.stroke();
              }
            });
          },
        });

        // Inline pH & DO Probe Rods descending into liquid
        const pHTop = proj({ x: tankR * 0.52, y: tankTop + 0.14, z: -0.15 });
        const pHBot = proj({ x: tankR * 0.52, y: -0.25, z: -0.15 });
        particleItems.push({
          z: -0.15,
          draw: () => {
            ctx.beginPath();
            ctx.moveTo(pHTop.sx, pHTop.sy);
            ctx.lineTo(pHBot.sx, pHBot.sy);
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.6;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(pHBot.sx, pHBot.sy, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = '#facc15';
            ctx.fill();
          },
        });

        particleItems.sort((a, b) => b.z - a.z).forEach((it) => it.draw());

        // Front Tank Structural Rings & Glass Specular Walls
        drawRing3D(tankTop, tankR, isDark ? '#94a3b8' : '#334155', 2.4);
        drawRing3D(liquidLevel, tankR, '#22d3ee', 2);
        drawRing3D(tankBot, tankR, isDark ? '#64748b' : '#475569', 2);
        drawRing3D(tankBot + 0.1, tankR * 0.42, '#22d3ee', 1.5, [3, 4]); // O2 Sparger ring

        ctx.beginPath();
        ctx.moveTo(topLeft.sx, topLeft.sy);
        ctx.lineTo(botLeft.sx, botLeft.sy);
        ctx.moveTo(topRight.sx, topRight.sy);
        ctx.lineTo(botRight.sx, botRight.sy);
        ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.45)' : 'rgba(15,23,42,0.38)';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Scale label
        const scaleNames = ['1 mL STARTING VIAL', '2 L SHAKE FLASK', '50 L WAVE BIOREACTOR', '12,000 L PRODUCTION BIOREACTOR'];
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isDark ? '#78f038' : '#15803d';
        ctx.fillText(`${scaleNames[stg]} · ${curRpm} RPM`, cx, height - 18);
      }

      // =====================================================================
      // SCENE 3: 3D 5-STAGE CHROMATOGRAPHY & VIRAL FILTRATION CASCADE
      // =====================================================================
      if (sc === 'chromatography') {
        const cols = [
          { x: -1.04, name: '1. Pro A', sub: 'Affinity', color: '#78f038', purity: 91 },
          { x: -0.52, name: '2. QSFF', sub: 'Anion Ex.', color: '#22d3ee', purity: 96 },
          { x: 0.0, name: '3. CEX', sub: 'Cation Ex.', color: '#38bdf8', purity: 98.5 },
          { x: 0.52, name: '4. Viral', sub: '20nm Filter', color: '#facc15', purity: 99.3 },
          { x: 1.04, name: '5. HIC', sub: 'Hydrophobic', color: '#10b981', purity: 99.8 },
        ];

        // Connecting tubing between columns
        for (let i = 0; i < cols.length - 1; i++) {
          const from = proj({ x: cols[i].x, y: -0.68, z: 0 });
          const to = proj({ x: cols[i + 1].x, y: 0.68, z: 0 });
          const mid = proj({ x: (cols[i].x + cols[i + 1].x) * 0.5, y: 0.0, z: -0.18 });
          ctx.beginPath();
          ctx.moveTo(from.sx, from.sy);
          ctx.quadraticCurveTo(mid.sx, mid.sy, to.sx, to.sy);
          ctx.strokeStyle = isDark ? 'rgba(34,211,238,0.42)' : 'rgba(2,132,199,0.45)';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          // Moving elution pulse dot along tubing
          const p = (t * 0.45 * flw + i * 0.22) % 1;
          const qx = (1 - p) * (1 - p) * from.sx + 2 * (1 - p) * p * mid.sx + p * p * to.sx;
          const qy = (1 - p) * (1 - p) * from.sy + 2 * (1 - p) * p * mid.sy + p * p * to.sy;
          ctx.beginPath();
          ctx.arc(qx, qy, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = '#78f038';
          ctx.fill();
        }

        // Draw 5 3D Glass Columns
        cols.forEach((col, ci) => {
          const r = 0.16;
          const topY = 0.66;
          const botY = -0.66;
          const tl = proj({ x: col.x - r, y: topY, z: 0 });
          const tr = proj({ x: col.x + r, y: topY, z: 0 });
          const bl = proj({ x: col.x - r, y: botY, z: 0 });
          const br = proj({ x: col.x + r, y: botY, z: 0 });
          const cap = proj({ x: col.x, y: topY + 0.12, z: 0 });
          const base = proj({ x: col.x, y: botY - 0.18, z: 0 });

          // Resin bed fill
          const grad = ctx.createLinearGradient(0, tl.sy, 0, bl.sy);
          grad.addColorStop(0, `${col.color}44`);
          grad.addColorStop(0.55, `${col.color}1e`);
          grad.addColorStop(1, `${col.color}50`);
          ctx.beginPath();
          ctx.moveTo(tl.sx, tl.sy);
          ctx.lineTo(tr.sx, tr.sy);
          ctx.lineTo(br.sx, br.sy);
          ctx.lineTo(bl.sx, bl.sy);
          ctx.closePath();
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = col.color;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Animated flowing elution band inside column
          const bandFrac = (t * 0.35 * flw + ci * 0.18) % 1;
          const bandY = topY - bandFrac * (topY - botY);
          const bL = proj({ x: col.x - r * 0.9, y: bandY, z: 0 });
          const bR = proj({ x: col.x + r * 0.9, y: bandY, z: 0 });
          ctx.beginPath();
          ctx.moveTo(bL.sx, bL.sy);
          ctx.lineTo(bR.sx, bR.sy);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 5 * bL.p;
          ctx.globalAlpha = 0.72;
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Target IgG particles (green) vs disappearing impurities (red, decrease left to right!)
          const numImp = Math.max(0, 6 - ci * 2);
          for (let k = 0; k < 7; k++) {
            const py = topY - ((t * 0.35 * flw + k * 0.14 + ci * 0.1) % 1) * (topY - botY);
            const px = col.x + Math.sin(k * 2.4 + t * 2) * (r * 0.55);
            const pt = proj({ x: px, y: py, z: Math.cos(k * 2) * 0.08 });
            ctx.beginPath();
            ctx.arc(pt.sx, pt.sy, 3.2 * pt.p, 0, Math.PI * 2);
            ctx.fillStyle = k < numImp ? '#fb7185' : '#78f038';
            ctx.fill();
          }

          // Labels
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
          ctx.fillText(col.name, cap.sx, cap.sy);
          ctx.font = '600 10px "Inter", sans-serif';
          ctx.fillStyle = col.color;
          ctx.fillText(`${col.sub} · ${col.purity}%`, base.sx, base.sy);
        });
      }

      // =====================================================================
      // SCENE 4: 3D TANGENTIAL FLOW FILTRATION (TFF) + FORMULATION
      // =====================================================================
      if (sc === 'tff-formulation') {
        const wBox = 1.05;
        const hBox = 0.52;
        const dBox = 0.42;

        // Draw 3D Membrane Cassette Wireframe & Semi-Permeable Planes
        const corners = [
          { x: -wBox, y: hBox, z: -dBox },
          { x: wBox, y: hBox, z: -dBox },
          { x: wBox, y: hBox, z: dBox },
          { x: -wBox, y: hBox, z: dBox },
          { x: -wBox, y: -hBox, z: -dBox },
          { x: wBox, y: -hBox, z: -dBox },
          { x: wBox, y: -hBox, z: dBox },
          { x: -wBox, y: -hBox, z: dBox },
        ].map(proj);

        const drawQuad = (idxs: number[], fill: string, stroke: string) => {
          ctx.beginPath();
          ctx.moveTo(corners[idxs[0]].sx, corners[idxs[0]].sy);
          idxs.slice(1).forEach((id) => ctx.lineTo(corners[id].sx, corners[id].sy));
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        };

        drawQuad([0, 1, 2, 3], isDark ? 'rgba(34,211,238,0.1)' : 'rgba(2,132,199,0.1)', '#22d3ee');
        drawQuad([4, 5, 6, 7], isDark ? 'rgba(120,240,56,0.08)' : 'rgba(5,150,105,0.08)', '#78f038');

        // Center Semi-Permeable Porous Membrane Sheet (y = 0)
        const memPts = [
          proj({ x: -wBox, y: 0, z: -dBox }),
          proj({ x: wBox, y: 0, z: -dBox }),
          proj({ x: wBox, y: 0, z: dBox }),
          proj({ x: -wBox, y: 0, z: dBox }),
        ];
        ctx.beginPath();
        ctx.moveTo(memPts[0].sx, memPts[0].sy);
        memPts.slice(1).forEach((p) => ctx.lineTo(p.sx, p.sy));
        ctx.closePath();
        ctx.fillStyle = isDark ? 'rgba(120,240,56,0.22)' : 'rgba(16,185,129,0.22)';
        ctx.fill();
        ctx.strokeStyle = '#78f038';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Vertical edges
        [
          [0, 4],
          [1, 5],
          [2, 6],
          [3, 7],
        ].forEach(([a, b]) => {
          ctx.beginPath();
          ctx.moveTo(corners[a].sx, corners[a].sy);
          ctx.lineTo(corners[b].sx, corners[b].sy);
          ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.35)' : 'rgba(15,23,42,0.28)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });

        // Large green mAb antibodies sweeping tangentially above membrane (Retentate -> 50 mg/mL)
        for (let i = 0; i < 34; i++) {
          const prog = (t * 0.42 * flw + i / 34) % 1;
          const x = -wBox + prog * wBox * 2;
          const y = 0.14 + Math.sin(prog * 9 + i) * 0.12 + 0.12;
          const z = ((i * 37) % 100 / 100 - 0.5) * dBox * 1.5;
          const pt = proj({ x, y, z });
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, 5.2 * pt.p, 0, Math.PI * 2);
          ctx.fillStyle = '#78f038';
          ctx.fill();
        }

        // Small cyan buffer/salt molecules permeating DOWN through membrane pores (Permeate)
        for (let j = 0; j < 28; j++) {
          const prog = (t * 0.5 * flw + j / 28) % 1;
          const x = ((j * 53) % 100 / 100 - 0.5) * wBox * 1.7;
          const y = 0.25 - prog * 0.72;
          const z = ((j * 29) % 100 / 100 - 0.5) * dBox * 1.4;
          const pt = proj({ x, y, z });
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, 2.7 * pt.p, 0, Math.PI * 2);
          ctx.fillStyle = '#22d3ee';
          ctx.fill();
        }

        const topLbl = proj({ x: 0, y: hBox + 0.26, z: 0 });
        const botLbl = proj({ x: 0, y: -hBox - 0.26, z: 0 });
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isDark ? '#78f038' : '#15803d';
        ctx.fillText('RETENTATE: CONCENTRATED mAb (50 mg/mL · CITRATE-FREE)', topLbl.sx, topLbl.sy);
        ctx.fillStyle = isDark ? '#22d3ee' : '#0284c7';
        ctx.fillText('PERMEATE: BUFFER EXCHANGE FILTRATE', botLbl.sx, botLbl.sy);
      }

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const onDown = (e: React.PointerEvent) => {
    camRef.current.dragging = true;
    camRef.current.lastX = e.clientX;
    camRef.current.lastY = e.clientY;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!camRef.current.dragging) return;
    const dx = e.clientX - camRef.current.lastX;
    const dy = e.clientY - camRef.current.lastY;
    camRef.current.lastX = e.clientX;
    camRef.current.lastY = e.clientY;
    camRef.current.targetYaw += dx * 0.009;
    camRef.current.targetPitch = Math.max(-0.55, Math.min(0.85, camRef.current.targetPitch + dy * 0.006));
  };

  const onUp = () => {
    camRef.current.dragging = false;
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    camRef.current.targetZoom = Math.max(0.68, Math.min(1.65, camRef.current.targetZoom - e.deltaY * 0.001));
  };

  return (
    <div
      ref={containerRef}
      className="relative h-[470px] w-full overflow-hidden rounded-2xl border border-[var(--border)] select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        onWheel={onWheel}
        className="block h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Top Left Hint Pill */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-glass)] px-3 py-1.5 text-xs backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-[var(--bio-lime)]" />
        <span className="font-mono-num font-bold">LIVE 3D ENGINE</span>
        <span className="text-[var(--text-muted)]">· Drag to rotate 360°</span>
      </div>

      {/* Top Right Camera Controls */}
      <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
        <button
          onClick={onToggleOrbit}
          className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold backdrop-blur-md ${
            autoOrbit
              ? 'border-[var(--bio-lime)] bg-[var(--bio-lime)]/15 text-[var(--bio-lime)]'
              : 'border-[var(--border-subtle)] bg-[var(--surface-glass)] text-[var(--text-secondary)]'
          }`}
        >
          <Compass className="h-3.5 w-3.5" /> {autoOrbit ? 'Auto-Orbit' : 'Manual'}
        </button>
        <button
          onClick={() => (camRef.current.targetZoom = Math.min(1.65, camRef.current.targetZoom + 0.16))}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-glass)] backdrop-blur-md hover:border-[var(--bio-lime)]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => (camRef.current.targetZoom = Math.max(0.68, camRef.current.targetZoom - 0.16))}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-glass)] backdrop-blur-md hover:border-[var(--bio-lime)]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => {
            camRef.current.targetYaw = 0.45;
            camRef.current.targetPitch = 0.28;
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
