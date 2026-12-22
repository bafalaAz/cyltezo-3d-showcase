import React, { useEffect, useRef } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import type { ThemeMode } from '../../types/process';
import {
  drawFloorShadow,
  drawGlossSphere,
  drawStudioBackdrop,
  drawStudioHCylinder,
  drawStudioTag,
  drawStudioVCylinder,
} from './studioRender';

interface DrugSubstanceStep3DProps {
  stepId: string;
  theme: ThemeMode;
  playing: boolean;
  speed: number;
  onPhaseChange?: (phaseIndex: 0 | 1 | 2) => void;
}

export const DrugSubstanceStep3D: React.FC<DrugSubstanceStep3DProps> = ({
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
    yaw: 0.42,
    targetYaw: 0.42,
    pitch: 0.25,
    targetPitch: 0.25,
    zoom: 1.0,
    targetZoom: 1.0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const clockRef = useRef(0);
  const lastReportedPhaseRef = useRef<number>(-1);

  useEffect(() => {
    camRef.current.targetYaw = 0.42;
    camRef.current.targetPitch = 0.25;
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

    const pool = Array.from({ length: 110 }).map((_, i) => ({
      a: ((i * 137.5) % 360) * (Math.PI / 180),
      r: 0.12 + ((i * 31) % 78) / 100,
      y: ((i * 23) % 100) / 50 - 1,
      spd: 0.28 + ((i * 17) % 52) / 100,
      sz: 2.8 + (i % 4) * 1.1,
      kind: i % 3,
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

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) * 0.001);
      lastTs = now;

      const { stepId: sid, theme: th, playing: play, speed: spd, onPhaseChange: reportPhase } = propsRef.current;
      if (play) clockRef.current += dt * spd;
      const t = clockRef.current;

      const cycle = (t % 9) / 9;
      const phaseIdx: 0 | 1 | 2 = cycle < 0.333 ? 0 : cycle < 0.666 ? 1 : 2;
      if (phaseIdx !== lastReportedPhaseRef.current) {
        lastReportedPhaseRef.current = phaseIdx;
        reportPhase?.(phaseIdx);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const isDark = th === 'dark';
      const cam = camRef.current;
      if (!cam.dragging && play) cam.targetYaw += 0.0028 * spd;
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
        const p = 3.5 / (3.5 + z2);
        return { sx: cx + x1 * f * p, sy: cy - y2 * f * p, z: z2, p };
      };

      drawStudioBackdrop(ctx, width, height, isDark, t);
      drawFloorShadow(ctx, proj, 0, -0.84, 0, 145 * cam.zoom, 36 * cam.zoom, isDark);

      const drawRing = (y: number, r: number, stroke: string, lw = 1.6, xOff = 0, zOff = 0, dash?: number[]) => {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 44; i++) {
          const a = (i / 44) * Math.PI * 2;
          const pt = proj(xOff + Math.cos(a) * r, y, zOff + Math.sin(a) * r);
          if (i === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.closePath();
        if (dash) ctx.setLineDash(dash);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
        ctx.restore();
      };

      // ---------------------------------------------------------------------
      // DS-01: STUDIO 3D RECOMBINANT DNA DOUBLE HELIX + PLASMID RING
      // ---------------------------------------------------------------------
      if (sid === 'ds-01') {
        const q: Array<{ z: number; draw: () => void }> = [];
        const steps = 26;
        const sA: ReturnType<typeof proj>[] = [];
        const sB: ReturnType<typeof proj>[] = [];

        for (let i = 0; i < steps; i++) {
          const frac = i / (steps - 1);
          const y = (frac - 0.5) * 1.65;
          const ang = frac * Math.PI * 4.2 + t * 1.45;
          const pA = proj(-0.58 + Math.cos(ang) * 0.26, y, Math.sin(ang) * 0.26);
          const pB = proj(-0.58 + Math.cos(ang + Math.PI) * 0.26, y, Math.sin(ang + Math.PI) * 0.26);
          sA.push(pA);
          sB.push(pB);
          const isGene = i >= 9 && i <= 15;
          q.push({
            z: (pA.z + pB.z) * 0.5,
            draw: () => {
              const rg = ctx.createLinearGradient(pA.sx, pA.sy, pB.sx, pB.sy);
              rg.addColorStop(0, isGene ? '#fef08a' : '#a3ff47');
              rg.addColorStop(0.5, isGene ? '#facc15' : '#94a3b8');
              rg.addColorStop(1, isGene ? '#fde047' : '#38bdf8');
              ctx.beginPath();
              ctx.moveTo(pA.sx, pA.sy);
              ctx.lineTo(pB.sx, pB.sy);
              ctx.strokeStyle = rg;
              ctx.lineWidth = (isGene ? 3.8 : 2.5) * pA.p;
              ctx.stroke();
              drawGlossSphere(ctx, pA.sx, pA.sy, 6.2 * pA.p, isGene ? '#facc15' : '#65a30d', '#ffffff', '#142608');
              drawGlossSphere(ctx, pB.sx, pB.sy, 6.2 * pB.p, isGene ? '#eab308' : '#0ea5e9', '#ffffff', '#082032');
            },
          });
        }

        // Tubular specular plasmid vector ring on right
        const plasX = 0.54;
        const plasR = 0.44;
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * Math.PI * 2 + t * 0.75;
          const pt = proj(plasX + Math.cos(a) * plasR, Math.sin(a) * plasR, Math.sin(a * 2) * 0.14);
          const isInsert = i < 11;
          q.push({
            z: pt.z,
            draw: () =>
              drawGlossSphere(
                ctx,
                pt.sx,
                pt.sy,
                (isInsert ? 7.4 : 5.6) * pt.p,
                isInsert ? '#facc15' : '#0ea5e9',
                '#ffffff',
                isInsert ? '#422006' : '#082f49',
              ),
          });
        }

        // Flowing transfer spheres
        for (let k = 0; k < 4; k++) {
          const p = (t * 0.42 + k * 0.25) % 1;
          const pt = proj(-0.32 + p * 0.68, Math.sin(p * Math.PI) * 0.28, Math.cos(p * 5) * 0.14);
          q.push({
            z: pt.z,
            draw: () => drawGlossSphere(ctx, pt.sx, pt.sy, 6.5 * pt.p, '#facc15', '#ffffff', '#713f12'),
          });
        }

        q.sort((a, b) => b.z - a.z).forEach((item) => item.draw());
        drawStudioTag(ctx, proj, -0.58, -0.92, 0, 'RECOMBINANT DNA HELIX', '#78f038', isDark);
        drawStudioTag(ctx, proj, 0.54, -0.92, 0, 'EXPRESSION PLASMID RING', '#facc15', isDark);
      }

      // ---------------------------------------------------------------------
      // DS-02: FRESNEL-SHADED 3D CHO HOST CELL + GLOSSY NUCLEUS + ANTIBODIES
      // ---------------------------------------------------------------------
      if (sid === 'ds-02') {
        const c = proj(0, 0.04, 0);
        const R = 114 * c.p * cam.zoom;

        // Soft subsurface ambient glow
        const halo = ctx.createRadialGradient(c.sx, c.sy, R * 0.5, c.sx, c.sy, R * 1.45);
        halo.addColorStop(0, 'rgba(34,211,238,0.18)');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(c.sx, c.sy, R * 1.45, 0, Math.PI * 2);
        ctx.fill();

        // Translucent 3D Fresnel membrane sphere
        const mem = ctx.createRadialGradient(c.sx - R * 0.34, c.sy - R * 0.34, R * 0.08, c.sx, c.sy, R);
        mem.addColorStop(0, 'rgba(255,255,255,0.45)');
        mem.addColorStop(0.28, 'rgba(56,189,248,0.16)');
        mem.addColorStop(0.76, 'rgba(16,185,129,0.2)');
        mem.addColorStop(0.95, 'rgba(120,240,56,0.52)');
        mem.addColorStop(1, 'rgba(16,185,129,0.75)');
        ctx.beginPath();
        ctx.arc(c.sx, c.sy, R, 0, Math.PI * 2);
        ctx.fillStyle = mem;
        ctx.fill();

        // Internal organelles (mitochondria / ER spheres)
        for (let o = 0; o < 7; o++) {
          const oa = o * 0.9 + t * 0.25;
          const ox = c.sx + Math.cos(oa) * R * 0.56;
          const oy = c.sy + Math.sin(oa) * R * 0.42;
          drawGlossSphere(ctx, ox, oy, 7.5 * cam.zoom, '#10b981', '#a7f3d0', '#064e3b', 0.65);
        }

        // Glossy 3D Nucleus Sphere
        drawGlossSphere(ctx, c.sx, c.sy, R * 0.38, '#0284c7', '#e0f2fe', '#082f49', 0.96);

        // Specular crescent reflection on outer membrane glass
        ctx.beginPath();
        ctx.ellipse(c.sx - R * 0.36, c.sy - R * 0.38, R * 0.26, R * 0.12, -0.65, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fill();

        // 16 Glossy 3D Y-Shaped Monoclonal Antibodies Budding Outward
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2 + t * 0.3;
          const dist = 0.44 + ((t * 0.32 + i * 0.15) % 0.68);
          const ab = proj(Math.cos(ang) * dist, 0.04 + Math.sin(ang) * dist * 0.72, Math.sin(ang * 2) * 0.28);
          ctx.save();
          ctx.translate(ab.sx, ab.sy);
          ctx.rotate(ang);
          ctx.strokeStyle = i % 2 === 0 ? '#a3ff47' : '#38bdf8';
          ctx.lineWidth = 2.8 * ab.p;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 7 * ab.p);
          ctx.lineTo(0, 0);
          ctx.lineTo(-5.5 * ab.p, -5.5 * ab.p);
          ctx.moveTo(0, 0);
          ctx.lineTo(5.5 * ab.p, -5.5 * ab.p);
          ctx.stroke();
          drawGlossSphere(ctx, -5.5 * ab.p, -5.5 * ab.p, 2.4 * ab.p, '#ffffff', '#ffffff', '#0284c7');
          drawGlossSphere(ctx, 5.5 * ab.p, -5.5 * ab.p, 2.4 * ab.p, '#ffffff', '#ffffff', '#15803d');
          ctx.restore();
        }

        drawStudioTag(ctx, proj, 0, -0.92, 0, 'MAMMALIAN CHO HOST CELL · IgG1 SECRETION', '#78f038', isDark);
      }

      // ---------------------------------------------------------------------
      // DS-03: PHOTOREALISTIC 1 mL BOROSILICATE CRYOVIAL THAWING
      // ---------------------------------------------------------------------
      if (sid === 'ds-03') {
        const thaw = (Math.sin(t * 0.7 - Math.PI / 2) + 1) * 0.5;
        const vr = 0.25;

        // Inner liquid transitioning frosty ice-blue -> glowing warm culture
        drawStudioVCylinder(ctx, proj, {
          x: 0,
          z: 0,
          y0: -0.66,
          y1: 0.08,
          r: vr * 0.88,
          material: 'liquid',
          alpha: 0.88,
        });

        // Living glossy cells suspended inside 1 mL vial
        for (let i = 0; i < 24; i++) {
          const p = pool[i];
          const ang = p.a + t * (0.2 + thaw * 1.5);
          const pt = proj(Math.cos(ang) * p.r * vr * 0.78, -0.56 + (p.y + 1) * 0.28, Math.sin(ang) * p.r * vr * 0.78);
          drawGlossSphere(
            ctx,
            pt.sx,
            pt.sy,
            (3.4 + thaw * 1.2) * pt.p,
            thaw < 0.45 ? '#7dd3fc' : '#78f038',
            '#ffffff',
            '#064e3b',
          );
        }

        // Outer Borosilicate Glass Cryovial Wall with specular glare strip
        drawStudioVCylinder(ctx, proj, {
          x: 0,
          z: 0,
          y0: -0.68,
          y1: 0.56,
          r: vr,
          material: 'glass',
        });

        // Printed precision volume ticks on glass barrel (0.2..1.0 mL)
        for (let m = 0; m < 5; m++) {
          const ty = -0.48 + m * 0.18;
          const a = proj(-vr * 0.7, ty, vr * 0.65);
          const b = proj(-vr * 0.35, ty, vr * 0.85);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        // Machined Threaded Dark Polymer Cryo Cap + Silicone O-Ring
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.54, y1: 0.59, r: vr * 1.04, material: 'green-polymer' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.59, y1: 0.84, r: vr * 1.1, material: 'dark-metal' });

        // Soft volumetric LN2 cryo frost vapor clouds while thawing
        if (thaw < 0.72) {
          for (let v = 0; v < 18; v++) {
            const vp = (t * 0.42 + v / 18) % 1;
            const pt = proj(Math.sin(v * 2.1 + t) * (0.28 + vp * 0.34), -0.45 + vp * 1.28, Math.cos(v * 1.7) * 0.28);
            const g = ctx.createRadialGradient(pt.sx, pt.sy, 2, pt.sx, pt.sy, (14 + vp * 22) * pt.p);
            g.addColorStop(0, `rgba(224,242,254,${(1 - vp) * (1 - thaw) * 0.28})`);
            g.addColorStop(1, 'rgba(224,242,254,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pt.sx, pt.sy, (14 + vp * 22) * pt.p, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        const tempC = Math.round(-150 + thaw * 187);
        drawStudioTag(
          ctx,
          proj,
          0,
          -0.94,
          0,
          `1.0 mL CRYOVIAL · ${tempC > 0 ? `+${tempC}` : tempC} °C (${thaw > 0.65 ? '97.8% VIABLE' : 'LN₂ VAPOR'})`,
          thaw > 0.65 ? '#78f038' : '#22d3ee',
          isDark,
        );
      }

      // ---------------------------------------------------------------------
      // DS-04: STUDIO 3D ORBITAL SHAKE FLASK (BRUSHED ALUMINUM DECK + GLASS CONE)
      // ---------------------------------------------------------------------
      if (sid === 'ds-04') {
        const orbX = Math.cos(t * 4.2) * 0.13;
        const orbZ = Math.sin(t * 4.2) * 0.13;
        const deckY = -0.68;

        // Brushed Aluminum Orbital Shaker Platform (3D beveled slab with thickness)
        const topPts = [
          proj(-0.78 + orbX, deckY + 0.08, -0.52 + orbZ),
          proj(0.78 + orbX, deckY + 0.08, -0.52 + orbZ),
          proj(0.78 + orbX, deckY + 0.08, 0.52 + orbZ),
          proj(-0.78 + orbX, deckY + 0.08, 0.52 + orbZ),
        ];
        const botPts = [
          proj(-0.78 + orbX, deckY - 0.06, 0.52 + orbZ),
          proj(0.78 + orbX, deckY - 0.06, 0.52 + orbZ),
          proj(0.78 + orbX, deckY - 0.06, -0.52 + orbZ),
        ];
        // Front beveled steel face
        ctx.beginPath();
        ctx.moveTo(topPts[3].sx, topPts[3].sy);
        ctx.lineTo(topPts[2].sx, topPts[2].sy);
        ctx.lineTo(botPts[1].sx, botPts[1].sy);
        ctx.lineTo(botPts[0].sx, botPts[0].sy);
        ctx.closePath();
        const fGrad = ctx.createLinearGradient(topPts[3].sx, topPts[3].sy, topPts[2].sx, topPts[2].sy);
        fGrad.addColorStop(0, '#334155');
        fGrad.addColorStop(0.45, '#cbd5e1');
        fGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = fGrad;
        ctx.fill();

        // Top rubberized platform surface
        ctx.beginPath();
        ctx.moveTo(topPts[0].sx, topPts[0].sy);
        topPts.slice(1).forEach((p) => ctx.lineTo(p.sx, p.sy));
        ctx.closePath();
        ctx.fillStyle = isDark ? '#1e293b' : '#cbd5e1';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Stainless Flask Clamp Collar
        drawStudioVCylinder(ctx, proj, { x: orbX, z: orbZ, y0: deckY + 0.08, y1: deckY + 0.22, r: 0.49, material: 'steel', alpha: 0.9 });

        // Conical Borosilicate Erlenmeyer Flask + Rose/Amber Culture Broth
        const fBL = proj(-0.46 + orbX, deckY + 0.09, orbZ);
        const fBR = proj(0.46 + orbX, deckY + 0.09, orbZ);
        const nL = proj(-0.14 + orbX, 0.48, orbZ);
        const nR = proj(0.14 + orbX, 0.48, orbZ);
        const tilt = Math.sin(t * 4.2) * 0.07;
        const lL = proj(-0.34 + orbX, -0.15 + tilt, orbZ);
        const lR = proj(0.34 + orbX, -0.15 - tilt, orbZ);

        // Translucent swirling culture broth
        const broth = ctx.createLinearGradient(lL.sx, lL.sy, lR.sx, lR.sy);
        broth.addColorStop(0, 'rgba(225,29,72,0.58)');
        broth.addColorStop(0.35, 'rgba(251,113,133,0.72)');
        broth.addColorStop(0.75, 'rgba(244,63,94,0.45)');
        broth.addColorStop(1, 'rgba(159,18,57,0.65)');
        ctx.beginPath();
        ctx.moveTo(lL.sx, lL.sy);
        ctx.lineTo(lR.sx, lR.sy);
        ctx.lineTo(fBR.sx, fBR.sy);
        ctx.lineTo(fBL.sx, fBL.sy);
        ctx.closePath();
        ctx.fillStyle = broth;
        ctx.fill();

        // Glossy multiplying green CHO cells inside flask
        for (let i = 0; i < 28; i++) {
          const p = pool[i];
          const a = p.a + t * 3.8;
          const pt = proj(orbX + Math.cos(a) * p.r * 0.34, deckY + 0.16 + (p.y + 1) * 0.16, orbZ + Math.sin(a) * p.r * 0.34);
          drawGlossSphere(ctx, pt.sx, pt.sy, 3.8 * pt.p, '#84cc16', '#ffffff', '#1a2e05');
        }

        // Glass cone reflection layer + bright specular streak
        const glassCone = ctx.createLinearGradient(fBL.sx, fBL.sy, fBR.sx, fBR.sy);
        glassCone.addColorStop(0, 'rgba(186,230,253,0.4)');
        glassCone.addColorStop(0.18, 'rgba(255,255,255,0.38)');
        glassCone.addColorStop(0.35, 'rgba(255,255,255,0.04)');
        glassCone.addColorStop(0.84, 'rgba(255,255,255,0.06)');
        glassCone.addColorStop(1, 'rgba(186,230,253,0.44)');
        ctx.beginPath();
        ctx.moveTo(nL.sx, nL.sy);
        ctx.lineTo(nR.sx, nR.sy);
        ctx.lineTo(fBR.sx, fBR.sy);
        ctx.lineTo(fBL.sx, fBL.sy);
        ctx.closePath();
        ctx.fillStyle = glassCone;
        ctx.fill();
        ctx.strokeStyle = 'rgba(224,242,254,0.65)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Glass Neck + Threaded Red Vented Cap
        drawStudioVCylinder(ctx, proj, { x: orbX, z: orbZ, y0: 0.46, y1: 0.66, r: 0.14, material: 'glass' });
        drawStudioVCylinder(ctx, proj, { x: orbX, z: orbZ, y0: 0.64, y1: 0.82, r: 0.155, material: 'dark-metal' });
        drawRing(0.78, 0.155, '#ef4444', 5, orbX, orbZ);

        drawStudioTag(ctx, proj, 0, -0.94, 0, 'SHAKE FLASK · 250 mL–2 L · 120 RPM · 5% CO₂', '#22d3ee', isDark);
      }

      // ---------------------------------------------------------------------
      // DS-05: ULTRA-REALISTIC 3D ROCKING WAVE BIOREACTOR BAG (10–50 L)
      // ---------------------------------------------------------------------
      if (sid === 'ds-05') {
        const tilt = Math.sin(t * 2.2) * 0.19;
        const rock = (x: number, y: number, z: number) => {
          const rx = x * Math.cos(tilt) - y * Math.sin(tilt);
          const ry = x * Math.sin(tilt) + y * Math.cos(tilt);
          return proj(rx, ry, z);
        };

        // Machined Stainless Steel Base Unit + Center Pivot Hinge
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.82, y1: -0.58, r: 0.52, material: 'dark-metal' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.58, y1: -0.34, r: 0.14, material: 'steel' });

        // Tilting Brushed-Steel Heated Rocker Tray with beveled edge thickness
        const trayTop = [
          rock(-1.02, -0.26, -0.5),
          rock(1.02, -0.26, -0.5),
          rock(1.02, -0.26, 0.5),
          rock(-1.02, -0.26, 0.5),
        ];
        const trayBot = [rock(-1.02, -0.35, 0.5), rock(1.02, -0.35, 0.5)];
        const trayFront = ctx.createLinearGradient(trayTop[3].sx, trayTop[3].sy, trayTop[2].sx, trayTop[2].sy);
        trayFront.addColorStop(0, '#334155');
        trayFront.addColorStop(0.42, '#f8fafc');
        trayFront.addColorStop(0.75, '#94a3b8');
        trayFront.addColorStop(1, '#1e293b');
        ctx.beginPath();
        ctx.moveTo(trayTop[3].sx, trayTop[3].sy);
        ctx.lineTo(trayTop[2].sx, trayTop[2].sy);
        ctx.lineTo(trayBot[1].sx, trayBot[1].sy);
        ctx.lineTo(trayBot[0].sx, trayBot[0].sy);
        ctx.closePath();
        ctx.fillStyle = trayFront;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(trayTop[0].sx, trayTop[0].sy);
        trayTop.slice(1).forEach((p) => ctx.lineTo(p.sx, p.sy));
        ctx.closePath();
        ctx.fillStyle = isDark ? '#273549' : '#cbd5e1';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Translucent Inflated Medical-Grade Polymer Pillow Bag with Soft Specular Dome
        const bagFL = rock(-0.92, -0.23, 0.4);
        const bagFR = rock(0.92, -0.23, 0.4);
        const bagBL = rock(-0.92, -0.23, -0.4);
        const bagBR = rock(0.92, -0.23, -0.4);
        const crestL = rock(-0.45, 0.34, 0);
        const crestM = rock(0, 0.44, 0);
        const crestR = rock(0.45, 0.34, 0);

        // Shaded Internal Rolling Culture Liquid Volume inside Bag
        const wavePts: ReturnType<typeof proj>[] = [];
        for (let i = 0; i <= 26; i++) {
          const fr = i / 26;
          const wx = -0.88 + fr * 1.76;
          const wy = -0.02 + Math.sin(fr * 5 - t * 3.8) * 0.065 - Math.sin(tilt) * wx * 0.38;
          wavePts.push(rock(wx, wy, 0.14));
        }
        const liqG = ctx.createLinearGradient(0, crestM.sy, 0, bagFL.sy);
        liqG.addColorStop(0, 'rgba(34,211,238,0.68)');
        liqG.addColorStop(0.55, 'rgba(16,185,129,0.52)');
        liqG.addColorStop(1, 'rgba(6,78,59,0.72)');
        ctx.beginPath();
        ctx.moveTo(bagFL.sx, bagFL.sy);
        wavePts.forEach((p) => ctx.lineTo(p.sx, p.sy));
        ctx.lineTo(bagFR.sx, bagFR.sy);
        ctx.closePath();
        ctx.fillStyle = liqG;
        ctx.fill();

        // Oxygenated glossy green CHO cells riding the wave
        for (let i = 0; i < 34; i++) {
          const p = pool[i];
          const wx = Math.sin(p.a + t * 1.45) * 0.74;
          const wy = -0.13 + Math.sin(wx * 3 - t * 3.8) * 0.055;
          const pt = rock(wx, wy, Math.cos(p.a) * 0.25);
          drawGlossSphere(ctx, pt.sx, pt.sy, 4 * pt.p, i % 3 === 0 ? '#38bdf8' : '#84cc16', '#ffffff', '#052e16');
        }

        // Translucent Polymer Upper Pillow Shell + Glossy Softbox Highlight Sheen
        const bagG = ctx.createLinearGradient(0, crestM.sy, 0, bagFL.sy);
        bagG.addColorStop(0, 'rgba(255,255,255,0.34)');
        bagG.addColorStop(0.28, 'rgba(186,230,253,0.16)');
        bagG.addColorStop(0.85, 'rgba(34,211,238,0.08)');
        bagG.addColorStop(1, 'rgba(255,255,255,0.28)');
        ctx.beginPath();
        ctx.moveTo(bagFL.sx, bagFL.sy);
        ctx.bezierCurveTo(crestL.sx - 25, crestL.sy, crestR.sx + 25, crestR.sy, bagFR.sx, bagFR.sy);
        ctx.lineTo(bagBR.sx, bagBR.sy);
        ctx.lineTo(bagBL.sx, bagBL.sy);
        ctx.closePath();
        ctx.fillStyle = bagG;
        ctx.fill();
        ctx.strokeStyle = 'rgba(186,230,253,0.68)';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Crisp glossy film highlight streak across upper pillow curve
        ctx.beginPath();
        ctx.moveTo(crestL.sx - 20, crestL.sy + 14);
        ctx.quadraticCurveTo(crestM.sx, crestM.sy + 6, crestR.sx + 20, crestR.sy + 16);
        ctx.strokeStyle = 'rgba(255,255,255,0.52)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Sterile Air Filter Port & Tubing on top of bag
        const port = rock(0.32, 0.34, 0);
        drawGlossSphere(ctx, port.sx, port.sy, 8 * port.p, '#cbd5e1', '#ffffff', '#334155');
        ctx.beginPath();
        ctx.moveTo(port.sx, port.sy - 6);
        ctx.quadraticCurveTo(port.sx + 28, port.sy - 46, port.sx + 58, port.sy - 32);
        ctx.strokeStyle = 'rgba(226,232,240,0.75)';
        ctx.lineWidth = 3;
        ctx.stroke();

        drawStudioTag(ctx, proj, 0, -0.95, 0, 'SINGLE-USE WAVE BIOREACTOR · 10–50 L · 22 ROCKS/MIN', '#22d3ee', isDark);
      }

      // ---------------------------------------------------------------------
      // DS-06: INDUSTRIAL 12,000 L STAINLESS & SIGHT-GLASS PRODUCTION BIOREACTOR
      // ---------------------------------------------------------------------
      if (sid === 'ds-06') {
        const tankR = 0.58;
        // Top Drive Motor & Agitator Gearbox Housing
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.78, y1: 1.02, r: 0.16, material: 'dark-metal' });
        // Upper Bolted Stainless Headplate Collar
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.68, y1: 0.78, r: tankR * 1.06, material: 'steel' });
        // Lower Bolted Dish Base Collar
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.82, y1: -0.68, r: tankR * 1.04, material: 'steel' });

        // Subsurface Illuminated Culture Broth inside Glass Cutaway Cylinder
        const liqY = 0.44 + Math.sin(t * 2.2) * 0.018;
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.68, y1: liqY, r: tankR * 0.94, material: 'liquid', alpha: 0.76 });

        // Swirling Glossy O2 Micro-Bubbles & CHO Cells
        for (let i = 0; i < 72; i++) {
          const p = pool[i];
          const ang = p.a + t * 2.2 * (0.6 + p.r * 0.5);
          const yRaw = ((p.y + t * p.spd * 0.48 + 2) % 1.08) - 0.65;
          const pt = proj(Math.cos(ang) * p.r * tankR * 0.86, yRaw, Math.sin(ang) * p.r * tankR * 0.86);
          if (p.kind === 0) {
            drawGlossSphere(ctx, pt.sx, pt.sy, (p.sz * 0.9) * pt.p, '#e0f2fe', '#ffffff', '#0284c7', 0.78);
          } else {
            drawGlossSphere(ctx, pt.sx, pt.sy, p.sz * pt.p, p.kind === 1 ? '#84cc16' : '#22d3ee', '#ffffff', '#052e16', 0.9);
          }
        }

        // Brushed Steel Central Shaft + Dual Spinning 6-Blade Rushton Impellers
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.58, y1: 0.74, r: 0.036, material: 'steel', capBottom: false });
        [-0.36, 0.1].forEach((iy) => {
          for (let b = 0; b < 6; b++) {
            const ba = (b / 6) * Math.PI * 2 + t * 4.4;
            const i1 = proj(Math.cos(ba) * 0.05, iy, Math.sin(ba) * 0.05);
            const i2 = proj(Math.cos(ba) * 0.34, iy, Math.sin(ba) * 0.34);
            ctx.beginPath();
            ctx.moveTo(i1.sx, i1.sy);
            ctx.lineTo(i2.sx, i2.sy);
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 5.5 * i2.p;
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.strokeStyle = '#78f038';
            ctx.lineWidth = 2.2 * i2.p;
            ctx.stroke();
          }
        });

        // Outer Borosilicate Cutaway Shell + Mid Stainless Cooling Jacket Ring (hollow exterior collar)
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.68, y1: 0.68, r: tankR, material: 'glass', capTop: false, capBottom: false });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.18, y1: -0.1, r: tankR * 1.03, material: 'steel', alpha: 0.85, capTop: false, capBottom: false });

        drawStudioTag(ctx, proj, 0, -0.96, 0, '12,000 L PRODUCTION BIOREACTOR · 37.0 °C · pH 7.08', '#78f038', isDark);
      }

      // ---------------------------------------------------------------------
      // DS-07: MACHINED DISC-STACK HARVEST CENTRIFUGE + STAINLESS FILTER
      // ---------------------------------------------------------------------
      if (sid === 'ds-07') {
        const bx = -0.38;
        // Machined Steel Base Pedestal & Drive Housing
        drawStudioVCylinder(ctx, proj, { x: bx, z: 0, y0: -0.78, y1: -0.44, r: 0.34, material: 'dark-metal' });
        drawStudioVCylinder(ctx, proj, { x: bx, z: 0, y0: -0.44, y1: 0.44, r: 0.48, material: 'glass' });
        drawStudioVCylinder(ctx, proj, { x: bx, z: 0, y0: 0.44, y1: 0.56, r: 0.51, material: 'steel' });

        // Spinning stacked metallic separator discs
        for (let d = 0; d < 5; d++) {
          const dy = -0.32 + d * 0.16;
          drawRing(dy, 0.36 - d * 0.03, '#e2e8f0', 2.4, bx);
          drawRing(dy - 0.02, 0.35 - d * 0.03, '#facc15', 1.2, bx);
        }

        // Heavy amber debris flinging radially outward
        for (let i = 0; i < 28; i++) {
          const p = pool[i];
          const ang = p.a + t * 7.2;
          const r = 0.28 + ((t * 0.5 + i * 0.08) % 0.18);
          const pt = proj(bx + Math.cos(ang) * r, p.y * 0.4, Math.sin(ang) * r);
          drawGlossSphere(ctx, pt.sx, pt.sy, 4.2 * pt.p, '#f59e0b', '#fef3c7', '#78350f');
        }

        // Sanitary Stainless Transfer Line to Depth Filter Housing
        const p1 = proj(bx, 0.56, 0);
        const p2 = proj(0.64, 0.46, 0);
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.quadraticCurveTo(cx + 15, p1.sy - 42, p2.sx, p2.sy);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Right: Stainless Depth Filter Housing with Sight Glass
        drawStudioVCylinder(ctx, proj, { x: 0.64, z: 0, y0: -0.68, y1: -0.54, r: 0.28, material: 'steel' });
        drawStudioVCylinder(ctx, proj, { x: 0.64, z: 0, y0: -0.54, y1: 0.34, r: 0.26, material: 'liquid', alpha: 0.5 });
        drawStudioVCylinder(ctx, proj, { x: 0.64, z: 0, y0: -0.54, y1: 0.34, r: 0.27, material: 'glass' });
        drawStudioVCylinder(ctx, proj, { x: 0.64, z: 0, y0: 0.34, y1: 0.46, r: 0.29, material: 'steel' });

        drawStudioTag(ctx, proj, bx, -0.94, 0, 'DISC-STACK CENTRIFUGE', '#facc15', isDark);
        drawStudioTag(ctx, proj, 0.64, -0.94, 0, 'DEPTH & 0.2 µm FILTER', '#22d3ee', isDark);
      }

      // ---------------------------------------------------------------------
      // DS-08: 3 STAINLESS/GLASS CHROMATOGRAPHY COLUMNS (Pro A · QSFF · CEX)
      // ---------------------------------------------------------------------
      if (sid === 'ds-08') {
        const cols = [
          { x: -0.78, label: '1. PRO A (AFFINITY)', color: '#78f038', imp: 5 },
          { x: 0.0, label: '2. QSFF (ANION EX.)', color: '#22d3ee', imp: 2 },
          { x: 0.78, label: '3. CEX (CATION EX.)', color: '#38bdf8', imp: 0 },
        ];
        cols.forEach((col, ci) => {
          drawStudioVCylinder(ctx, proj, { x: col.x, z: 0, y0: -0.68, y1: -0.56, r: 0.24, material: 'steel' });
          drawStudioVCylinder(ctx, proj, { x: col.x, z: 0, y0: -0.56, y1: 0.56, r: 0.21, material: 'liquid', alpha: 0.35 });
          drawStudioVCylinder(ctx, proj, { x: col.x, z: 0, y0: 0.56, y1: 0.68, r: 0.24, material: 'steel' });

          // Glossy Resin & Eluting IgG Spheres inside column
          for (let k = 0; k < 11; k++) {
            const py = 0.52 - ((t * 0.38 + k * 0.09 + ci * 0.14) % 1) * 1.04;
            const pt = proj(col.x + Math.sin(k * 2.1 + t * 2) * 0.13, py, Math.cos(k) * 0.1);
            const isImp = k < col.imp;
            drawGlossSphere(ctx, pt.sx, pt.sy, 4.6 * pt.p, isImp ? '#f43f5e' : '#84cc16', '#ffffff', isImp ? '#4c0519' : '#142608');
          }
          drawStudioVCylinder(ctx, proj, { x: col.x, z: 0, y0: -0.56, y1: 0.56, r: 0.22, material: 'glass', capTop: false, capBottom: false });
          drawStudioTag(ctx, proj, col.x, -0.92, 0, col.label, col.color, isDark);
        });
      }

      // ---------------------------------------------------------------------
      // DS-09: 3D SANITARY HOLLOW-FIBER 20 nm VIRAL NANOFILTER CARTRIDGE
      // ---------------------------------------------------------------------
      if (sid === 'ds-09') {
        // Machined stainless sanitary tri-clamp end ferrules
        drawStudioHCylinder(ctx, proj, { x0: -1.12, x1: -0.96, r: 0.38, material: 'steel' });
        drawStudioHCylinder(ctx, proj, { x0: 0.96, x1: 1.12, r: 0.38, material: 'steel' });

        // 7 Internal hollow-fiber capillary tubes
        for (let fIdx = -3; fIdx <= 3; fIdx++) {
          drawStudioHCylinder(ctx, proj, { x0: -0.94, x1: 0.94, r: 0.024, yOff: fIdx * 0.088, material: 'white-polymer', alpha: 0.55 });
        }

        // Center 20 nm Size-Exclusion Barrier Plane
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.34, y1: 0.34, r: 0.025, material: 'green-polymer', alpha: 0.85 });

        // Small glossy green IgG antibodies (10 nm) gliding left -> right
        for (let i = 0; i < 22; i++) {
          const prog = (t * 0.44 + i / 22) % 1;
          const pt = proj(-0.92 + prog * 1.84, (((i * 37) % 100) / 100 - 0.5) * 0.5, Math.sin(i) * 0.12);
          drawGlossSphere(ctx, pt.sx, pt.sy, 4.5 * pt.p, '#84cc16', '#ffffff', '#142608');
        }
        // Larger red glossy viral particles (>20 nm) blocked upstream!
        for (let v = 0; v < 7; v++) {
          const prog = (t * 0.32 + v / 7) % 1;
          const bx = Math.min(-0.1, -0.92 + prog * 1.05);
          const pt = proj(bx, -0.22 + (v / 6) * 0.44, 0.1);
          drawGlossSphere(ctx, pt.sx, pt.sy, 8.2 * pt.p, '#f43f5e', '#ffe4e6', '#4c0519');
        }

        // Outer Borosilicate Cartridge Shell
        drawStudioHCylinder(ctx, proj, { x0: -0.96, x1: 0.96, r: 0.35, material: 'glass' });

        drawStudioTag(ctx, proj, -0.56, 0.72, 0, 'PARTICLES >20 nm BLOCKED', '#f43f5e', isDark);
        drawStudioTag(ctx, proj, 0.56, 0.72, 0, 'IgG (10 nm) PASSES CLEANLY', '#78f038', isDark);
        drawStudioTag(ctx, proj, 0, -0.92, 0, '20 nm HOLLOW-FIBER NANOFILTER · >4.5 LRV', '#facc15', isDark);
      }

      // ---------------------------------------------------------------------
      // DS-10: STUDIO 3D HIC POLISHING COLUMN WITH GLOSSY RESIN BEADS
      // ---------------------------------------------------------------------
      if (sid === 'ds-10') {
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.74, y1: -0.62, r: 0.48, material: 'steel' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.62, y1: 0.74, r: 0.48, material: 'steel' });

        // Translucent packed silica resin beads (depth-shaded glossy spheres)
        for (let row = 0; row < 5; row++) {
          for (let col = 0; col < 4; col++) {
            const bx = -0.26 + col * 0.17 + (row % 2) * 0.05;
            const by = -0.44 + row * 0.22;
            const pt = proj(bx, by, (col % 2 - 0.5) * 0.16);
            drawGlossSphere(ctx, pt.sx, pt.sy, 15 * pt.p, '#0ea5e9', '#e0f2fe', '#082f49', 0.38);
          }
        }
        // Sticky amber aggregates bound to beads
        for (let a = 0; a < 9; a++) {
          const pt = proj(-0.22 + (a % 3) * 0.22 + Math.sin(t * 3 + a) * 0.012, -0.28 + Math.floor(a / 3) * 0.3, 0.1);
          drawGlossSphere(ctx, pt.sx, pt.sy, 6.2 * pt.p, '#f59e0b', '#fef3c7', '#78350f');
        }
        // Pure green monomeric IgG eluting through
        for (let m = 0; m < 22; m++) {
          const prog = (t * 0.4 + m / 22) % 1;
          const pt = proj(Math.sin(prog * 9 + m) * 0.28, 0.6 - prog * 1.24, Math.cos(m) * 0.16);
          drawGlossSphere(ctx, pt.sx, pt.sy, 5 * pt.p, '#84cc16', '#ffffff', '#142608');
        }

        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.62, y1: 0.62, r: 0.44, material: 'glass', capTop: false, capBottom: false });
        drawStudioTag(ctx, proj, 0, -0.94, 0, 'HIC POLISHING · AGGREGATES TRAPPED · 99.7% MONOMER', '#78f038', isDark);
      }

      // ---------------------------------------------------------------------
      // DS-11: MACHINED STAINLESS TFF CASSETTE + CROSS-FLOW MEMBRANE
      // ---------------------------------------------------------------------
      if (sid === 'ds-11') {
        const w = 1.02;
        const h = 0.46;
        const d = 0.38;
        // 4 Brushed Steel Clamp Tie-Rods
        [-0.36, 0.36].forEach((tz) => {
          drawStudioHCylinder(ctx, proj, { x0: -w - 0.12, x1: w + 0.12, r: 0.032, yOff: h + 0.06, zOff: tz, material: 'steel' });
          drawStudioHCylinder(ctx, proj, { x0: -w - 0.12, x1: w + 0.12, r: 0.032, yOff: -h - 0.06, zOff: tz, material: 'steel' });
        });
        // End Stainless Compression Plates
        drawStudioVCylinder(ctx, proj, { x: -w, z: 0, y0: -h - 0.08, y1: h + 0.08, r: 0.08, material: 'steel' });
        drawStudioVCylinder(ctx, proj, { x: w, z: 0, y0: -h - 0.08, y1: h + 0.08, r: 0.08, material: 'steel' });

        // Semi-permeable horizontal membrane plane
        const mp = [proj(-w, 0, -d), proj(w, 0, -d), proj(w, 0, d), proj(-w, 0, d)];
        ctx.beginPath();
        ctx.moveTo(mp[0].sx, mp[0].sy);
        mp.slice(1).forEach((p) => ctx.lineTo(p.sx, p.sy));
        ctx.closePath();
        ctx.fillStyle = 'rgba(120,240,56,0.24)';
        ctx.fill();
        ctx.strokeStyle = '#a3ff47';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Glossy Concentrating Green Antibodies (Retentate)
        for (let i = 0; i < 32; i++) {
          const prog = (t * 0.44 + i / 32) % 1;
          const pt = proj(-w + prog * w * 2, 0.14 + Math.sin(prog * 8 + i) * 0.09 + 0.09, ((i * 29) % 100 / 100 - 0.5) * d * 1.4);
          drawGlossSphere(ctx, pt.sx, pt.sy, (4.4 + prog * 2.2) * pt.p, '#84cc16', '#ffffff', '#142608');
        }
        // Small Buffer Ions Permeating Downward
        for (let j = 0; j < 26; j++) {
          const prog = (t * 0.5 + j / 26) % 1;
          const pt = proj(((j * 43) % 100 / 100 - 0.5) * w * 1.6, 0.2 - prog * 0.65, ((j * 19) % 100 / 100 - 0.5) * d * 1.3);
          drawGlossSphere(ctx, pt.sx, pt.sy, 3.2 * pt.p, '#38bdf8', '#ffffff', '#082f49');
        }

        drawStudioTag(ctx, proj, 0, 0.82, 0, 'RETENTATE: 50 mg/mL CITRATE-FREE FORMULATION', '#78f038', isDark);
        drawStudioTag(ctx, proj, 0, -0.88, 0, 'PERMEATE: BUFFER EXCHANGE FILTRATE', '#22d3ee', isDark);
      }

      // ---------------------------------------------------------------------
      // DS-12: FINAL DRUG SUBSTANCE (DUAL 0.22 µm FILTERS + STERILE BULK VESSEL)
      // ---------------------------------------------------------------------
      if (sid === 'ds-12') {
        const fillLvl = 0.26 + ((t * 0.14) % 0.7);
        // Dual Redundant 0.22 µm Stainless Sterilizing Filter Capsules
        [-0.38, 0.38].forEach((fx) => {
          drawStudioVCylinder(ctx, proj, { x: fx, z: 0, y0: 0.54, y1: 0.78, r: 0.14, material: 'steel' });
          const p1 = proj(fx, 0.54, 0);
          const p2 = proj(fx * 0.35, 0.24, 0);
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.quadraticCurveTo(p1.sx, p2.sy - 16, p2.sx, p2.sy);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 4.5;
          ctx.stroke();
        });

        // Translucent Sterile Bulk Vessel Filling Live
        const liqY = -0.68 + fillLvl * 0.88;
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.68, y1: liqY, r: 0.45, material: 'liquid', alpha: 0.85 });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: -0.7, y1: 0.24, r: 0.48, material: 'glass' });
        drawStudioVCylinder(ctx, proj, { x: 0, z: 0, y0: 0.24, y1: 0.34, r: 0.2, material: 'steel' });

        for (let k = 0; k < 5; k++) {
          const p = (t * 0.8 + k * 0.2) % 1;
          const pt = proj(0, 0.22 - p * (0.22 - liqY), 0);
          drawGlossSphere(ctx, pt.sx, pt.sy, 4.8 * pt.p, '#78f038', '#ffffff', '#142608');
        }

        drawStudioTag(ctx, proj, 0, 0.94, 0, 'DUAL 0.22 µm STERILIZING FILTERS', '#22d3ee', isDark);
        drawStudioTag(ctx, proj, 0, -0.94, 0, `FINAL STERILE BULK DRUG SUBSTANCE · ${Math.round(fillLvl * 100)}%`, '#78f038', isDark);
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
        <span className="h-2 w-2 rounded-full bg-[var(--bio-lime)]" />
        <span className="font-mono-num font-bold">3D STUDIO RENDER</span>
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
            camRef.current.targetYaw = 0.42;
            camRef.current.targetPitch = 0.25;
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
