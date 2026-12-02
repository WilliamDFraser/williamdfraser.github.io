// The town: tile map, buildings, and all the pixel-art drawing.
// Every sprite is drawn with plain rectangles on a canvas, so there are no image files.

export const T = 16, COLS = 24, ROWS = 15;

// Tiles: G grass, P path, T tree, W water, F flowers, B building, D door, S sign, M mailbox, N npc
export const map = Array.from({ length: ROWS }, () => Array(COLS).fill('G'));
for (let c = 0; c < COLS; c++) { map[0][c] = 'T'; map[ROWS - 1][c] = 'T'; }
for (let r = 0; r < ROWS; r++) { map[r][0] = 'T'; map[r][COLS - 1] = 'T'; }
for (let c = 1; c < COLS - 1; c++) { map[7][c] = 'P'; map[13][c] = 'P'; }
for (let r = 1; r < ROWS - 1; r++) { map[r][11] = 'P'; map[r][12] = 'P'; }

export const PLACES = {
  home:    { name: 'HOME',         sub: 'About me',            x: 2,  y: 2, w: 5, h: 4, door: [4, 5],   roof: '#3f9a6b', wall: '#f3e6c8' },
  lab:     { name: 'IT LAB',       sub: 'Skills · Tech Dex',   x: 15, y: 1, w: 7, h: 5, door: [18, 5],  roof: '#4a6fa5', wall: '#e2e8ef' },
  library: { name: 'REPO LIBRARY', sub: 'GitHub projects',     x: 2,  y: 9, w: 6, h: 4, door: [4, 12],  roof: '#8a4f7d', wall: '#efe1cf' },
  hq:      { name: 'HELP DESK HQ', sub: 'Experience · Badges', x: 15, y: 9, w: 6, h: 4, door: [17, 12], roof: '#d0573f', wall: '#f4eadb' },
  mail:    { name: 'MAILBOX',      sub: 'Contact' },
  map:     { name: 'TOWN MAP',     sub: 'Where to find everything' }
};

export const MAILBOX = [10, 8];
export const NPC = [9, 11];

export const bldAt = {};
for (const [id, b] of Object.entries(PLACES)) {
  if (!b.w) continue;
  for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { map[y][x] = 'B'; bldAt[x + ',' + y] = id; }
  map[b.door[1]][b.door[0]] = 'D';
}
map[6][4] = 'P'; map[6][18] = 'P';
for (let y = 2; y <= 4; y++) for (let x = 8; x <= 9; x++) map[y][x] = 'W';
map[6][13] = 'S';
map[MAILBOX[1]][MAILBOX[0]] = 'M';
map[NPC[1]][NPC[0]] = 'N';
[[7, 6], [13, 2], [14, 4], [13, 4], [9, 9], [10, 10], [13, 11], [14, 12], [21, 8], [22, 11], [8, 12], [14, 9], [22, 6], [7, 8]]
  .forEach(([x, y]) => { if (map[y][x] === 'G') map[y][x] = 'F'; });
[[14, 1], [13, 1], [22, 13], [1, 8], [8, 6]].forEach(([x, y]) => { if (map[y][x] === 'G') map[y][x] = 'T'; });

const WALK = new Set(['G', 'P', 'F', 'D']);
export const walkable = (x, y) => !!map[y] && WALK.has(map[y][x]);

/* ---------- drawing helpers ---------- */
const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const disc = (g, c, cx, cy, r) => {
  g.fillStyle = c;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r * 0.6) g.fillRect(cx + dx, cy + dy, 1, 1);
};

function grass(g, x, y) {
  const px = x * T, py = y * T; R(g, '#8ccf6a', px, py, T, T);
  for (let i = 0; i < 3; i++) {
    const tx = px + Math.floor(hash(x, y, i) * 13) + 1, ty = py + Math.floor(hash(x, y, i + 9) * 12) + 2;
    R(g, '#6fb153', tx, ty, 1, 2); R(g, '#6fb153', tx + 2, ty, 1, 2); R(g, '#a6de86', tx + 1, ty - 1, 1, 1);
  }
}
function path(g, x, y) {
  const px = x * T, py = y * T; R(g, '#e8d3a0', px, py, T, T);
  for (let i = 0; i < 4; i++) R(g, '#d2b77f', px + Math.floor(hash(x, y, i + 3) * 14) + 1, py + Math.floor(hash(x, y, i + 7) * 14) + 1, 2, 1);
}
function tree(g, x, y) {
  grass(g, x, y); const px = x * T, py = y * T;
  R(g, '#6b4a2b', px + 6, py + 11, 4, 5); R(g, '#4d331d', px + 6, py + 15, 4, 1);
  disc(g, '#245f39', px + 8, py + 7, 7); disc(g, '#2f7d4a', px + 7, py + 6, 6); disc(g, '#44a061', px + 5, py + 4, 2);
}
function flower(g, x, y) {
  grass(g, x, y);
  const px = x * T + 5 + Math.floor(hash(x, y, 2) * 5), py = y * T + 5 + Math.floor(hash(x, y, 5) * 5);
  const col = hash(x, y, 8) > 0.5 ? '#f2f2f2' : '#f28fb0';
  R(g, col, px - 1, py, 1, 1); R(g, col, px + 1, py, 1, 1); R(g, col, px, py - 1, 1, 1); R(g, col, px, py + 1, 1, 1); R(g, '#f5c542', px, py, 1, 1);
}
function sign(g, x, y) {
  grass(g, x, y); const px = x * T, py = y * T;
  R(g, '#6b4a2b', px + 7, py + 9, 2, 6); R(g, '#4d331d', px + 1, py + 2, 14, 8); R(g, '#c89b5c', px + 2, py + 3, 12, 6);
  R(g, '#8a6434', px + 4, py + 5, 8, 1); R(g, '#8a6434', px + 4, py + 7, 6, 1);
}
function mailbox(g, x, y) {
  grass(g, x, y); const px = x * T, py = y * T;
  R(g, '#6b4a2b', px + 7, py + 8, 2, 7); R(g, '#8f2e2a', px + 3, py + 3, 10, 6); R(g, '#d9534f', px + 3, py + 3, 10, 5);
  R(g, '#f3c0be', px + 4, py + 4, 3, 1); R(g, '#f5c542', px + 12, py + 1, 1, 5); R(g, '#f5c542', px + 12, py + 1, 3, 2);
}
function building(g, id, b) {
  const px = b.x * T, py = b.y * T, w = b.w * T, h = b.h * T, roofH = (b.h >= 5 ? 3 : 2) * T - 4;
  R(g, b.wall, px, py + roofH, w, h - roofH); R(g, 'rgba(0,0,0,.12)', px, py + h - 3, w, 3);
  for (let x = b.x; x < b.x + b.w; x++) {
    if (x === b.door[0] || (x - b.x) % 2 === 0) continue;
    const wx = x * T + 3, wy = py + roofH + 6;
    R(g, '#5b4636', wx - 1, wy - 1, 12, 10); R(g, '#9fd3f0', wx, wy, 10, 8); R(g, '#d9f0fb', wx + 1, wy + 1, 3, 2); R(g, '#5b4636', wx + 4, wy, 1, 8);
  }
  R(g, b.roof, px - 2, py, w + 4, roofH);
  for (let yy = py + 3; yy < py + roofH - 2; yy += 4) R(g, 'rgba(0,0,0,.18)', px - 2, yy, w + 4, 1);
  R(g, 'rgba(0,0,0,.3)', px - 2, py + roofH - 2, w + 4, 2); R(g, 'rgba(255,255,255,.18)', px - 2, py, w + 4, 2);
  const dpx = b.door[0] * T, dpy = b.door[1] * T;
  R(g, '#3a2a1f', dpx + 3, dpy + 2, 10, 14); R(g, '#5b4130', dpx + 4, dpy + 3, 8, 13); R(g, '#f5c542', dpx + 10, dpy + 9, 1, 1);
  if (id === 'home') { R(g, '#8b5a3c', px + w - 14, py - 6, 6, 10); R(g, '#6b4430', px + w - 15, py - 7, 8, 2); }
  if (id === 'lab') {
    R(g, '#c9d3df', px + 10, py - 5, 2, 7); disc(g, '#c9d3df', px + 11, py - 7, 3); R(g, '#4a6fa5', px + 10, py - 8, 2, 2);
    R(g, '#1d2a40', px + w - 26, py + roofH + 5, 14, 18);
    for (let i = 0; i < 4; i++) { R(g, '#3f5a85', px + w - 24, py + roofH + 7 + i * 4, 10, 2); R(g, i % 2 ? '#59e07a' : '#f5c542', px + w - 15, py + roofH + 7 + i * 4, 1, 1); }
  }
  if (id === 'library') {
    R(g, '#3a2a1f', dpx + 1, dpy - 10, 14, 8); R(g, '#e6d6a8', dpx + 2, dpy - 9, 12, 6); R(g, '#8a4f7d', dpx + 7, dpy - 9, 1, 6);
    R(g, '#8a4f7d', dpx + 3, dpy - 7, 3, 1); R(g, '#8a4f7d', dpx + 10, dpy - 7, 3, 1);
  }
  if (id === 'hq') {
    R(g, '#3a2a1f', dpx + 3, dpy - 11, 10, 9); R(g, '#fff', dpx + 4, dpy - 10, 8, 7);
    R(g, '#d0573f', dpx + 6, dpy - 9, 4, 1); R(g, '#d0573f', dpx + 9, dpy - 8, 1, 2); R(g, '#d0573f', dpx + 7, dpy - 6, 2, 1); R(g, '#d0573f', dpx + 7, dpy - 4, 2, 1);
  }
}

/** Draws everything that never moves into an offscreen canvas. */
export function drawBackground(width, height) {
  const bg = document.createElement('canvas'); bg.width = width; bg.height = height;
  const g = bg.getContext('2d');
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const t = map[y][x];
    if (t === 'P' || t === 'D') path(g, x, y);
    else if (t === 'T') tree(g, x, y);
    else if (t === 'F') flower(g, x, y);
    else if (t === 'S') sign(g, x, y);
    else if (t === 'M') mailbox(g, x, y);
    else grass(g, x, y);
  }
  for (const [id, b] of Object.entries(PLACES)) if (b.w) building(g, id, b);
  for (const b of Object.values(PLACES)) if (b.w) R(g, '#b0624a', b.door[0] * T + 3, (b.door[1] + 1) * T, 10, 2);
  return bg;
}

/** Animated pond. */
export function drawWater(g, time) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (map[y][x] !== 'W') continue;
    const px = x * T, py = y * T; R(g, '#4aa3df', px, py, T, T);
    const off = Math.floor(time / 300 + x * 3 + y * 5) % 8;
    R(g, '#7cc4ee', px + off, py + 4, 5, 1); R(g, '#7cc4ee', px + ((off + 5) % 10), py + 11, 4, 1);
  }
  R(g, '#5f9e45', 8 * T, 2 * T, 2 * T, 1); R(g, '#5f9e45', 8 * T, 5 * T - 1, 2 * T, 1);
}

export const PLAYER_PAL = { skin: '#f1c9a0', hair: '#241813', shirt: '#2f8f9d', shirt2: '#226b76', pants: '#2e3557', headset: true };
export const NPC_PAL = { skin: '#c98e62', hair: '#1e1e2a', shirt: '#f0a43a', shirt2: '#c47f22', pants: '#4a4a5a' };

/** A 16x16 character. frame 0 = standing, 1/2 = walking. */
export function drawKid(g, px, py, dir, frame, pal) {
  px = Math.round(px); py = Math.round(py);
  g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(px + 3, py + 14, 10, 2); g.fillRect(px + 4, py + 13, 8, 1);
  R(g, pal.pants, px + 5, py + 12 + (frame === 1 ? -1 : 0), 2, 3); R(g, pal.pants, px + 9, py + 12 + (frame === 2 ? -1 : 0), 2, 3);
  py += frame ? -1 : 0;
  R(g, pal.shirt, px + 4, py + 8, 8, 5); R(g, pal.shirt2, px + 4, py + 12, 8, 1);
  R(g, pal.shirt, px + 3, py + 9, 1, 3); R(g, pal.shirt, px + 12, py + 9, 1, 3);
  R(g, pal.skin, px + 3, py + 12, 1, 1); R(g, pal.skin, px + 12, py + 12, 1, 1);
  R(g, pal.skin, px + 4, py + 2, 8, 6);
  R(g, pal.hair, px + 4, py + 1, 8, 2);
  if (dir === 'up') R(g, pal.hair, px + 4, py + 1, 8, 7);
  else if (dir === 'down') { R(g, pal.hair, px + 4, py + 3, 1, 2); R(g, pal.hair, px + 11, py + 3, 1, 2); R(g, '#1e2342', px + 6, py + 4, 1, 2); R(g, '#1e2342', px + 9, py + 4, 1, 2); }
  else if (dir === 'left') { R(g, pal.hair, px + 8, py + 1, 4, 5); R(g, '#1e2342', px + 5, py + 4, 1, 2); }
  else { R(g, pal.hair, px + 4, py + 1, 4, 5); R(g, '#1e2342', px + 10, py + 4, 1, 2); }
  if (pal.headset) {
    R(g, '#2b2d3a', px + 4, py, 8, 1); R(g, '#2b2d3a', px + 3, py + 1, 1, 2); R(g, '#2b2d3a', px + 12, py + 1, 1, 2);
    if (dir !== 'right') R(g, '#2b2d3a', px + 3, py + 3, 2, 3);
    if (dir !== 'left') R(g, '#2b2d3a', px + 11, py + 3, 2, 3);
    if (dir === 'down') { R(g, '#2b2d3a', px + 4, py + 6, 1, 1); R(g, '#2b2d3a', px + 5, py + 7, 2, 1); }
  }
}

export function portrait() {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  drawKid(c.getContext('2d'), 0, 0, 'down', 0, PLAYER_PAL);
  return c;
}

/* ---------- Tech Dex creatures: a symmetric sprite seeded by the name ---------- */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(v * (1 + amt))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
export function creature(name, color) {
  const N = 14, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  let seed = 0; for (const ch of name) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
  const r = rng(seed), on = Array.from({ length: N }, () => Array(N).fill(0));
  for (let y = 2; y < N - 2; y++) for (let x = 2; x < 7; x++) {
    const dist = Math.abs(y - 7) / 5 + (6 - x) / 6;
    if (r() > dist * 0.55 + 0.15) { on[y][x] = 1; on[y][N - 1 - x] = 1; }
  }
  for (let y = 4; y < 10; y++) { on[y][5] = on[y][6] = on[y][7] = on[y][8] = 1; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (on[y][x]) { g.fillStyle = y > 8 ? shade(color, -0.18) : color; g.fillRect(x, y, 1, 1); }
    else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => on[y + dy]?.[x + dx])) { g.fillStyle = '#1e2342'; g.fillRect(x, y, 1, 1); }
  }
  g.fillStyle = '#fff'; g.fillRect(5, 5, 2, 2); g.fillRect(7, 5, 2, 2);
  g.fillStyle = '#1e2342'; g.fillRect(6, 6, 1, 1); g.fillRect(8, 6, 1, 1);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(5, 3, 2, 1);
  return c;
}
