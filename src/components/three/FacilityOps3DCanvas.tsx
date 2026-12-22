import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  CLEANROOM_OPERATORS,
  FACILITY_AGVS,
  FACILITY_SUITES,
  type CleanroomOperator,
  type FacilityAgv,
  type FacilitySuite,
  type SuiteId,
} from '../../data/facilityData';
import type { ThemeMode } from '../../types/process';

export type FacilitySelection =
  | { kind: 'suite'; id: SuiteId }
  | { kind: 'operator'; id: string }
  | { kind: 'agv'; id: string }
  | null;

export interface FacilityOps3DHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  rotateLeft: () => void;
  rotateRight: () => void;
  resetView: () => void;
  focusSuite: (suiteId: SuiteId) => void;
}

interface Props {
  theme: ThemeMode;
  selection: FacilitySelection;
  onSelect: (sel: FacilitySelection) => void;
  followSelected: boolean;
  simSpeed: 0 | 1 | 2 | 4;
  pausedOperatorIds: Set<string>;
  showLabels: boolean;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Proj {
  sx: number;
  sy: number;
  depth: number;
  scale: number;
}

interface HitTarget {
  kind: 'suite' | 'operator' | 'agv';
  id: string;
  sx: number;
  sy: number;
  r: number;
  depth: number;
}

interface RenderItem {
  depth: number;
  draw: () => void;
}

interface AgentMotion {
  x: number;
  z: number;
  angle: number;
  working: boolean;
  workPhase: number;
  walkPhase: number;
}

// Evaluate smooth patrol + periodic workstation pause along waypoints
function samplePatrol(
  waypoints: Array<{ x: number; z: number }>,
  simTime: number,
  speed: number,
  phaseOffset: number,
  pauseDuration: number,
  loopClosed: boolean,
): AgentMotion {
  if (waypoints.length < 2) {
    return { x: waypoints[0]?.x ?? 0, z: waypoints[0]?.z ?? 0, angle: 0, working: true, workPhase: simTime, walkPhase: 0 };
  }

  // Build segments (either closed loop or ping-pong back and forth)
  const pts = loopClosed ? [...waypoints, waypoints[0]] : [...waypoints, ...waypoints.slice(0, -1).reverse()];
  const segs: Array<{ ax: number; az: number; bx: number; bz: number; moveTime: number; totalSeg: number }> = [];
  let totalCycle = 0;

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dist = Math.hypot(b.x - a.x, b.z - a.z);
    const moveTime = Math.max(0.35, dist / Math.max(0.05, speed));
    const totalSeg = moveTime + pauseDuration;
    segs.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, moveTime, totalSeg });
    totalCycle += totalSeg;
  }

  let t = ((simTime + phaseOffset) % totalCycle + totalCycle) % totalCycle;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (t <= s.totalSeg || i === segs.length - 1) {
      const ang = Math.atan2(s.bz - s.az, s.bx - s.ax);
      if (t <= s.moveTime) {
        const u = Math.min(1, t / s.moveTime);
        // Smooth ease-in-out at start/stop of walk
        const smooth = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        return {
          x: s.ax + (s.bx - s.ax) * smooth,
          z: s.az + (s.bz - s.az) * smooth,
          angle: ang,
          working: false,
          workPhase: 0,
          walkPhase: simTime * 7.2 + phaseOffset,
        };
      }
      return {
        x: s.bx,
        z: s.bz,
        angle: ang,
        working: true,
        workPhase: (t - s.moveTime) * 4.2,
        walkPhase: 0,
      };
    }
    t -= s.totalSeg;
  }

  return { x: waypoints[0].x, z: waypoints[0].z, angle: 0, working: false, workPhase: 0, walkPhase: 0 };
}

function hexAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

export const FacilityOps3DCanvas = forwardRef<FacilityOps3DHandle, Props>(
  ({ theme, selection, onSelect, followSelected, simSpeed, pausedOperatorIds, showLabels }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [hovered, setHovered] = useState<{ label: string; sub: string; x: number; y: number } | null>(null);

    // Mutable refs accessed inside 60fps loop without restarting effect
    const propsRef = useRef({ theme, selection, followSelected, simSpeed, pausedOperatorIds, showLabels });
    propsRef.current = { theme, selection, followSelected, simSpeed, pausedOperatorIds, showLabels };

    const camRef = useRef({
      yaw: -0.64,
      targetYaw: -0.64,
      pitch: 0.54,
      targetPitch: 0.54,
      zoom: 1.0,
      targetZoom: 1.0,
      panX: 0.14,
      targetPanX: 0.14,
      panZ: 0.02,
      targetPanZ: 0.02,
    });

    const dragRef = useRef({
      active: false,
      moved: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      mode: 'orbit' as 'orbit' | 'pan',
    });

    const simTimeRef = useRef(12.4);
    const opClockRef = useRef<Record<string, number>>({});
    const opPosRef = useRef<Record<string, AgentMotion>>({});
    const agvPosRef = useRef<Record<string, AgentMotion>>({});
    const hitTargetsRef = useRef<HitTarget[]>([]);
    const hoveredEntityRef = useRef<{ kind: string; id: string } | null>(null);

    // Initialize individual operator clocks so individual pause freezes cleanly
    if (Object.keys(opClockRef.current).length === 0) {
      CLEANROOM_OPERATORS.forEach((op, idx) => {
        opClockRef.current[op.id] = idx * 2.7 + 4.1;
      });
    }

    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        camRef.current.targetZoom = Math.min(2.35, camRef.current.targetZoom * 1.22);
      },
      zoomOut: () => {
        camRef.current.targetZoom = Math.max(0.66, camRef.current.targetZoom / 1.22);
      },
      rotateLeft: () => {
        camRef.current.targetYaw -= 0.36;
      },
      rotateRight: () => {
        camRef.current.targetYaw += 0.36;
      },
      resetView: () => {
        propsRef.current.followSelected = false;
        camRef.current.targetYaw = -0.64;
        camRef.current.targetPitch = 0.54;
        camRef.current.targetZoom = 1.0;
        camRef.current.targetPanX = 0.14;
        camRef.current.targetPanZ = 0.02;
      },
      focusSuite: (suiteId: SuiteId) => {
        const s = FACILITY_SUITES.find((x) => x.id === suiteId);
        if (!s) return;
        propsRef.current.followSelected = false;
        camRef.current.targetPanX = s.cx + (suiteId === 'assembly-dock' ? 0.24 : 0);
        camRef.current.targetPanZ = s.cz;
        camRef.current.targetZoom = Math.max(camRef.current.targetZoom, 1.48);
      },
    }));

    // Auto-pan gently when selection changes (suite or unit)
    useEffect(() => {
      if (!selection) return;
      if (selection.kind === 'suite') {
        const s = FACILITY_SUITES.find((x) => x.id === selection.id);
        if (s) {
          camRef.current.targetPanX = s.cx + (s.id === 'assembly-dock' ? 0.22 : 0);
          camRef.current.targetPanZ = s.cz;
          camRef.current.targetZoom = Math.max(1.38, Math.min(camRef.current.targetZoom, 1.75));
        }
      } else if (selection.kind === 'operator') {
        const pos = opPosRef.current[selection.id];
        if (pos) {
          camRef.current.targetPanX = pos.x;
          camRef.current.targetPanZ = pos.z;
          camRef.current.targetZoom = Math.max(1.55, camRef.current.targetZoom);
        }
      } else if (selection.kind === 'agv') {
        const pos = agvPosRef.current[selection.id];
        if (pos) {
          camRef.current.targetPanX = pos.x;
          camRef.current.targetPanZ = pos.z;
          camRef.current.targetZoom = Math.max(1.5, camRef.current.targetZoom);
        }
      }
    }, [selection]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let raf = 0;
      let lastTs = performance.now();

      const render = (now: number) => {
        const rawDt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;

        const {
          theme: curTheme,
          selection: curSel,
          followSelected: curFollow,
          simSpeed: curSpeed,
          pausedOperatorIds: curPaused,
          showLabels: curShowLabels,
        } = propsRef.current;
        const isDark = curTheme === 'dark';

        const dt = rawDt * curSpeed;
        simTimeRef.current += dt;
        const simT = simTimeRef.current;

        // Advance individual operator clocks unless individually paused
        CLEANROOM_OPERATORS.forEach((op, idx) => {
          if (!curPaused.has(op.id)) {
            opClockRef.current[op.id] = (opClockRef.current[op.id] ?? idx * 2.5) + dt;
          }
          const tOp = opClockRef.current[op.id] ?? 0;
          opPosRef.current[op.id] = samplePatrol(op.waypoints, tOp, op.speed, 0, 1.85, true);
        });

        // Advance AGV shuttles
        FACILITY_AGVS.forEach((agv, idx) => {
          agvPosRef.current[agv.id] = samplePatrol(
            agv.waypoints,
            simT,
            agv.speed,
            idx * 3.9,
            1.2,
            agv.waypoints.length > 2,
          );
        });

        // Continuous follow camera if enabled
        if (curFollow && curSel) {
          if (curSel.kind === 'operator' && opPosRef.current[curSel.id]) {
            camRef.current.targetPanX = opPosRef.current[curSel.id].x;
            camRef.current.targetPanZ = opPosRef.current[curSel.id].z;
          } else if (curSel.kind === 'agv' && agvPosRef.current[curSel.id]) {
            camRef.current.targetPanX = agvPosRef.current[curSel.id].x;
            camRef.current.targetPanZ = agvPosRef.current[curSel.id].z;
          }
        }

        // Smooth camera interpolation
        const cam = camRef.current;
        const damp = 1 - Math.exp(-rawDt * 8.5);
        cam.yaw += (cam.targetYaw - cam.yaw) * damp;
        cam.pitch += (cam.targetPitch - cam.pitch) * damp;
        cam.zoom += (cam.targetZoom - cam.zoom) * damp;
        cam.panX += (cam.targetPanX - cam.panX) * damp;
        cam.panZ += (cam.targetPanZ - cam.panZ) * damp;

        // DPR responsive canvas sizing
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const W = Math.max(320, rect.width);
        const H = Math.max(320, rect.height);
        if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
          canvas.width = Math.round(W * dpr);
          canvas.height = Math.round(H * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Background architectural sky/studio backdrop
        const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
        if (isDark) {
          bgGrad.addColorStop(0, '#050a11');
          bgGrad.addColorStop(0.55, '#08111c');
          bgGrad.addColorStop(1, '#04080e');
        } else {
          bgGrad.addColorStop(0, '#eef3ff');
          bgGrad.addColorStop(0.55, '#e5ecfb');
          bgGrad.addColorStop(1, '#dce5f8');
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // Subtle ambient center glow
        const halo = ctx.createRadialGradient(W * 0.5, H * 0.46, 20, W * 0.5, H * 0.48, Math.max(W, H) * 0.58);
        if (isDark) {
          halo.addColorStop(0, 'rgba(34,211,238,0.09)');
          halo.addColorStop(0.5, 'rgba(120,240,56,0.04)');
          halo.addColorStop(1, 'rgba(0,0,0,0)');
        } else {
          halo.addColorStop(0, 'rgba(255,255,255,0.82)');
          halo.addColorStop(0.65, 'rgba(219,234,254,0.22)');
          halo.addColorStop(1, 'rgba(199,210,254,0)');
        }
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, W, H);

        // Camera projection helpers
        const cosY = Math.cos(cam.yaw);
        const sinY = Math.sin(cam.yaw);
        const cosP = Math.cos(cam.pitch);
        const sinP = Math.sin(cam.pitch);
        const baseScale = Math.min(W, H) * 0.345 * cam.zoom;
        const originX = W * 0.5;
        const originY = H * 0.51;

        const project = (x: number, y: number, z: number): Proj => {
          const lx = x - cam.panX;
          const lz = z - cam.panZ;
          const rx = lx * cosY - lz * sinY;
          const rz = lx * sinY + lz * cosY;
          const ry = y * cosP - rz * sinP;
          const depth = y * sinP + rz * cosP;
          const persp = 1 / (1 + depth * 0.055);
          const sc = baseScale * persp;
          return {
            sx: originX + rx * sc,
            sy: originY - ry * sc,
            depth,
            scale: sc,
          };
        };

        const drawPoly = (
          pts: Vec3[],
          fill: string | CanvasGradient,
          stroke?: string,
          lineWidth = 1,
        ) => {
          const p = pts.map((v) => project(v.x, v.y, v.z));
          ctx.beginPath();
          ctx.moveTo(p[0].sx, p[0].sy);
          for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].sx, p[i].sy);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lineWidth;
            ctx.stroke();
          }
          return p;
        };

        // Draw a 3D axis-aligned box with automatic face depth sorting
        const drawBox3D = (
          cx: number,
          cy: number,
          cz: number,
          w: number,
          h: number,
          d: number,
          opts: {
            top: string;
            left: string;
            right: string;
            front?: string;
            back?: string;
            stroke?: string;
            lineWidth?: number;
          },
        ) => {
          const hw = w / 2;
          const hd = d / 2;
          const y0 = cy;
          const y1 = cy + h;

          const v: Vec3[] = [
            { x: cx - hw, y: y0, z: cz - hd }, // 0 back-left-bot
            { x: cx + hw, y: y0, z: cz - hd }, // 1 back-right-bot
            { x: cx + hw, y: y0, z: cz + hd }, // 2 front-right-bot
            { x: cx - hw, y: y0, z: cz + hd }, // 3 front-left-bot
            { x: cx - hw, y: y1, z: cz - hd }, // 4 back-left-top
            { x: cx + hw, y: y1, z: cz - hd }, // 5 back-right-top
            { x: cx + hw, y: y1, z: cz + hd }, // 6 front-right-top
            { x: cx - hw, y: y1, z: cz + hd }, // 7 front-left-top
          ];

          const faces: Array<{ idx: [number, number, number, number]; color: string }> = [
            { idx: [4, 5, 6, 7], color: opts.top }, // top
            { idx: [0, 3, 7, 4], color: opts.left }, // -x
            { idx: [1, 2, 6, 5], color: opts.right }, // +x
            { idx: [3, 2, 6, 7], color: opts.front ?? opts.right }, // +z
            { idx: [0, 1, 5, 4], color: opts.back ?? opts.left }, // -z
          ];

          // Sort faces far-to-near using projected centroid depth
          const sorted = faces
            .map((f) => {
              const pts = f.idx.map((i) => v[i]);
              const projPts = pts.map((p) => project(p.x, p.y, p.z));
              const avgDepth = (projPts[0].depth + projPts[1].depth + projPts[2].depth + projPts[3].depth) * 0.25;
              return { projPts, color: f.color, depth: avgDepth };
            })
            .sort((a, b) => a.depth - b.depth);

          // Draw only the 3 closest faces + top for clean solid prism (skip bottom)
          for (const f of sorted.slice(-4)) {
            ctx.beginPath();
            ctx.moveTo(f.projPts[0].sx, f.projPts[0].sy);
            ctx.lineTo(f.projPts[1].sx, f.projPts[1].sy);
            ctx.lineTo(f.projPts[2].sx, f.projPts[2].sy);
            ctx.lineTo(f.projPts[3].sx, f.projPts[3].sy);
            ctx.closePath();
            ctx.fillStyle = f.color;
            ctx.fill();
            if (opts.stroke) {
              ctx.strokeStyle = opts.stroke;
              ctx.lineWidth = opts.lineWidth ?? 0.8;
              ctx.stroke();
            }
          }
        };

        // Draw a vertical 3D cylinder (bioreactors, columns, centrifuges)
        const drawCylinder3D = (
          cx: number,
          cy: number,
          cz: number,
          radius: number,
          height: number,
          colors: { sideDark: string; sideMid: string; sideHi: string; top: string; rim?: string },
          alpha = 1,
        ) => {
          const pBot = project(cx, cy, cz);
          const pTop = project(cx, cy + height, cz);
          const rx = radius * pBot.scale;
          const ry = Math.max(2, rx * Math.abs(sinP) * 0.92);

          ctx.save();
          ctx.globalAlpha = alpha;

          const grad = ctx.createLinearGradient(pBot.sx - rx, 0, pBot.sx + rx, 0);
          grad.addColorStop(0, colors.sideDark);
          grad.addColorStop(0.32, colors.sideHi);
          grad.addColorStop(0.68, colors.sideMid);
          grad.addColorStop(1, colors.sideDark);

          ctx.beginPath();
          ctx.ellipse(pBot.sx, pBot.sy, rx, ry, 0, 0, Math.PI);
          ctx.lineTo(pTop.sx - rx, pTop.sy);
          ctx.ellipse(pTop.sx, pTop.sy, rx, ry, 0, Math.PI, 0, true);
          ctx.closePath();
          ctx.fillStyle = grad;
          ctx.fill();
          if (colors.rim) {
            ctx.strokeStyle = colors.rim;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }

          // Top cap ellipse
          ctx.beginPath();
          ctx.ellipse(pTop.sx, pTop.sy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fillStyle = colors.top;
          ctx.fill();
          if (colors.rim) {
            ctx.strokeStyle = colors.rim;
            ctx.lineWidth = 0.95;
            ctx.stroke();
          }
          ctx.restore();
        };

        const drawFloorShadow = (x: number, z: number, rxWorld: number, rzWorld: number, alpha = 0.24) => {
          const p = project(x, 0.002, z);
          const rx = rxWorld * p.scale;
          const ry = Math.max(2, rzWorld * p.scale * Math.abs(sinP));
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(p.sx, p.sy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fillStyle = isDark ? `rgba(0,0,0,${alpha * 1.45})` : `rgba(30,58,118,${alpha * 0.65})`;
          ctx.fill();
          ctx.restore();
        };

        // ============================================================
        // 1. CAMPUS ARCHITECTURAL GROUND SLAB, LANDSCAPE & ROAD APRON
        // ============================================================
        // Outer campus yard slab
        drawBox3D(0.28, -0.075, 0.0, 4.45, 0.075, 2.75, {
          top: isDark ? '#09121e' : '#f8faff',
          left: isDark ? '#050b13' : '#cfdcf2',
          right: isDark ? '#070e18' : '#dde6f7',
          front: isDark ? '#060c15' : '#d5e0f4',
          back: isDark ? '#050a12' : '#cfdcf2',
          stroke: isDark ? 'rgba(56,189,248,0.16)' : 'rgba(148,163,184,0.32)',
          lineWidth: 1,
        });

        // Subtle landscaped lawn strips along the back-left & back-right perimeter (Stowbay architectural charm!)
        drawPoly(
          [
            { x: -1.86, y: 0.003, z: -1.32 },
            { x: 1.56, y: 0.003, z: -1.32 },
            { x: 1.56, y: 0.003, z: -1.07 },
            { x: -1.86, y: 0.003, z: -1.07 },
          ],
          isDark ? 'rgba(16,185,129,0.12)' : 'rgba(134,239,172,0.35)',
        );

        // Exterior Cold-Chain Loading Apron & Asphalt Road (Right side x=1.56..2.46)
        drawPoly(
          [
            { x: 1.56, y: 0.004, z: -1.25 },
            { x: 2.46, y: 0.004, z: -1.25 },
            { x: 2.46, y: 0.004, z: 1.32 },
            { x: 1.56, y: 0.004, z: 1.32 },
          ],
          isDark ? '#0d1726' : '#e6edf8',
          isDark ? 'rgba(56,189,248,0.18)' : 'rgba(148,163,184,0.3)',
          1,
        );

        // Cold-chain truck parking bay yellow outline outside Suite 6
        drawPoly(
          [
            { x: 1.7, y: 0.007, z: 0.28 },
            { x: 2.34, y: 0.007, z: 0.28 },
            { x: 2.34, y: 0.007, z: 0.86 },
            { x: 1.7, y: 0.007, z: 0.86 },
          ],
          isDark ? 'rgba(250,204,21,0.06)' : 'rgba(250,204,21,0.12)',
          isDark ? 'rgba(250,204,21,0.65)' : '#eab308',
          1.4,
        );

        // Secondary reserve truck bay outside Suite 3
        drawPoly(
          [
            { x: 1.7, y: 0.007, z: -0.84 },
            { x: 2.34, y: 0.007, z: -0.84 },
            { x: 2.34, y: 0.007, z: -0.28 },
            { x: 1.7, y: 0.007, z: -0.28 },
          ],
          isDark ? 'rgba(34,211,238,0.04)' : 'rgba(59,130,246,0.05)',
          isDark ? 'rgba(34,211,238,0.35)' : 'rgba(59,130,246,0.32)',
          1.1,
        );

        // Raised Cleanroom Building Floor Platform (-1.56..1.56 x -1.04..1.04)
        drawBox3D(0.0, 0.0, 0.0, 3.12, 0.032, 2.1, {
          top: isDark ? '#0b1623' : '#ffffff',
          left: isDark ? '#0a1929' : '#cbd8ef',
          right: isDark ? '#0f2236' : '#dbe5f7',
          front: isDark ? '#0e1e30' : '#d2ddf3',
          back: isDark ? '#0a1624' : '#cbd8ef',
          stroke: isDark ? 'rgba(120,240,56,0.28)' : 'rgba(59,130,246,0.25)',
          lineWidth: 1.2,
        });

        // Cleanroom architectural floor grid
        ctx.save();
        ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(148,163,184,0.18)';
        ctx.lineWidth = 0.8;
        for (let gx = -1.5; gx <= 1.51; gx += 0.25) {
          const a = project(gx, 0.034, -1.03);
          const b = project(gx, 0.034, 1.03);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
        for (let gz = -1.0; gz <= 1.01; gz += 0.25) {
          const a = project(-1.54, 0.034, gz);
          const b = project(1.54, 0.034, gz);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
        ctx.restore();

        // Central Cleanroom AGV Spine Corridor (z = -0.14..0.14)
        drawPoly(
          [
            { x: -1.52, y: 0.035, z: -0.14 },
            { x: 1.52, y: 0.035, z: -0.14 },
            { x: 1.52, y: 0.035, z: 0.14 },
            { x: -1.52, y: 0.035, z: 0.14 },
          ],
          isDark ? 'rgba(34,211,238,0.07)' : 'rgba(59,130,246,0.06)',
          isDark ? 'rgba(34,211,238,0.24)' : 'rgba(59,130,246,0.22)',
          1,
        );

        // Animated dashed AGV lane center guide
        ctx.save();
        const laneA = project(-1.44, 0.037, 0.0);
        const laneB = project(1.44, 0.037, 0.0);
        ctx.beginPath();
        ctx.moveTo(laneA.sx, laneA.sy);
        ctx.lineTo(laneB.sx, laneB.sy);
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -simT * 24;
        ctx.strokeStyle = isDark ? 'rgba(120,240,56,0.45)' : 'rgba(37,99,235,0.38)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // ============================================================
        // 2. SIX CLEANROOM SUITE FLOOR ZONES & SELECTION HIGHLIGHTS
        // ============================================================
        const hitTargets: HitTarget[] = [];

        FACILITY_SUITES.forEach((suite: FacilitySuite) => {
          const isSelected = curSel?.kind === 'suite' && curSel.id === suite.id;
          const isHovered = hoveredEntityRef.current?.kind === 'suite' && hoveredEntityRef.current.id === suite.id;
          const hw = suite.w / 2;
          const hd = suite.d / 2;

          drawPoly(
            [
              { x: suite.cx - hw, y: 0.038, z: suite.cz - hd },
              { x: suite.cx + hw, y: 0.038, z: suite.cz - hd },
              { x: suite.cx + hw, y: 0.038, z: suite.cz + hd },
              { x: suite.cx - hw, y: 0.038, z: suite.cz + hd },
            ],
            isSelected
              ? hexAlpha(suite.accent, isDark ? 0.2 : 0.16)
              : isHovered
                ? hexAlpha(suite.accent, isDark ? 0.13 : 0.11)
                : isDark
                  ? hexAlpha(suite.accent, 0.065)
                  : hexAlpha(suite.accent, 0.055),
            isSelected
              ? suite.accent
              : isHovered
                ? hexAlpha(suite.accent, 0.9)
                : hexAlpha(suite.accent, isDark ? 0.45 : 0.48),
            isSelected ? 2.4 : isHovered ? 1.8 : 1.15,
          );

          // Record suite floor center hit target (large soft radius, lowest priority behind operators/AGVs)
          const pCenter = project(suite.cx, 0.04, suite.cz);
          hitTargets.push({
            kind: 'suite',
            id: suite.id,
            sx: pCenter.sx,
            sy: pCenter.sy,
            r: Math.max(38, suite.w * 0.44 * pCenter.scale),
            depth: pCenter.depth - 10, // lower priority than operators/AGVs
          });
        });

        // ============================================================
        // 3. BUILD DEPTH-SORTED 3D SCENE ITEMS (WALLS, EQUIPMENT, TREES, OPERATORS, AGVS, TRUCK)
        // ============================================================
        const items: RenderItem[] = [];

        const pushItem = (x: number, y: number, z: number, draw: () => void) => {
          items.push({ depth: project(x, y, z).depth, draw });
        };

        // --- A. Architectural Trees along Campus Perimeter (Stowbay diorama polish) ---
        const trees = [
          { x: -1.72, z: -1.18, s: 1.0 },
          { x: -1.18, z: -1.21, s: 0.78 },
          { x: 0.58, z: -1.2, s: 0.92 },
          { x: 1.24, z: -1.19, s: 1.08 },
          { x: -1.76, z: 0.88, s: 0.86 },
        ];
        trees.forEach((tr) => {
          pushItem(tr.x, 0.14, tr.z, () => {
            drawFloorShadow(tr.x, tr.z, 0.11 * tr.s, 0.11 * tr.s, 0.22);
            drawCylinder3D(tr.x, 0.0, tr.z, 0.022 * tr.s, 0.11 * tr.s, {
              sideDark: '#5c4033',
              sideMid: '#7c5542',
              sideHi: '#8d634d',
              top: '#7c5542',
            });
            const p = project(tr.x, 0.21 * tr.s, tr.z);
            const r = 0.1 * tr.s * p.scale;
            const g = ctx.createRadialGradient(p.sx - r * 0.3, p.sy - r * 0.35, r * 0.1, p.sx, p.sy, r);
            if (isDark) {
              g.addColorStop(0, '#34d399');
              g.addColorStop(0.65, '#059669');
              g.addColorStop(1, '#064e3b');
            } else {
              g.addColorStop(0, '#6ee7b7');
              g.addColorStop(0.55, '#22c55e');
              g.addColorStop(1, '#15803d');
            }
            ctx.beginPath();
            ctx.ellipse(p.sx, p.sy, r * 0.88, r * 1.05, 0, 0, Math.PI * 2);
            ctx.fillStyle = g;
            ctx.fill();
          });
        });

        // --- B. Low-Profile Glass Cleanroom Partition Back-Walls & Corner Pillars ---
        FACILITY_SUITES.forEach((suite) => {
          const hw = suite.w / 2;
          const hd = suite.d / 2;
          const wallH = 0.22;
          const glassFill = isDark ? hexAlpha(suite.accent, 0.08) : 'rgba(219,234,254,0.44)';
          const glassEdge = isDark ? hexAlpha(suite.accent, 0.42) : hexAlpha(suite.accent, 0.58);

          // Back glass wall (-z)
          pushItem(suite.cx, wallH * 0.5, suite.cz - hd, () => {
            drawPoly(
              [
                { x: suite.cx - hw, y: 0.036, z: suite.cz - hd },
                { x: suite.cx + hw, y: 0.036, z: suite.cz - hd },
                { x: suite.cx + hw, y: 0.036 + wallH, z: suite.cz - hd },
                { x: suite.cx - hw, y: 0.036 + wallH, z: suite.cz - hd },
              ],
              glassFill,
              glassEdge,
              1.1,
            );
          });

          // Corner stainless mullions
          const corners = [
            { x: suite.cx - hw, z: suite.cz - hd },
            { x: suite.cx + hw, z: suite.cz - hd },
            { x: suite.cx - hw, z: suite.cz + hd },
            { x: suite.cx + hw, z: suite.cz + hd },
          ];
          corners.forEach((c) => {
            pushItem(c.x, 0.1, c.z, () => {
              drawBox3D(c.x, 0.035, c.z, 0.022, 0.18, 0.022, {
                top: suite.accent,
                left: isDark ? '#334155' : '#94a3b8',
                right: isDark ? '#475569' : '#cbd5e1',
              });
            });
          });
        });

        // --- C. BESPOKE 3D MANUFACTURING EQUIPMENT INSIDE EACH SUITE ---

        // SUITE 1: UPSTREAM CELL CULTURE (Cryo Freezer, Biosafety Hood, Shake Flask Table, Rocking 50L Wave Bag)
        // Cryo freezer (-1.33, -0.78)
        pushItem(-1.33, 0.16, -0.8, () => {
          drawFloorShadow(-1.33, -0.8, 0.12, 0.1, 0.25);
          drawBox3D(-1.33, 0.035, -0.8, 0.18, 0.3, 0.16, {
            top: isDark ? '#334155' : '#e2e8f0',
            left: isDark ? '#1e293b' : '#cbd5e1',
            right: isDark ? '#273549' : '#f1f5f9',
            front: isDark ? '#1e293b' : '#dbe4f0',
            stroke: isDark ? 'rgba(56,189,248,0.4)' : 'rgba(100,116,139,0.4)',
          });
          // Glowing -150C blue readout dot
          const pLed = project(-1.33, 0.28, -0.718);
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(pLed.sx, pLed.sy, Math.max(2, 2.4 * cam.zoom), 0, Math.PI * 2);
          ctx.fill();
        });

        // Laminar Biosafety Hood (-1.04, -0.78)
        pushItem(-1.04, 0.16, -0.78, () => {
          drawFloorShadow(-1.04, -0.78, 0.19, 0.12, 0.24);
          // Base bench
          drawBox3D(-1.04, 0.035, -0.78, 0.32, 0.12, 0.18, {
            top: isDark ? '#1e293b' : '#f8fafc',
            left: isDark ? '#0f172a' : '#cbd5e1',
            right: isDark ? '#1e293b' : '#e2e8f0',
            stroke: isDark ? 'rgba(148,163,184,0.3)' : 'rgba(148,163,184,0.45)',
          });
          // Glowing sterile glass cabinet upper chamber
          drawBox3D(-1.04, 0.155, -0.78, 0.3, 0.16, 0.16, {
            top: isDark ? '#22d3ee' : '#38bdf8',
            left: isDark ? 'rgba(34,211,238,0.22)' : 'rgba(186,230,253,0.68)',
            right: isDark ? 'rgba(120,240,56,0.18)' : 'rgba(224,242,254,0.75)',
            front: isDark ? 'rgba(56,189,248,0.16)' : 'rgba(240,249,255,0.65)',
            stroke: isDark ? 'rgba(120,240,56,0.6)' : '#0284c7',
          });
          // Tiny swirling pink shake flasks inside hood
          for (let f = -1; f <= 1; f++) {
            const pF = project(-1.04 + f * 0.08, 0.18, -0.78);
            ctx.fillStyle = '#fb7185';
            ctx.beginPath();
            ctx.arc(pF.sx, pF.sy, Math.max(2.2, 2.8 * cam.zoom), 0, Math.PI * 2);
            ctx.fill();
          }
        });

        // Rocking 50 L Wave Bag Bioreactor (-0.82, -0.52)
        pushItem(-0.82, 0.14, -0.52, () => {
          drawFloorShadow(-0.82, -0.52, 0.16, 0.14, 0.25);
          drawBox3D(-0.82, 0.035, -0.52, 0.26, 0.11, 0.2, {
            top: isDark ? '#334155' : '#e2e8f0',
            left: isDark ? '#1e293b' : '#cbd5e1',
            right: isDark ? '#283548' : '#f1f5f9',
            stroke: isDark ? 'rgba(148,163,184,0.35)' : 'rgba(100,116,139,0.35)',
          });
          // Rocking pillow bag animation
          const tilt = Math.sin(simT * 2.6) * 0.032;
          const yL = 0.155 + tilt;
          const yR = 0.155 - tilt;
          drawPoly(
            [
              { x: -0.94, y: yL, z: -0.6 },
              { x: -0.7, y: yR, z: -0.6 },
              { x: -0.7, y: yR, z: -0.44 },
              { x: -0.94, y: yL, z: -0.44 },
            ],
            isDark ? 'rgba(120,240,56,0.52)' : 'rgba(34,197,94,0.55)',
            '#78f038',
            1.4,
          );
          drawPoly(
            [
              { x: -0.92, y: yL + 0.045, z: -0.58 },
              { x: -0.72, y: yR + 0.045, z: -0.58 },
              { x: -0.72, y: yR + 0.045, z: -0.46 },
              { x: -0.92, y: yL + 0.045, z: -0.46 },
            ],
            isDark ? 'rgba(224,242,254,0.34)' : 'rgba(255,255,255,0.75)',
            isDark ? 'rgba(255,255,255,0.45)' : '#16a34a',
            1,
          );
        });

        // SUITE 2: 12,000 L BIOREACTOR HALL (Hero Towering Bioreactor + Seed Reactor + SCADA HMI)
        // Secondary 2,000 L Seed Reactor (-0.28, -0.62)
        pushItem(-0.28, 0.22, -0.62, () => {
          drawFloorShadow(-0.28, -0.62, 0.13, 0.13, 0.3);
          drawCylinder3D(-0.28, 0.05, -0.62, 0.1, 0.34, {
            sideDark: isDark ? '#1e293b' : '#94a3b8',
            sideMid: isDark ? '#475569' : '#cbd5e1',
            sideHi: isDark ? '#94a3b8' : '#f8fafc',
            top: isDark ? '#64748b' : '#e2e8f0',
            rim: isDark ? 'rgba(34,211,238,0.5)' : 'rgba(71,85,105,0.45)',
          });
          // Glowing green liquid level window
          drawCylinder3D(
            -0.28,
            0.12,
            -0.62,
            0.102,
            0.15,
            {
              sideDark: '#059669',
              sideMid: '#10b981',
              sideHi: '#78f038',
              top: '#78f038',
            },
            0.65,
          );
        });

        // Hero 12,000 L Stirred-Tank Bioreactor (0.04, -0.58)
        pushItem(0.04, 0.32, -0.58, () => {
          drawFloorShadow(0.04, -0.58, 0.24, 0.24, 0.35);
          // Stainless base skirt
          drawCylinder3D(0.04, 0.04, -0.58, 0.175, 0.08, {
            sideDark: isDark ? '#1e293b' : '#64748b',
            sideMid: isDark ? '#334155' : '#94a3b8',
            sideHi: isDark ? '#64748b' : '#e2e8f0',
            top: isDark ? '#475569' : '#cbd5e1',
          });
          // Glass + live emerald culture chamber with spinning impeller
          drawCylinder3D(
            0.04,
            0.12,
            -0.58,
            0.17,
            0.34,
            {
              sideDark: isDark ? '#065f46' : '#059669',
              sideMid: isDark ? '#10b981' : '#34d399',
              sideHi: '#78f038',
              top: '#22d3ee',
              rim: isDark ? 'rgba(120,240,56,0.75)' : '#0d9488',
            },
            0.78,
          );
          // Animated impeller shaft + spinning blades visible through sight window
          const shaftTop = project(0.04, 0.48, -0.58);
          const shaftBot = project(0.04, 0.15, -0.58);
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = Math.max(1.5, 2.2 * cam.zoom);
          ctx.beginPath();
          ctx.moveTo(shaftTop.sx, shaftTop.sy);
          ctx.lineTo(shaftBot.sx, shaftBot.sy);
          ctx.stroke();

          // 2 spinning impeller tiers + rising O2 bubbles
          for (let tier = 0; tier < 2; tier++) {
            const ty = 0.2 + tier * 0.13;
            const bladeSpan = Math.cos(simT * 5.2 + tier * 1.4) * 0.12;
            const pL = project(0.04 - bladeSpan, ty, -0.58);
            const pR = project(0.04 + bladeSpan, ty, -0.58);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(2, 3 * cam.zoom);
            ctx.beginPath();
            ctx.moveTo(pL.sx, pL.sy);
            ctx.lineTo(pR.sx, pR.sy);
            ctx.stroke();
          }
          for (let b = 0; b < 6; b++) {
            const prog = ((simT * 0.55 + b * 0.17) % 1);
            const bx = 0.04 + Math.sin(b * 2.1 + simT * 2) * 0.09;
            const bz = -0.58 + Math.cos(b * 1.7 + simT * 2) * 0.09;
            const pb = project(bx, 0.13 + prog * 0.3, bz);
            ctx.fillStyle = 'rgba(255,255,255,0.82)';
            ctx.beginPath();
            ctx.arc(pb.sx, pb.sy, Math.max(1.5, 2.1 * cam.zoom), 0, Math.PI * 2);
            ctx.fill();
          }

          // Top stainless dome collar + agitator motor
          drawCylinder3D(0.04, 0.46, -0.58, 0.178, 0.07, {
            sideDark: isDark ? '#1e293b' : '#64748b',
            sideMid: isDark ? '#475569' : '#cbd5e1',
            sideHi: isDark ? '#cbd5e1' : '#ffffff',
            top: isDark ? '#94a3b8' : '#f1f5f9',
            rim: isDark ? 'rgba(34,211,238,0.65)' : 'rgba(51,65,85,0.45)',
          });
          drawCylinder3D(0.04, 0.53, -0.58, 0.055, 0.09, {
            sideDark: '#0f172a',
            sideMid: '#2563eb',
            sideHi: '#38bdf8',
            top: '#78f038',
          });
        });

        // Bioreactor SCADA HMI Console (0.31, -0.56)
        pushItem(0.31, 0.14, -0.56, () => {
          drawBox3D(0.31, 0.035, -0.56, 0.12, 0.25, 0.12, {
            top: isDark ? '#334155' : '#cbd5e1',
            left: isDark ? '#1e293b' : '#94a3b8',
            right: isDark ? '#273549' : '#e2e8f0',
            front: isDark ? '#0ea5e9' : '#2563eb',
            stroke: isDark ? '#22d3ee' : '#1d4ed8',
          });
        });

        // SUITE 3: HARVEST & CHROMATOGRAPHY (Centrifuge + 3 Resin Columns + Viral Nanofilter)
        // Spinning Harvest Centrifuge (0.76, -0.66)
        pushItem(0.76, 0.15, -0.66, () => {
          drawFloorShadow(0.76, -0.66, 0.13, 0.13, 0.28);
          drawCylinder3D(0.76, 0.04, -0.66, 0.11, 0.22, {
            sideDark: isDark ? '#312e81' : '#6366f1',
            sideMid: isDark ? '#4f46e5' : '#818cf8',
            sideHi: isDark ? '#a78bfa' : '#c7d2fe',
            top: isDark ? '#7c3aed' : '#a5b4fc',
            rim: '#a78bfa',
          });
          // Spinning rotor indicator bar on top
          const pC = project(0.76, 0.265, -0.66);
          const spinA = simT * 6.5;
          const r = 0.08 * pC.scale;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(pC.sx - Math.cos(spinA) * r, pC.sy - Math.sin(spinA) * r * 0.5);
          ctx.lineTo(pC.sx + Math.cos(spinA) * r, pC.sy + Math.sin(spinA) * r * 0.5);
          ctx.stroke();
        });

        // Three Tall Chromatography Columns (Pro A, QSFF, CEX)
        const colCols = ['#78f038', '#22d3ee', '#a78bfa'];
        colCols.forEach((accentCol, idx) => {
          const cx = 0.99 + idx * 0.14;
          const cz = -0.66;
          pushItem(cx, 0.22, cz, () => {
            drawFloorShadow(cx, cz, 0.06, 0.06, 0.22);
            // Glass resin column
            drawCylinder3D(
              cx,
              0.04,
              cz,
              0.048,
              0.36,
              {
                sideDark: isDark ? '#1e293b' : '#cbd5e1',
                sideMid: isDark ? '#334155' : '#e2e8f0',
                sideHi: isDark ? '#64748b' : '#ffffff',
                top: accentCol,
                rim: hexAlpha(accentCol, 0.8),
              },
              0.84,
            );
            // Animated descending protein elution band!
            const bandProg = ((simT * 0.42 + idx * 0.33) % 1);
            const bandY = 0.34 - bandProg * 0.24;
            drawCylinder3D(
              cx,
              bandY,
              cz,
              0.05,
              0.048,
              {
                sideDark: accentCol,
                sideMid: accentCol,
                sideHi: '#ffffff',
                top: '#ffffff',
              },
              0.92,
            );
          });
        });

        // Horizontal 20 nm Viral Nanofilter Skid (1.06, -0.38)
        pushItem(1.06, 0.1, -0.38, () => {
          drawFloorShadow(1.06, -0.38, 0.18, 0.09, 0.2);
          drawBox3D(1.06, 0.035, -0.38, 0.32, 0.12, 0.11, {
            top: isDark ? '#facc15' : '#eab308',
            left: isDark ? '#334155' : '#94a3b8',
            right: isDark ? '#475569' : '#e2e8f0',
            front: isDark ? '#1e293b' : '#f1f5f9',
            stroke: '#facc15',
          });
        });

        // SUITE 4: TFF & BULK DRUG SUBSTANCE (TFF Membrane Skid + 2 Glowing Bulk DS Totes)
        pushItem(-1.14, 0.18, 0.52, () => {
          drawFloorShadow(-1.14, 0.52, 0.2, 0.16, 0.26);
          drawBox3D(-1.14, 0.035, 0.52, 0.34, 0.26, 0.22, {
            top: isDark ? '#10b981' : '#34d399',
            left: isDark ? '#0f172a' : '#94a3b8',
            right: isDark ? '#1e293b' : '#cbd5e1',
            front: isDark ? '#134e4a' : '#d1fae5',
            stroke: '#10b981',
          });
          // Animated horizontal cross-flow lines on front face
          const pulse = (simT * 0.9) % 1;
          const pA = project(-1.28 + pulse * 0.24, 0.18, 0.635);
          ctx.fillStyle = '#78f038';
          ctx.beginPath();
          ctx.arc(pA.sx, pA.sy, Math.max(2.2, 3 * cam.zoom), 0, Math.PI * 2);
          ctx.fill();
        });

        // Two Bulk Drug Substance Sterile Bag Totes (-0.82, 0.45 & 0.68)
        [0.44, 0.66].forEach((tz, idx) => {
          pushItem(-0.82, 0.12, tz, () => {
            drawFloorShadow(-0.82, tz, 0.1, 0.1, 0.24);
            drawBox3D(-0.82, 0.035, tz, 0.16, 0.17, 0.15, {
              top: isDark ? 'rgba(120,240,56,0.72)' : '#4ade80',
              left: isDark ? '#065f46' : '#10b981',
              right: isDark ? '#047857' : '#34d399',
              front: isDark ? 'rgba(16,185,129,0.78)' : '#6ee7b7',
              stroke: '#78f038',
            });
            // Top sanitary port cap
            const pCap = project(-0.82, 0.22 + Math.sin(simT * 3 + idx) * 0.005, tz);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(pCap.sx, pCap.sy, Math.max(2, 2.8 * cam.zoom), 0, Math.PI * 2);
            ctx.fill();
          });
        });

        // SUITE 5: GRADE A FILL & VISION QC (Aseptic Robotic Isolator + Optical Laser Scanner Arch)
        // Robotic Syringe Filling Isolator (-0.12, 0.54)
        pushItem(-0.12, 0.18, 0.54, () => {
          drawFloorShadow(-0.12, 0.54, 0.28, 0.16, 0.28);
          // Stainless sterile base
          drawBox3D(-0.12, 0.035, 0.54, 0.48, 0.11, 0.22, {
            top: isDark ? '#1e293b' : '#f1f5f9',
            left: isDark ? '#0f172a' : '#cbd5e1',
            right: isDark ? '#1e293b' : '#e2e8f0',
            stroke: isDark ? 'rgba(56,189,248,0.45)' : 'rgba(148,163,184,0.45)',
          });
          // Moving miniature syringes gliding across isolator belt
          for (let s = 0; s < 5; s++) {
            const u = ((simT * 0.28 + s * 0.2) % 1);
            const sx = -0.32 + u * 0.4;
            const ps = project(sx, 0.165, 0.54);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(1.8, 2.4 * cam.zoom);
            ctx.beginPath();
            ctx.moveTo(ps.sx, ps.sy);
            ctx.lineTo(ps.sx, ps.sy - 8 * cam.zoom);
            ctx.stroke();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(ps.sx, ps.sy - 5 * cam.zoom, Math.max(1.5, 2 * cam.zoom), 0, Math.PI * 2);
            ctx.fill();
          }
          // Translucent Grade A glass hood enclosure
          drawBox3D(-0.12, 0.145, 0.54, 0.46, 0.17, 0.2, {
            top: isDark ? 'rgba(56,189,248,0.34)' : 'rgba(186,230,253,0.62)',
            left: isDark ? 'rgba(56,189,248,0.16)' : 'rgba(224,242,254,0.52)',
            right: isDark ? 'rgba(56,189,248,0.22)' : 'rgba(240,249,255,0.55)',
            front: isDark ? 'rgba(56,189,248,0.12)' : 'rgba(255,255,255,0.35)',
            stroke: '#38bdf8',
          });
          // Animated robotic fill needle pulsing vertically inside isolator
          const needleY = 0.24 + Math.sin(simT * 5.4) * 0.035;
          const pNeedleTop = project(-0.12, 0.3, 0.54);
          const pNeedleTip = project(-0.12, needleY, 0.54);
          ctx.strokeStyle = '#78f038';
          ctx.lineWidth = Math.max(2, 2.6 * cam.zoom);
          ctx.beginPath();
          ctx.moveTo(pNeedleTop.sx, pNeedleTop.sy);
          ctx.lineTo(pNeedleTip.sx, pNeedleTip.sy);
          ctx.stroke();
        });

        // Optical Vision QC Scanner Arch (0.28, 0.54)
        pushItem(0.28, 0.16, 0.54, () => {
          drawFloorShadow(0.28, 0.54, 0.14, 0.14, 0.26);
          drawBox3D(0.28, 0.035, 0.54, 0.22, 0.24, 0.2, {
            top: isDark ? '#0284c7' : '#2563eb',
            left: isDark ? '#0f172a' : '#94a3b8',
            right: isDark ? '#1e293b' : '#cbd5e1',
            front: isDark ? 'rgba(34,211,238,0.25)' : 'rgba(191,219,254,0.72)',
            stroke: '#22d3ee',
          });
          // Sweeping cyan optical laser beam
          const sweep = Math.sin(simT * 6.0) * 0.06;
          const pSrc = project(0.28, 0.26, 0.54);
          const pHit = project(0.28 + sweep, 0.1, 0.54);
          ctx.strokeStyle = '#78f038';
          ctx.lineWidth = Math.max(1.5, 2.2 * cam.zoom);
          ctx.beginPath();
          ctx.moveTo(pSrc.sx, pSrc.sy);
          ctx.lineTo(pHit.sx, pHit.sy);
          ctx.stroke();
        });

        // SUITE 6: PEN ASSEMBLY & COLD DOCK (Autoinjector Assembly Track + Packaging Pallet)
        // Pen Assembly Line (0.94, 0.48)
        pushItem(0.94, 0.14, 0.48, () => {
          drawFloorShadow(0.94, 0.48, 0.24, 0.13, 0.26);
          drawBox3D(0.94, 0.035, 0.48, 0.42, 0.14, 0.18, {
            top: isDark ? '#334155' : '#e2e8f0',
            left: isDark ? '#1e293b' : '#cbd5e1',
            right: isDark ? '#273549' : '#f1f5f9',
            stroke: '#facc15',
          });
          // Moving assembled Cyltezo pens gliding down track
          for (let k = 0; k < 4; k++) {
            const u = ((simT * 0.3 + k * 0.25) % 1);
            const px = 0.76 + u * 0.36;
            const pA = project(px - 0.025, 0.185, 0.48);
            const pB = project(px + 0.025, 0.185, 0.48);
            ctx.strokeStyle = '#78f038';
            ctx.lineWidth = Math.max(2.5, 3.6 * cam.zoom);
            ctx.beginPath();
            ctx.moveTo(pA.sx, pA.sy);
            ctx.lineTo(pB.sx, pB.sy);
            ctx.stroke();
          }
          // Overhead gantry press snapping grip shells
          drawBox3D(0.94, 0.175, 0.48, 0.14, 0.12, 0.2, {
            top: '#facc15',
            left: isDark ? '#334155' : '#475569',
            right: isDark ? '#475569' : '#64748b',
            stroke: '#facc15',
          });
        });

        // Staging Cold-Chain Cartons inside Suite 6 dock (1.32, 0.62)
        pushItem(1.32, 0.11, 0.62, () => {
          drawFloorShadow(1.32, 0.62, 0.14, 0.12, 0.22);
          // Blue pallet base
          drawBox3D(1.32, 0.035, 0.62, 0.2, 0.03, 0.18, {
            top: '#2563eb',
            left: '#1d4ed8',
            right: '#3b82f6',
          });
          // 4 neat white-and-lime Cyltezo cartons stacked 2x2
          const offsets = [
            [-0.045, -0.04],
            [0.045, -0.04],
            [-0.045, 0.04],
            [0.045, 0.04],
          ];
          offsets.forEach(([ox, oz]) => {
            drawBox3D(1.32 + ox, 0.065, 0.62 + oz, 0.078, 0.085, 0.07, {
              top: '#ffffff',
              left: isDark ? '#cbd5e1' : '#e2e8f0',
              right: '#78f038',
              front: '#f8fafc',
              stroke: isDark ? 'rgba(120,240,56,0.7)' : '#16a34a',
            });
          });
        });

        // --- D. EXTERIOR REFRIGERATED COLD-CHAIN DELIVERY TRUCK (Stowbay signature docked truck!) ---
        pushItem(2.02, 0.2, 0.56, () => {
          drawFloorShadow(2.02, 0.56, 0.34, 0.18, 0.32);

          // Rear Cutaway Refrigerated Trailer (x = 1.74..2.12)
          // Floor & lower chassis
          drawBox3D(1.94, 0.055, 0.56, 0.42, 0.05, 0.26, {
            top: '#475569',
            left: '#1e293b',
            right: '#334155',
          });
          // Stacked Cyltezo cartons glowing inside cutaway trailer!
          for (let r = 0; r < 3; r++) {
            drawBox3D(1.83 + r * 0.1, 0.105, 0.56, 0.08, 0.13, 0.18, {
              top: '#78f038',
              left: '#e2e8f0',
              right: '#ffffff',
              front: '#f1f5f9',
              stroke: '#16a34a',
            });
          }
          // Translucent white/cyan refrigerated trailer outer shell
          drawBox3D(1.94, 0.105, 0.56, 0.42, 0.24, 0.26, {
            top: isDark ? '#e2e8f0' : '#ffffff',
            left: isDark ? 'rgba(226,232,240,0.42)' : 'rgba(255,255,255,0.62)',
            right: isDark ? 'rgba(148,163,184,0.35)' : 'rgba(241,245,249,0.58)',
            front: isDark ? 'rgba(56,189,248,0.18)' : 'rgba(219,234,254,0.42)',
            back: isDark ? 'rgba(226,232,240,0.45)' : 'rgba(248,250,252,0.7)',
            stroke: isDark ? '#38bdf8' : '#2563eb',
            lineWidth: 1.2,
          });
          // Rooftop 2-8C refrigeration unit
          drawBox3D(2.12, 0.345, 0.56, 0.07, 0.06, 0.14, {
            top: '#38bdf8',
            left: '#0284c7',
            right: '#0ea5e9',
          });

          // Truck Cab (front right x = 2.24, z = 0.56)
          drawBox3D(2.24, 0.06, 0.56, 0.17, 0.22, 0.24, {
            top: '#3b82f6',
            left: '#1d4ed8',
            right: '#2563eb',
            front: '#1e40af',
            stroke: '#60a5fa',
          });
          // Windshield glass
          drawBox3D(2.29, 0.17, 0.56, 0.08, 0.09, 0.2, {
            top: '#38bdf8',
            left: '#0ea5e9',
            right: '#bae6fd',
            front: '#7dd3fc',
          });
          // Wheels
          [1.82, 2.02, 2.24].forEach((wx) => {
            const pW = project(wx, 0.04, 0.7);
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(pW.sx, pW.sy, Math.max(3.5, 4.8 * cam.zoom), 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(pW.sx, pW.sy, Math.max(1.5, 2 * cam.zoom), 0, Math.PI * 2);
            ctx.fill();
          });

          // Floating truck cold-chain status tag
          const pTruckLbl = project(2.04, 0.47, 0.56);
          ctx.save();
          ctx.font = `700 ${Math.max(8, Math.round(9.5 * Math.min(1.2, cam.zoom)))}px ui-monospace, monospace`;
          const txt = 'REEFER · 2–8 °C';
          const tw = ctx.measureText(txt).width + 12;
          ctx.fillStyle = isDark ? 'rgba(6,14,24,0.88)' : 'rgba(255,255,255,0.94)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(pTruckLbl.sx - tw / 2, pTruckLbl.sy - 9, tw, 18, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isDark ? '#38bdf8' : '#1d4ed8';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, pTruckLbl.sx, pTruckLbl.sy);
          ctx.restore();
        });

        // --- E. 3 ANIMATED AUTONOMOUS CLEANROOM AGVs ---
        FACILITY_AGVS.forEach((agv: FacilityAgv) => {
          const m = agvPosRef.current[agv.id];
          if (!m) return;
          const isSelected = curSel?.kind === 'agv' && curSel.id === agv.id;
          const isHovered = hoveredEntityRef.current?.kind === 'agv' && hoveredEntityRef.current.id === agv.id;

          pushItem(m.x, 0.08, m.z, () => {
            drawFloorShadow(m.x, m.z, 0.11, 0.09, 0.3);

            // Selection / hover target ring
            if (isSelected || isHovered) {
              const pRing = project(m.x, 0.042, m.z);
              const pulse = 1 + Math.sin(simT * 5) * 0.08;
              ctx.save();
              ctx.strokeStyle = agv.accent;
              ctx.lineWidth = isSelected ? 2.6 : 1.6;
              ctx.beginPath();
              ctx.ellipse(pRing.sx, pRing.sy, 0.14 * pRing.scale * pulse, 0.085 * pRing.scale * pulse, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            // AGV low-profile chassis
            drawBox3D(m.x, 0.04, m.z, 0.14, 0.055, 0.11, {
              top: isDark ? '#1e293b' : '#f8fafc',
              left: isDark ? '#0f172a' : '#94a3b8',
              right: agv.accent,
              front: agv.accent,
              stroke: agv.accent,
            });

            // Cargo load sitting atop AGV
            drawBox3D(m.x, 0.095, m.z, 0.09, 0.068, 0.075, {
              top: agv.accent,
              left: isDark ? '#334155' : '#e2e8f0',
              right: isDark ? '#475569' : '#ffffff',
              front: isDark ? '#1e293b' : '#f1f5f9',
              stroke: '#ffffff',
            });

            const pHit = project(m.x, 0.1, m.z);
            hitTargets.push({
              kind: 'agv',
              id: agv.id,
              sx: pHit.sx,
              sy: pHit.sy,
              r: Math.max(16, 20 * cam.zoom),
              depth: pHit.depth + 4,
            });

            if (curShowLabels || isSelected || isHovered) {
              const pLbl = project(m.x, 0.24, m.z);
              ctx.save();
              ctx.font = `700 ${Math.max(8, Math.round(9 * Math.min(1.2, cam.zoom)))}px ui-monospace, monospace`;
              const tw = ctx.measureText(agv.id).width + 10;
              ctx.fillStyle = isSelected ? agv.accent : isDark ? 'rgba(6,13,22,0.88)' : 'rgba(255,255,255,0.94)';
              ctx.strokeStyle = agv.accent;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.roundRect(pLbl.sx - tw / 2, pLbl.sy - 8, tw, 15, 5);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = isSelected ? '#051108' : isDark ? '#f8fafc' : '#0f172a';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(agv.id, pLbl.sx, pLbl.sy);
              ctx.restore();
            }
          });
        });

        // --- F. 11 ARTICULATED ANIMATED 3D CLEANROOM OPERATORS ---
        CLEANROOM_OPERATORS.forEach((op: CleanroomOperator) => {
          const m = opPosRef.current[op.id];
          if (!m) return;
          const isSelected = curSel?.kind === 'operator' && curSel.id === op.id;
          const isHovered = hoveredEntityRef.current?.kind === 'operator' && hoveredEntityRef.current.id === op.id;
          const isPaused = curPaused.has(op.id);

          pushItem(m.x, 0.12, m.z, () => {
            drawFloorShadow(m.x, m.z, 0.068, 0.068, 0.34);

            // Active working or selection floor halo
            if (isSelected || isHovered || m.working) {
              const pRing = project(m.x, 0.04, m.z);
              const pulse = 1 + Math.sin(simT * 5.2) * 0.12;
              const ringR = (isSelected ? 0.115 : isHovered ? 0.095 : 0.072) * pRing.scale * pulse;
              ctx.save();
              ctx.strokeStyle = isPaused ? '#f59e0b' : op.suitColor;
              ctx.lineWidth = isSelected ? 2.5 : isHovered ? 1.8 : 1.1;
              ctx.globalAlpha = isSelected || isHovered ? 0.95 : 0.45;
              ctx.beginPath();
              ctx.ellipse(pRing.sx, pRing.sy, ringR, ringR * 0.56, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            // Articulated isometric cleanroom operator figure (sterile white bunny suit + colored visor/trim)
            const stride = m.working || isPaused ? 0 : Math.sin(m.walkPhase) * 0.018;
            const bob = m.working || isPaused ? Math.sin(m.workPhase) * 0.005 : Math.abs(Math.sin(m.walkPhase)) * 0.012;
            const pFoot = project(m.x, 0.04, m.z);
            const pHip = project(m.x, 0.115 + bob, m.z);
            const pShoulder = project(m.x, 0.195 + bob, m.z);
            const pHead = project(m.x, 0.245 + bob, m.z);
            const sc = pFoot.scale;

            const legW = Math.max(2.2, 0.019 * sc);
            const hipSpread = Math.max(2.2, 0.021 * sc);

            ctx.save();
            // Left & Right Cleanroom Boots + Legs (walking stride)
            ctx.lineCap = 'round';
            ctx.strokeStyle = isDark ? '#cbd5e1' : '#e2e8f0';
            ctx.lineWidth = legW;

            ctx.beginPath();
            ctx.moveTo(pHip.sx - hipSpread, pHip.sy);
            ctx.lineTo(pFoot.sx - hipSpread - stride * sc, pFoot.sy);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(pHip.sx + hipSpread, pHip.sy);
            ctx.lineTo(pFoot.sx + hipSpread + stride * sc, pFoot.sy);
            ctx.stroke();

            // Cleanroom Boot Covers (blue/dark sterile booties)
            ctx.fillStyle = '#0284c7';
            ctx.beginPath();
            ctx.arc(pFoot.sx - hipSpread - stride * sc, pFoot.sy, Math.max(1.8, 0.014 * sc), 0, Math.PI * 2);
            ctx.arc(pFoot.sx + hipSpread + stride * sc, pFoot.sy, Math.max(1.8, 0.014 * sc), 0, Math.PI * 2);
            ctx.fill();

            // Sterile White Bunny-Suit Torso Capsule
            const torsoW = Math.max(5.5, 0.056 * sc);
            const torsoH = Math.max(8, pHip.sy - pShoulder.sy + 3);
            const torsoGrad = ctx.createLinearGradient(pShoulder.sx - torsoW / 2, 0, pShoulder.sx + torsoW / 2, 0);
            torsoGrad.addColorStop(0, '#cbd5e1');
            torsoGrad.addColorStop(0.45, '#ffffff');
            torsoGrad.addColorStop(1, '#94a3b8');

            ctx.fillStyle = torsoGrad;
            ctx.strokeStyle = isDark ? 'rgba(15,23,42,0.55)' : 'rgba(51,65,85,0.35)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.roundRect(pShoulder.sx - torsoW / 2, pShoulder.sy - 1, torsoW, torsoH, Math.max(3, torsoW * 0.4));
            ctx.fill();
            ctx.stroke();

            // Colored GMP Role Chest/Shoulder Band
            ctx.fillStyle = isPaused ? '#f59e0b' : op.suitColor;
            ctx.fillRect(pShoulder.sx - torsoW * 0.42, pShoulder.sy + torsoH * 0.16, torsoW * 0.84, Math.max(2.2, torsoH * 0.22));

            // Animated Arms (either walking swing OR raised working gesture!)
            const armW = Math.max(1.9, 0.015 * sc);
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = armW;
            if (m.working && !isPaused) {
              const gesture = Math.sin(m.workPhase * 1.4) * 3.2 * cam.zoom;
              // Raised arms performing precision task (tablet/pipette/valve)
              ctx.beginPath();
              ctx.moveTo(pShoulder.sx - torsoW * 0.45, pShoulder.sy + 2);
              ctx.lineTo(pShoulder.sx - torsoW * 0.8, pShoulder.sy + 3 + gesture);
              ctx.moveTo(pShoulder.sx + torsoW * 0.45, pShoulder.sy + 2);
              ctx.lineTo(pShoulder.sx + torsoW * 0.85, pShoulder.sy + 1 - gesture);
              ctx.stroke();
              // Glowing handheld tablet / work indicator spark
              ctx.fillStyle = op.suitColor;
              ctx.beginPath();
              ctx.arc(pShoulder.sx + torsoW * 0.92, pShoulder.sy + 1 - gesture, Math.max(2, 2.4 * cam.zoom), 0, Math.PI * 2);
              ctx.fill();
            } else {
              const armSwing = stride * sc * 0.85;
              ctx.beginPath();
              ctx.moveTo(pShoulder.sx - torsoW * 0.48, pShoulder.sy + 2);
              ctx.lineTo(pShoulder.sx - torsoW * 0.62 + armSwing, pHip.sy + 1);
              ctx.moveTo(pShoulder.sx + torsoW * 0.48, pShoulder.sy + 2);
              ctx.lineTo(pShoulder.sx + torsoW * 0.62 - armSwing, pHip.sy + 1);
              ctx.stroke();
            }

            // Sterile Cleanroom Hood Head + Tinted Protective Face Visor
            const headR = Math.max(4, 0.036 * sc);
            const headGrad = ctx.createRadialGradient(
              pHead.sx - headR * 0.3,
              pHead.sy - headR * 0.3,
              headR * 0.15,
              pHead.sx,
              pHead.sy,
              headR,
            );
            headGrad.addColorStop(0, '#ffffff');
            headGrad.addColorStop(0.75, '#e2e8f0');
            headGrad.addColorStop(1, '#94a3b8');

            ctx.fillStyle = headGrad;
            ctx.beginPath();
            ctx.arc(pHead.sx, pHead.sy, headR, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = isDark ? 'rgba(15,23,42,0.5)' : 'rgba(51,65,85,0.35)';
            ctx.lineWidth = 0.85;
            ctx.stroke();

            // Colored Cleanroom Safety Visor / Goggles
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.roundRect(pHead.sx - headR * 0.62, pHead.sy - headR * 0.25, headR * 1.24, headR * 0.56, headR * 0.28);
            ctx.fill();
            ctx.fillStyle = isPaused ? '#f59e0b' : op.suitColor;
            ctx.fillRect(pHead.sx - headR * 0.46, pHead.sy - headR * 0.14, headR * 0.92, Math.max(1.4, headR * 0.24));

            // Hit target (highest priority so clicking operators is super responsive)
            hitTargets.push({
              kind: 'operator',
              id: op.id,
              sx: pShoulder.sx,
              sy: pShoulder.sy,
              r: Math.max(17, 22 * cam.zoom),
              depth: pShoulder.depth + 8,
            });

            // Floating Operator Name / Initials Pin
            if (isSelected || isHovered || curShowLabels) {
              const pPin = project(m.x, 0.34, m.z);
              const labelText = isSelected || isHovered ? `${op.name.split(' ')[0]} · ${op.id}` : op.initials;
              ctx.font = `700 ${Math.max(8, Math.round((isSelected || isHovered ? 10 : 8.5) * Math.min(1.2, cam.zoom)))}px ui-sans-serif, system-ui, sans-serif`;
              const tw = ctx.measureText(labelText).width + (isSelected || isHovered ? 14 : 9);
              const th = isSelected || isHovered ? 18 : 14;
              ctx.fillStyle = isSelected
                ? op.suitColor
                : isDark
                  ? 'rgba(7,15,24,0.88)'
                  : 'rgba(255,255,255,0.95)';
              ctx.strokeStyle = isPaused ? '#f59e0b' : op.suitColor;
              ctx.lineWidth = isSelected ? 1.5 : 1;
              ctx.beginPath();
              ctx.roundRect(pPin.sx - tw / 2, pPin.sy - th / 2, tw, th, 6);
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = isSelected ? '#041208' : isDark ? '#f8fafc' : '#0f172a';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(labelText, pPin.sx, pPin.sy + 0.5);
            }
            ctx.restore();
          });
        });

        // Sort & paint all 3D scene items back-to-front
        items.sort((a, b) => a.depth - b.depth);
        for (const it of items) it.draw();

        // Crisp Suite Architectural Badges painted cleanly above floor & pillars (never occluded)
        FACILITY_SUITES.forEach((suite: FacilitySuite) => {
          const isSelected = curSel?.kind === 'suite' && curSel.id === suite.id;
          const hw = suite.w / 2;
          const hd = suite.d / 2;
          const pTag = project(suite.cx - hw + 0.23, 0.048, suite.cz + hd - 0.09);
          ctx.save();
          ctx.font = `700 ${Math.max(9, Math.round(10 * Math.min(1.25, cam.zoom)))}px ui-monospace, SFMono-Regular, monospace`;
          const codeW = ctx.measureText(suite.code).width + 12;
          ctx.fillStyle = isSelected
            ? suite.accent
            : isDark
              ? 'rgba(7,15,25,0.9)'
              : 'rgba(255,255,255,0.95)';
          ctx.strokeStyle = hexAlpha(suite.accent, isSelected ? 1 : 0.72);
          ctx.lineWidth = isSelected ? 1.5 : 1;
          ctx.beginPath();
          ctx.roundRect(pTag.sx - codeW / 2, pTag.sy - 8.5, codeW, 17, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isSelected ? '#041208' : isDark ? suite.accent : '#0f172a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(suite.code, pTag.sx, pTag.sy + 0.5);
          ctx.restore();
        });

        // ============================================================
        // 4. OVERHEAD LUMINOUS STAINLESS PROCESS PIPING (ST-01 -> ST-02 -> ST-03 -> ST-04)
        // ============================================================
        const pipes: Array<{ pts: Vec3[]; color: string }> = [
          // Upstream Wave Bag -> Bioreactor
          {
            pts: [
              { x: -0.78, y: 0.28, z: -0.56 },
              { x: -0.78, y: 0.48, z: -0.56 },
              { x: -0.1, y: 0.48, z: -0.58 },
            ],
            color: '#78f038',
          },
          // Bioreactor -> Harvest & Chromatography
          {
            pts: [
              { x: 0.2, y: 0.48, z: -0.58 },
              { x: 0.76, y: 0.48, z: -0.66 },
              { x: 0.76, y: 0.28, z: -0.66 },
            ],
            color: '#22d3ee',
          },
          // Chromatography -> TFF (overhead cleanroom bridge)
          {
            pts: [
              { x: 1.06, y: 0.38, z: -0.38 },
              { x: 1.06, y: 0.46, z: -0.14 },
              { x: -1.14, y: 0.46, z: -0.14 },
              { x: -1.14, y: 0.32, z: 0.48 },
            ],
            color: '#a78bfa',
          },
        ];

        pipes.forEach((pipe) => {
          const pp = pipe.pts.map((v) => project(v.x, v.y, v.z));
          ctx.save();
          // Outer stainless pipe body
          ctx.beginPath();
          ctx.moveTo(pp[0].sx, pp[0].sy);
          for (let i = 1; i < pp.length; i++) ctx.lineTo(pp[i].sx, pp[i].sy);
          ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.42)' : 'rgba(100,116,139,0.45)';
          ctx.lineWidth = Math.max(3, 4.2 * cam.zoom);
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.stroke();

          // Luminous flowing fluid pulse inside pipe
          ctx.beginPath();
          ctx.moveTo(pp[0].sx, pp[0].sy);
          for (let i = 1; i < pp.length; i++) ctx.lineTo(pp[i].sx, pp[i].sy);
          ctx.strokeStyle = pipe.color;
          ctx.lineWidth = Math.max(1.6, 2.2 * cam.zoom);
          ctx.setLineDash([8, 12]);
          ctx.lineDashOffset = -simT * 32;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        });

        hitTargetsRef.current = hitTargets;
        raf = requestAnimationFrame(render);
      };

      raf = requestAnimationFrame(render);
      return () => cancelAnimationFrame(raf);
    }, []);

    // Pointer hit-testing helper (operators > AGVs > suites)
    const pickTarget = (clientX: number, clientY: number): HitTarget | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;

      let best: HitTarget | null = null;
      let bestScore = -Infinity;
      for (const t of hitTargetsRef.current) {
        const dist = Math.hypot(mx - t.sx, my - t.sy);
        if (dist <= t.r) {
          const priority = t.kind === 'operator' ? 1000 : t.kind === 'agv' ? 500 : 0;
          const score = priority + t.depth - dist * 0.25;
          if (score > bestScore) {
            bestScore = score;
            best = t;
          }
        }
      }
      return best;
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        mode: e.button === 2 || e.shiftKey ? 'pan' : 'orbit',
      };
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current;
      if (drag.active) {
        const dx = e.clientX - drag.lastX;
        const dy = e.clientY - drag.lastY;
        if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 4) {
          drag.moved = true;
        }
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;

        if (drag.mode === 'orbit') {
          camRef.current.targetYaw += dx * 0.0075;
          camRef.current.targetPitch = Math.max(0.26, Math.min(1.12, camRef.current.targetPitch + dy * 0.0055));
        } else {
          const s = 0.0045 / camRef.current.zoom;
          camRef.current.targetPanX -= dx * s;
          camRef.current.targetPanZ -= dy * s;
        }
        setHovered(null);
        return;
      }

      // Hover hit-testing
      const hit = pickTarget(e.clientX, e.clientY);
      const canvas = canvasRef.current;
      if (!hit || !canvas) {
        hoveredEntityRef.current = null;
        setHovered(null);
        return;
      }
      hoveredEntityRef.current = { kind: hit.kind, id: hit.id };
      const rect = canvas.getBoundingClientRect();
      const hx = e.clientX - rect.left;
      const hy = e.clientY - rect.top;

      if (hit.kind === 'operator') {
        const op = CLEANROOM_OPERATORS.find((o) => o.id === hit.id);
        if (op) setHovered({ label: `${op.name} (${op.id})`, sub: op.task, x: hx, y: hy });
      } else if (hit.kind === 'agv') {
        const agv = FACILITY_AGVS.find((a) => a.id === hit.id);
        if (agv) setHovered({ label: `${agv.id} · ${agv.label}`, sub: agv.cargo, x: hx, y: hy });
      } else {
        const st = FACILITY_SUITES.find((s) => s.id === hit.id);
        if (st) setHovered({ label: `${st.code} · ${st.name}`, sub: `${st.stepRange} · ${st.statusText}`, x: hx, y: hy });
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current;
      if (drag.active && !drag.moved) {
        const hit = pickTarget(e.clientX, e.clientY);
        if (hit) {
          if (hit.kind === 'suite') onSelect({ kind: 'suite', id: hit.id as SuiteId });
          else if (hit.kind === 'operator') onSelect({ kind: 'operator', id: hit.id });
          else onSelect({ kind: 'agv', id: hit.id });
        } else {
          onSelect(null);
        }
      }
      drag.active = false;
    };

    const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      camRef.current.targetZoom = Math.max(0.66, Math.min(2.35, camRef.current.targetZoom * factor));
    };

    return (
      <div className="relative h-full w-full select-none overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            dragRef.current.active = false;
            hoveredEntityRef.current = null;
            setHovered(null);
          }}
          onWheel={handleWheel}
          onContextMenu={(e) => e.preventDefault()}
          className={`block h-full w-full touch-none ${hovered ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
        />

        {/* Crisp Floating Hover Tooltip */}
        {hovered && (
          <div
            className="pointer-events-none absolute z-30 max-w-[260px] -translate-x-1/2 -translate-y-[128%] rounded-xl border border-[var(--border-strong)] bg-[var(--surface-glass)] px-3 py-2 text-xs shadow-xl backdrop-blur-xl"
            style={{ left: hovered.x, top: hovered.y }}
          >
            <div className="font-display font-bold text-[var(--text-primary)]">{hovered.label}</div>
            <div className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">{hovered.sub}</div>
            <div className="mt-1 font-mono-num text-[10px] font-semibold text-[var(--bio-lime)]">
              Click to inspect &amp; follow →
            </div>
          </div>
        )}
      </div>
    );
  },
);

FacilityOps3DCanvas.displayName = 'FacilityOps3DCanvas';
