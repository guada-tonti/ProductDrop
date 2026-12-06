import * as THREE from 'three';
import { PALETTE, TUNNEL_HEIGHT, TUNNEL_SEGMENTS, TUNNEL_WIDTH } from '../data/scenes';
import { SurfaceRole, TunnelSegmentConfig } from '../types/experience';

const DISPLAY_FONT = '"Anton", "Archivo Black", sans-serif';
const HEAVY_FONT = '"Archivo Black", "Anton", sans-serif';
const SANS_FONT = '"Space Grotesk", sans-serif';
const MONO_FONT = '"IBM Plex Mono", monospace';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D context for tunnel texture');
  }
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Draw text fitted neatly inside a target rectangle using horizontal scaling if needed */
function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  font: string,
  color: string,
  align: CanvasTextAlign = 'left',
  baseline: CanvasTextBaseline = 'alphabetic'
) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  const measured = ctx.measureText(text).width;
  if (measured > maxWidth && measured > 0) {
    const scaleX = maxWidth / measured;
    ctx.translate(x, y);
    ctx.scale(scaleX, 1);
    ctx.fillText(text, 0, 0);
  } else {
    ctx.fillText(text, x, y);
  }
  ctx.restore();
}

function drawRule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lineWidth = 4
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawSegmentFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  borderColor: string,
  topLabelLeft: string,
  topLabelRight: string,
  textColor: string
) {
  drawRule(ctx, 0, 14, w, 14, borderColor, 5);
  drawRule(ctx, 0, h - 14, w, h - 14, borderColor, 5);
  drawRule(ctx, 16, 0, 16, h, borderColor, 5);
  drawRule(ctx, w - 16, 0, w - 16, h, borderColor, 5);

  ctx.save();
  ctx.font = `600 22px ${MONO_FONT}`;
  ctx.fillStyle = textColor;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(topLabelLeft, 38, 28);
  ctx.textAlign = 'right';
  ctx.fillText(topLabelRight, w - 38, 28);
  ctx.restore();
}

function drawChevrons(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  count: number,
  size: number,
  gap: number,
  color: string,
  direction: 'right' | 'left' | 'up' | 'down'
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(4, size * 0.2);
  ctx.lineCap = 'square';
  for (let i = 0; i < count; i++) {
    ctx.beginPath();
    if (direction === 'right') {
      const cx = x + i * gap;
      ctx.moveTo(cx, y - size);
      ctx.lineTo(cx + size * 0.7, y);
      ctx.lineTo(cx, y + size);
    } else if (direction === 'left') {
      const cx = x - i * gap;
      ctx.moveTo(cx, y - size);
      ctx.lineTo(cx - size * 0.7, y);
      ctx.lineTo(cx, y + size);
    } else if (direction === 'up') {
      const cy = y - i * gap;
      ctx.moveTo(x - size, cy);
      ctx.lineTo(x, cy - size * 0.7);
      ctx.lineTo(x + size, cy);
    } else {
      const cy = y + i * gap;
      ctx.moveTo(x - size, cy);
      ctx.lineTo(x, cy + size * 0.7);
      ctx.lineTo(x + size, cy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawSubteBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  letter: string,
  bgColor: string,
  fgColor: string
) {
  ctx.save();
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `700 ${Math.round(radius * 1.15)}px ${HEAVY_FONT}`;
  ctx.fillStyle = fgColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, cx, cy + 2);
  ctx.restore();
}

/* ============================================================================
 * SEGMENT 0: ENTRADA — Pure Typographic & Architectural Buenos Aires Portal
 * ============================================================================ */
function drawEntradaSurface(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  role: SurfaceRole
) {
  if (role === 'left') {
    // Near half (left side of canvas = near camera): Deep blue with cream massive "BUENOS AIRES"
    ctx.fillStyle = PALETTE.deepBlue;
    ctx.fillRect(0, 0, w, h);

    // Architectural panel split: 0..1200 hero cream block, 1200..2048 red/blue transition
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(28, 72, 1140, h - 104);

    // Bold top label bar
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(28, 72, 1140, 72);
    drawFittedText(
      ctx,
      'CAPITAL FEDERAL · REPÚBLICA ARGENTINA',
      54,
      108,
      1080,
      `600 28px ${MONO_FONT}`,
      PALETTE.brightCream,
      'left',
      'middle'
    );

    // Massive BUENOS AIRES stacked
    drawFittedText(ctx, 'BUENOS', 48, 345, 1080, `400 220px ${DISPLAY_FONT}`, PALETTE.deepBlue);
    drawFittedText(ctx, 'AIRES', 48, 540, 1080, `400 220px ${DISPLAY_FONT}`, PALETTE.red);

    // Far half (deep into tunnel): Deep blue editorial index
    drawRule(ctx, 1210, 72, 1210, h - 32, PALETTE.yellow, 6);
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(1240, 92, 760, 125);
    drawFittedText(
      ctx,
      'UN VIAJE EN EL TIEMPO',
      1265,
      156,
      710,
      `400 68px ${DISPLAY_FONT}`,
      PALETTE.ink,
      'left',
      'middle'
    );

    drawFittedText(ctx, '01 · MOVERSE POR LA CIUDAD', 1245, 290, 740, `600 32px ${SANS_FONT}`, PALETTE.cream);
    drawRule(ctx, 1245, 315, 1995, 315, 'rgba(243,237,224,0.3)', 2);
    drawFittedText(ctx, '02 · COMUNICARSE EN LA ESQUINA', 1245, 370, 740, `600 32px ${SANS_FONT}`, PALETTE.cream);
    drawRule(ctx, 1245, 395, 1995, 395, 'rgba(243,237,224,0.3)', 2);
    drawFittedText(ctx, '03 · CONECTARSE AL MUNDO', 1245, 450, 740, `600 32px ${SANS_FONT}`, PALETTE.cream);
    drawRule(ctx, 1245, 475, 1995, 475, 'rgba(243,237,224,0.3)', 2);

    drawChevrons(ctx, 1265, 535, 8, 22, 46, PALETTE.yellow, 'right');

    drawSegmentFrame(
      ctx,
      w,
      h,
      PALETTE.yellow,
      '(00) ARCHIVO PORTEÑO',
      '34°36′S 58°22′W',
      PALETTE.yellow
    );
  } else if (role === 'right') {
    // Remember: on Right Wall, x=0 is DEEP in tunnel, x=w is NEAR camera!
    ctx.fillStyle = PALETTE.deepBlue;
    ctx.fillRect(0, 0, w, h);

    // Near half (right side of canvas: 880..2020): Massive 1990—1999 & CAPITAL FEDERAL
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(880, 72, 1140, h - 104);

    // Yellow stripe header
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(880, 72, 1140, 72);
    drawFittedText(
      ctx,
      'DÉCADA DEL NOVENTA · MEMORIA URBANA',
      1994,
      108,
      1080,
      `600 28px ${MONO_FONT}`,
      PALETTE.ink,
      'right',
      'middle'
    );

    drawFittedText(
      ctx,
      '1990',
      1994,
      345,
      1080,
      `400 230px ${DISPLAY_FONT}`,
      PALETTE.brightCream,
      'right'
    );
    drawFittedText(
      ctx,
      '—1999',
      1994,
      542,
      1080,
      `400 230px ${DISPLAY_FONT}`,
      PALETTE.yellow,
      'right'
    );

    // Far half (left side of canvas = deeper in tunnel)
    drawRule(ctx, 840, 72, 840, h - 32, PALETTE.cream, 6);
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(42, 92, 768, 240);
    drawFittedText(ctx, 'AVANZÁ', 70, 200, 710, `400 112px ${DISPLAY_FONT}`, PALETTE.deepBlue);
    drawFittedText(ctx, 'PARA RECORDAR', 70, 300, 710, `400 88px ${DISPLAY_FONT}`, PALETTE.red);

    // Colectivo-style geometric lines + compass badge
    drawSubteBadge(ctx, 118, 435, 52, 'A', '#00AEEF', '#FFFFFF');
    drawSubteBadge(ctx, 238, 435, 52, 'B', PALETTE.red, '#FFFFFF');
    drawSubteBadge(ctx, 358, 435, 52, 'C', '#1D56B3', '#FFFFFF');
    drawSubteBadge(ctx, 478, 435, 52, 'D', '#108A47', '#FFFFFF');
    drawSubteBadge(ctx, 598, 435, 52, 'E', '#742C8F', '#FFFFFF');

    drawChevrons(ctx, 760, 535, 7, 22, 46, PALETTE.yellow, 'left');

    drawSegmentFrame(
      ctx,
      w,
      h,
      PALETTE.yellow,
      'CAP. 00 / UMBRAL',
      'CAPITAL FEDERAL',
      PALETTE.cream
    );
  } else if (role === 'ceiling') {
    // Top of canvas = near camera; bottom = deeper into tunnel
    ctx.fillStyle = PALETTE.deepBlue;
    ctx.fillRect(0, 0, w, h);

    // Band 1 (closest): Big cream band with BUENOS AIRES
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(30, 80, w - 60, 420);
    drawFittedText(
      ctx,
      'BUENOS AIRES',
      w / 2,
      295,
      w - 140,
      `400 220px ${DISPLAY_FONT}`,
      PALETTE.deepBlue,
      'center',
      'middle'
    );

    // Band 2: Red band
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(30, 530, w - 60, 340);
    drawFittedText(
      ctx,
      'UN VIAJE EN EL TIEMPO',
      w / 2,
      705,
      w - 140,
      `400 135px ${DISPLAY_FONT}`,
      PALETTE.brightCream,
      'center',
      'middle'
    );

    // Band 3: Yellow band
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(30, 900, w - 60, 300);
    drawFittedText(
      ctx,
      'CAPITAL FEDERAL · 1990—1999',
      w / 2,
      1055,
      w - 130,
      `400 105px ${DISPLAY_FONT}`,
      PALETTE.ink,
      'center',
      'middle'
    );

    // Band 4 (deepest): Architectural stripes & chevrons pointing deeper (down canvas)
    ctx.fillStyle = PALETTE.deepBlue;
    ctx.fillRect(30, 1230, w - 60, 760);
    drawRule(ctx, 30, 1260, w - 30, 1260, PALETTE.cream, 6);
    drawFittedText(
      ctx,
      'AVANZÁ PARA RECORDAR',
      w / 2,
      1460,
      w - 140,
      `400 112px ${DISPLAY_FONT}`,
      PALETTE.cream,
      'center',
      'middle'
    );
    drawChevrons(ctx, w / 2, 1660, 4, 52, 74, PALETTE.yellow, 'down');

    drawSegmentFrame(ctx, w, h, PALETTE.yellow, 'TECHO · 00', 'EXPLORACIÓN 3D', PALETTE.yellow);
  } else {
    // Floor: top of canvas = deeper in tunnel; bottom = closest to camera!
    ctx.fillStyle = PALETTE.deepBlue;
    ctx.fillRect(0, 0, w, h);

    const bands = [
      { y: 1580, bh: 380, bg: PALETTE.yellow, fg: PALETTE.ink, txt: 'AVANZÁ PARA RECORDAR' },
      { y: 1170, bh: 380, bg: PALETTE.cream, fg: PALETTE.deepBlue, txt: 'DE LA GUÍA T AL LOCUTORIO' },
      { y: 760, bh: 380, bg: PALETTE.red, fg: PALETTE.brightCream, txt: 'DEL COSPEL AL DISQUETE' },
      { y: 350, bh: 380, bg: PALETTE.cream, fg: PALETTE.ink, txt: 'RECORRÉ LOS 90 PORTEÑOS' },
    ];

    for (const b of bands) {
      ctx.fillStyle = b.bg;
      ctx.fillRect(30, b.y, w - 60, b.bh);
      drawFittedText(
        ctx,
        b.txt,
        w / 2,
        b.y + b.bh / 2 + 8,
        w - 120,
        `400 120px ${DISPLAY_FONT}`,
        b.fg,
        'center',
        'middle'
      );
    }

    // Center perspective runway arrows pointing deeper (up canvas)
    drawRule(ctx, 30, 310, w - 30, 310, PALETTE.yellow, 6);
    drawChevrons(ctx, w / 2, 240, 3, 46, 62, PALETTE.yellow, 'up');

    drawSegmentFrame(ctx, w, h, PALETTE.yellow, 'PISO · 00', 'SCROLL ↓ AVANZA', PALETTE.cream);
  }
}

/* ============================================================================
 * SEGMENT 1: MOVERSE POR BUENOS AIRES — Guía T, Colectivos, Subte
 * ============================================================================ */
function drawMoverseSurface(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  role: SurfaceRole
) {
  if (role === 'left') {
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(0, 0, w, h);

    // Architectural grid like Guía T street map
    ctx.strokeStyle = 'rgba(11, 30, 70, 0.14)';
    ctx.lineWidth = 2;
    for (let gx = 80; gx < w; gx += 120) {
      ctx.beginPath();
      ctx.moveTo(gx, 60);
      ctx.lineTo(gx, h - 30);
      ctx.stroke();
    }
    for (let gy = 80; gy < h; gy += 100) {
      ctx.beginPath();
      ctx.moveTo(30, gy);
      ctx.lineTo(w - 30, gy);
      ctx.stroke();
    }

    // Diagonal Avenida 9 de Julio / Corrientes graphic slash
    ctx.fillStyle = PALETTE.deepBlue;
    ctx.fillRect(36, 76, 860, h - 112);

    drawFittedText(ctx, 'MOVERSE', 68, 285, 790, `400 205px ${DISPLAY_FONT}`, PALETTE.yellow);
    drawFittedText(
      ctx,
      'POR BUENOS AIRES',
      68,
      415,
      790,
      `400 96px ${DISPLAY_FONT}`,
      PALETTE.brightCream
    );
    drawFittedText(
      ctx,
      'GUÍA "T" · COLECTIVOS · BOLETO CAPICÚA',
      68,
      505,
      790,
      `600 28px ${MONO_FONT}`,
      PALETTE.cream
    );

    // Colectivo line roundels (classic porteño lines)
    const lines = [
      { num: '60', color: PALETTE.yellow, fg: PALETTE.ink },
      { num: '152', color: PALETTE.red, fg: PALETTE.brightCream },
      { num: '29', color: PALETTE.deepBlue, fg: PALETTE.yellow },
      { num: '39', color: '#137A48', fg: PALETTE.brightCream },
    ];
    lines.forEach((l, idx) => {
      const cx = 1050 + idx * 235;
      const cy = 225;
      ctx.fillStyle = l.color;
      ctx.fillRect(cx - 88, cy - 88, 176, 176);
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 6;
      ctx.strokeRect(cx - 88, cy - 88, 176, 176);
      drawFittedText(
        ctx,
        l.num,
        cx,
        cy + 8,
        150,
        `400 96px ${DISPLAY_FONT}`,
        l.fg,
        'center',
        'middle'
      );
    });

    // Stylized street intersection diagram
    drawRule(ctx, 960, 380, 1980, 380, PALETTE.red, 14);
    drawRule(ctx, 960, 445, 1980, 445, PALETTE.deepBlue, 10);
    drawFittedText(
      ctx,
      'AV. CORRIENTES  ×  AV. 9 DE JULIO  ·  PLANO 24  ·  CUADRÍCULA D-5',
      960,
      515,
      1020,
      `600 26px ${MONO_FONT}`,
      PALETTE.deepBlue
    );

    drawSegmentFrame(
      ctx,
      w,
      h,
      PALETTE.deepBlue,
      'CAP. 01 / MOVERSE',
      'BOLETO N° 00492-95',
      PALETTE.deepBlue
    );
  } else if (role === 'right') {
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(0, 0, w, h);

    // Subtle Guía T grid
    ctx.strokeStyle = 'rgba(11, 30, 70, 0.14)';
    ctx.lineWidth = 2;
    for (let gx = 80; gx < w; gx += 120) {
      ctx.beginPath();
      ctx.moveTo(gx, 60);
      ctx.lineTo(gx, h - 30);
      ctx.stroke();
    }

    // Yellow Guía T callout banner (near side = right)
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(1140, 76, 872, h - 112);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.strokeRect(1140, 76, 872, h - 112);

    drawFittedText(ctx, 'GUÍA "T"', 1180, 290, 790, `400 205px ${DISPLAY_FONT}`, PALETTE.deepBlue);
    drawFittedText(ctx, 'BOLSILLO 1995', 1180, 420, 790, `400 96px ${DISPLAY_FONT}`, PALETTE.red);
    drawFittedText(
      ctx,
      'CLICKEÁ EL OBJETO PARA EXPLORARLO →',
      1180,
      505,
      790,
      `600 26px ${MONO_FONT}`,
      PALETTE.ink
    );

    // Far side (left): Street names band
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(36, 96, 1040, 120);
    drawFittedText(
      ctx,
      'SANTA FE · RIVADAVIA · CALLAO · CABILDO',
      58,
      158,
      990,
      `400 58px ${DISPLAY_FONT}`,
      PALETTE.brightCream,
      'left',
      'middle'
    );

    // Boleto capicúa graphic strip
    ctx.fillStyle = '#E6DFCE';
    ctx.fillRect(36, 250, 1040, 265);
    ctx.strokeStyle = PALETTE.deepBlue;
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 250, 1040, 265);
    drawFittedText(ctx, 'SECCIÓN 1A  ·  TARIFA $ 0,50', 76, 315, 960, `600 28px ${MONO_FONT}`, PALETTE.deepBlue);
    drawFittedText(ctx, '38483', 76, 445, 520, `400 132px ${DISPLAY_FONT}`, PALETTE.red);
    drawFittedText(ctx, 'CAPICÚA', 630, 430, 400, `400 84px ${DISPLAY_FONT}`, PALETTE.deepBlue);

    drawSegmentFrame(
      ctx,
      w,
      h,
      PALETTE.deepBlue,
      'SUBTE LÍNEAS A–E',
      'CAPITAL FEDERAL',
      PALETTE.deepBlue
    );
  } else if (role === 'ceiling') {
    ctx.fillStyle = PALETTE.deepBlue;
    ctx.fillRect(0, 0, w, h);

    const strips = [
      { y: 110, h: 360, bg: PALETTE.yellow, fg: PALETTE.ink, text: 'MOVERSE POR BUENOS AIRES' },
      { y: 520, h: 320, bg: PALETTE.cream, fg: PALETTE.deepBlue, text: 'OBELISCO · CONSTITUCIÓN · RETIRO' },
      { y: 890, h: 320, bg: PALETTE.red, fg: PALETTE.brightCream, text: 'COSPEL DE SUBTE · FICHA' },
      { y: 1260, h: 320, bg: PALETTE.cream, fg: PALETTE.ink, text: 'COLECTIVO DIRECTO · RAMAL B' },
    ];
    for (const s of strips) {
      ctx.fillStyle = s.bg;
      ctx.fillRect(36, s.y, w - 72, s.h);
      drawFittedText(
        ctx,
        s.text,
        w / 2,
        s.y + s.h / 2 + 6,
        w - 130,
        `400 112px ${DISPLAY_FONT}`,
        s.fg,
        'center',
        'middle'
      );
    }

    // Guía T coordinate markers
    drawFittedText(
      ctx,
      'A1   B2   C3   D4   E5   F6   G7   H8',
      w / 2,
      1780,
      w - 120,
      `600 44px ${MONO_FONT}`,
      PALETTE.yellow,
      'center',
      'middle'
    );

    drawSegmentFrame(ctx, w, h, PALETTE.yellow, 'CAP. 01', 'RED DE TRANSPORTE', PALETTE.cream);
  } else {
    // Floor: Crisp cream map grid with bold avenue stripes
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(11, 30, 70, 0.22)';
    ctx.lineWidth = 3;
    for (let x = 128; x < w; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, h - 40);
      ctx.stroke();
    }
    for (let y = 128; y < h; y += 128) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.lineTo(w - 40, y);
      ctx.stroke();
    }

    // Avenida 9 de Julio red-blue-yellow avenue bands
    ctx.fillStyle = PALETTE.deepBlue;
    ctx.fillRect(420, 40, 184, h - 80);
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(506, 40, 12, h - 80);

    const labels = [
      { y: 1700, bg: PALETTE.red, fg: PALETTE.brightCream, txt: 'AV. 9 DE JULIO' },
      { y: 1200, bg: PALETTE.yellow, fg: PALETTE.ink, txt: 'PLAZA DE MAYO' },
      { y: 700, bg: PALETTE.deepBlue, fg: PALETTE.cream, txt: 'AV. CORRIENTES' },
      { y: 220, bg: PALETTE.red, fg: PALETTE.brightCream, txt: 'PALERMO · BELGRANO' },
    ];
    for (const l of labels) {
      ctx.fillStyle = l.bg;
      ctx.fillRect(60, l.y, w - 120, 220);
      drawFittedText(
        ctx,
        l.txt,
        w / 2,
        l.y + 114,
        w - 180,
        `400 118px ${DISPLAY_FONT}`,
        l.fg,
        'center',
        'middle'
      );
    }

    drawSegmentFrame(ctx, w, h, PALETTE.deepBlue, 'PLANO GENERAL', 'ESCALA 1:20.000', PALETTE.deepBlue);
  }
}

/* ============================================================================
 * SEGMENT 2: COMUNICARSE — Cabinas telefónicas, Locutorios, Fichas
 * ============================================================================ */
function drawComunicarseSurface(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  role: SurfaceRole
) {
  if (role === 'left') {
    ctx.fillStyle = PALETTE.royalBlue;
    ctx.fillRect(0, 0, w, h);

    // Big yellow Telecom/Telefónica inspired block on near side
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(36, 76, 980, h - 112);
    drawFittedText(ctx, 'COMUNICARSE', 68, 280, 910, `400 185px ${DISPLAY_FONT}`, PALETTE.ink);
    drawFittedText(ctx, 'LOCUTORIO 24 HS', 68, 415, 910, `400 105px ${DISPLAY_FONT}`, PALETTE.red);
    drawFittedText(
      ctx,
      'CABINA 04 · LLAMADAS URBANAS Y LARGA DISTANCIA',
      68,
      505,
      910,
      `600 25px ${MONO_FONT}`,
      PALETTE.deepBlue
    );

    // Keypad numbers grid on far side
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    keys.forEach((k, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const bx = 1110 + col * 215;
      const by = 100 + row * 155;
      ctx.fillStyle = PALETTE.cream;
      ctx.fillRect(bx, by, 185, 130);
      drawFittedText(
        ctx,
        k,
        bx + 92,
        by + 68,
        150,
        `400 92px ${DISPLAY_FONT}`,
        PALETTE.deepBlue,
        'center',
        'middle'
      );
    });

    drawSegmentFrame(ctx, w, h, PALETTE.cream, 'CAP. 02 / COMUNICARSE', 'DISCAR 110 · 113', PALETTE.yellow);
  } else if (role === 'right') {
    ctx.fillStyle = PALETTE.royalBlue;
    ctx.fillRect(0, 0, w, h);

    // Cream editorial block near camera (right)
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(1080, 76, 932, h - 112);

    drawFittedText(ctx, 'COSPEL', 1120, 275, 860, `400 205px ${DISPLAY_FONT}`, PALETTE.royalBlue);
    drawFittedText(ctx, 'Y TARJETA', 1120, 420, 860, `400 128px ${DISPLAY_FONT}`, PALETTE.red);
    drawFittedText(
      ctx,
      'INSERTE FICHA · ESPERE TONO CONTINUO',
      1120,
      505,
      860,
      `600 26px ${MONO_FONT}`,
      PALETTE.ink
    );

    // Telephone pulse waveform graphic on far half
    ctx.strokeStyle = PALETTE.yellow;
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let x = 60; x <= 1020; x += 24) {
      const y = 310 + Math.sin(x * 0.032) * 140;
      if (x === 60) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    drawFittedText(ctx, 'TELÉFONO PÚBLICO', 70, 140, 940, `400 72px ${DISPLAY_FONT}`, PALETTE.yellow);
    drawFittedText(ctx, 'CABINAS EN LA VEREDA', 70, 520, 940, `600 30px ${MONO_FONT}`, PALETTE.cream);

    drawSegmentFrame(ctx, w, h, PALETTE.yellow, 'ENTEL → TELECOM / TELEFÓNICA', '011 · CAPITAL', PALETTE.cream);
  } else if (role === 'ceiling') {
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(0, 0, w, h);

    const blocks = [
      { y: 120, bg: PALETTE.royalBlue, fg: PALETTE.cream, txt: 'LOCUTORIO · CABINA LIBRE' },
      { y: 570, bg: PALETTE.red, fg: PALETTE.brightCream, txt: '0054 · 1 · BUENOS AIRES' },
      { y: 1020, bg: PALETTE.deepBlue, fg: PALETTE.yellow, txt: 'FICHAS · PULSOS · PÁGINAS AMARILLAS' },
      { y: 1470, bg: PALETTE.cream, fg: PALETTE.ink, txt: 'LLAMAME AL FIJO DESPUÉS DE LAS 22' },
    ];
    for (const b of blocks) {
      ctx.fillStyle = b.bg;
      ctx.fillRect(36, b.y, w - 72, 360);
      drawFittedText(
        ctx,
        b.txt,
        w / 2,
        b.y + 185,
        w - 130,
        `400 110px ${DISPLAY_FONT}`,
        b.fg,
        'center',
        'middle'
      );
    }

    drawSegmentFrame(ctx, w, h, PALETTE.ink, 'CAP. 02', 'SEÑAL DE TONO', PALETTE.ink);
  } else {
    ctx.fillStyle = PALETTE.royalBlue;
    ctx.fillRect(0, 0, w, h);

    const rows = [
      { y: 1580, bg: PALETTE.cream, fg: PALETTE.royalBlue, txt: 'TELÉFONO PÚBLICO' },
      { y: 1120, bg: PALETTE.yellow, fg: PALETTE.ink, txt: 'TARJETA MAGNÉTICA $ 5' },
      { y: 660, bg: PALETTE.red, fg: PALETTE.brightCream, txt: 'CABINA 01 · CABINA 02' },
      { y: 200, bg: PALETTE.cream, fg: PALETTE.deepBlue, txt: 'CARACTERÍSTICA 01 / 011' },
    ];
    for (const r of rows) {
      ctx.fillStyle = r.bg;
      ctx.fillRect(36, r.y, w - 72, 350);
      drawFittedText(
        ctx,
        r.txt,
        w / 2,
        r.y + 180,
        w - 130,
        `400 118px ${DISPLAY_FONT}`,
        r.fg,
        'center',
        'middle'
      );
    }

    drawSegmentFrame(ctx, w, h, PALETTE.yellow, 'PISO · 02', 'VEREDA PORTEÑA', PALETTE.cream);
  }
}

/* ============================================================================
 * SEGMENT 3: CONECTARSE — Computadoras CRT, Disquetes, Dial-Up 0610
 * ============================================================================ */
function drawConectarseSurface(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  role: SurfaceRole
) {
  const darkBlue = '#09152E';

  if (role === 'left') {
    ctx.fillStyle = darkBlue;
    ctx.fillRect(0, 0, w, h);

    // Cream hardware-beige inspired block
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(36, 76, 980, h - 112);

    drawFittedText(ctx, 'CONECTARSE', 68, 280, 910, `400 190px ${DISPLAY_FONT}`, darkBlue);
    drawFittedText(ctx, 'DIAL-UP · 56K', 68, 415, 910, `400 115px ${DISPLAY_FONT}`, PALETTE.red);
    drawFittedText(
      ctx,
      'DISCO A:\\  ·  1.44 MB  ·  MARCANDO 0610-222',
      68,
      505,
      910,
      `600 25px ${MONO_FONT}`,
      PALETTE.ink
    );

    // Crisp schematic terminal window on far side
    ctx.strokeStyle = PALETTE.yellow;
    ctx.lineWidth = 5;
    ctx.strokeRect(1080, 96, 920, 420);
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(1080, 96, 920, 56);
    drawFittedText(ctx, 'C:\\BUENOS_AIRES\\MODEM.EXE', 1105, 125, 860, `600 26px ${MONO_FONT}`, PALETTE.ink, 'left', 'middle');

    const lines = [
      'ATDT 0610-222-4683',
      'CONNECT 56000 / V.90',
      'NO DESCOLGAR EL TELÉFONO DE LÍNEA',
      'CARGANDO PÁGINA... [████████░░] 82%',
    ];
    lines.forEach((line, idx) => {
      drawFittedText(
        ctx,
        line,
        1110,
        225 + idx * 72,
        860,
        `500 30px ${MONO_FONT}`,
        idx === 2 ? PALETTE.yellow : PALETTE.cream
      );
    });

    drawSegmentFrame(ctx, w, h, PALETTE.red, 'CAP. 03 / CONECTARSE', 'MS-DOS · WIN 95', PALETTE.cream);
  } else if (role === 'right') {
    ctx.fillStyle = darkBlue;
    ctx.fillRect(0, 0, w, h);

    // Near side red/cream punchy block
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(1080, 76, 932, h - 112);

    drawFittedText(ctx, '0610', 1120, 295, 850, `400 245px ${DISPLAY_FONT}`, PALETTE.brightCream);
    drawFittedText(ctx, 'INTERNET POR TELÉFONO', 1120, 420, 850, `400 78px ${DISPLAY_FONT}`, PALETTE.yellow);
    drawFittedText(
      ctx,
      'GUARDAR EN DISQUETE DE 3½ PULGADAS',
      1120,
      505,
      850,
      `600 25px ${MONO_FONT}`,
      PALETTE.brightCream
    );

    // Far side: Floppy disk schematic geometry
    ctx.fillStyle = PALETTE.royalBlue;
    ctx.fillRect(120, 110, 380, 380);
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(195, 110, 230, 130);
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(175, 290, 270, 180);
    drawFittedText(ctx, '1.44 MB', 310, 385, 230, `400 62px ${DISPLAY_FONT}`, PALETTE.ink, 'center', 'middle');

    drawFittedText(ctx, 'MONITOR CRT 14"', 560, 210, 470, `400 64px ${DISPLAY_FONT}`, PALETTE.cream);
    drawFittedText(ctx, 'BOTÓN TURBO: 66 MHZ', 560, 300, 470, `600 28px ${MONO_FONT}`, PALETTE.yellow);
    drawFittedText(ctx, 'CLICKEÁ LA PC →', 560, 380, 470, `600 28px ${MONO_FONT}`, PALETTE.cream);

    drawSegmentFrame(ctx, w, h, PALETTE.yellow, 'A:\\ARCHIVO.TXT', 'TCP/IP · 56 KBPS', PALETTE.yellow);
  } else if (role === 'ceiling') {
    ctx.fillStyle = darkBlue;
    ctx.fillRect(0, 0, w, h);

    const blocks = [
      { y: 120, bg: PALETTE.cream, fg: darkBlue, txt: 'MONITOR CRT · GABINETE BEIGE' },
      { y: 570, bg: PALETTE.red, fg: PALETTE.brightCream, txt: 'ATDT 0610 · CONECTANDO' },
      { y: 1020, bg: PALETTE.yellow, fg: PALETTE.ink, txt: 'NO LEVANTES EL TELÉFONO' },
      { y: 1470, bg: PALETTE.royalBlue, fg: PALETTE.cream, txt: 'DISQUETE 3.5" · SOLITARIO · PAINT' },
    ];
    for (const b of blocks) {
      ctx.fillStyle = b.bg;
      ctx.fillRect(36, b.y, w - 72, 360);
      drawFittedText(
        ctx,
        b.txt,
        w / 2,
        b.y + 185,
        w - 130,
        `400 110px ${DISPLAY_FONT}`,
        b.fg,
        'center',
        'middle'
      );
    }

    drawSegmentFrame(ctx, w, h, PALETTE.red, 'CAP. 03', 'CONEXIÓN EN CURSO', PALETTE.cream);
  } else {
    ctx.fillStyle = darkBlue;
    ctx.fillRect(0, 0, w, h);

    // Subtle crisp orthogonal grid
    ctx.strokeStyle = 'rgba(243, 237, 224, 0.14)';
    ctx.lineWidth = 2;
    for (let x = 128; x < w; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, h - 40);
      ctx.stroke();
    }

    const rows = [
      { y: 1580, bg: PALETTE.cream, fg: PALETTE.ink, txt: 'C:\\> DIR /W' },
      { y: 1120, bg: PALETTE.royalBlue, fg: PALETTE.yellow, txt: 'MÓDEM 56.000 BPS' },
      { y: 660, bg: PALETTE.red, fg: PALETTE.brightCream, txt: 'TARIFA REDUCIDA 22 HS' },
      { y: 200, bg: PALETTE.yellow, fg: PALETTE.ink, txt: 'BIENVENIDO A INTERNET' },
    ];
    for (const r of rows) {
      ctx.fillStyle = r.bg;
      ctx.fillRect(36, r.y, w - 72, 350);
      drawFittedText(
        ctx,
        r.txt,
        w / 2,
        r.y + 180,
        w - 130,
        `400 118px ${DISPLAY_FONT}`,
        r.fg,
        'center',
        'middle'
      );
    }

    drawSegmentFrame(ctx, w, h, PALETTE.yellow, 'PISO · 03', 'HARDWARE 1996', PALETTE.cream);
  }
}

/* ============================================================================
 * SEGMENT 4: CIERRE / PRÓXIMAS ESCENAS
 * ============================================================================ */
function drawCierreSurface(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  role: SurfaceRole
) {
  if (role === 'left' || role === 'right') {
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = PALETTE.deepBlue;
    ctx.fillRect(48, 84, w - 96, h - 124);

    drawFittedText(
      ctx,
      role === 'left' ? 'PRÓXIMA PARADA:' : 'MEMORIA ACTIVA:',
      92,
      190,
      w - 200,
      `600 36px ${MONO_FONT}`,
      PALETTE.yellow
    );
    drawFittedText(
      ctx,
      role === 'left' ? 'VIDEOCLUB · VHS' : 'CASSETTE · WALKMAN',
      92,
      400,
      w - 200,
      `400 185px ${DISPLAY_FONT}`,
      PALETTE.cream
    );
    drawFittedText(
      ctx,
      'SCROLLEÁ HACIA ATRÁS PARA VOLVER A RECORRER EL TÚNEL ↑',
      92,
      505,
      w - 200,
      `600 28px ${MONO_FONT}`,
      PALETTE.yellow
    );

    drawSegmentFrame(ctx, w, h, PALETTE.yellow, 'CAP. 04 / CONTINUARÁ', 'BUENOS AIRES 90s', PALETTE.cream);
  } else {
    ctx.fillStyle = PALETTE.deepBlue;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(48, 220, w - 96, 420);
    drawFittedText(
      ctx,
      'FIN DEL PROTOTIPO 01',
      w / 2,
      430,
      w - 160,
      `400 120px ${DISPLAY_FONT}`,
      PALETTE.ink,
      'center',
      'middle'
    );
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(48, 760, w - 96, 420);
    drawFittedText(
      ctx,
      'BUENOS AIRES 1990—1999',
      w / 2,
      970,
      w - 160,
      `400 112px ${DISPLAY_FONT}`,
      PALETTE.brightCream,
      'center',
      'middle'
    );
    drawSegmentFrame(ctx, w, h, PALETTE.cream, 'ARCHIVO EN CONSTRUCCIÓN', 'VOLVÉ HACIA ATRÁS', PALETTE.yellow);
  }
}

/** Shared graphic construction with a different period motif and palette in every area. */
function drawCollectionSurface(ctx: CanvasRenderingContext2D, w: number, h: number, role: SurfaceRole, segment: TunnelSegmentConfig) {
  const p = segment.palette, i = segment.index;
  const wall = role === 'left' || role === 'right';
  ctx.fillStyle = p.primaryBg; ctx.fillRect(0, 0, w, h);
  ctx.save();
  const panel = (x: number, y: number, width: number, height: number, color: string) => {ctx.fillStyle=color;ctx.fillRect(x,y,width,height);};
  if (wall) {
    panel(w*.53, h*.10, w*.45, h*.80, p.secondaryBg);
    drawFittedText(ctx, segment.title, w*.035, h*.53, w*.47, `400 ${h*.37}px ${DISPLAY_FONT}`, p.secondaryBg);
    drawFittedText(ctx, segment.title.split(' ')[1], w*.76, h*.57, w*.39, `400 ${h*.54}px ${DISPLAY_FONT}`, p.primaryBg, 'center');
    drawFittedText(ctx, segment.subtitle, w*.04, h*.72, w*.45, `600 ${h*.045}px ${MONO_FONT}`, p.secondaryBg);
  } else {
    panel(w*.08, h*.13, w*.84, h*.15, p.secondaryBg);
    drawFittedText(ctx, segment.title, w*.5, h*.235, w*.76, `400 ${w*.16}px ${DISPLAY_FONT}`, p.primaryBg, 'center');
    panel(w*.08, h*.72, w*.84, h*.09, p.accentRed);
    drawFittedText(ctx, segment.subtitle, w*.5, h*.777, w*.75, `600 ${w*.032}px ${MONO_FONT}`, p.primaryBg, 'center');
  }
  // Motifs are baked into each surface once, never animated or added as meshes.
  const cx = wall ? w*.25 : w*.5, cy = wall ? h*.85 : h*.49;
  ctx.strokeStyle=p.accentRed; ctx.fillStyle=p.accentRed; ctx.lineWidth=Math.max(3,w*.005);
  if (i === 0) {
    const cell = wall ? h*.06 : w*.055;
    for(let row=0;row<2;row++)for(let col=0;col<12;col++)if((row+col)%2===0)ctx.fillRect(cx-cell*6+col*cell,cy+row*cell,cell,cell);
  } else if (i === 1) {
    ctx.save();ctx.translate(cx,cy);ctx.scale(1,.42);ctx.beginPath();ctx.ellipse(0,0,wall?h*.22:w*.28,wall?h*.13:w*.19,-.3,0,Math.PI*2);ctx.stroke();ctx.restore();
    const r=wall?h*.065:w*.065;ctx.beginPath();ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.moveTo(cx,cy-r*1.8);ctx.lineTo(cx,cy+r*1.8);ctx.stroke();
  } else if (i === 2) {
    for(let k=0;k<4;k++){ctx.strokeStyle=k%2?p.accentYellow:p.accentRed;ctx.beginPath();ctx.arc(cx,cy, (wall?h*.055:w*.06)*(k+1),Math.PI,Math.PI*2);ctx.stroke();}
  } else if (i === 3) {
    const r=wall?h*.11:w*.18;ctx.beginPath();ctx.moveTo(cx+r*.2,cy-r);ctx.lineTo(cx-r*.4,cy+r*.1);ctx.lineTo(cx+r*.1,cy+r*.1);ctx.lineTo(cx-r*.2,cy+r);ctx.lineTo(cx+r*.5,cy-r*.1);ctx.lineTo(cx,cy-r*.1);ctx.closePath();ctx.fill();
  } else if (i === 4) {
    for(let k=0;k<5;k++){ctx.save();ctx.translate(cx+(k-2)*(wall?w*.045:w*.11),cy);ctx.rotate(-.2);ctx.fillRect(-w*.012,-h*.025,w*.025,h*.09);ctx.restore();}
  } else {
    const size=wall?h*.045:w*.06;
    for(let k=0;k<7;k++){ctx.strokeRect(cx+(k-3)*size,cy-size,size*.7,size*.7);ctx.fillRect(cx+(k-3)*size,cy+size*.3,size*.25,size*.25);}
  }
  panel(w*.02,h*.025,w*.96,h*.018,p.accentRed);
  panel(w*.02,h*.95,w*.96,h*.018,p.accentYellow);
  drawSegmentFrame(ctx,w,h,p.secondaryBg,`IC26 DROP / ${segment.chapterCode}`,segment.title,p.secondaryBg);
  ctx.restore();
}

export function createSegmentTextures(segment: TunnelSegmentConfig): Record<SurfaceRole, THREE.CanvasTexture> {
  const wallW = 2048;
  const wallH = 600;
  const floorW = 1024;
  const floorH = 2048;

  const drawForRole = (role: SurfaceRole): THREE.CanvasTexture => {
    const isWall = role === 'left' || role === 'right';
    const [canvas, ctx] = createCanvas(isWall ? wallW : floorW, isWall ? wallH : floorH);
    const w = canvas.width;
    const h = canvas.height;

    switch (segment.themeKey) {
      case 'collection':
        drawCollectionSurface(ctx, w, h, role, segment);
        break;
      case 'entrada':
        drawEntradaSurface(ctx, w, h, role);
        break;
      case 'moverse':
        drawMoverseSurface(ctx, w, h, role);
        break;
      case 'comunicarse':
        drawComunicarseSurface(ctx, w, h, role);
        break;
      case 'conectarse':
        drawConectarseSurface(ctx, w, h, role);
        break;
      case 'cierre':
        drawCierreSurface(ctx, w, h, role);
        break;
    }

    return finalizeTexture(canvas);
  };

  return {
    left: drawForRole('left'),
    right: drawForRole('right'),
    ceiling: drawForRole('ceiling'),
    floor: drawForRole('floor'),
  };
}

/** Back portal wall at the very end of the tunnel */
export function createEndPortalTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1280, 780);
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = PALETTE.deepBlue;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = PALETTE.yellow;
  ctx.lineWidth = 10;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(80, 120, w - 160, 110);
  drawFittedText(
    ctx,
    'IC26 DROP / SIX ERAS · ONE COLLECTION',
    w / 2,
    176,
    w - 220,
    `600 30px ${MONO_FONT}`,
    PALETTE.brightCream,
    'center',
    'middle'
  );

  drawFittedText(
    ctx,
    'IC26 DROP',
    w / 2,
    380,
    w - 160,
    `400 170px ${DISPLAY_FONT}`,
    PALETTE.cream,
    'center',
    'middle'
  );
  drawFittedText(
    ctx,
    '1950 — 2000',
    w / 2,
    540,
    w - 160,
    `400 140px ${DISPLAY_FONT}`,
    PALETTE.yellow,
    'center',
    'middle'
  );
  drawFittedText(
    ctx,
    'DESLIZÁ HACIA ARRIBA PARA VOLVER AL INICIO',
    w / 2,
    675,
    w - 160,
    `600 24px ${MONO_FONT}`,
    PALETTE.cream,
    'center',
    'middle'
  );

  return finalizeTexture(canvas);
}

/** Front entry collar texture (z = +5 to -4.5) so peripheral edges never expose void */
export function createCollarTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = PALETTE.deepBlue;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = PALETTE.yellow;
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 488, 488);
  return finalizeTexture(canvas);
}

/** Texture for the Guía T 3D cover */
export function createGuiaTCoverTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 768);
  // Classic yellow background
  ctx.fillStyle = '#F5C400';
  ctx.fillRect(0, 0, 512, 768);

  // Top deep blue band
  ctx.fillStyle = PALETTE.deepBlue;
  ctx.fillRect(0, 0, 512, 130);
  drawFittedText(ctx, 'CAPITAL FEDERAL Y GBA', 256, 68, 440, `700 28px ${SANS_FONT}`, '#FFFFFF', 'center', 'middle');

  // Red highlight bar
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(36, 165, 440, 48);
  drawFittedText(ctx, 'EDICIÓN DE BOLSILLO · 1995', 256, 190, 400, `600 22px ${MONO_FONT}`, '#FFFFFF', 'center', 'middle');

  // Iconic GUÍA "T"
  drawFittedText(ctx, 'GUÍA', 256, 330, 420, `400 120px ${DISPLAY_FONT}`, PALETTE.deepBlue, 'center', 'middle');
  ctx.fillStyle = PALETTE.deepBlue;
  ctx.fillRect(96, 405, 320, 190);
  drawFittedText(ctx, '"T"', 256, 505, 290, `400 160px ${DISPLAY_FONT}`, '#F5C400', 'center', 'middle');

  // Bottom street grid preview
  ctx.strokeStyle = PALETTE.deepBlue;
  ctx.lineWidth = 3;
  for (let x = 56; x <= 456; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 625);
    ctx.lineTo(x, 730);
    ctx.stroke();
  }
  for (let y = 625; y <= 730; y += 35) {
    ctx.beginPath();
    ctx.moveTo(56, y);
    ctx.lineTo(456, y);
    ctx.stroke();
  }

  // Spine border
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, 22, 768);

  return finalizeTexture(canvas);
}

/** Texture for the Guía T open/back street map page */
export function createGuiaTMapTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 768);
  ctx.fillStyle = '#F7F2E2';
  ctx.fillRect(0, 0, 512, 768);

  ctx.strokeStyle = '#9AA5B8';
  ctx.lineWidth = 2;
  for (let x = 32; x < 490; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x, 728);
    ctx.stroke();
  }
  for (let y = 40; y < 730; y += 38) {
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(480, y);
    ctx.stroke();
  }

  // Major avenues
  drawRule(ctx, 32, 260, 480, 260, PALETTE.red, 8);
  drawRule(ctx, 250, 40, 250, 728, PALETTE.deepBlue, 10);
  drawRule(ctx, 90, 680, 440, 120, '#137A48', 6);

  // Header
  ctx.fillStyle = PALETTE.deepBlue;
  ctx.fillRect(32, 24, 448, 44);
  drawFittedText(ctx, 'PLANO 24 · MICROCENTRO · TRIBUNALES', 256, 47, 420, `600 18px ${MONO_FONT}`, '#FFFFFF', 'center', 'middle');

  return finalizeTexture(canvas);
}

/** Texture for the 90s CRT monitor screen */
export function createCrtScreenTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 384);
  ctx.fillStyle = '#0A1E3A';
  ctx.fillRect(0, 0, 512, 384);

  // Title bar (Windows 95 / DOS style)
  ctx.fillStyle = '#144494';
  ctx.fillRect(14, 14, 484, 34);
  drawFittedText(ctx, 'MS-DOS · CONEXIÓN BUENOS AIRES 96', 28, 32, 440, `600 16px ${MONO_FONT}`, '#FFFFFF', 'left', 'middle');

  const lines = [
    'Microsoft(R) Windows 95',
    'C:\\BUENOS_AIRES> modem --dial 0610',
    '',
    'Marcando 0610-222-4683...',
    'CONECTADO A 56.000 BPS',
    '',
    'BIENVENIDO A CAPITAL FEDERAL',
    'DISCO A:\\ [1.44 MB LIBRE]',
    '',
    'C:\\BUENOS_AIRES> _',
  ];

  ctx.font = `500 18px ${MONO_FONT}`;
  lines.forEach((line, i) => {
    ctx.fillStyle = i === 4 ? '#F2B705' : i === 6 ? '#6EE7B7' : '#E2ECFF';
    ctx.fillText(line, 26, 86 + i * 28);
  });

  return finalizeTexture(canvas);
}

export { TUNNEL_WIDTH, TUNNEL_HEIGHT, TUNNEL_SEGMENTS };

