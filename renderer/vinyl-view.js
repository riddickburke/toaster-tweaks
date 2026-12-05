// The dedicated now-playing mode. The record is built from ASCII cells: energy bends its grooves
// and gates characters in and out, so the disc keeps its circular shape instead of spinning a square.
const clean = (value, fallback = '') => String(value || fallback).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
const initials = (song) => clean(song?.artist || song?.title || 'TOASTER').split(/\s+/).slice(0, 2).map((s) => s[0] || '').join('').toUpperCase();
const glyphs = ' .:-=+*#%@';

function recordFace(energy, t, playing, size = 51, cellAspect = 0.9) {
  const height = size, width = Math.round(size / cellAspect), cx = (width - 1) / 2, cy = (height - 1) / 2, c = cy, rows = [];
  for (let y = 0; y < height; y++) {
    let row = '';
    for (let x = 0; x < width; x++) {
      const dx = (x - cx) * cellAspect, dy = y - cy, r = Math.hypot(dx, dy), angle = Math.atan2(dy, dx);
      const radius = r / c;
      if (radius > 1 || radius < 0.18) { row += ' '; continue; }
      const band = energy[Math.floor((((angle + Math.PI) / (Math.PI * 2)) * energy.length)) % energy.length] || 0;
      const motion = playing ? 1 : 0.24;
      const ripple = Math.sin(angle * 7 - t * 2.2 + r * 0.28) * (0.35 + band * 1.75) * motion;
      const groove = Math.sin((r + ripple) * 2.25 + Math.sin(angle * 4 - t * 1.1) * motion);
      const spiral = Math.sin(angle * 6 - radius * 24 - t * 1.4 + band * 2);
      const petal = Math.sin(angle * 5 + Math.sin(t * 0.7) * 0.7 + radius * 9);
      const edge = Math.max(0, Math.min(1, (1.02 - radius) / 0.58));
      const fade = edge * edge * (3 - 2 * edge);
      const level = (0.12 + band * 0.54 + Math.max(0, groove) * 0.18 + Math.max(0, spiral) * 0.13 + Math.max(0, petal) * 0.10) * fade * motion;
      const threshold = 0.12 + (1 - fade) * 0.20;
      row += level > threshold ? glyphs[Math.min(glyphs.length - 1, Math.floor(level * 13))] : ' ';
    }
    rows.push(row);
  }
  return rows.join('\n');
}

function centerLabel(t, playing, cellAspect, size = 17) {
  const width = Math.round(size / cellAspect), cx = (width - 1) / 2, cy = (size - 1) / 2, radiusMax = cy, rows = [];
  for (let y = 0; y < size; y++) {
    let row = '';
    for (let x = 0; x < width; x++) {
      const dx = (x - cx) * cellAspect, dy = y - cy, radius = Math.hypot(dx, dy) / radiusMax;
      if (radius > 1 || radius < 0.16) { row += ' '; continue; }
      const angle = Math.atan2(dy, dx), spin = playing ? t * 1.5 : 0;
      const groove = Math.sin(radius * 38 + Math.sin(angle * 6 + spin) * 1.3 - spin);
      const radial = Math.sin(radius * 15 - angle * 2 + spin * 0.4);
      const fade = Math.max(0, Math.min(1, (1.03 - radius) / 0.34));
      const level = (0.16 + Math.max(0, groove) * 0.58 + Math.max(0, radial) * 0.24) * fade;
      row += level > 0.24 ? ' .:-=+*#%@'[Math.min(9, Math.floor(level * 10))] : ' ';
    }
    rows.push(row);
  }
  return rows.join('\n');
}

function paintCover(ctx, canvas, art, color) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (art) {
    try {
      const w = art.naturalWidth || art.width, h = art.naturalHeight || art.height;
      if (w && h) {
        const scale = Math.max(canvas.width / w, canvas.height / h), dw = w * scale, dh = h * scale;
        ctx.drawImage(art, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
        return;
      }
    } catch { /* the art can still be decoding */ }
  }
  ctx.fillStyle = color;
  ctx.font = `700 ${Math.max(12, Math.round(canvas.width / 11))}px monospace`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('NO COVER', canvas.width / 2, canvas.height / 2);
}

export function createVinylView({ root, button }) {
  const $ = (selector) => root.querySelector(selector);
  const ascii = $('.vinyl-ascii'), label = $('.vinyl-label');
  const cover = $('.vinyl-cover'), coverCtx = cover.getContext('2d');
  const fontMeter = document.createElement('canvas').getContext('2d');
  const fields = {
    title: $('.vinyl-title'), artist: $('.vinyl-artist'), album: $('.vinyl-album'), next: $('.vinyl-next-title'), source: $('.vinyl-source'),
    tempo: $('.vinyl-tempo'), key: $('.vinyl-key'), bar: $('.vinyl-bar'), live: $('.vinyl-live'),
  };
  const visualSelect = $('#vinyl-visual');
  let lastSong = '', lastArt = null, lastRecordAt = -Infinity, cellAspect = 0.9;
  let colors = { bg: [0, 0, 0], fg: [235, 235, 235] };
  function measureCellAspect() {
    const style = getComputedStyle(ascii), lineHeight = parseFloat(style.lineHeight);
    fontMeter.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if (lineHeight > 0) cellAspect = Math.max(0.45, Math.min(1.25, fontMeter.measureText('M').width / lineHeight));
  }
  measureCellAspect();
  addEventListener('resize', measureCellAspect);
  document.fonts?.ready.then(measureCellAspect);
  function update({ song, source, art, tempo, key, at, next = '', playing, t = 0, col = null, levels = null }) {
    const title = clean(song?.title, 'waiting for a song'), artist = clean(song?.artist);
    const songKey = `${title}\u0000${artist}\u0000${clean(song?.album)}`;
    if (songKey !== lastSong) {
      lastSong = songKey;
      fields.title.textContent = title;
      fields.artist.textContent = artist || 'artist unknown';
      fields.album.textContent = clean(song?.album, 'album not reported');
    }
    fields.next.textContent = clean(next, 'no next track reported');
    if (col) colors = col;
    if (art !== lastArt || !lastArt) {
      lastArt = art || null;
      paintCover(coverCtx, cover, lastArt, `rgb(${colors.fg.join(',')})`);
    }
    fields.source.textContent = clean(source, 'no source').toUpperCase();
    fields.tempo.textContent = `${tempo?.locked && tempo.bpm ? Math.round(tempo.bpm) : '---'} BPM`;
    fields.key.textContent = `${key || '---'} KEY`;
    fields.bar.textContent = tempo?.locked && at ? `BAR ${String(at.bar + 1).padStart(3, '0')}.${Math.floor(at.step / 4) + 1}` : 'BAR ---.-';
    fields.live.textContent = playing ? '● LIVE SIGNAL' : song?.title ? '◌ SIGNAL HELD' : '○ NO SIGNAL';
    root.classList.toggle('spinning', !!playing && !!song?.title);
    if (t - lastRecordAt >= 1 / 20) {
      lastRecordAt = t;
      const energy = new Float32Array(32);
      if (levels) energy.set(levels.subarray(0, energy.length));
      ascii.textContent = recordFace(energy, t, !!playing, 51, cellAspect);
      label.textContent = centerLabel(t, !!playing, cellAspect);
    }
  }
  visualSelect.value = 'spectrum';
  return { update, visualSelect, button };
}
