/* Reusable studio-grade 3D shading primitives for photorealistic glass, brushed metal, polymer & lighting */

export interface ProjPt {
  sx: number;
  sy: number;
  z: number;
  p: number;
}

export type Projector = (x: number, y: number, z: number) => ProjPt;

export interface StudioPalette {
  isDark: boolean;
}

/** Studio cyclorama backdrop + reflective floor horizon + ambient bokeh depth particles */
export function drawStudioBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  isDark: boolean,
  time: number,
) {
  const cx = width * 0.5;
  const cy = height * 0.44;
  const bg = ctx.createRadialGradient(cx, cy, 12, cx, height * 0.52, Math.max(width, height) * 0.78);
  if (isDark) {
    bg.addColorStop(0, '#13222b');
    bg.addColorStop(0.45, '#091218');
    bg.addColorStop(1, '#04070a');
  } else {
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.55, '#e7f0f5');
    bg.addColorStop(1, '#cfdfe9');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Overhead studio softbox specular bloom
  const softbox = ctx.createRadialGradient(cx, 0, 10, cx, 0, width * 0.55);
  softbox.addColorStop(0, isDark ? 'rgba(186, 230, 253, 0.08)' : 'rgba(255, 255, 255, 0.85)');
  softbox.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = softbox;
  ctx.fillRect(0, 0, width, height * 0.6);

  // Reflective studio floor plane near bottom
  const floorY = height * 0.76;
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
  if (isDark) {
    floorGrad.addColorStop(0, 'rgba(20, 36, 46, 0.34)');
    floorGrad.addColorStop(0.25, 'rgba(9, 17, 23, 0.58)');
    floorGrad.addColorStop(1, 'rgba(3, 6, 9, 0.92)');
  } else {
    floorGrad.addColorStop(0, 'rgba(203, 219, 231, 0.35)');
    floorGrad.addColorStop(1, 'rgba(182, 203, 218, 0.6)');
  }
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, width, height - floorY);

  // Subtle crisp studio horizon highlight
  const hLine = ctx.createLinearGradient(width * 0.1, floorY, width * 0.9, floorY);
  hLine.addColorStop(0, 'rgba(120,240,56,0)');
  hLine.addColorStop(0.5, isDark ? 'rgba(120,240,56,0.18)' : 'rgba(15,23,42,0.12)');
  hLine.addColorStop(1, 'rgba(34,211,238,0)');
  ctx.strokeStyle = hLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width * 0.08, floorY);
  ctx.lineTo(width * 0.92, floorY);
  ctx.stroke();

  // Soft depth-of-field cleanroom ambient bokeh particles
  for (let i = 0; i < 16; i++) {
    const px = ((i * 97 + time * (6 + (i % 4) * 3)) % (width + 40)) - 20;
    const py = ((i * 61 + Math.sin(time * 0.4 + i) * 24) % (height * 0.74));
    const rad = 1.5 + (i % 4) * 1.3;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fillStyle = isDark
      ? i % 2 === 0
        ? 'rgba(120,240,56,0.09)'
        : 'rgba(34,211,238,0.09)'
      : 'rgba(15,23,42,0.05)';
    ctx.fill();
  }
}

/** Soft studio ground contact shadow under a 3D object */
export function drawFloorShadow(
  ctx: CanvasRenderingContext2D,
  proj: Projector,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  isDark: boolean,
) {
  const c = proj(x, y, z);
  const grad = ctx.createRadialGradient(c.sx, c.sy, 2, c.sx, c.sy, rx * c.p);
  grad.addColorStop(0, isDark ? 'rgba(0,0,0,0.72)' : 'rgba(15,23,42,0.28)');
  grad.addColorStop(0.6, isDark ? 'rgba(0,0,0,0.28)' : 'rgba(15,23,42,0.1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.translate(c.sx, c.sy);
  ctx.scale(1, ry / Math.max(1, rx));
  ctx.beginPath();
  ctx.arc(0, 0, rx * c.p, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

/** Realistic 3D specular-lit sphere (for glossy beads, bubbles, nucleotides, droplets) */
export function drawGlossSphere(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  radius: number,
  baseHex: string,
  highlightHex = '#ffffff',
  shadowHex = '#071015',
  alpha = 1,
) {
  if (radius < 0.8) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const grad = ctx.createRadialGradient(
    sx - radius * 0.34,
    sy - radius * 0.34,
    radius * 0.08,
    sx,
    sy,
    radius,
  );
  grad.addColorStop(0, highlightHex);
  grad.addColorStop(0.32, baseHex);
  grad.addColorStop(1, shadowHex);
  ctx.beginPath();
  ctx.arc(sx, sy, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

/** Photorealistic vertical brushed stainless-steel or medical polymer cylinder with specular highlight band & caps */
export function drawStudioVCylinder(
  ctx: CanvasRenderingContext2D,
  proj: Projector,
  opts: {
    x: number;
    z: number;
    y0: number;
    y1: number;
    r: number;
    material: 'steel' | 'dark-metal' | 'white-polymer' | 'green-polymer' | 'elastomer' | 'glass' | 'liquid';
    alpha?: number;
    capTop?: boolean;
    capBottom?: boolean;
    tintHex?: string;
  },
) {
  const { x, z, y0, y1, r, material, alpha = 1, capTop = true, capBottom = true } = opts;
  const tl = proj(x - r, y1, z);
  const tr = proj(x + r, y1, z);
  const bl = proj(x - r, y0, z);
  const br = proj(x + r, y0, z);
  const topC = proj(x, y1, z);
  const botC = proj(x, y0, z);

  const rxTop = Math.max(2, Math.abs(tr.sx - tl.sx) * 0.5);
  const ryTop = Math.max(1.8, rxTop * 0.28);
  const rxBot = Math.max(2, Math.abs(br.sx - bl.sx) * 0.5);
  const ryBot = Math.max(1.8, rxBot * 0.28);

  const grad = ctx.createLinearGradient(tl.sx, tl.sy, tr.sx, tr.sy);
  let topCapFill = '#94a3b8';
  let rimStroke = 'rgba(255,255,255,0.22)';

  if (material === 'steel') {
    grad.addColorStop(0, '#334155');
    grad.addColorStop(0.18, '#94a3b8');
    grad.addColorStop(0.34, '#f8fafc'); // Crisp brushed steel key reflection
    grad.addColorStop(0.54, '#cbd5e1');
    grad.addColorStop(0.82, '#475569');
    grad.addColorStop(0.95, '#94a3b8'); // Rim bounce
    grad.addColorStop(1, '#334155');
    topCapFill = '#cbd5e1';
    rimStroke = 'rgba(248,250,252,0.55)';
  } else if (material === 'dark-metal') {
    grad.addColorStop(0, '#090e15');
    grad.addColorStop(0.22, '#273449');
    grad.addColorStop(0.38, '#64748b');
    grad.addColorStop(0.65, '#1e293b');
    grad.addColorStop(1, '#090e15');
    topCapFill = '#334155';
    rimStroke = 'rgba(148,163,184,0.35)';
  } else if (material === 'white-polymer') {
    grad.addColorStop(0, '#94a3b8');
    grad.addColorStop(0.2, '#e2e8f0');
    grad.addColorStop(0.38, '#ffffff');
    grad.addColorStop(0.68, '#f1f5f9');
    grad.addColorStop(0.92, '#cbd5e1');
    grad.addColorStop(1, '#94a3b8');
    topCapFill = '#f8fafc';
    rimStroke = 'rgba(255,255,255,0.7)';
  } else if (material === 'green-polymer') {
    grad.addColorStop(0, '#1e3a0c');
    grad.addColorStop(0.2, '#4d7c0f');
    grad.addColorStop(0.36, '#bef264'); // Specular glossy green polymer band
    grad.addColorStop(0.58, '#65a30d');
    grad.addColorStop(0.86, '#365314');
    grad.addColorStop(1, '#1a2e05');
    topCapFill = '#84cc16';
    rimStroke = 'rgba(217,249,157,0.6)';
  } else if (material === 'elastomer') {
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.3, '#64748b');
    grad.addColorStop(0.55, '#475569');
    grad.addColorStop(1, '#0f172a');
    topCapFill = '#475569';
    rimStroke = 'rgba(148,163,184,0.45)';
  } else if (material === 'glass') {
    grad.addColorStop(0, 'rgba(186,230,253,0.42)');
    grad.addColorStop(0.14, 'rgba(255,255,255,0.28)');
    grad.addColorStop(0.26, 'rgba(224,242,254,0.06)');
    grad.addColorStop(0.75, 'rgba(224,242,254,0.05)');
    grad.addColorStop(0.9, 'rgba(255,255,255,0.34)');
    grad.addColorStop(1, 'rgba(125,211,252,0.48)');
    topCapFill = 'rgba(224,242,254,0.2)';
    rimStroke = 'rgba(186,230,253,0.75)';
  } else {
    // Subsurface illuminated liquid
    grad.addColorStop(0, 'rgba(14,165,233,0.72)');
    grad.addColorStop(0.3, 'rgba(103,232,249,0.78)');
    grad.addColorStop(0.62, 'rgba(120,240,56,0.58)');
    grad.addColorStop(1, 'rgba(6,95,70,0.76)');
    topCapFill = 'rgba(165,243,252,0.72)';
    rimStroke = 'rgba(186,230,253,0.8)';
  }

  ctx.save();
  ctx.globalAlpha = alpha;

  // Cylinder Body
  ctx.beginPath();
  ctx.moveTo(tl.sx, tl.sy);
  ctx.lineTo(tr.sx, tr.sy);
  ctx.lineTo(br.sx, br.sy);
  if (capBottom) {
    ctx.ellipse(botC.sx, botC.sy, rxBot, ryBot, 0, 0, Math.PI);
  } else {
    ctx.lineTo(bl.sx, bl.sy);
  }
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Extra crisp vertical glass specular glare strip
  if (material === 'glass') {
    const glareW = Math.max(2, (tr.sx - tl.sx) * 0.08);
    const gx = tl.sx + (tr.sx - tl.sx) * 0.16;
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(gx, tl.sy + ryTop * 0.4, glareW, Math.max(2, bl.sy - tl.sy - ryTop));
    ctx.strokeStyle = 'rgba(186,230,253,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(tl.sx, tl.sy);
    ctx.lineTo(bl.sx, bl.sy);
    ctx.moveTo(tr.sx, tr.sy);
    ctx.lineTo(br.sx, br.sy);
    ctx.stroke();
  }

  // Beveled Top Ellipse Cap
  if (capTop) {
    ctx.beginPath();
    ctx.ellipse(topC.sx, topC.sy, rxTop, ryTop, 0, 0, Math.PI * 2);
    ctx.fillStyle = topCapFill;
    ctx.fill();
    ctx.strokeStyle = rimStroke;
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }

  ctx.restore();
}

/** Realistic horizontal metallic/glass/polymer cylinder along X axis (for Autoinjector & Nanofilter) */
export function drawStudioHCylinder(
  ctx: CanvasRenderingContext2D,
  proj: Projector,
  opts: {
    x0: number;
    x1: number;
    r: number;
    yOff?: number;
    zOff?: number;
    material: 'steel' | 'dark-metal' | 'white-polymer' | 'green-polymer' | 'elastomer' | 'glass' | 'liquid';
    alpha?: number;
  },
) {
  const { x0, x1, r, yOff = 0, zOff = 0, material, alpha = 1 } = opts;
  const p0T = proj(x0, yOff + r, zOff);
  const p0B = proj(x0, yOff - r, zOff);
  const p1T = proj(x1, yOff + r, zOff);
  const p1B = proj(x1, yOff - r, zOff);
  const p0M = proj(x0, yOff, zOff);
  const p1M = proj(x1, yOff, zOff);

  const grad = ctx.createLinearGradient(p0T.sx, p0T.sy, p0B.sx, p0B.sy);
  let endFill = '#64748b';
  let strokeCol = 'rgba(255,255,255,0.22)';

  if (material === 'steel') {
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.22, '#f8fafc');
    grad.addColorStop(0.45, '#cbd5e1');
    grad.addColorStop(0.8, '#334155');
    grad.addColorStop(1, '#64748b');
    endFill = '#94a3b8';
  } else if (material === 'dark-metal') {
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.24, '#475569');
    grad.addColorStop(0.55, '#1e293b');
    grad.addColorStop(1, '#070b12');
    endFill = '#1e293b';
  } else if (material === 'white-polymer') {
    grad.addColorStop(0, '#cbd5e1');
    grad.addColorStop(0.24, '#ffffff');
    grad.addColorStop(0.58, '#f1f5f9');
    grad.addColorStop(0.88, '#94a3b8');
    grad.addColorStop(1, '#64748b');
    endFill = '#e2e8f0';
  } else if (material === 'green-polymer') {
    grad.addColorStop(0, '#365314');
    grad.addColorStop(0.24, '#bef264');
    grad.addColorStop(0.52, '#65a30d');
    grad.addColorStop(0.86, '#27400b');
    grad.addColorStop(1, '#1a2e05');
    endFill = '#65a30d';
  } else if (material === 'elastomer') {
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.3, '#64748b');
    grad.addColorStop(0.75, '#1e293b');
    grad.addColorStop(1, '#090d14');
    endFill = '#334155';
  } else if (material === 'glass') {
    grad.addColorStop(0, 'rgba(186,230,253,0.48)');
    grad.addColorStop(0.18, 'rgba(255,255,255,0.44)');
    grad.addColorStop(0.34, 'rgba(224,242,254,0.06)');
    grad.addColorStop(0.78, 'rgba(224,242,254,0.08)');
    grad.addColorStop(0.92, 'rgba(255,255,255,0.34)');
    grad.addColorStop(1, 'rgba(125,211,252,0.5)');
    endFill = 'rgba(186,230,253,0.3)';
    strokeCol = 'rgba(186,230,253,0.7)';
  } else {
    grad.addColorStop(0, 'rgba(165,243,252,0.85)');
    grad.addColorStop(0.35, 'rgba(34,211,238,0.78)');
    grad.addColorStop(0.72, 'rgba(120,240,56,0.68)');
    grad.addColorStop(1, 'rgba(6,95,70,0.82)');
    endFill = 'rgba(34,211,238,0.78)';
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(p0T.sx, p0T.sy);
  ctx.lineTo(p1T.sx, p1T.sy);
  ctx.lineTo(p1B.sx, p1B.sy);
  ctx.lineTo(p0B.sx, p0B.sy);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  if (material === 'glass') {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }

  const r0 = Math.max(2, Math.abs(p0T.sy - p0M.sy));
  const r1 = Math.max(2, Math.abs(p1T.sy - p1M.sy));
  ctx.beginPath();
  ctx.ellipse(p0M.sx, p0M.sy, Math.max(2, r0 * 0.24), r0, 0, 0, Math.PI * 2);
  ctx.fillStyle = endFill;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(p1M.sx, p1M.sy, Math.max(2, r1 * 0.24), r1, 0, 0, Math.PI * 2);
  ctx.fillStyle = endFill;
  ctx.fill();
  ctx.restore();
}

/** Crisp technical floating telemetry pill */
export function drawStudioTag(
  ctx: CanvasRenderingContext2D,
  proj: Projector,
  x: number,
  y: number,
  z: number,
  text: string,
  color: string,
  isDark: boolean,
) {
  const pt = proj(x, y, z);
  ctx.font = '700 10.5px "JetBrains Mono", monospace';
  const tw = ctx.measureText(text).width;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = isDark ? 'rgba(6,12,17,0.92)' : 'rgba(15,23,42,0.92)';
  ctx.beginPath();
  ctx.roundRect(pt.sx - tw / 2 - 9, pt.sy - 11, tw + 18, 22, 7);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, pt.sx, pt.sy + 0.5);
  ctx.restore();
}
