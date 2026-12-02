// Game loop, input, dialog and the building windows.
import {
  PROFILE, TYPES, SKILLS, TOOLBELT, PROJECTS, BADGES, QUESTS, CONTACT,
  INTRO, SIGN_TEXT, NPC_TEXT, POND_TEXT
} from './content.js';
import {
  T, COLS, ROWS, map, PLACES, MAILBOX, NPC, bldAt, walkable,
  drawBackground, drawWater, drawAnimated, drawKid, portrait, creature, PLAYER_PAL, NPC_PAL
} from './world.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- canvas ---------- */
const cv = $('game'), ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const bg = drawBackground(cv.width, cv.height);

/* ---------- player state ---------- */
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SPEED = 6.5; // tiles per second
const p = { x: 11, y: 9, fx: 11, fy: 9, dir: 'down', moving: false, t: 0, step: 0 };
const dirStack = [];
let modalOpen = false, dialogQ = null, currentPlace = null;

function tryMove(dir) {
  p.dir = dir;
  const [dx, dy] = DIRS[dir], nx = p.x + dx, ny = p.y + dy;
  if (!walkable(nx, ny)) return;
  p.fx = p.x; p.fy = p.y; p.x = nx; p.y = ny; p.t = 0; p.moving = true;
}
function onArrive() {
  if (map[p.y][p.x] !== 'D') return;
  dirStack.length = 0;
  openPlace(bldAt[p.x + ',' + p.y], () => { p.y += 1; p.fy = p.y; p.dir = 'down'; });
}
function interact() {
  if (dialogQ) { advanceDialog(); return; }
  if (modalOpen) return;
  const [dx, dy] = DIRS[p.dir], t = map[p.y + dy]?.[p.x + dx];
  if (t === 'S') say(SIGN_TEXT);
  else if (t === 'M') openPlace('mail');
  else if (t === 'N') say(NPC_TEXT);
  else if (t === 'W') say(POND_TEXT);
}

/* ---------- dialog box ---------- */
const dlg = $('dialog'), dlgText = $('dialogText');
let typing = null, full = '';
function say(lines, done, instantFirst) {
  dialogQ = { lines: [...lines], done };
  showLine(dialogQ.lines.shift(), instantFirst);
}
function showLine(text, instant) {
  dlg.hidden = false; full = text; clearInterval(typing); typing = null;
  if (instant || reducedMotion.matches) { dlgText.textContent = text; return; }
  let i = 0; dlgText.textContent = '';
  typing = setInterval(() => {
    i += 2; dlgText.textContent = full.slice(0, i);
    if (i >= full.length) { clearInterval(typing); typing = null; }
  }, 22);
}
function advanceDialog() {
  if (!dialogQ) return;
  if (typing) { clearInterval(typing); typing = null; dlgText.textContent = full; return; }
  if (dialogQ.lines.length) { showLine(dialogQ.lines.shift()); return; }
  const done = dialogQ.done; dialogQ = null; dlg.hidden = true; done && done();
}
function clearDialog() {
  dialogQ = null; dlg.hidden = true; clearInterval(typing); typing = null;
}
dlg.addEventListener('click', advanceDialog);

/* ---------- building windows ---------- */
const modal = $('modal'), mTitle = $('modalTitle'), mBody = $('modalBody'), closeBtn = $('closeBtn');
let onClose = null, lastFocus = null;

const MAP_PINS = [
  { id: 'home', n: 1, what: "About me, trainer card, what I'm up to" },
  { id: 'lab', n: 2, what: 'Skills as a Tech Dex, plus my toolbelt' },
  { id: 'library', n: 3, what: 'GitHub projects with links to the code' },
  { id: 'hq', n: 4, what: 'Work experience, education, certs and awards' },
  { id: 'mail', n: 5, x: MAILBOX[0] + 0.5, y: MAILBOX[1], what: 'Contact info: LinkedIn and GitHub' }
];

const RENDER = {
  map() {
    mBody.innerHTML = `<p>Walk into a door to go inside, or pick a spot below to jump there. Press <kbd>M</kbd> any time to open this map again.</p>
      <div class="townmap" id="tm"></div>
      <ol class="legend">${MAP_PINS.map(pn => `<li><button data-go="${pn.id}"><span class="num">${pn.n}</span><span><strong>${esc(PLACES[pn.id].name)}</strong>${esc(pn.what)}</span></button></li>`).join('')}</ol>`;
    const tm = $('tm');
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(bg, 0, 0); drawWater(g, 0); drawAnimated(g, 0);
    tm.appendChild(c);
    const pct = (v, total) => (v / total * 100) + '%';
    for (const pn of MAP_PINS) {
      const b = PLACES[pn.id];
      const el = document.createElement('span'); el.className = 'pin';
      el.style.left = pct(pn.x ?? (b.x + b.w / 2), COLS);
      el.style.top = pct(pn.y ?? (b.y + 0.3), ROWS);
      el.innerHTML = `<b>${pn.n}</b><span class="nm">${esc(b.name)}</span>`;
      tm.appendChild(el);
    }
    const you = document.createElement('span'); you.className = 'you';
    you.style.left = pct(p.x + 0.5, COLS); you.style.top = pct(p.y + 0.5, ROWS);
    tm.appendChild(you);
    mBody.querySelectorAll('[data-go]').forEach(btn => btn.addEventListener('click', () => travelTo(btn.dataset.go)));
  },

  home() {
    mBody.innerHTML = `
      <div class="card"><span id="pf"></span>
        <dl>
          <dt>NAME</dt><dd>${esc(PROFILE.name)}</dd>
          <dt>CLASS</dt><dd>${esc(PROFILE.className)}</dd>
          <dt>SCHOOL</dt><dd>${esc(PROFILE.school)}</dd>
          <dt>LANGS</dt><dd>${esc(PROFILE.languages)}</dd>
          <dt>STATUS</dt><dd>${esc(PROFILE.status)}</dd>
        </dl>
      </div>
      <h3>ABOUT</h3>
      ${PROFILE.about.map(t => `<p>${esc(t)}</p>`).join('')}
      <h3>CURRENTLY</h3>
      <ul class="list">${PROFILE.currently.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
    $('pf').replaceWith(portrait());
  },

  lab() {
    mBody.innerHTML = `<p>Each skill is a creature in the Tech Dex. Level shows how much hands-on time it has had.</p><div class="dex" id="dex"></div>
      <h3>TOOLBELT</h3><div class="chips">${TOOLBELT.map(s => `<span>${esc(s)}</span>`).join('')}</div>`;
    const dex = $('dex');
    SKILLS.forEach((s, i) => {
      const el = document.createElement('div'); el.className = 'mon';
      el.innerHTML = `<span class="cv"></span><div><div class="no">#${String(i + 1).padStart(3, '0')}</div><div class="nm">${esc(s.n)}</div>
        <span class="type" style="background:${TYPES[s.t]}">${esc(s.t)}</span>
        <div class="lv">Lv ${s.lv}<span class="bar"><i style="width:${Math.min(100, s.lv / 50 * 100)}%"></i></span></div></div>
        <div class="what">${esc(s.what)}</div>`;
      el.querySelector('.cv').replaceWith(creature(s.n, TYPES[s.t]));
      dex.appendChild(el);
    });
  },

  library() {
    mBody.innerHTML = `<p>Every shelf is a repository. Open one to read the code on GitHub.</p>` + PROJECTS.map(pj => `
      <article class="repo" style="--c:${TYPES[pj.t]}">
        <div class="row"><span class="t">${esc(pj.name)}</span><span class="lang">${esc(pj.lang)}</span></div>
        <p>${esc(pj.desc)}</p>
        <span class="path">${esc(pj.repo)}</span>
        <a href="https://github.com/${pj.repo.split('/').map(encodeURIComponent).join('/')}" target="_blank" rel="noopener">View on GitHub ↗</a>
      </article>`).join('');
  },

  hq() {
    mBody.innerHTML = `
      <h3>BADGE CASE · CERTS &amp; AWARDS</h3>
      <div class="badges">${BADGES.map(b => `<div class="badge ${b.ok ? '' : 'locked'}"><span class="gem" style="--c:${b.c || '#999'}"></span>${esc(b.n)}${b.s ? `<small style="opacity:.75">${esc(b.s)}</small>` : ''}</div>`).join('')}</div>
      <h3>QUEST LOG</h3>
      <div class="quests">${QUESTS.map(q => `<div class="quest"><div class="when">${esc(q.when)}</div><div class="ttl">${esc(q.ttl)}</div><p>${esc(q.d)}</p></div>`).join('')}</div>`;
  },

  mail() {
    mBody.innerHTML = `<p>You opened the mailbox. Pick a way to reach me.</p><div class="mail">${CONTACT.map((c, i) => `
      <div class="mrow"><span class="k">${esc(c.k)}</span>
        <span class="v" id="cv${i}">${c.href ? `<a href="${esc(c.href)}" target="_blank" rel="noopener">${esc(c.v)}</a>` : esc(c.v)}</span>
        <button data-copy="${i}">Copy</button></div>`).join('')}</div>`;
    mBody.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', () => {
      const i = +btn.dataset.copy;
      const ok = () => { btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = 'Copy'; }, 1400); };
      const fallback = () => {
        const sel = getSelection(), r = document.createRange();
        r.selectNodeContents($('cv' + i)); sel.removeAllRanges(); sel.addRange(r); btn.textContent = 'Selected';
      };
      try { navigator.clipboard.writeText(CONTACT[i].v).then(ok, fallback); } catch { fallback(); }
    }));
  }
};

function openPlace(id, after) {
  const pl = PLACES[id]; currentPlace = id;
  mTitle.innerHTML = `${esc(pl.name)}<small>${esc(pl.sub)}</small>`;
  RENDER[id]();
  if (!modalOpen) lastFocus = document.activeElement;
  modal.hidden = false; modalOpen = true; onClose = after || null;
  mBody.scrollTop = 0; closeBtn.focus();
}
function closePlace() {
  if (!modalOpen) return;
  modal.hidden = true; modalOpen = false; currentPlace = null;
  const f = onClose; onClose = null; f && f();
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
function toggleMap() {
  if (modalOpen && currentPlace === 'map') { closePlace(); return; }
  if (modalOpen) closePlace();
  clearDialog();
  dirStack.length = 0;
  openPlace('map');
}
function travelTo(id) {
  if (modalOpen) { onClose = null; closePlace(); }
  clearDialog();
  const pl = PLACES[id];
  if (pl.door) { p.x = pl.door[0]; p.y = pl.door[1] + 1; } else { p.x = MAILBOX[0]; p.y = MAILBOX[1] - 1; }
  p.fx = p.x; p.fy = p.y; p.moving = false; p.dir = pl.door ? 'up' : 'down'; dirStack.length = 0;
  openPlace(id);
}
closeBtn.addEventListener('click', closePlace);
modal.addEventListener('click', e => { if (e.target === modal) closePlace(); });

// Fast travel strip
const travel = $('travel');
for (const id of ['home', 'lab', 'library', 'hq', 'mail']) {
  const b = document.createElement('button'), pl = PLACES[id];
  b.innerHTML = `<b>${esc(pl.name)}</b>${esc(pl.sub)}`;
  b.addEventListener('click', () => travelTo(id));
  travel.appendChild(b);
}

/* ---------- input ---------- */
const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
const btnE = $('btnA'), btnQ = $('btnB');
const flash = el => { el.classList.add('press'); setTimeout(() => el.classList.remove('press'), 120); };
const pushDir = d => { if (!dirStack.includes(d)) dirStack.push(d); };
const dropDir = d => { const i = dirStack.indexOf(d); if (i >= 0) dirStack.splice(i, 1); };
function pressQ() {
  if (modalOpen) closePlace();
  else if (dialogQ) advanceDialog();
}

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'm') { e.preventDefault(); if (!e.repeat) toggleMap(); return; }
  if (k === 'q' || k === 'Escape') { e.preventDefault(); if (!e.repeat) { flash(btnQ); pressQ(); } return; }
  if (modalOpen) return;
  const onControl = e.target.closest && e.target.closest('button,a,input,textarea');
  if (KEYMAP[k]) { e.preventDefault(); if (!dialogQ) pushDir(KEYMAP[k]); return; }
  if (k === 'e' || ((k === ' ' || k === 'Enter') && !onControl)) {
    e.preventDefault();
    if (!e.repeat) { flash(btnE); interact(); }
  }
});
addEventListener('keyup', e => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (KEYMAP[k]) dropDir(KEYMAP[k]);
});
addEventListener('blur', () => { dirStack.length = 0; });

document.querySelectorAll('.dpad [data-dir]').forEach(btn => {
  const d = btn.dataset.dir;
  btn.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (!dialogQ && !modalOpen) pushDir(d);
    btn.classList.add('on'); btn.setPointerCapture?.(e.pointerId);
  });
  const off = () => { dropDir(d); btn.classList.remove('on'); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => btn.addEventListener(ev, off));
  btn.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); e.stopPropagation();
      if (!dialogQ && !modalOpen && !p.moving) tryMove(d);
    }
  });
});
btnE.addEventListener('click', interact);
btnQ.addEventListener('click', pressQ);
$('btnMap').addEventListener('click', toggleMap);

/* ---------- loop ---------- */
const hud = $('hud');
let last = performance.now(), hudName = '';

function update(dt) {
  if (modalOpen || dialogQ) return;
  if (p.moving) {
    p.t += dt * SPEED;
    if (p.t >= 1) { p.t = 1; p.moving = false; p.step = (p.step + 1) % 4; onArrive(); }
  }
  if (!p.moving && !modalOpen && dirStack.length) tryMove(dirStack[dirStack.length - 1]);

  let name = 'BYTE TOWN';
  for (const b of Object.values(PLACES)) {
    if (b.door && Math.abs(b.door[0] - p.x) <= 1 && p.y - b.door[1] >= 0 && p.y - b.door[1] <= 2) name = b.name + ' ▲';
  }
  if (Math.abs(p.x - MAILBOX[0]) + Math.abs(p.y - MAILBOX[1]) <= 1) name = 'MAILBOX · press E';
  if (name !== hudName) { hud.textContent = name; hudName = name; }
}

function render(time) {
  ctx.drawImage(bg, 0, 0);
  drawWater(ctx, time);
  if (!reducedMotion.matches) drawAnimated(ctx, time);
  const lerp = p.moving ? p.t : 1;
  const px = (p.fx + (p.x - p.fx) * lerp) * T, py = (p.fy + (p.y - p.fy) * lerp) * T;
  const frame = p.moving ? (p.t < 0.5 ? (p.step % 2 ? 1 : 2) : 0) : 0;
  const npcDir = Math.floor(time / 600) % 2 ? 'down' : (Math.floor(time / 2400) % 2 ? 'left' : 'down');
  const drawNpc = () => drawKid(ctx, NPC[0] * T, NPC[1] * T, npcDir, 0, NPC_PAL);
  // whoever is lower on screen is drawn last
  if (NPC[1] * T <= py) { drawNpc(); drawKid(ctx, px, py, p.dir, frame, PLAYER_PAL); }
  else { drawKid(ctx, px, py, p.dir, frame, PLAYER_PAL); drawNpc(); }
}

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); render(now);
  requestAnimationFrame(tick);
}

render(0);
openPlace('map', () => say(INTRO, null, true));
requestAnimationFrame(tick);
