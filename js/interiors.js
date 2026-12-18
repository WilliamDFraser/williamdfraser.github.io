// Building interiors: each room is a small tile map with furniture you can walk up to and use.
// An object's `act` says what happens when the player presses E facing it:
//   { say: [...] }            show lines in the dialog box
//   { panel: 'id', arg }      open a window (see PANELS in main.js)
//   { say: ctx => [...] }     lines that use the visitor's name (ctx.name)
//   then: 'panel id'          open a window after the dialog ends
import { PROFILE, SKILLS, TYPES, TOOLBELT, PROJECTS, BADGES, QUESTS, BEYOND, WILL_TEXT } from './content.js';
import { T, COLS, ROWS, R, disc, hash, shade, OUTLINE, windowPane, drawKid, creature, WILL_PAL } from './world.js';

// Room layout shared by every building:
//   rows 1-2 back wall, x 3 and 20 side walls, row 14 front wall with the exit at x 11-12.
//   Floor is x 4-19, y 3-13. The player comes in at (11, 13) facing up.
const FLOOR = { x0: 4, x1: 19, y0: 3, y1: 13 };
export const EXIT = [[11, 14], [12, 14]];
export const SPAWN = [11, 13];

/** Splits long text into dialog-sized pieces at sentence breaks. */
function chunk(text, max = 130) {
  const out = []; let cur = '';
  for (const s of text.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) || [text]) {
    if ((cur + s).length > max && cur) { out.push(cur.trim()); cur = ''; }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/* ---------- room shell ---------- */
function makeGrid() {
  const g = Array.from({ length: ROWS }, () => Array(COLS).fill('X'));
  for (let y = 1; y <= 14; y++) for (let x = 3; x <= 20; x++) {
    g[y][x] = (y <= 2 || x === 3 || x === 20 || y === 14) ? 'w' : 'f';
  }
  for (const [x, y] of EXIT) g[y][x] = 'E';
  return g;
}

const STYLES = {
  home:    { floor: 'wood',    floorC: '#c9925a', wall: '#ecdcb8', stripe: '#e2cfa6', trim: '#7a4a2c', top: '#4f3b2e' },
  lab:     { floor: 'tile',    floorC: '#d3dbe5', wall: '#e2e8ef', stripe: '#d3dbe5', trim: '#3d4a5e', top: '#2f3a4c' },
  library: { floor: 'wood',    floorC: '#8a5a3e', wall: '#6b4430', stripe: '#5e3b29', trim: '#3a2a1f', top: '#2e2018' },
  hq:      { floor: 'checker', floorC: '#efe6d6', wall: '#f4eadb', stripe: '#eadcc6', trim: '#7a3a2c', top: '#4a2a26' }
};

function drawFloorTile(g, st, x, y) {
  const px = x * T, py = y * T;
  if (st.floor === 'wood') {
    R(g, st.floorC, px, py, T, T);
    for (let k = 0; k < 4; k++) {
      R(g, shade(st.floorC, -0.14), px, py + k * 4 + 3, T, 1);
      const seam = Math.floor(hash(x, y * 4 + k, 7) * 16);
      R(g, shade(st.floorC, -0.2), px + seam, py + k * 4, 1, 3);
      if (hash(x, y * 4 + k, 9) > 0.7) R(g, shade(st.floorC, 0.08), px + ((seam + 6) % 14), py + k * 4 + 1, 3, 1);
    }
  } else if (st.floor === 'tile') {
    R(g, st.floorC, px, py, T, T);
    R(g, shade(st.floorC, -0.1), px, py, T, 1); R(g, shade(st.floorC, -0.1), px, py, 1, T);
    R(g, shade(st.floorC, 0.06), px + 1, py + 1, 6, 1);
  } else {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      R(g, (i + j) % 2 ? shade(st.floorC, -0.1) : st.floorC, px + i * 8, py + j * 8, 8, 8);
    }
  }
}

function drawShell(g, id) {
  const st = STYLES[id];
  R(g, '#120f1e', 0, 0, COLS * T, ROWS * T);
  for (let y = FLOOR.y0; y <= FLOOR.y1; y++) for (let x = FLOOR.x0; x <= FLOOR.x1; x++) drawFloorTile(g, st, x, y);
  for (const [x, y] of EXIT) drawFloorTile(g, st, x, y);
  // back wall
  const wx = FLOOR.x0 * T, ww = (FLOOR.x1 - FLOOR.x0 + 1) * T;
  R(g, st.wall, wx, T, ww, 2 * T);
  for (let xx = wx + 4; xx < wx + ww; xx += 8) R(g, st.stripe, xx, T + 4, 3, 2 * T - 8);
  R(g, st.top, wx, T, ww, 4);
  R(g, shade(st.top, 0.3), wx, T + 4, ww, 1);
  R(g, st.trim, wx, 3 * T - 4, ww, 4);
  R(g, shade(st.trim, 0.3), wx, 3 * T - 4, ww, 1);
  R(g, 'rgba(0,0,0,.16)', wx, 3 * T, ww, 3); // shadow on the floor
  // side and front walls, seen from above
  const wallTop = st.top, edge = shade(st.top, 0.35);
  R(g, wallTop, 3 * T, T, T, 14 * T); R(g, edge, 4 * T - 2, T, 2, 14 * T);
  R(g, wallTop, 20 * T, T, T, 14 * T); R(g, edge, 20 * T, T, 2, 14 * T);
  R(g, wallTop, 3 * T, 14 * T, 8 * T, T); R(g, wallTop, 13 * T, 14 * T, 8 * T, T);
  R(g, edge, 4 * T, 14 * T, 7 * T, 2); R(g, edge, 13 * T, 14 * T, 7 * T, 2);
  // doorway and mat
  R(g, '#a8473a', 11 * T + 3, 13 * T + 10, 2 * T - 6, 6); R(g, '#c8695a', 11 * T + 4, 13 * T + 11, 2 * T - 8, 1);
  R(g, 'rgba(255,240,200,.35)', 11 * T, 15 * T - 3, 2 * T, 3);
}

/* ---------- furniture ---------- */
const WOOD = '#a0714a', WOOD_D = '#7a5236', WOOD_DD = '#5a3d2a';
const SPINES = ['#d64f4c', '#3a9bd0', '#f5c542', '#4bab5d', '#e8dcc0', '#cc5fa3', '#e0912b'];

function shelf(g, px, py, w, h, seed) {
  R(g, OUTLINE, px - 1, py - 1, w + 2, h + 2);
  R(g, WOOD_D, px, py, w, h);
  R(g, WOOD_DD, px + 2, py + 2, w - 4, h - 4);
  for (let row = 0, yy = py + 3; yy + 6 <= py + h - 2; row++, yy += 7) {
    for (let xx = px + 3; xx < px + w - 3;) {
      const bw = 1 + Math.floor(hash(xx, row, seed) * 2);
      const tall = Math.floor(hash(xx, row, seed + 1) * 2);
      R(g, SPINES[Math.floor(hash(xx, row, seed + 2) * SPINES.length)], xx, yy + tall, bw, 5 - tall);
      xx += bw + (hash(xx, row, seed + 3) > 0.85 ? 1 : 0);
    }
    R(g, WOOD_D, px + 2, yy + 5, w - 4, 2);
  }
}
function desk(g, px, py, w) {
  R(g, OUTLINE, px - 1, py + 3, w + 2, 12);
  R(g, WOOD, px, py + 4, w, 6); R(g, shade(WOOD, 0.15), px, py + 4, w, 1);
  R(g, WOOD_D, px, py + 10, w, 4);
  R(g, WOOD_DD, px + 1, py + 14, 2, 2); R(g, WOOD_DD, px + w - 3, py + 14, 2, 2);
}
function monitor(g, px, py, glow = '#58d2ff') {
  R(g, OUTLINE, px - 1, py - 1, 12, 10);
  R(g, '#2b3444', px, py, 10, 8); R(g, glow, px + 1, py + 1, 8, 5);
  R(g, shade(glow, 0.4), px + 1, py + 1, 8, 1);
  R(g, '#2b3444', px + 4, py + 8, 2, 2);
}
function plant(g, px, py) {
  R(g, 'rgba(0,0,0,.2)', px + 3, py + 14, 10, 2);
  R(g, OUTLINE, px + 3, py + 8, 10, 8); R(g, '#b0624a', px + 4, py + 9, 8, 6); R(g, '#c8795f', px + 4, py + 9, 8, 1);
  disc(g, '#2f7d4a', px + 8, py + 5, 5); disc(g, '#44a061', px + 6, py + 4, 2); disc(g, '#44a061', px + 10, py + 6, 2);
}
function rug(g, px, py, w, h, c) {
  R(g, shade(c, -0.3), px, py, w, h); R(g, c, px + 2, py + 2, w - 4, h - 4);
  R(g, shade(c, 0.25), px + 5, py + 5, w - 10, 1); R(g, shade(c, 0.25), px + 5, py + h - 6, w - 10, 1);
  for (let xx = px + 8; xx < px + w - 8; xx += 8) disc(g, shade(c, 0.2), xx, py + h / 2, 1);
}
function frameOnWall(g, px, py, w, h, inner) {
  R(g, OUTLINE, px - 1, py - 1, w + 2, h + 2); R(g, '#c9a227', px, py, w, h); R(g, inner, px + 2, py + 2, w - 4, h - 4);
}
function wallWindow(g, x) { windowPane(g, x * T + 3, T + 7, 10, 12, '#5b4636'); }

/* ---------- actors ---------- */
const LIBRARIAN = { skin: '#e8b88a', hair: '#8a8a96', shirt: '#8a4f7d', shirt2: '#6b3a60', pants: '#3a2a4a' };
const CLERK = { skin: '#b07850', hair: '#3a2418', shirt: '#d0573f', shirt2: '#a8473a', pants: '#2e3557', headset: true };

// Buddie: Will's dog, curled up asleep (tan coat, white chest/paws/blaze, brown collar).
function drawDog(g, px, py, time) {
  const TAN = '#b8692f', TAN_L = '#cf8447', TAN_D = '#8a4a1f', WHITE = '#f4efe6', WHITE_D = '#d9d0c0';
  const breathe = Math.floor(time / 900) % 2;               // slow rise and fall
  R(g, 'rgba(0,0,0,.2)', px + 1, py + 13, 15, 2);           // shadow
  R(g, TAN, px, py + 10, 2, 1);                             // tail
  R(g, TAN, px + 1, py + 8 - breathe, 9, 5 + breathe);      // body
  R(g, TAN_L, px + 2, py + 8 - breathe, 6, 1);              // back highlight
  R(g, TAN_D, px + 2, py + 12, 4, 1);                       // tucked back leg
  R(g, WHITE, px + 7, py + 10, 3, 3);                       // white chest
  R(g, WHITE, px + 8, py + 12, 6, 2); R(g, WHITE_D, px + 8, py + 13, 6, 1); // front paws
  R(g, '#6b3f26', px + 9, py + 7, 1, 5);                    // collar
  R(g, TAN, px + 10, py + 7, 5, 5);                         // head, resting low
  R(g, TAN_D, px + 10, py + 7, 2, 4);                       // floppy ear
  R(g, WHITE, px + 13, py + 7, 1, 3);                       // white blaze
  R(g, WHITE, px + 12, py + 10, 4, 2);                      // muzzle
  R(g, '#3a2418', px + 11, py + 9, 2, 1);                   // closed eye
  R(g, '#1e1a1a', px + 15, py + 10, 1, 1);                  // nose
  const z = Math.floor(time / 600) % 4;                     // drifting "z"
  if (z < 3) {
    const zx = px + 10 + z, zy = py + 3 - z;
    R(g, '#ffffff', zx, zy, 4, 1); R(g, '#ffffff', zx + 2, zy + 1, 1, 1); R(g, '#ffffff', zx + 1, zy + 2, 1, 1); R(g, '#ffffff', zx, zy + 3, 4, 1);
  }
}

/* ---------- rooms ---------- */
function build(id, name, setup) {
  const grid = makeGrid();
  const objAt = {};
  const objects = [];
  const actors = [];
  const add = (o) => {
    objects.push(o);
    for (const [x, y] of o.tiles) { objAt[x + ',' + y] = o; if (grid[y][x] === 'f') grid[y][x] = 'o'; }
    return o;
  };
  const actor = (a) => { actors.push(a); add({ ...a, tiles: [[a.x, a.y]] }); return a; };
  const anim = [];
  setup({ add, actor, anim });

  const bg = document.createElement('canvas'); bg.width = COLS * T; bg.height = ROWS * T;
  const g = bg.getContext('2d');
  drawShell(g, id);
  for (const o of objects) if (o.draw) o.draw(g);

  return {
    id, name, grid, objAt, actors, bg,
    walkable: (x, y) => !!grid[y] && (grid[y][x] === 'f' || grid[y][x] === 'E'),
    isExit: (x, y) => grid[y]?.[x] === 'E',
    animate: (ctx, time) => anim.forEach(f => f(ctx, time))
  };
}

function homeRoom() {
  return build('home', "WILL'S HOUSE", ({ add, actor, anim }) => {
    // Will himself, standing by his computer. He turns to face the visitor when they come close.
    actor({
      name: 'WILL', x: 10, y: 4, act: { say: ctx => WILL_TEXT(ctx.name), then: 'card' },
      draw: (g, px, py, t, player) => {
        let dir = 'down';
        if (player && Math.abs(player.x - 10) + Math.abs(player.y - 4) <= 4) {
          const dx = player.x - 10, dy = player.y - 4;
          dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        }
        drawKid(g, px, py, dir, 0, WILL_PAL);
      }
    });
    add({ tiles: [], draw: g => { wallWindow(g, 6); wallWindow(g, 15); rug(g, 8 * T, 7 * T + 4, 8 * T, 4 * T, '#2f8f9d'); } });
    add({
      name: 'TRAINER CARD', tiles: [[11, 2], [12, 2]], act: { panel: 'card' },
      draw: g => {
        frameOnWall(g, 11 * T + 2, T + 6, 28, 18, '#ffe9a8');
        R(g, '#b98a22', 11 * T + 6, T + 10, 8, 10); R(g, '#7a5a12', 11 * T + 17, T + 11, 10, 1); R(g, '#7a5a12', 11 * T + 17, T + 14, 8, 1); R(g, '#7a5a12', 11 * T + 17, T + 17, 9, 1);
      }
    });
    add({
      name: 'BED', tiles: [[4, 3], [5, 3], [4, 4], [5, 4]], act: { say: ['A comfy bed. No time to sleep, there are tickets to close!'] },
      draw: g => {
        const px = 4 * T, py = 3 * T - 6;
        R(g, OUTLINE, px - 1, py - 1, 2 * T + 2, 2 * T + 8);
        R(g, '#7a4a2c', px, py, 2 * T, 2 * T + 6);
        R(g, '#f4f0e6', px + 2, py + 3, 2 * T - 4, 10); R(g, '#ffffff', px + 4, py + 4, 12, 6);
        R(g, '#2f8f9d', px + 2, py + 13, 2 * T - 4, 2 * T - 10); R(g, '#3fa7b6', px + 2, py + 13, 2 * T - 4, 2);
        for (let yy = py + 18; yy < py + 2 * T + 2; yy += 5) R(g, '#226b76', px + 2, yy, 2 * T - 4, 1);
      }
    });
    add({
      name: 'COMPUTER', tiles: [[8, 3], [9, 3]], act: { say: PROFILE.about.flatMap(t => chunk(t)) },
      draw: g => {
        desk(g, 8 * T, 3 * T - 4, 2 * T);
        monitor(g, 8 * T + 4, 3 * T - 10);
        R(g, '#3b3f55', 8 * T + 17, 3 * T - 1, 10, 3); R(g, '#d8dde6', 8 * T + 18, 3 * T, 8, 1);
        R(g, '#4a4f6a', 8 * T + 8, 4 * T + 2, 12, 9); R(g, '#3b3f55', 8 * T + 9, 4 * T + 11, 2, 3); R(g, '#3b3f55', 8 * T + 17, 4 * T + 11, 2, 3);
      }
    });
    add({
      name: 'TV', tiles: [[14, 3], [15, 3]],
      act: { say: ['An old handheld console sits next to the TV.', 'Playing a monster-collecting adventure on one of these is what got me hooked on computers, and it inspired this whole town.'] },
      draw: g => {
        const px = 14 * T, py = 3 * T - 2;
        R(g, OUTLINE, px - 1, py + 5, 2 * T + 2, 12); R(g, WOOD_D, px, py + 6, 2 * T, 10);
        R(g, OUTLINE, px + 5, py - 11, 22, 17); R(g, '#22222e', px + 6, py - 10, 20, 15);
        R(g, '#9aa6b5', px + 3, py + 8, 6, 4); R(g, '#6fb153', px + 4, py + 9, 4, 2);
      }
    });
    anim.push((g, t) => { const c = ['#3a5a8a', '#4a6a9a', '#3a6a7a'][Math.floor(t / 400) % 3]; R(g, c, 14 * T + 8, 3 * T - 10, 16, 11); R(g, 'rgba(255,255,255,.25)', 14 * T + 8, 3 * T - 10, 16, 2); });
    // photos from community events and clubs, read from _data/experience.yml (beyond)
    add({
      name: 'PHOTO WALL', tiles: [[16, 2], [17, 2]],
      act: { say: ['Photos from outside work:', ...BEYOND.map(b => `${b.ttl}: ${b.d}`)] },
      draw: g => {
        const px = 16 * T, py = T + 5;
        // a snowy Christmas photo, a market stall photo, and a small club photo
        R(g, OUTLINE, px + 1, py - 1, 14, 12); R(g, '#f4f0e6', px + 2, py, 12, 10); R(g, '#3a5a8a', px + 3, py + 1, 10, 6);
        R(g, '#fbfcfd', px + 3, py + 6, 10, 2); R(g, '#2f7d4a', px + 7, py + 2, 2, 4); R(g, '#d64f4c', px + 7, py + 3, 1, 1); R(g, '#f5c542', px + 7, py + 1, 2, 1);
        R(g, OUTLINE, px + 17, py + 1, 14, 11); R(g, '#f4f0e6', px + 18, py + 2, 12, 9); R(g, '#a8473a', px + 19, py + 3, 10, 3);
        R(g, '#fbf6e9', px + 20, py + 3, 2, 3); R(g, '#fbf6e9', px + 24, py + 3, 2, 3); R(g, '#8a5a3e', px + 19, py + 6, 10, 3);
        R(g, OUTLINE, px + 9, py + 13, 12, 9); R(g, '#f4f0e6', px + 10, py + 14, 10, 7); R(g, '#4bab5d', px + 11, py + 15, 8, 4); R(g, '#d64f4c', px + 14, py + 16, 2, 2);
      }
    });
    add({
      name: 'BOOKSHELF', tiles: [[18, 3], [19, 3]],
      act: { say: ['A shelf of notes and textbooks. Right now I\'m:', ...PROFILE.currently.map(c => '• ' + c)] },
      draw: g => shelf(g, 18 * T + 1, 2 * T - 6, 2 * T - 2, T + 20, 11)
    });
    add({
      name: 'CARD BINDER', tiles: [[5, 9], [6, 9]],
      act: { say: ['A binder full of trading cards.', 'Collecting and trading cards is my favourite hobby outside of tech.'] },
      draw: g => {
        const px = 5 * T, py = 9 * T;
        R(g, OUTLINE, px - 1, py + 1, 2 * T + 2, 12); R(g, WOOD, px, py + 2, 2 * T, 8); R(g, WOOD_D, px, py + 10, 2 * T, 2);
        R(g, WOOD_DD, px + 2, py + 12, 2, 4); R(g, WOOD_DD, px + 2 * T - 4, py + 12, 2, 4);
        R(g, '#d64f4c', px + 8, py + 3, 14, 6); R(g, '#f5c542', px + 14, py + 3, 2, 6);
        R(g, '#3a9bd0', px + 24, py + 2, 4, 6); R(g, '#f4f0e6', px + 25, py + 3, 2, 4);
      }
    });
    add({ name: 'PLANT', tiles: [[4, 13]], act: { say: ['A happy little plant. It gets watered more often than the servers get patched.'] }, draw: g => plant(g, 4 * T, 13 * T) });
    add({ name: 'PLANT', tiles: [[19, 13]], act: { say: ['Another plant. This one is thriving on fluorescent light.'] }, draw: g => plant(g, 19 * T, 13 * T) });
    actor({ name: 'BUDDIE', x: 12, y: 9, act: { say: ['Buddie, my dog, is fast asleep on the rug.', 'Zzz... Buddie is in power-saving mode. Please do not wake him.'] }, draw: (g, px, py, t) => drawDog(g, px, py, t) });
  });
}

function labRoom() {
  return build('lab', 'IT LAB', ({ add, actor, anim }) => {
    const racks = [4, 5, 6, 19];
    add({
      name: 'SERVER RACK', tiles: racks.map(x => [x, 3]), act: { say: ['The servers hum quietly. Every light is green.', 'Uptime: 99.98%. The other 0.02% was a planned reboot, promise.'] },
      draw: g => racks.forEach(x => {
        const px = x * T, py = 2 * T - 4;
        R(g, OUTLINE, px, py - 1, T, T + 22); R(g, '#1d2533', px + 1, py, T - 2, T + 20);
        for (let k = 0; k < 6; k++) R(g, '#33415a', px + 2, py + 2 + k * 5, T - 4, 3);
      })
    });
    anim.push((g, t) => racks.forEach(x => {
      for (let k = 0; k < 6; k++) {
        const on = hash(x, k, Math.floor(t / 220)) > 0.35;
        R(g, on ? (k % 3 ? '#59e07a' : '#f5c542') : '#24402c', x * T + 11, 2 * T - 2 + k * 5, 2, 1);
      }
    }));
    add({
      name: 'TECH DEX TERMINAL', tiles: [[11, 3], [12, 3]], act: { panel: 'dex' },
      draw: g => {
        const px = 11 * T, py = T + 4;
        R(g, OUTLINE, px + 1, py - 1, 2 * T - 2, 22); R(g, '#2b3444', px + 2, py, 2 * T - 4, 20);
        R(g, '#0f2a3a', px + 4, py + 2, 2 * T - 8, 15);
        desk(g, px, 3 * T - 4, 2 * T);
        R(g, '#3b3f55', px + 8, 3 * T - 1, 16, 3);
      }
    });
    anim.push((g, t) => {
      const px = 11 * T + 4, py = T + 6, w = 2 * T - 8;
      R(g, '#0f2a3a', px, py, w, 15);
      R(g, '#58d2ff', px + 2, py + 2, 10, 1); R(g, '#59e07a', px + 2, py + 5, 16, 1); R(g, '#58d2ff', px + 2, py + 8, 12, 1);
      if (Math.floor(t / 450) % 2) R(g, '#e6fbff', px + 2 + (Math.floor(t / 900) % 3) * 4, py + 11, 3, 2);
    });
    add({
      name: 'WHITEBOARD', tiles: [[15, 2], [16, 2], [17, 2]],
      act: { say: ['The whiteboard lists everything in my toolbelt:', ...chunk(TOOLBELT.join(', ') + '.', 120)] },
      draw: g => {
        const px = 15 * T + 2, py = T + 6;
        R(g, OUTLINE, px - 1, py - 1, 3 * T - 2, 20); R(g, '#9aa6b5', px, py, 3 * T - 4, 18); R(g, '#fbfcfd', px + 1, py + 1, 3 * T - 6, 15);
        R(g, '#3a9bd0', px + 4, py + 4, 16, 1); R(g, '#d64f4c', px + 4, py + 8, 24, 1); R(g, '#4bab5d', px + 4, py + 12, 12, 1);
        R(g, '#3a9bd0', px + 26, py + 4, 14, 1); R(g, '#2b3444', px + 30, py + 9, 8, 5);
      }
    });
    add({ tiles: [], draw: g => { wallWindow(g, 8); } });
    // skill creatures on pedestals
    const spots = [[5, 6], [8, 6], [15, 6], [18, 6], [5, 10], [8, 10], [15, 10], [18, 10]];
    SKILLS.forEach((s, i) => {
      const [x, y] = spots[i]; if (x === undefined) return;
      const color = TYPES[s.t], sprite = creature(s.n, color);
      add({
        tiles: [], draw: g => {
          const px = x * T, py = y * T;
          R(g, 'rgba(0,0,0,.2)', px + 1, py + 12, 14, 4);
          R(g, OUTLINE, px + 1, py + 8, 14, 8); R(g, '#9c98a6', px + 2, py + 9, 12, 6); R(g, '#c4c0cc', px + 2, py + 9, 12, 2);
          R(g, color, px + 4, py + 13, 8, 1);
        }
      });
      actor({
        name: `#${String(i + 1).padStart(3, '0')} ${s.n.toUpperCase()}`, x, y,
        act: { say: [`#${String(i + 1).padStart(3, '0')} ${s.n.toUpperCase()} · ${s.t} type · Lv ${s.lv}`, s.what + '.'] },
        draw: (g, px, py, t) => {
          const bob = Math.floor((t / 400) + i) % 2;
          g.drawImage(sprite, px + 1, py - 4 - bob);
        }
      });
    });
    add({ name: 'PLANT', tiles: [[4, 13]], act: { say: ['Even the plant is on the network. It tweets when it needs water.'] }, draw: g => plant(g, 4 * T, 13 * T) });
    add({ name: 'PLANT', tiles: [[19, 13]], act: { say: ['A plant that survived three server room moves.'] }, draw: g => plant(g, 19 * T, 13 * T) });
  });
}

function libraryRoom() {
  return build('library', 'REPO LIBRARY', ({ add, actor, anim }) => {
    const shelves = [4, 5, 6, 7, 8, 15, 16, 17, 18, 19];
    add({
      name: 'BOOKSHELF', tiles: shelves.map(x => [x, 3]), act: { say: ['Shelves packed with old commits, README files and a suspicious number of TODO comments.'] },
      draw: g => { shelf(g, 4 * T, T + 4, 5 * T, 2 * T + 8, 3); shelf(g, 15 * T, T + 4, 5 * T, 2 * T + 8, 8); }
    });
    add({ tiles: [], draw: g => { rug(g, 10 * T + 4, 6 * T, 4 * T - 8, 8 * T, '#8a2f3a'); } });
    add({
      name: 'LIBRARIAN', tiles: [[10, 5], [11, 5], [12, 5], [13, 5]],
      act: { say: ['Welcome to the Repo Library! Each open book on a table is one of Will\'s projects.', 'Read one to see what it does and get a link to its code on GitHub.'] },
      draw: g => {
        const px = 10 * T, py = 5 * T;
        R(g, OUTLINE, px - 1, py - 1, 4 * T + 2, T + 2); R(g, WOOD_D, px, py, 4 * T, T); R(g, WOOD, px, py, 4 * T, 5);
        R(g, shade(WOOD, 0.2), px, py, 4 * T, 1);
        R(g, '#e8dcc0', px + 6, py + 1, 8, 3); R(g, '#3a9bd0', px + 40, py + 1, 6, 3); R(g, '#f5c542', px + 50, py, 2, 4);
      }
    });
    actor({ name: 'LIBRARIAN', x: 11, y: 4, act: { say: ['Shh... this is a library. But I can whisper: every project here links to its source code.'] }, draw: (g, px, py) => drawKid(g, px + 8, py, 'down', 0, LIBRARIAN) });
    // project tables
    const tables = [6, 11, 16];
    PROJECTS.forEach((pj, i) => {
      const x = tables[i]; if (x === undefined) return;
      const color = TYPES[pj.t];
      add({
        name: pj.name.toUpperCase(), tiles: [[x, 9], [x + 1, 9]], act: { panel: 'project', arg: i },
        draw: g => {
          const px = x * T, py = 9 * T;
          R(g, 'rgba(0,0,0,.2)', px + 1, py + 13, 2 * T - 2, 3);
          R(g, OUTLINE, px - 1, py + 1, 2 * T + 2, 13); R(g, color, px, py + 2, 2 * T, 11); R(g, shade(color, 0.2), px, py + 2, 2 * T, 2);
          R(g, shade(color, -0.25), px, py + 11, 2 * T, 2);
          R(g, OUTLINE, px + 7, py - 2, 18, 10); R(g, '#f8f1dc', px + 8, py - 1, 8, 8); R(g, '#f8f1dc', px + 16, py - 1, 8, 8);
          R(g, '#cfc3a4', px + 15, py - 1, 2, 8);
          for (let k = 0; k < 3; k++) { R(g, '#b9a988', px + 10, py + 1 + k * 2, 4, 1); R(g, '#b9a988', px + 18, py + 1 + k * 2, 4, 1); }
        }
      });
      anim.push((g, t) => {
        const phase = (t / 1200 + i * 0.33) % 1;
        const sy = Math.round(9 * T - 4 - phase * 10);
        g.fillStyle = `rgba(255,236,150,${(0.9 * (1 - phase)).toFixed(2)})`;
        g.fillRect(x * T + 15 + Math.round(Math.sin(phase * 6 + i) * 4), sy, 2, 2);
      });
    });
    add({ name: 'PLANT', tiles: [[4, 13]], act: { say: ['A fern. It has read every book here twice.'] }, draw: g => plant(g, 4 * T, 13 * T) });
    add({ name: 'PLANT', tiles: [[19, 13]], act: { say: ['A potted plant guarding the exit.'] }, draw: g => plant(g, 19 * T, 13 * T) });
  });
}

function hqRoom() {
  return build('hq', 'HELP DESK HQ', ({ add, actor }) => {
    add({
      name: 'BADGE CASE', tiles: [[5, 2], [6, 2], [7, 2], [8, 2]], act: { panel: 'badges' },
      draw: g => {
        const px = 5 * T, py = T + 4;
        R(g, OUTLINE, px - 1, py - 1, 4 * T + 2, 24); R(g, WOOD_D, px, py, 4 * T, 22); R(g, '#3a2a4a', px + 2, py + 2, 4 * T - 4, 18);
        BADGES.forEach((b, i) => {
          const bx = px + 6 + (i % 4) * 14, by = py + 4 + Math.floor(i / 4) * 8;
          R(g, b.ok ? b.c : '#4a4666', bx, by, 6, 6); if (b.ok) R(g, shade(b.c, 0.35), bx, by, 3, 2);
        });
        R(g, 'rgba(255,255,255,.12)', px + 2, py + 2, 4 * T - 4, 3);
      }
    });
    add({
      name: 'QUEST BOARD', tiles: [[15, 2], [16, 2], [17, 2], [18, 2]], act: { panel: 'quests' },
      draw: g => {
        const px = 15 * T, py = T + 4;
        R(g, OUTLINE, px - 1, py - 1, 4 * T + 2, 24); R(g, WOOD_D, px, py, 4 * T, 22); R(g, '#c8995a', px + 2, py + 2, 4 * T - 4, 18);
        [[6, 4, '#fbf6e9'], [20, 6, '#ffe9a8'], [34, 3, '#fbf6e9'], [48, 5, '#d9f0fb']].forEach(([dx, dy, c]) => {
          R(g, c, px + dx, py + dy, 10, 12); R(g, '#d64f4c', px + dx + 4, py + dy, 2, 2);
          R(g, '#b9a988', px + dx + 2, py + dy + 5, 6, 1); R(g, '#b9a988', px + dx + 2, py + dy + 8, 5, 1);
        });
      }
    });
    add({
      name: 'HELP DESK', tiles: [[9, 5], [10, 5], [11, 5], [12, 5], [13, 5], [14, 5]],
      act: { say: ['Welcome to Help Desk HQ! How can I help?', 'Will\'s work history is pinned on the quest board, and his certs and awards are in the badge case.', 'Each desk out front is a job or school he has done. Go take a look!'] },
      draw: g => {
        const px = 9 * T, py = 5 * T;
        R(g, OUTLINE, px - 1, py - 1, 6 * T + 2, T + 2); R(g, '#7a3a2c', px, py, 6 * T, T); R(g, '#c9b89a', px, py, 6 * T, 5); R(g, '#e3d6bc', px, py, 6 * T, 1);
        R(g, '#a8473a', px + 4, py + 7, 6 * T - 8, 2);
        monitor(g, px + 66, py - 8, '#58d2ff');
        R(g, '#f5c542', px + 12, py + 1, 6, 3); R(g, '#e8dcc0', px + 22, py + 1, 8, 3);
      }
    });
    actor({ name: 'HELP DESK', x: 11, y: 4, act: { say: ['Have you tried turning it off and on again? Kidding. Check the quest board for Will\'s experience.'] }, draw: (g, px, py) => drawKid(g, px + 8, py, 'down', 0, CLERK) });
    add({
      name: 'WATER COOLER', tiles: [[19, 3]], act: { say: ['Water cooler gossip: someone in the IT Lab named all the servers after snacks.'] },
      draw: g => {
        const px = 19 * T, py = 3 * T;
        R(g, OUTLINE, px + 3, py - 12, 10, 28); R(g, '#d8dde6', px + 4, py, 8, 15);
        R(g, '#7fc8ef', px + 4, py - 11, 8, 11); R(g, '#b8e4f8', px + 5, py - 10, 2, 8);
      }
    });
    // one desk per quest
    const desks = [4, 8, 14, 18];
    QUESTS.forEach((q, i) => {
      const x = desks[i]; if (x === undefined) return;
      add({
        name: q.ttl.split(' · ')[0].toUpperCase(), tiles: [[x, 9], [x + 1, 9]],
        act: { say: [`${q.ttl}`, `${q.when.replace('–', 'to')}.`, ...chunk(q.d)] },
        draw: g => {
          desk(g, x * T, 9 * T - 4, 2 * T);
          monitor(g, x * T + 4, 9 * T - 10, ['#58d2ff', '#59e07a', '#f5c542', '#cc5fa3'][i]);
          R(g, '#4a4f6a', x * T + 10, 10 * T + 2, 12, 9);
        }
      });
    });
    add({ name: 'PLANT', tiles: [[4, 13]], act: { say: ['A plant with its own support ticket: "Leaves turning brown, please advise."'] }, draw: g => plant(g, 4 * T, 13 * T) });
    add({ name: 'PLANT', tiles: [[19, 13]], act: { say: ['This plant has been here longer than the printers.'] }, draw: g => plant(g, 19 * T, 13 * T) });
  });
}

let cache = null;
/** Builds every room once, on first use. */
export function interiors() {
  if (!cache) cache = { home: homeRoom(), lab: labRoom(), library: libraryRoom(), hq: hqRoom() };
  return cache;
}
