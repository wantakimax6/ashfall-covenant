// theme.js — the strict ASHFALL COVENANT palette and canvas primitives.
// One palette everywhere: game, HUD, menus and cards. Nothing else.

export const PALETTE = {
  basalt: '#16141F',
  ember: '#FF7A29',
  gold: '#FFC93C',
  tide: '#19C2FF',
  thorn: '#3DDC84',
  bone: '#FFF6E8',
  blood: '#FF2E63',
};

export const FACTION_COLOR = {
  ember: PALETTE.ember,
  tide: PALETTE.tide,
  thorn: PALETTE.thorn,
  shared: PALETTE.gold,
  curse: PALETTE.blood,
};

export const W = 1280;
export const H = 800;

export function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill, stroke, r = 14) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function text(ctx, str, x, y, size, color, align = 'left', weight = 700, font = 'Arial, Helvetica, sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function bigNumber(ctx, str, x, y, size, color, align = 'center') {
  // Condensed-feel numerals: heavy weight, slight horizontal squeeze.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.86, 1);
  ctx.font = `900 ${size}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, 0, 0);
  ctx.restore();
}

export function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  const words = String(str).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, size, color, align, weight));
  return lines.length;
}

export function bar(ctx, x, y, w, h, frac, color, back = 'rgba(255,246,232,0.14)') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 2) {
    roundRect(ctx, x, y, fw, h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

export function diamond(ctx, cx, cy, r, color) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function flamePath(ctx, cx, cy, s) {
  // A sharp vector flame: outer tongue, inner tongue, bright core.
  ctx.beginPath();
  ctx.moveTo(cx, cy - s);
  ctx.bezierCurveTo(cx + s * 0.72, cy - s * 0.25, cx + s * 0.62, cy + s * 0.55, cx, cy + s * 0.82);
  ctx.bezierCurveTo(cx - s * 0.62, cy + s * 0.55, cx - s * 0.72, cy - s * 0.25, cx, cy - s);
  ctx.closePath();
}

export function drawFlame(ctx, cx, cy, s, outer, inner, core) {
  flamePath(ctx, cx, cy, s);
  ctx.fillStyle = outer;
  ctx.fill();
  flamePath(ctx, cx, cy + s * 0.28, s * 0.58);
  ctx.fillStyle = inner;
  ctx.fill();
  flamePath(ctx, cx, cy + s * 0.5, s * 0.3);
  ctx.fillStyle = core;
  ctx.fill();
}

export function drawDrop(ctx, cx, cy, s, color) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - s);
  ctx.bezierCurveTo(cx + s * 0.66, cy - s * 0.05, cx + s * 0.6, cy + s * 0.62, cx, cy + s * 0.8);
  ctx.bezierCurveTo(cx - s * 0.6, cy + s * 0.62, cx - s * 0.66, cy - s * 0.05, cx, cy - s);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawThorn(ctx, cx, cy, s, color) {
  // Curved briar stem with two barbs and a leaf.
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, s * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.3, cy + s * 0.85);
  ctx.bezierCurveTo(cx + s * 0.5, cy + s * 0.3, cx - s * 0.5, cy - s * 0.3, cx + s * 0.25, cy - s * 0.9);
  ctx.stroke();
  for (const [bx, by, dir] of [[0.05, 0.35, 1], [-0.12, -0.25, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + bx * s, cy + by * s);
    ctx.lineTo(cx + (bx + 0.55 * dir) * s, cy + (by - 0.34) * s);
    ctx.lineTo(cx + (bx + 0.08 * dir) * s, cy + (by + 0.18) * s);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
}

export function factionGlyph(ctx, faction, cx, cy, s) {
  if (faction === 'ember') drawFlame(ctx, cx, cy, s, PALETTE.ember, PALETTE.gold, PALETTE.bone);
  else if (faction === 'tide') drawDrop(ctx, cx, cy, s, PALETTE.tide);
  else if (faction === 'thorn') drawThorn(ctx, cx, cy, s, PALETTE.thorn);
  else diamond(ctx, cx, cy, s * 0.72, FACTION_COLOR[faction] || PALETTE.gold);
}

export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
