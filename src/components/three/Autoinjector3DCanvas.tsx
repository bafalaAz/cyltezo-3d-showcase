import React, { useEffect, useRef } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import type { ThemeMode } from '../../types/process';
import { drawFloorShadow, drawGlossSphere, drawStudioBackdrop, drawStudioHCylinder } from './studioRender';

interface Autoinjector3DCanvasProps {
  mode: 'assembly' | 'cutaway';
  assemblyStage: number; // 0: PFS, 1: LSA+PFS, 2: Core TSA+LSA, 3: Snap Shells, 4: Labeled
  exploded: boolean;
  fireProgress: number; // 0 = before activation, 1 = after full activation & shield lock
  theme: ThemeMode;
}

export const Autoinjector3DCanvas: React.FC<Autoinjector3DCanvasProps> = ({
  mode,
  assemblyStage,
  exploded,
  fireProgress,
  theme,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({ mode, assemblyStage, exploded, fireProgress, theme });
  useEffect(() => {
    propsRef.current = { mode, assemblyStage, exploded, fireProgress, theme };
  }, [mode, assemblyStage, exploded, fireProgress, theme]);

  // Smooth spring animation targets for assembly offsets
  const animRef = useRef({
    lsaReveal: 1,
    tsaReveal: 1,
    shellsReveal: 1,
    labelReveal: 1,
    explodeAmt: 0,
    yaw: -0.35,
    targetYaw: -0.35,
    pitch: 0.14,
    targetPitch: 0.14,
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
    let height = 470;
    let raf = 0;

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
      const { mode: md, assemblyStage: stg, exploded: exp, fireProgress: fp, theme: th } = propsRef.current;
      const a = animRef.current;
      const isDark = th === 'dark';

      // Smooth spring interpolation for assembly stages
      const targetLsa = md === 'cutaway' || stg >= 1 ? 1 : 0;
      const targetTsa = md === 'cutaway' || stg >= 2 ? 1 : 0;
      const targetShells = md === 'cutaway' || stg >= 3 ? 1 : 0;
      const targetLabel = md === 'cutaway' || stg >= 4 ? 1 : 0;
      const targetExplode = md === 'assembly' && exp ? 1 : 0;

      a.lsaReveal += (targetLsa - a.lsaReveal) * 0.11;
      a.tsaReveal += (targetTsa - a.tsaReveal) * 0.11;
      a.shellsReveal += (targetShells - a.shellsReveal) * 0.11;
      a.labelReveal += (targetLabel - a.labelReveal) * 0.11;
      a.explodeAmt += (targetExplode - a.explodeAmt) * 0.11;

      if (!a.dragging) {
        // Gentle floating showcase tilt
        a.yaw += (a.targetYaw + Math.sin(t * 0.6) * 0.08 - a.yaw) * 0.08;
      } else {
        a.yaw += (a.targetYaw - a.yaw) * 0.16;
      }
      a.pitch += (a.targetPitch - a.pitch) * 0.12;
      a.zoom += (a.targetZoom - a.zoom) * 0.12;

      // Studio Cyclorama Backdrop + Floor Reflection
      drawStudioBackdrop(ctx, width, height, isDark, t);

      // 3D Projection (Pen lies horizontally left-to-right for dramatic cinema cutaway!)
      // Local pen coordinates: x = along pen axis (-1.45 needle tip ... +1.45 green activation button), y = vertical, z = depth
      const cosY = Math.cos(a.yaw);
      const sinY = Math.sin(a.yaw);
      const cosP = Math.cos(a.pitch);
      const sinP = Math.sin(a.pitch);
      const cx = width * 0.5;
      const cy = height * 0.49;
      const scale = Math.min(width * 0.25, height * 0.44) * a.zoom;

      const proj = (x: number, y: number, z: number) => {
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        const y2 = y * cosP - z1 * sinP;
        const z2 = y * sinP + z1 * cosP;
        const p = 4.2 / (4.2 + z2);
        return { sx: cx + x1 * scale * p, sy: cy - y2 * scale * p, p, z: z2 };
      };

      // Soft studio contact shadow underneath the 3D Cyltezo® Pen
      drawFloorShadow(ctx, proj, 0, -0.58, 0, 220 * a.zoom, 30 * a.zoom, isDark);

      // Helper: Draw a 3D shaded horizontal cylinder along X axis
      const drawCyl = (
        x0: number,
        x1: number,
        r: number,
        topColor: string,
        midColor: string,
        botColor: string,
        stroke?: string,
        yOff = 0,
        zOff = 0,
        alpha = 1,
      ) => {
        const p0Top = proj(x0, yOff + r, zOff);
        const p0Bot = proj(x0, yOff - r, zOff);
        const p1Top = proj(x1, yOff + r, zOff);
        const p1Bot = proj(x1, yOff - r, zOff);
        const p0Mid = proj(x0, yOff, zOff);
        const p1Mid = proj(x1, yOff, zOff);

        const grad = ctx.createLinearGradient(p0Top.sx, p0Top.sy, p0Bot.sx, p0Bot.sy);
        grad.addColorStop(0, topColor);
        grad.addColorStop(0.45, midColor);
        grad.addColorStop(1, botColor);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(p0Top.sx, p0Top.sy);
        ctx.lineTo(p1Top.sx, p1Top.sy);
        ctx.lineTo(p1Bot.sx, p1Bot.sy);
        ctx.lineTo(p0Bot.sx, p0Bot.sy);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }

        // End caps as subtle perspective ellipses
        const drawCap = (px: number, py: number, rr: number, fill: string) => {
          ctx.beginPath();
          ctx.ellipse(px, py, Math.max(2, rr * 0.28), Math.max(2, rr), 0, 0, Math.PI * 2);
          ctx.fillStyle = fill;
          ctx.fill();
          if (stroke) ctx.stroke();
        };
        const r0Screen = Math.abs(p0Top.sy - p0Mid.sy);
        const r1Screen = Math.abs(p1Top.sy - p1Mid.sy);
        drawCap(p0Mid.sx, p0Mid.sy, r0Screen, botColor);
        drawCap(p1Mid.sx, p1Mid.sy, r1Screen, topColor);
        ctx.restore();
      };

      // Physics timeline values from fireProgress (0..1)
      const btnPress = Math.min(1, fp / 0.16);
      const needleDeploy = fp < 0.12 ? 0 : Math.min(1, (fp - 0.12) / 0.22);
      const doseDeliver = fp < 0.25 ? 0 : Math.min(1, (fp - 0.25) / 0.58);
      const guardLock = fp < 0.82 ? 0 : Math.min(1, (fp - 0.82) / 0.18);

      const ex = a.explodeAmt;
      const isCutaway = md === 'cutaway';

      // ---------------------------------------------------------------------
      // 1. LOWER SUB ASSEMBLY (LSA) & PASSIVE NEEDLE SAFETY GUARD (Left side)
      // ---------------------------------------------------------------------
      if (a.lsaReveal > 0.03) {
        const lsaShiftX = -(1 - a.lsaReveal) * 1.15 - ex * 0.55;
        const guardExtend = guardLock * 0.34;
        // Passive safety shield tube
        drawCyl(
          -1.42 - guardExtend + lsaShiftX,
          -0.96 + lsaShiftX,
          0.16,
          '#e2e8f0',
          '#cbd5e1',
          '#64748b',
          'rgba(15,23,42,0.35)',
          0,
          0,
          a.lsaReveal * (isCutaway ? 0.62 : 0.96),
        );
        // LSA main syringe carrier housing
        drawCyl(
          -1.02 + lsaShiftX,
          0.18 + lsaShiftX,
          0.21,
          isCutaway ? 'rgba(226,232,240,0.28)' : '#e2e8f0',
          isCutaway ? 'rgba(148,163,184,0.16)' : '#cbd5e1',
          isCutaway ? 'rgba(71,85,105,0.25)' : '#64748b',
          isCutaway ? 'rgba(34,211,238,0.55)' : 'rgba(15,23,42,0.25)',
          0,
          0,
          a.lsaReveal,
        );
      }

      // ---------------------------------------------------------------------
      // 2. PREFILLED SYRINGE (PFS): Glass Barrel + 0.8 mL Dose + Plunger + Needle
      // ---------------------------------------------------------------------
      const pfsShiftX = -needleDeploy * 0.22;
      // Stainless 29G needle tip
      const needleStart = proj(-1.02 + pfsShiftX, 0, 0);
      const needleTip = proj(-1.46 + pfsShiftX, 0, 0);
      ctx.beginPath();
      ctx.moveTo(needleStart.sx, needleStart.sy);
      ctx.lineTo(needleTip.sx, needleTip.sy);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Ejecting glossy dose stream droplets when delivering!
      if (doseDeliver > 0.02 && doseDeliver < 0.98) {
        for (let d = 0; d < 6; d++) {
          const dp = (t * 3.5 + d / 6) % 1;
          const dropPt = proj(-1.48 + pfsShiftX - dp * 0.45, -dp * dp * 0.08, 0);
          drawGlossSphere(ctx, dropPt.sx, dropPt.sy, 4.2 * (1 - dp * 0.35), '#22d3ee', '#ffffff', '#082f49');
        }
      }

      // Syringe glass barrel with studio reflection
      drawStudioHCylinder(ctx, proj, { x0: -0.96 + pfsShiftX, x1: 0.12 + pfsShiftX, r: 0.132, material: 'glass', alpha: 0.96 });

      // Clear-cyan biologic liquid inside barrel (shrinks as plunger moves left!)
      const stopperX = 0.02 - doseDeliver * 0.84 + pfsShiftX;
      if (stopperX > -0.92 + pfsShiftX) {
        drawStudioHCylinder(ctx, proj, { x0: -0.93 + pfsShiftX, x1: stopperX, r: 0.105, material: 'liquid', alpha: 0.9 });
      }

      // Ribbed Grey Elastomer Plunger Stopper (3 sealing rings!)
      drawStudioHCylinder(ctx, proj, { x0: stopperX, x1: stopperX + 0.032, r: 0.118, material: 'elastomer' });
      drawStudioHCylinder(ctx, proj, { x0: stopperX + 0.04, x1: stopperX + 0.072, r: 0.118, material: 'elastomer' });
      drawStudioHCylinder(ctx, proj, { x0: stopperX + 0.08, x1: stopperX + 0.112, r: 0.118, material: 'elastomer' });

      // Rigid Needle Shield (shown only in Assembly Step 0 before LSA)
      if (md === 'assembly' && a.lsaReveal < 0.5) {
        drawCyl(
          -1.48,
          -0.98,
          0.09,
          '#94a3b8',
          '#64748b',
          '#334155',
          '#cbd5e1',
          0,
          0,
          1 - a.lsaReveal * 2,
        );
      }

      // ---------------------------------------------------------------------
      // 3. TOP SUB ASSEMBLY (TSA): Drive Rod + 3D Coiled Spring + Green Activation Button
      // ---------------------------------------------------------------------
      if (a.tsaReveal > 0.03) {
        const tsaShiftX = (1 - a.tsaReveal) * 1.15 + ex * 0.62;

        // Outer TSA dark core housing
        drawCyl(
          0.14 + tsaShiftX,
          1.26 + tsaShiftX,
          0.22,
          isCutaway ? 'rgba(51,65,85,0.34)' : '#334155',
          isCutaway ? 'rgba(30,41,59,0.22)' : '#1e293b',
          isCutaway ? 'rgba(15,23,42,0.4)' : '#0f172a',
          isCutaway ? 'rgba(120,240,56,0.6)' : 'rgba(255,255,255,0.12)',
          0,
          0,
          a.tsaReveal,
        );

        // Plunger Drive Rod + Green Dose-Complete Indicator Sleeve (slides into viewing window!)
        drawCyl(
          stopperX + 0.09,
          1.12 + tsaShiftX - doseDeliver * 0.15,
          0.065,
          '#a3e635',
          '#65a30d',
          '#365314',
          '#d9f99d',
          0,
          0,
          a.tsaReveal,
        );

        // TRUE 3D HELICAL COILED STAINLESS POWER SPRING (Compresses before activation -> Uncoils during fire!)
        const springRight = 1.2 + tsaShiftX;
        const springLeft = 0.48 - doseDeliver * 0.44 + tsaShiftX;
        const turns = 11;
        const springPts = turns * 10;
        ctx.save();
        ctx.globalAlpha = a.tsaReveal;
        ctx.beginPath();
        for (let i = 0; i <= springPts; i++) {
          const frac = i / springPts;
          const sx = springLeft + frac * (springRight - springLeft);
          const ang = frac * turns * Math.PI * 2;
          const sr = 0.135;
          const pt = proj(sx, Math.cos(ang) * sr, Math.sin(ang) * sr);
          if (i === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.strokeStyle = isDark ? '#e2e8f0' : '#475569';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();

        // Signature Cyltezo® Green Push Activation Button (glossy polymer with tactile depth)
        const btnX0 = 1.24 - btnPress * 0.14 + tsaShiftX;
        const btnX1 = 1.49 - btnPress * 0.14 + tsaShiftX;
        drawStudioHCylinder(ctx, proj, { x0: btnX0, x1: btnX1, r: 0.198, material: 'green-polymer', alpha: a.tsaReveal });
      }

      // ---------------------------------------------------------------------
      // 4. ERGONOMIC SNAP GRIP SHELLS (Glossy White & Cyltezo® Green Medical Polymer)
      // ---------------------------------------------------------------------
      if (a.shellsReveal > 0.03) {
        const shellSepY = (1 - a.shellsReveal) * 0.85 + ex * 0.42;
        const shellAlpha = isCutaway ? 0.28 : a.shellsReveal;

        drawStudioHCylinder(ctx, proj, { x0: -0.98, x1: 1.22, r: 0.112, yOff: 0.19 + shellSepY, material: 'white-polymer', alpha: shellAlpha });
        drawStudioHCylinder(ctx, proj, { x0: 0.18, x1: 1.12, r: 0.078, yOff: 0.25 + shellSepY, material: 'green-polymer', alpha: isCutaway ? 0.36 : a.shellsReveal });
        drawStudioHCylinder(ctx, proj, { x0: -0.98, x1: 1.22, r: 0.112, yOff: -0.19 - shellSepY, material: 'white-polymer', alpha: shellAlpha });
        drawStudioHCylinder(ctx, proj, { x0: 0.18, x1: 1.12, r: 0.078, yOff: -0.25 - shellSepY, material: 'green-polymer', alpha: isCutaway ? 0.36 : a.shellsReveal });
      }

      // ---------------------------------------------------------------------
      // 5. DEVICE LABELING & VIEWING WINDOW OVERLAY
      // ---------------------------------------------------------------------
      if (a.labelReveal > 0.05 && !isCutaway) {
        const lblCenter = proj(0.55, 0, 0.27);
        const winCenter = proj(-0.42, 0, 0.25);

        // Viewing Window Frame showing clear liquid -> turns green as dose delivers!
        ctx.save();
        ctx.globalAlpha = a.labelReveal;
        ctx.fillStyle = isDark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.92)';
        ctx.strokeStyle = '#78f038';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(winCenter.sx - 44 * a.zoom, winCenter.sy - 12 * a.zoom, 88 * a.zoom, 24 * a.zoom, 12);
        ctx.fill();
        ctx.stroke();

        // Dose complete green indicator inside viewing window
        const barW = 80 * a.zoom * doseDeliver;
        ctx.fillStyle = '#65a30d';
        ctx.beginPath();
        ctx.roundRect(winCenter.sx + 40 * a.zoom - barW, winCenter.sy - 8 * a.zoom, barW, 16 * a.zoom, 8);
        ctx.fill();

        // Serialized Brand Label Badge
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.beginPath();
        ctx.roundRect(lblCenter.sx - 68 * a.zoom, lblCenter.sy - 20 * a.zoom, 136 * a.zoom, 40 * a.zoom, 8);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = `800 ${Math.round(11 * a.zoom)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('CYLTEZO® Pen', lblCenter.sx, lblCenter.sy - 3 * a.zoom);
        ctx.fillStyle = '#15803d';
        ctx.font = `700 ${Math.round(9 * a.zoom)}px "JetBrains Mono", monospace`;
        ctx.fillText('40 mg/0.8 mL · UDI', lblCenter.sx, lblCenter.sy + 11 * a.zoom);
        ctx.restore();
      }

      // ---------------------------------------------------------------------
      // 6. TECHNICAL CALLOUT ANNOTATIONS IN CUTAWAY MODE
      // ---------------------------------------------------------------------
      if (isCutaway) {
        const callouts = [
          {
            pt: proj(-1.26, 0.2, 0),
            tx: -1.35,
            ty: 0.78,
            label: guardLock > 0.5 ? 'SAFETY SHIELD LOCKED' : 'NEEDLE + SAFETY GUARD',
            color: guardLock > 0.5 ? '#78f038' : '#22d3ee',
          },
          {
            pt: proj(-0.45, -0.16, 0),
            tx: -0.45,
            ty: -0.82,
            label: doseDeliver > 0.9 ? '0.80 mL DOSE DELIVERED' : '0.8 mL GLASS PFS BARREL',
            color: '#22d3ee',
          },
          {
            pt: proj(0.75, 0.22, 0),
            tx: 0.62,
            ty: 0.78,
            label: doseDeliver > 0.5 ? 'POWER SPRING UNCOILED' : 'COMPRESSED DRIVE SPRING',
            color: '#facc15',
          },
          {
            pt: proj(1.36, -0.18, 0),
            tx: 1.28,
            ty: -0.82,
            label: btnPress > 0.5 ? 'BUTTON ACTIVATED' : 'ACTIVATION BUTTON',
            color: '#78f038',
          },
        ];

        callouts.forEach((c) => {
          const end = proj(c.tx, c.ty, 0);
          ctx.beginPath();
          ctx.moveTo(c.pt.sx, c.pt.sy);
          ctx.lineTo(end.sx, end.sy);
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.beginPath();
          ctx.arc(c.pt.sx, c.pt.sy, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = c.color;
          ctx.fill();

          ctx.font = '700 10px "JetBrains Mono", monospace';
          const tw = ctx.measureText(c.label).width;
          ctx.fillStyle = isDark ? 'rgba(6,11,15,0.92)' : 'rgba(15,23,42,0.9)';
          ctx.beginPath();
          ctx.roundRect(end.sx - tw / 2 - 8, end.sy - 11, tw + 16, 22, 6);
          ctx.fill();
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.label, end.sx, end.sy);
        });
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
          animRef.current.dragging = true;
          animRef.current.lastX = e.clientX;
          animRef.current.lastY = e.clientY;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!animRef.current.dragging) return;
          const dx = e.clientX - animRef.current.lastX;
          const dy = e.clientY - animRef.current.lastY;
          animRef.current.lastX = e.clientX;
          animRef.current.lastY = e.clientY;
          animRef.current.targetYaw += dx * 0.008;
          animRef.current.targetPitch = Math.max(-0.55, Math.min(0.65, animRef.current.targetPitch + dy * 0.005));
        }}
        onPointerUp={() => (animRef.current.dragging = false)}
        onPointerLeave={() => (animRef.current.dragging = false)}
        onWheel={(e) => {
          e.preventDefault();
          animRef.current.targetZoom = Math.max(0.7, Math.min(1.55, animRef.current.targetZoom - e.deltaY * 0.001));
        }}
        className="block h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Top Left Badge */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-glass)] px-3 py-1.5 text-xs backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-[var(--bio-lime)]" />
        <span className="font-mono-num font-bold">
          {mode === 'cutaway' ? '3D X-RAY CUTAWAY' : '3D DEVICE ASSEMBLY'}
        </span>
        <span className="text-[var(--text-muted)]">· Drag to inspect</span>
      </div>

      {/* Camera Zoom & Reset */}
      <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
        <button
          onClick={() => (animRef.current.targetZoom = Math.min(1.55, animRef.current.targetZoom + 0.14))}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-glass)] backdrop-blur-md hover:border-[var(--bio-lime)]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => (animRef.current.targetZoom = Math.max(0.7, animRef.current.targetZoom - 0.14))}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-glass)] backdrop-blur-md hover:border-[var(--bio-lime)]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => {
            animRef.current.targetYaw = -0.35;
            animRef.current.targetPitch = 0.14;
            animRef.current.targetZoom = 1.0;
          }}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-glass)] backdrop-blur-md hover:border-[var(--bio-lime)]"
          title="Reset view"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
