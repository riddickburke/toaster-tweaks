// Small, transparent text field behind vinyl mode. Every mark is a changing ASCII character; bands
// from Toaster's audio clock push the spectrum and orbit outward and accelerate the rain.
import { bands } from './visuals.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const RAMP = ' .:-=+*#%@';
const hash = (x, y) => (Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;

export function createVinylVisualizer(canvas) {
  const ctx = canvas.getContext('2d');
  const meter = document.createElement('canvas').getContext('2d');
  const spectrum = new Float32Array(72), smooth = new Float32Array(72);
  let w = 0, h = 0, cols = 0, rows = 0, cw = 9, rh = 17, font = '';
  function resize() {
    const dpr = Math.min(1.35, devicePixelRatio || 1);
    w = innerWidth; h = innerHeight;
    const fam = getComputedStyle(document.documentElement).getPropertyValue('--font').trim() || 'monospace';
    font = `13px ${fam}`; meter.font = font; cw = meter.measureText('M').width || 9; rh = 17;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.font = font; ctx.textBaseline = 'middle';
    cols = Math.ceil(w / cw); rows = Math.ceil(h / rh);
  }
  addEventListener('resize', resize);
  document.fonts?.ready.then(resize);
  resize();

  function draw(t, eng, mode, col) {
    if (!mode || mode === 'off') {
      if (!canvas.hidden) { canvas.hidden = true; ctx.clearRect(0, 0, w, h); }
      return;
    }
    canvas.hidden = false;
    if (!canvas.width || w !== innerWidth || h !== innerHeight || font !== `13px ${getComputedStyle(document.documentElement).getPropertyValue('--font').trim()}`) resize();
    bands(eng, spectrum, 30, 16000, t);
    for (let i = 0; i < smooth.length; i++) smooth[i] += (spectrum[i] - smooth[i]) * (spectrum[i] > smooth[i] ? 0.36 : 0.12);
    ctx.clearRect(0, 0, w, h);
    const [r, g, b] = col.fg;
    const put = (x, y, amp, seed = 0) => {
      if (x < 0 || x >= cols || y < 0 || y >= rows || amp < 0.08) return;
      const flicker = Math.sin(t * 3.1 + x * 0.43 + y * 0.27 + seed) * 0.5 + 0.5;
      const level = clamp(amp * (0.62 + flicker * 0.56), 0, 1);
      const glyph = RAMP[Math.min(RAMP.length - 1, Math.floor(level * (RAMP.length - 1)))];
      if (glyph === ' ') return;
      ctx.fillStyle = `rgba(${r},${g},${b},${0.22 + level * 0.42})`;
      ctx.fillText(glyph, x * cw, y * rh);
    };

    if (mode === 'spectrum') {
      const mid = rows * 0.53, max = rows * 0.42;
      for (let x = 0; x < cols; x++) {
        const energy = smooth[Math.min(smooth.length - 1, Math.floor(x / cols * smooth.length))];
        const wobble = Math.sin(t * 2.4 + x * 0.14) * (0.4 + energy * 2.2);
        const height = Math.max(0, (energy * max * 1.8 + wobble) * (0.45 + energy));
        const top = Math.floor(mid - height), bottom = Math.ceil(mid + height * 0.72);
        for (let y = top; y <= bottom; y++) {
          const dist = Math.abs(y - mid) / Math.max(1, height);
          const amp = energy * (0.5 + 0.5 * (1 - dist)) + (dist < 0.13 ? 0.24 : 0);
          put(x, y, amp, dist * 5);
        }
      }
    } else if (mode === 'orbit') {
      const cx = cols / 2, cy = rows / 2, radius = Math.min(cols, rows) * 0.46;
      for (let a = 0; a < Math.PI * 2; a += 0.035) {
        const band = smooth[Math.floor((a / (Math.PI * 2)) * smooth.length) % smooth.length];
        const wave = band * Math.min(cols, rows) * 0.17;
        for (let ring = 0; ring < 4; ring++) {
          const phase = t * (0.65 + ring * 0.2) + a * (3 + ring) + ring * 2;
          const rr = radius * (0.34 + ring * 0.2) + wave * Math.sin(phase) + Math.sin(phase * 2.1) * 1.4;
          const x = Math.round(cx + Math.cos(a + t * 0.08) * rr), y = Math.round(cy + Math.sin(a + t * 0.08) * rr * (rh / cw));
          put(x, y, 0.18 + band * 0.78 + Math.max(0, Math.sin(phase)) * 0.18, phase);
        }
      }
    } else if (mode === 'spiral' || mode === 'bloom') {
      const cx = cols / 2, cy = rows / 2;
      const radiusMax = Math.min(w, h) * 0.47;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const dx = (x * cw - cx * cw) / radiusMax, dy = (y * rh - cy * rh) / radiusMax;
        const radius = Math.hypot(dx, dy), angle = Math.atan2(dy, dx);
        if (radius > 1) continue;
        const band = smooth[((Math.floor((angle + Math.PI) / (Math.PI * 2) * smooth.length) % smooth.length) + smooth.length) % smooth.length];
        if (mode === 'spiral') {
          const arm = Math.sin(angle * 5 - radius * 25 + t * (0.9 + band * 1.4));
          const curl = Math.sin(angle * 2 + radius * 13 - t * 0.7);
          const envelope = Math.max(0, 1 - radius * 0.92) * Math.min(1, radius * 9);
          const amp = Math.max(0, arm * 0.72 + curl * 0.18 + band * 0.55) * envelope;
          put(x, y, amp, arm + angle);
        } else {
          const petals = 7;
          const bloom = 0.34 + band * 0.11 + 0.19 * Math.cos(petals * angle - t * (0.8 + band));
          const edge = Math.max(0, 1 - Math.abs(radius - bloom) / 0.095);
          const inner = Math.max(0, 1 - Math.abs(radius - bloom * 0.55) / 0.065);
          const center = Math.max(0, 1 - radius / 0.14);
          const amp = edge * (0.36 + band * 0.64) + inner * (0.2 + band * 0.45) + center * 0.42;
          put(x, y, amp, angle * petals + t);
        }
      }
    } else if (mode === 'rain') {
      const trail = Math.max(4, Math.min(13, Math.floor(rows * 0.22)));
      for (let x = 0; x < cols; x++) {
        const energy = smooth[(x * 7) % smooth.length];
        const speed = 3.5 + energy * 15;
        const phase = (hash(x, 1) + 1) % 1;
        const head = (t * speed + phase * (rows + trail)) % (rows + trail);
        const active = energy > 0.055 || Math.sin(t * 2 + x) > 0.82;
        if (!active) continue;
        for (let k = 0; k < trail; k++) {
          const y = Math.floor(head) - k;
          const charSeed = Math.floor(t * 6 + x * 9 + k * 5);
          put(x, y, energy * (1 - k / trail) + (k === 0 ? 0.42 : 0.08), charSeed);
        }
      }
    }
  }

  return { draw };
}
