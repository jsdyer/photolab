import { limits } from './config.mjs';

export const sides = ['top', 'right', 'bottom', 'left'];
const bounded = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi;
export function validSetup(p) {
  return p && [p.width, p.height].every(n => bounded(n, limits.minInch, limits.maxInch))
    && bounded(p.extra, 0, limits.maxExtra)
    && sides.every(side => bounded(p.trim?.[side], 0, limits.maxTrim))
    && /^#[a-f0-9]{6}$/i.test(p.colour);
}
export function presets(json) {
  const rows = JSON.parse(json || '[]');
  if (!Array.isArray(rows) || !rows.every(p => typeof p?.name === 'string'
    && p.name.length > 0 && p.name.length <= 60 && validSetup(p))) {
    throw new Error('Incompatible preset data');
  }
  return rows;
}

export const mm = px => px * 25.4 / limits.ppi;
export const px = mm => mm * limits.ppi / 25.4;
export function paper(setup) {
  if (!validSetup(setup)) throw new RangeError('Check the paper size and margins.');
  const width = Math.round(setup.width * limits.ppi);
  const height = Math.round(setup.height * limits.ppi);
  const box = extra => {
    const [t, r, b, l] = sides.map(s => Math.ceil(px(setup.trim[s] + extra)));
    const w = width - l - r, h = height - t - b;
    if (w <= 0 || h <= 0) throw new RangeError('Margins exceed paper.');
    return { x: l, y: t, w, h };
  };
  return { width, height, visible: box(0), inset: box(setup.extra) };
}

// All dimensions below are in pixels of the output sheet.
// Round the placed dimensions inwards and keep any odd pixel on the far side.
export function placement(setup, originalWidth, originalHeight) {
  if (![originalWidth, originalHeight].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw new RangeError('Invalid image dimensions.');
  }
  const sheet = paper(setup);
  const { width, height, visible, inset } = sheet;
  function centre(rect, scale, round) {
    const w = Math.max(1, round(originalWidth * scale));
    const h = Math.max(1, round(originalHeight * scale));
    return { x: rect.x + Math.floor((rect.w - w) / 2),
             y: rect.y + Math.floor((rect.h - h) / 2), w, h };
  }
  const filled = centre({ x:0, y:0, w:width, h:height },
    Math.max(width / originalWidth, height / originalHeight), Math.round);
  const padded = centre(inset,
    Math.min(inset.w / originalWidth, inset.h / originalHeight), Math.round);
  const loss = 100 * (1 - visible.w * visible.h / (filled.w * filled.h));
  const border = {
    left: mm(padded.x - visible.x),
    top: mm(padded.y - visible.y),
    right: mm(visible.x + visible.w - padded.x - padded.w),
    bottom: mm(visible.y + visible.h - padded.y - padded.h)
  };
  const ppi = Math.round(limits.ppi * Math.min(originalWidth / padded.w, originalHeight / padded.h));
  return { ...sheet, filled, padded, loss, border, ppi };
}
