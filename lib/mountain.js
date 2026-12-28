// Climbing path on the mountain card, in a 320x170 viewBox.
export const MOUNTAIN_PATH = [
  [18, 148],
  [82, 116],
  [138, 94],
  [205, 62],
  [282, 28],
];

// Point along the path for a 0-100 percentage, interpolated by segment length
// so the dot climbs at a steady speed.
export function mountainPoint(pct) {
  const p = Math.max(0, Math.min(100, Number(pct) || 0)) / 100;
  const segments = [];
  let total = 0;
  for (let i = 1; i < MOUNTAIN_PATH.length; i++) {
    const [x1, y1] = MOUNTAIN_PATH[i - 1];
    const [x2, y2] = MOUNTAIN_PATH[i];
    const len = Math.hypot(x2 - x1, y2 - y1);
    segments.push({ x1, y1, x2, y2, len });
    total += len;
  }
  if (p >= 1) { const [x, y] = MOUNTAIN_PATH[MOUNTAIN_PATH.length - 1]; return { x, y }; }
  let target = p * total;
  for (const s of segments) {
    if (target <= s.len) {
      const f = s.len ? target / s.len : 0;
      return { x: s.x1 + (s.x2 - s.x1) * f, y: s.y1 + (s.y2 - s.y1) * f };
    }
    target -= s.len;
  }
  const [x, y] = MOUNTAIN_PATH[MOUNTAIN_PATH.length - 1];
  return { x, y };
}
