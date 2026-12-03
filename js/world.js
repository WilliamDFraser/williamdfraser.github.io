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
  home:    { name: "WILL'S HOUSE", sub: 'Meet Will',          x: 2,  y: 2, w: 5, h: 4, door: [4, 5],   roof: '#3f9a6b', wall: '#f3e6c8' },
  lab:     { name: 'IT LAB',       sub: 'Skills · Tech Dex',   x: 15, y: 1, w: 7, h: 5, door: [18, 5],  roof: '#4a6fa5', wall: '#e2e8ef' },
  library: { name: 'REPO LIBRARY', sub: 'GitHub projects',     x: 2,  y: 9, w: 6, h: 4, door: [4, 12],  roof: '#8a4f7d', wall: '#b9694d' },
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
export const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
export const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const disc = (g, c, cx, cy, r) => {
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
/* ---------- buildings ---------- */
export const OUTLINE = '#2b2033';

/** Geometry shared by drawing and animation. */
function frameOf(b) {
  const px = b.x * T, py = b.y * T, w = b.w * T, h = b.h * T;
  const roofH = (b.h >= 5 ? 3 : 2) * T - 4;
  return { px, py, w, h, roofH, wallY: py + roofH, dpx: b.door[0] * T, dpy: b.door[1] * T };
}

/** Shingled roof: staggered tiles, a lit ridge and a dark eave. */
function shingleRoof(g, x, y, w, h, base) {
  const dark = shade(base, -0.22), darker = shade(base, -0.4), light = shade(base, 0.16);
  R(g, base, x, y, w, h);
  for (let row = 0, yy = y + 3; yy < y + h - 4; row++, yy += 4) {
    R(g, dark, x, yy + 3, w, 1);
    for (let xx = x + (row % 2 ? 4 : 1); xx < x + w; xx += 7) { R(g, dark, xx, yy, 1, 3); R(g, light, xx + 1, yy, 2, 1); }
  }
  R(g, light, x, y, w, 2);
  R(g, shade(base, 0.3), x, y, w, 1);
  R(g, darker, x, y + h - 3, w, 3);
  R(g, shade(base, -0.55), x, y + h - 1, w, 1);
}

/** Flat roof with a raised parapet, for the lab. */
function flatRoof(g, x, y, w, h, base) {
  R(g, shade(base, -0.35), x, y, w, h);
  R(g, base, x + 2, y + 2, w - 4, h - 6);
  for (let yy = y + 5; yy < y + h - 6; yy += 5) R(g, shade(base, -0.1), x + 3, yy, w - 6, 1);
  R(g, shade(base, 0.25), x, y, w, 1);
  R(g, shade(base, -0.55), x, y + h - 1, w, 1);
}

function wallTexture(g, style, x, y, w, h, base) {
  R(g, base, x, y, w, h);
  const line = shade(base, -0.08);
  if (style === 'siding') {
    for (let yy = y + 3; yy < y + h; yy += 4) R(g, line, x, yy, w, 1);
  } else if (style === 'brick') {
    const mortar = shade(base, 0.28);
    for (let row = 0, yy = y; yy < y + h; row++, yy += 4) {
      R(g, mortar, x, yy + 3, w, 1);
      for (let xx = x + (row % 2 ? 4 : 0); xx < x + w; xx += 8) R(g, mortar, xx, yy, 1, 3);
      for (let xx = x + 2; xx < x + w; xx += 5) if (hash(xx, yy, 4) > 0.8) R(g, shade(base, -0.12), xx, yy + 1, 2, 1);
    }
  } else if (style === 'panel') {
    for (let xx = x + 7; xx < x + w; xx += 8) { R(g, line, xx, y, 1, h); R(g, shade(base, 0.08), xx + 1, y, 1, h); }
    R(g, shade(base, -0.15), x, y + 3, w, 1);
  } else {
    for (let i = 0; i < w * h / 18; i++) R(g, line, x + Math.floor(hash(i, x, 1) * w), y + Math.floor(hash(i, y, 2) * h), 1, 1);
  }
  R(g, 'rgba(0,0,0,.18)', x, y, w, 2); // shadow under the eave
}

export function windowPane(g, x, y, w, h, frame) {
  R(g, frame, x - 1, y - 1, w + 2, h + 2);
  R(g, '#86c3e6', x, y, w, h);
  R(g, '#bfe3f6', x, y, w, 2);
  R(g, '#e9f7fe', x + 1, y + h - 3, 1, 1); R(g, '#e9f7fe', x + 2, y + h - 4, 1, 1); R(g, '#e9f7fe', x + 3, y + h - 5, 1, 1);
  R(g, frame, x + Math.floor(w / 2), y, 1, h);
  R(g, frame, x, y + Math.floor(h / 2), w, 1);
  R(g, shade(frame, 0.5), x - 1, y + h + 1, w + 2, 1); // sill
}

function foundation(g, x, y, w) {
  R(g, '#8b8794', x, y, w, 3);
  for (let xx = x + 3; xx < x + w; xx += 6) R(g, '#6e6a78', xx, y, 1, 3);
  R(g, '#a9a5b2', x, y, w, 1);
}

function doorStep(g, dpx, dpy) {
  R(g, '#9c98a6', dpx + 2, dpy + 14, 12, 2);
  R(g, '#bdb9c6', dpx + 2, dpy + 14, 12, 1);
}

function building(g, id, b) {
  const { px, py, w, h, roofH, wallY, dpx, dpy } = frameOf(b);
  const wallH = h - roofH;
  const winY = wallY + 6;
  const winCols = [];
  for (let x = b.x + 1; x < b.x + b.w; x += 2) if (x !== b.door[0]) winCols.push(x * T);

  // ground shadow and outline
  R(g, 'rgba(20,30,10,.22)', px + 2, py + h, w, 3);
  R(g, OUTLINE, px - 3, py - 1, w + 6, roofH + 1);
  R(g, OUTLINE, px - 1, wallY, w + 2, wallH);

  if (id === 'home') {
    wallTexture(g, 'siding', px, wallY, w, wallH, b.wall);
    foundation(g, px, py + h - 3, w);
    for (const wx of winCols) {
      windowPane(g, wx + 3, winY, 10, 8, '#5b4636');
      R(g, '#3f7f5a', wx + 1, winY - 1, 2, 10); R(g, '#3f7f5a', wx + 13, winY - 1, 2, 10);
      R(g, '#2f6446', wx + 1, winY + 2, 2, 1); R(g, '#2f6446', wx + 13, winY + 2, 2, 1);
      R(g, '#7a4a2c', wx + 2, winY + 10, 12, 3);
      for (let i = 0; i < 5; i++) R(g, i % 2 ? '#f28fb0' : '#f5c542', wx + 3 + i * 2, winY + 9, 1, 1);
      R(g, '#4f9a4a', wx + 3, winY + 10, 10, 1);
    }
    // door with a little window
    R(g, '#e8dcc0', dpx + 2, dpy + 1, 12, 14);
    R(g, '#6b4430', dpx + 3, dpy + 2, 10, 13);
    R(g, '#80553d', dpx + 4, dpy + 6, 3, 7); R(g, '#80553d', dpx + 9, dpy + 6, 3, 7);
    R(g, '#86c3e6', dpx + 5, dpy + 3, 6, 2);
    R(g, '#f5c542', dpx + 11, dpy + 9, 1, 1);
    doorStep(g, dpx, dpy);
    shingleRoof(g, px - 2, py, w + 4, roofH, b.roof);
    // chimney
    const cx = px + w - 16;
    R(g, OUTLINE, cx - 1, py - 8, 9, 12);
    R(g, '#a5523a', cx, py - 7, 7, 11);
    for (let yy = py - 5; yy < py + 4; yy += 3) R(g, '#7f3c2a', cx, yy, 7, 1);
    R(g, '#5a5866', cx - 1, py - 9, 9, 2);
  }

  if (id === 'lab') {
    wallTexture(g, 'panel', px, wallY, w, wallH, b.wall);
    foundation(g, px, py + h - 3, w);
    // long glass bands either side of the door
    const bandY = winY, bandH = 11;
    const left = [px + 3, dpx - 3], right = [dpx + T + 3, px + w - 3];
    for (const [x0, x1] of [left, right]) {
      R(g, '#3d4a5e', x0 - 1, bandY - 1, x1 - x0 + 2, bandH + 2);
      R(g, '#6fa9d0', x0, bandY, x1 - x0, bandH);
      R(g, '#a8d4ee', x0, bandY, x1 - x0, 2);
      for (let xx = x0 + 7; xx < x1; xx += 8) R(g, '#3d4a5e', xx, bandY, 1, bandH);
      R(g, '#cfeaf8', x0 + 2, bandY + 8, 1, 1); R(g, '#cfeaf8', x0 + 3, bandY + 7, 1, 1);
    }
    // server racks visible through the left glass
    for (let i = 0; i < 3; i++) {
      const rx = left[0] + 2 + i * 9;
      if (rx + 6 > left[1]) break;
      R(g, '#1d2533', rx, bandY + 2, 6, bandH - 2);
      for (let k = 0; k < 3; k++) R(g, '#33415a', rx + 1, bandY + 3 + k * 3, 4, 1);
    }
    // a desk with a monitor through the right glass
    R(g, '#2b3444', right[0] + 4, bandY + 3, 8, 5); R(g, '#58d2ff', right[0] + 5, bandY + 4, 6, 3);
    R(g, '#8a6a4a', right[0] + 2, bandY + 8, 14, 2);
    // sliding glass doors
    R(g, '#3d4a5e', dpx + 1, dpy, 14, 16);
    R(g, '#7fb8dc', dpx + 2, dpy + 1, 5, 15); R(g, '#7fb8dc', dpx + 9, dpy + 1, 5, 15);
    R(g, '#b8def3', dpx + 2, dpy + 1, 5, 2); R(g, '#b8def3', dpx + 9, dpy + 1, 5, 2);
    R(g, '#d8dde6', dpx + 6, dpy + 8, 1, 3); R(g, '#d8dde6', dpx + 9, dpy + 8, 1, 3);
    R(g, '#2a3446', dpx, dpy - 3, 16, 3); R(g, '#59e07a', dpx + 7, dpy - 2, 2, 1);
    doorStep(g, dpx, dpy);
    flatRoof(g, px - 2, py, w + 4, roofH, b.roof);
    // rooftop gear: AC unit, vents and the dish
    R(g, OUTLINE, px + w - 30, py + 7, 16, 12);
    R(g, '#b9c2cf', px + w - 29, py + 8, 14, 10);
    disc(g, '#7d8796', px + w - 22, py + 13, 3); R(g, '#5d6675', px + w - 22, py + 13, 1, 1);
    R(g, '#c9d3df', px + 30, py + 9, 4, 4); R(g, '#c9d3df', px + 40, py + 9, 4, 4);
    R(g, '#8c96a5', px + 30, py + 12, 4, 1); R(g, '#8c96a5', px + 40, py + 12, 4, 1);
    R(g, '#8c96a5', px + 11, py + 4, 2, 10);
    disc(g, OUTLINE, px + 12, py + 4, 5); disc(g, '#e6ebf2', px + 12, py + 4, 4); disc(g, '#c4ccd8', px + 13, py + 5, 2);
    R(g, '#5d6675', px + 12, py + 1, 1, 3);
    R(g, '#8c96a5', px + w - 8, py - 9, 1, 14);
  }

  if (id === 'library') {
    wallTexture(g, 'brick', px, wallY, w, wallH, b.wall);
    foundation(g, px, py + h - 3, w);
    // bookshelf windows
    for (const wx of winCols) {
      const x0 = wx + 3, y0 = winY;
      R(g, '#3a2a1f', x0 - 1, y0 - 1, 12, 12);
      R(g, '#5a3d2a', x0, y0, 10, 10);
      for (let shelf = 0; shelf < 2; shelf++) {
        for (let i = 0; i < 10; i++) {
          const tall = hash(wx + i, shelf, 3) > 0.5 ? 0 : 1;
          const col = ['#d64f4c', '#3a9bd0', '#f5c542', '#4bab5d', '#e8dcc0', '#cc5fa3'][Math.floor(hash(wx + i, shelf, 6) * 6)];
          R(g, col, x0 + i, y0 + shelf * 5 + tall, 1, 4 - tall);
        }
        R(g, '#3a2a1f', x0, y0 + shelf * 5 + 4, 10, 1);
      }
      R(g, 'rgba(200,235,255,.25)', x0, y0, 10, 10);
      R(g, 'rgba(255,255,255,.5)', x0 + 1, y0 + 6, 1, 1); R(g, 'rgba(255,255,255,.5)', x0 + 2, y0 + 5, 1, 1);
      R(g, '#d9c9a8', x0 - 1, y0 + 11, 12, 1);
    }
    // stone columns and a double door
    R(g, '#e3dccb', dpx, dpy - 4, 2, 20); R(g, '#e3dccb', dpx + 14, dpy - 4, 2, 20);
    R(g, '#c7bfac', dpx + 1, dpy - 4, 1, 20); R(g, '#c7bfac', dpx + 15, dpy - 4, 1, 20);
    R(g, '#3a2a1f', dpx + 3, dpy + 1, 10, 14);
    R(g, '#5b3a6e', dpx + 4, dpy + 2, 4, 13); R(g, '#5b3a6e', dpx + 8, dpy + 2, 4, 13);
    R(g, '#f5c542', dpx + 7, dpy + 9, 1, 1); R(g, '#f5c542', dpx + 8, dpy + 9, 1, 1);
    doorStep(g, dpx, dpy);
    // open-book plaque over the door
    R(g, '#3a2a1f', dpx + 1, dpy - 11, 14, 8); R(g, '#f3e8c8', dpx + 2, dpy - 10, 12, 6);
    R(g, '#8a4f7d', dpx + 7, dpy - 10, 2, 6);
    R(g, '#b9a988', dpx + 3, dpy - 8, 3, 1); R(g, '#b9a988', dpx + 10, dpy - 8, 3, 1);
    R(g, '#b9a988', dpx + 3, dpy - 6, 3, 1); R(g, '#b9a988', dpx + 10, dpy - 6, 3, 1);
    shingleRoof(g, px - 2, py, w + 4, roofH, b.roof);
    // little "</>" banner on the roof
    R(g, OUTLINE, px + 34, py + 8, 28, 11); R(g, '#f3e8c8', px + 35, py + 9, 26, 9);
    const ink = '#8a4f7d';
    R(g, ink, px + 40, py + 13, 1, 1); R(g, ink, px + 41, py + 12, 1, 1); R(g, ink, px + 41, py + 14, 1, 1); R(g, ink, px + 42, py + 11, 1, 1); R(g, ink, px + 42, py + 15, 1, 1);
    R(g, ink, px + 47, py + 15, 1, 1); R(g, ink, px + 48, py + 13, 1, 2); R(g, ink, px + 49, py + 11, 1, 2);
    R(g, ink, px + 55, py + 13, 1, 1); R(g, ink, px + 54, py + 12, 1, 1); R(g, ink, px + 54, py + 14, 1, 1); R(g, ink, px + 53, py + 11, 1, 1); R(g, ink, px + 53, py + 15, 1, 1);
  }

  if (id === 'hq') {
    wallTexture(g, 'stucco', px, wallY, w, wallH, b.wall);
    R(g, '#c9b89a', px, wallY + wallH - 8, w, 2); // trim band
    foundation(g, px, py + h - 3, w);
    for (const wx of winCols) windowPane(g, wx + 3, winY, 10, 8, '#7a3a2c');
    // door with a window
    R(g, '#7a3a2c', dpx + 2, dpy + 1, 12, 15);
    R(g, '#a8473a', dpx + 3, dpy + 2, 10, 13);
    R(g, '#86c3e6', dpx + 5, dpy + 3, 6, 4); R(g, '#bfe3f6', dpx + 5, dpy + 3, 6, 1);
    R(g, '#f5c542', dpx + 11, dpy + 9, 1, 1);
    doorStep(g, dpx, dpy);
    // striped awning
    for (let i = 0; i < 20; i++) R(g, Math.floor(i / 3) % 2 ? '#fbf6e9' : '#d0573f', dpx - 2 + i, dpy - 2, 1, 4);
    for (let i = 0; i < 20; i += 2) R(g, Math.floor(i / 3) % 2 ? '#fbf6e9' : '#d0573f', dpx - 2 + i, dpy + 2, 1, 1);
    R(g, 'rgba(0,0,0,.25)', dpx - 2, dpy - 3, 20, 1);
    // "?" help sign
    R(g, OUTLINE, dpx + 3, dpy - 13, 10, 10); R(g, '#fbf6e9', dpx + 4, dpy - 12, 8, 8);
    const q = '#d0573f';
    R(g, q, dpx + 6, dpy - 11, 4, 1); R(g, q, dpx + 9, dpy - 10, 1, 2); R(g, q, dpx + 7, dpy - 8, 2, 1); R(g, q, dpx + 7, dpy - 7, 1, 1); R(g, q, dpx + 7, dpy - 5, 1, 1);
    shingleRoof(g, px - 2, py, w + 4, roofH, b.roof);
    // headset logo on the roof
    R(g, OUTLINE, px + 40, py + 7, 16, 13); R(g, '#fbf6e9', px + 41, py + 8, 14, 11);
    R(g, '#2b2d3a', px + 44, py + 10, 8, 1); R(g, '#2b2d3a', px + 43, py + 11, 1, 3); R(g, '#2b2d3a', px + 52, py + 11, 1, 3);
    R(g, '#d0573f', px + 42, py + 13, 3, 4); R(g, '#d0573f', px + 51, py + 13, 3, 4); R(g, '#2b2d3a', px + 47, py + 16, 4, 1);
  }
}

/** Things on buildings that move: chimney smoke, the antenna light, server LEDs, the door sign. */
export function drawAnimated(g, time) {
  const home = frameOf(PLACES.home);
  const cx = home.px + home.w - 13, top = home.py - 9;
  for (let k = 0; k < 3; k++) {
    const t = ((time / 2400) + k / 3) % 1;
    const r = Math.round(1 + t * 2);
    const sx = Math.round(cx + Math.sin(t * 6 + k) * 2), sy = Math.round(top - t * 16);
    disc(g, `rgba(235,235,240,${(0.65 * (1 - t)).toFixed(2)})`, sx, sy, r);
  }

  const lab = frameOf(PLACES.lab);
  if (Math.floor(time / 700) % 2) { R(g, '#ff5a4a', lab.px + lab.w - 9, lab.py - 11, 3, 3); R(g, '#ffd2cc', lab.px + lab.w - 8, lab.py - 10, 1, 1); }
  else R(g, '#7a2a24', lab.px + lab.w - 8, lab.py - 10, 1, 1);
  const bandY = lab.wallY + 6;
  for (let i = 0; i < 3; i++) {
    const rx = lab.px + 5 + i * 9;
    if (rx + 6 > lab.dpx - 3) break;
    for (let k = 0; k < 3; k++) {
      const on = hash(i, k, Math.floor(time / 250)) > 0.4;
      R(g, on ? (k === 1 ? '#f5c542' : '#59e07a') : '#24402c', rx + 4, bandY + 3 + k * 3, 1, 1);
    }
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

// Will, the owner of the town. Visitors make their own look in the character creator.
export const WILL_PAL = { skin: '#f1c9a0', hair: '#241813', shirt: '#2f8f9d', shirt2: '#226b76', pants: '#2e3557', style: 'short', headset: true };
export const NPC_PAL = { skin: '#c98e62', hair: '#1e1e2a', shirt: '#f0a43a', shirt2: '#c47f22', pants: '#4a4a5a' };

/** Hair shape on top of the base head. style: short | long | spiky | cap */
function drawHair(g, px, py, dir, pal) {
  const h = pal.hair, style = pal.style || 'short';
  if (style === 'cap') {
    const cap = pal.shirt2 || '#3b3f55';
    R(g, cap, px + 4, py, 8, 3); R(g, shade(cap, 0.25), px + 5, py, 4, 1);
    if (dir === 'down') { R(g, shade(cap, -0.3), px + 3, py + 3, 10, 1); R(g, h, px + 4, py + 3, 1, 1); R(g, h, px + 11, py + 3, 1, 1); }
    else if (dir === 'up') R(g, h, px + 4, py + 3, 8, 4);
    else if (dir === 'left') { R(g, shade(cap, -0.3), px + 2, py + 3, 5, 1); R(g, h, px + 9, py + 3, 3, 3); }
    else { R(g, shade(cap, -0.3), px + 9, py + 3, 5, 1); R(g, h, px + 4, py + 3, 3, 3); }
    return;
  }
  R(g, h, px + 4, py + 1, 8, 2);
  if (style === 'spiky') { R(g, h, px + 5, py, 1, 1); R(g, h, px + 7, py - 1, 2, 2); R(g, h, px + 10, py, 1, 1); }
  if (dir === 'up') R(g, h, px + 4, py + 1, 8, style === 'long' ? 9 : 7);
  else if (dir === 'down') {
    R(g, h, px + 4, py + 3, 1, 2); R(g, h, px + 11, py + 3, 1, 2);
    if (style === 'long') { R(g, h, px + 3, py + 2, 1, 7); R(g, h, px + 12, py + 2, 1, 7); R(g, h, px + 4, py + 5, 1, 3); R(g, h, px + 11, py + 5, 1, 3); }
  } else if (dir === 'left') {
    R(g, h, px + 8, py + 1, 4, 5);
    if (style === 'long') R(g, h, px + 9, py + 6, 4, 3);
  } else {
    R(g, h, px + 4, py + 1, 4, 5);
    if (style === 'long') R(g, h, px + 3, py + 6, 4, 3);
  }
}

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
  if (dir === 'down') { R(g, '#1e2342', px + 6, py + 4, 1, 2); R(g, '#1e2342', px + 9, py + 4, 1, 2); }
  else if (dir === 'left') R(g, '#1e2342', px + 5, py + 4, 1, 2);
  else if (dir === 'right') R(g, '#1e2342', px + 10, py + 4, 1, 2);
  drawHair(g, px, py, dir, pal);
  if (pal.glasses && dir !== 'up') {
    const f = '#1e2342';
    if (dir === 'down') { R(g, f, px + 5, py + 4, 3, 1); R(g, f, px + 8, py + 4, 3, 1); R(g, f, px + 5, py + 5, 1, 1); R(g, f, px + 10, py + 5, 1, 1); R(g, '#bfe3f6', px + 7, py + 5, 1, 1); R(g, '#bfe3f6', px + 8, py + 5, 1, 1); }
    else if (dir === 'left') { R(g, f, px + 4, py + 4, 3, 1); R(g, f, px + 4, py + 5, 1, 1); }
    else { R(g, f, px + 9, py + 4, 3, 1); R(g, f, px + 11, py + 5, 1, 1); }
  }
  if (pal.headset) {
    R(g, '#2b2d3a', px + 4, py, 8, 1); R(g, '#2b2d3a', px + 3, py + 1, 1, 2); R(g, '#2b2d3a', px + 12, py + 1, 1, 2);
    if (dir !== 'right') R(g, '#2b2d3a', px + 3, py + 3, 2, 3);
    if (dir !== 'left') R(g, '#2b2d3a', px + 11, py + 3, 2, 3);
    if (dir === 'down') { R(g, '#2b2d3a', px + 4, py + 6, 1, 1); R(g, '#2b2d3a', px + 5, py + 7, 2, 1); }
  }
}

export function portrait() {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  drawKid(c.getContext('2d'), 0, 0, 'down', 0, WILL_PAL);
  return c;
}

/* ---------- visitor characters ---------- */
export const LOOKS = {
  skin:  ['#f6d2b0', '#f1c9a0', '#d9a173', '#b07850', '#7a4b30'],
  hair:  ['#241813', '#5a3a22', '#a8642c', '#e3c06a', '#c94a3a', '#3a5aa8', '#e8e8f0'],
  shirt: ['#2f8f9d', '#d0573f', '#4bab5d', '#7f6bd8', '#f0a43a', '#3a9bd0', '#cc5fa3', '#3b3f55'],
  pants: ['#2e3557', '#4a4a5a', '#5a3d2a', '#2f5a3a', '#1e1e2a'],
  style: ['short', 'long', 'spiky', 'cap'],
  extra: ['none', 'glasses', 'headset']
};

/** Turns creator choices into a palette for drawKid. */
export function visitorPal(v) {
  return {
    skin: v.skin, hair: v.hair, shirt: v.shirt, shirt2: shade(v.shirt, -0.22), pants: v.pants,
    style: v.style, glasses: v.extra === 'glasses', headset: v.extra === 'headset'
  };
}

export function randomLook() {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  return {
    name: '', skin: pick(LOOKS.skin), hair: pick(LOOKS.hair), shirt: pick(LOOKS.shirt),
    pants: pick(LOOKS.pants), style: pick(LOOKS.style), extra: pick(['none', 'none', 'glasses'])
  };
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
export function shade(hex, amt) {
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
