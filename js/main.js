// Game loop, scenes (town and building interiors), input, dialog and windows.
import {
  PROFILE, TYPES, SKILLS, TOOLBELT, PROJECTS, BADGES, QUESTS, CONTACT,
  INTRO, WELCOME_BACK, SIGN_TEXT, NPC_TEXT, POND_TEXT
} from './content.js';
import {
  T, COLS, ROWS, map, PLACES, MAILBOX, NPC, bldAt, walkable,
  drawBackground, drawWater, drawAnimated, drawKid, portrait, creature, NPC_PAL,
  LOOKS, visitorPal, randomLook
} from './world.js';
import { interiors, SPAWN } from './interiors.js';
import { createTitle, INTRO_MS } from './title.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- canvas ---------- */
const cv = $('game'), ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const townBg = drawBackground(cv.width, cv.height);

/* ---------- state ---------- */
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SPEED = 6.5; // tiles per second
const p = { x: 11, y: 9, fx: 11, fy: 9, dir: 'down', moving: false, t: 0, step: 0 };
const dirStack = [];
let scene = 'town';          // 'town' or a building id
let fade = 0;                // 1 = black, fades to 0 after a scene change
let modalOpen = false, dialogQ = null, currentPanel = null;
let seenInteriorHint = false;

/* ---------- the visitor's character (saved in this browser) ---------- */
const SAVE_KEY = 'bytetown.visitor';
function loadVisitor() {
  try {
    const v = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (v && LOOKS.skin.includes(v.skin) && LOOKS.style.includes(v.style)) return v;
  } catch { /* storage blocked or empty */ }
  return null;
}
function saveVisitor() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(visitor)); } catch { /* fine without it */ }
}
const saved = loadVisitor();
let visitor = saved || randomLook();
let playerPal = visitorPal(visitor);
const visitorName = () => (visitor.name || '').trim() || 'Visitor';

const room = () => (scene === 'town' ? null : interiors()[scene]);
const canWalk = (x, y) => (scene === 'town' ? walkable(x, y) : room().walkable(x, y));

function place(x, y, dir) {
  p.x = p.fx = x; p.y = p.fy = y; p.dir = dir; p.moving = false; p.t = 0; dirStack.length = 0;
}

function tryMove(dir) {
  p.dir = dir;
  const [dx, dy] = DIRS[dir], nx = p.x + dx, ny = p.y + dy;
  if (!canWalk(nx, ny)) return;
  p.fx = p.x; p.fy = p.y; p.x = nx; p.y = ny; p.t = 0; p.moving = true;
}

function onArrive() {
  if (scene === 'town' && map[p.y][p.x] === 'D') enterBuilding(bldAt[p.x + ',' + p.y]);
  else if (scene !== 'town' && room().isExit(p.x, p.y)) leaveBuilding();
}

function enterBuilding(id) {
  scene = id; fade = 1;
  place(SPAWN[0], SPAWN[1], 'up');
  if (!seenInteriorHint) {
    seenInteriorHint = true;
    say(['Walk up to anything in here and press E to look at it.', 'Step back onto the doormat to go outside.']);
  }
}

function leaveBuilding() {
  const b = PLACES[scene];
  scene = 'town'; fade = 1;
  place(b.door[0], b.door[1] + 1, 'down');
}

function facing() {
  const [dx, dy] = DIRS[p.dir];
  return [p.x + dx, p.y + dy];
}

function interact() {
  if (dialogQ) { advanceDialog(); return; }
  if (modalOpen) return;
  const [fx, fy] = facing();
  if (scene === 'town') {
    const t = map[fy]?.[fx];
    if (t === 'S') say(SIGN_TEXT);
    else if (t === 'M') openPanel('mail');
    else if (t === 'N') say(NPC_TEXT);
    else if (t === 'W') say(POND_TEXT);
    return;
  }
  const obj = room().objAt[fx + ',' + fy];
  if (!obj || !obj.act) return;
  const act = obj.act;
  if (act.say) {
    const lines = typeof act.say === 'function' ? act.say({ name: visitorName() }) : act.say;
    say(lines, act.then ? () => openPanel(act.then) : null);
  } else if (act.panel) openPanel(act.panel, act.arg);
}

/* ---------- dialog box ---------- */
const dlg = $('dialog'), dlgText = $('dialogText');
let typing = null, full = '';
function say(lines, done, instantFirst) {
  dirStack.length = 0;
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

/* ---------- windows (panels) ---------- */
const modal = $('modal'), mTitle = $('modalTitle'), mBody = $('modalBody'), closeBtn = $('closeBtn');
let onClose = null, lastFocus = null;

const MAP_PINS = [
  { id: 'home', n: 1, what: 'Will lives here. Say hi, then check his trainer card and computer.' },
  { id: 'lab', n: 2, what: 'Talk to the skill creatures, or use the Tech Dex terminal.' },
  { id: 'library', n: 3, what: 'Read the books on the tables to see my GitHub projects.' },
  { id: 'hq', n: 4, what: 'Quest board, badge case, and a desk for each job.' },
  { id: 'mail', n: 5, x: MAILBOX[0] + 0.5, y: MAILBOX[1], what: 'Contact info: LinkedIn and GitHub.' }
];

const repoUrl = repo => 'https://github.com/' + repo.split('/').map(encodeURIComponent).join('/');

const SWATCH_ROWS = [
  { key: 'skin', label: 'SKIN' },
  { key: 'hair', label: 'HAIR' },
  { key: 'style', label: 'STYLE', names: { short: 'Short', long: 'Long', spiky: 'Spiky', cap: 'Cap' } },
  { key: 'shirt', label: 'SHIRT' },
  { key: 'pants', label: 'PANTS' },
  { key: 'extra', label: 'EXTRA', names: { none: 'None', glasses: 'Glasses', headset: 'Headset' } }
];
let previewTimer = null;

const PANELS = {
  creator: {
    title: 'NEW TRAINER', sub: 'Make your character',
    render(opts) {
      const first = opts && opts.first;
      mBody.innerHTML = `
        <form class="creator" id="creatorForm">
          <div class="preview"><span id="pv"></span><span class="pv-name" id="pvName"></span></div>
          <div class="choices">
            <label class="name-field" for="visitorName">NAME
              <input id="visitorName" maxlength="12" autocomplete="off" placeholder="Your name" value="${esc(visitor.name || '')}">
            </label>
            ${SWATCH_ROWS.map(r => `
              <div class="swatch-row" role="radiogroup" aria-label="${r.label}">
                <span class="sw-label">${r.label}</span>
                <div class="swatches">${LOOKS[r.key].map(v => r.names
                  ? `<button type="button" class="sw-word" data-k="${r.key}" data-v="${v}" role="radio">${r.names[v]}</button>`
                  : `<button type="button" class="sw" data-k="${r.key}" data-v="${v}" role="radio" aria-label="${r.label} ${v}" style="--c:${v}"></button>`).join('')}</div>
              </div>`).join('')}
            <div class="creator-actions">
              <button type="button" class="ghost" id="randomBtn">Randomize</button>
              <button type="submit" class="go">${first ? 'Start exploring' : 'Save'}</button>
            </div>
          </div>
        </form>`;
      const pv = document.createElement('canvas'); pv.width = pv.height = 16; $('pv').replaceWith(pv);
      const nameIn = $('visitorName');
      const dirs = ['down', 'left', 'up', 'right'];
      let turn = 0;
      const draw = () => {
        const g = pv.getContext('2d'); g.clearRect(0, 0, 16, 16);
        drawKid(g, 0, 0, dirs[turn % 4], 0, visitorPal(visitor));
        $('pvName').textContent = visitorName();
        mBody.querySelectorAll('[data-k]').forEach(b => {
          const on = visitor[b.dataset.k] === b.dataset.v;
          b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
        });
      };
      draw();
      clearInterval(previewTimer);
      previewTimer = setInterval(() => { turn++; if ($('pvName')) draw(); else clearInterval(previewTimer); }, 900);
      mBody.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { visitor[b.dataset.k] = b.dataset.v; draw(); }));
      nameIn.addEventListener('input', () => { visitor.name = nameIn.value.slice(0, 12); draw(); });
      $('randomBtn').addEventListener('click', () => { visitor = { ...randomLook(), name: visitor.name }; draw(); });
      $('creatorForm').addEventListener('submit', e => { e.preventDefault(); closePanel(); });
      if (first) setTimeout(() => nameIn.focus(), 0);
    },
    // runs whenever the creator closes, however it was closed
    close() {
      clearInterval(previewTimer);
      playerPal = visitorPal(visitor);
      saveVisitor();
    }
  },

  map: {
    title: 'TOWN MAP', sub: 'Where to find everything',
    render() {
      mBody.innerHTML = `<p>Walk into a door to go inside, or pick a spot below to jump there. Press <kbd>M</kbd> any time to open this map again.</p>
        <div class="townmap" id="tm"></div>
        <ol class="legend">${MAP_PINS.map(pn => `<li><button data-go="${pn.id}"><span class="num">${pn.n}</span><span><strong>${esc(PLACES[pn.id].name)}</strong>${esc(pn.what)}</span></button></li>`).join('')}</ol>`;
      const tm = $('tm');
      const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(townBg, 0, 0); drawWater(g, 0); drawAnimated(g, 0);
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
      // inside a building, "you" are at its door
      const here = scene === 'town' ? [p.x, p.y] : [PLACES[scene].door[0], PLACES[scene].door[1]];
      const you = document.createElement('span'); you.className = 'you';
      you.style.left = pct(here[0] + 0.5, COLS); you.style.top = pct(here[1] + 0.5, ROWS);
      tm.appendChild(you);
      mBody.querySelectorAll('[data-go]').forEach(btn => btn.addEventListener('click', () => travelTo(btn.dataset.go)));
    }
  },

  card: {
    title: 'TRAINER CARD', sub: 'About me',
    render() {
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
        <p><a class="btn" href="/assets/William-Domingue-Fraser-CV.pdf" download>DOWNLOAD RÉSUMÉ (PDF)</a></p>`;
      $('pf').replaceWith(portrait());
    }
  },

  dex: {
    title: 'TECH DEX', sub: 'Every skill in the lab',
    render() {
      mBody.innerHTML = `<p>Each skill is a creature. Level shows how much hands-on time it has had. You can also walk up to each one in the lab.</p><div class="dex" id="dex"></div>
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
    }
  },

  project: {
    title: i => PROJECTS[i].name.toUpperCase(), sub: i => PROJECTS[i].lang,
    render(i) {
      const pj = PROJECTS[i];
      mBody.innerHTML = `
        <article class="repo" style="--c:${TYPES[pj.t]}">
          <p>${esc(pj.desc)}</p>
          <span class="path">${esc(pj.repo)}</span>
          <a href="${repoUrl(pj.repo)}" target="_blank" rel="noopener">View on GitHub ↗</a>
        </article>
        <p class="hint">${PROJECTS.length - 1} more ${PROJECTS.length === 2 ? 'book is' : 'books are'} open on the other tables.</p>`;
    }
  },

  badges: {
    title: 'BADGE CASE', sub: 'Certifications and awards',
    render() {
      mBody.innerHTML = `<div class="badges">${BADGES.map(b => `<div class="badge ${b.ok ? '' : 'locked'}"><span class="gem" style="--c:${b.c || '#999'}"></span>${esc(b.n)}${b.s ? `<small style="opacity:.75">${esc(b.s)}</small>` : ''}</div>`).join('')}</div>`;
    }
  },

  quests: {
    title: 'QUEST BOARD', sub: 'Experience and education',
    render() {
      mBody.innerHTML = `<div class="quests">${QUESTS.map(q => `<div class="quest"><div class="when">${esc(q.when)}</div><div class="ttl">${esc(q.ttl)}</div><p>${esc(q.d)}</p></div>`).join('')}</div>`;
    }
  },

  mail: {
    title: 'MAILBOX', sub: 'Contact',
    render() {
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
  }
};

function openPanel(id, arg, after) {
  const pn = PANELS[id]; currentPanel = id;
  const title = typeof pn.title === 'function' ? pn.title(arg) : pn.title;
  const sub = typeof pn.sub === 'function' ? pn.sub(arg) : pn.sub;
  mTitle.innerHTML = `${esc(title)}<small>${esc(sub)}</small>`;
  pn.render(arg);
  if (!modalOpen) lastFocus = document.activeElement;
  modal.hidden = false; modalOpen = true; onClose = after || null;
  dirStack.length = 0;
  mBody.scrollTop = 0; closeBtn.focus();
}
function closePanel() {
  if (!modalOpen) return;
  PANELS[currentPanel]?.close?.();
  modal.hidden = true; modalOpen = false; currentPanel = null;
  const f = onClose; onClose = null; f && f();
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
function toggleMap() {
  if (modalOpen && currentPanel === 'map') { closePanel(); return; }
  if (modalOpen) closePanel();
  clearDialog();
  openPanel('map');
}
/** Fast travel: buildings put you inside at the door, the mailbox opens its window. */
function travelTo(id) {
  if (onTitle()) { startGame(() => travelTo(id)); return; }
  if (modalOpen) { onClose = null; closePanel(); }
  clearDialog();
  if (id === 'mail') {
    scene = 'town'; place(MAILBOX[0], MAILBOX[1] - 1, 'down');
    openPanel('mail');
    return;
  }
  enterBuilding(id);
}
closeBtn.addEventListener('click', closePanel);
modal.addEventListener('click', e => { if (e.target === modal) closePanel(); });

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
  if (modalOpen) closePanel();
  else if (dialogQ) advanceDialog();
}

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (onTitle()) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'e' || k === 'Enter' || k === ' ') { e.preventDefault(); if (!e.repeat) startGame(); }
    return;
  }
  // typing a name: let the text box have every key except Escape
  if (e.target.matches && e.target.matches('input, textarea')) {
    if (e.key === 'Escape') { e.preventDefault(); closePanel(); }
    return;
  }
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
btnE.addEventListener('click', () => { if (onTitle()) startGame(); else interact(); });
btnQ.addEventListener('click', () => { if (!onTitle()) pressQ(); });
$('btnMap').addEventListener('click', () => { if (onTitle()) startGame(toggleMap); else toggleMap(); });
$('btnChar').addEventListener('click', () => {
  const open = () => { if (modalOpen) closePanel(); clearDialog(); openPanel('creator'); };
  if (onTitle()) startGame(open); else open();
});
document.querySelector('.screen-wrap').addEventListener('click', () => { if (onTitle()) startGame(); });

/* ---------- loop ---------- */
const hud = $('hud');
let last = performance.now(), hudName = '';

function hudText() {
  if (scene === 'town') {
    let name = 'BYTE TOWN';
    for (const b of Object.values(PLACES)) {
      if (b.door && Math.abs(b.door[0] - p.x) <= 1 && p.y - b.door[1] >= 0 && p.y - b.door[1] <= 2) name = b.name + ' ▲';
    }
    if (Math.abs(p.x - MAILBOX[0]) + Math.abs(p.y - MAILBOX[1]) <= 1) name = 'MAILBOX · press E';
    return name;
  }
  if (p.moving) return room().name;
  const [fx, fy] = facing();
  const obj = room().objAt[fx + ',' + fy];
  if (obj && obj.act && obj.name) return obj.name + ' · press E';
  if (p.y >= 13 && (p.x === 11 || p.x === 12)) return 'EXIT ▼';
  return room().name;
}

function update(dt) {
  if (fade > 0) fade = Math.max(0, fade - dt * 4);
  if (modalOpen || dialogQ) return;
  if (p.moving) {
    p.t += dt * SPEED;
    if (p.t >= 1) { p.t = 1; p.moving = false; p.step = (p.step + 1) % 4; onArrive(); }
  }
  if (!p.moving && !modalOpen && !dialogQ && dirStack.length) tryMove(dirStack[dirStack.length - 1]);
  const name = hudText();
  if (name !== hudName) { hud.textContent = name; hudName = name; }
}

function render(time) {
  const lerp = p.moving ? p.t : 1;
  const px = (p.fx + (p.x - p.fx) * lerp) * T, py = (p.fy + (p.y - p.fy) * lerp) * T;
  const frame = p.moving ? (p.t < 0.5 ? (p.step % 2 ? 1 : 2) : 0) : 0;
  const drawPlayer = () => drawKid(ctx, px, py, p.dir, frame, playerPal);
  // everyone is drawn top to bottom so nearer things overlap farther ones
  const sprites = [{ y: py, draw: drawPlayer }];

  if (scene === 'town') {
    ctx.drawImage(townBg, 0, 0);
    drawWater(ctx, time);
    if (!reducedMotion.matches) drawAnimated(ctx, time);
    const npcDir = Math.floor(time / 600) % 2 ? 'down' : (Math.floor(time / 2400) % 2 ? 'left' : 'down');
    sprites.push({ y: NPC[1] * T, draw: () => drawKid(ctx, NPC[0] * T, NPC[1] * T, npcDir, 0, NPC_PAL) });
  } else {
    const r = room();
    ctx.drawImage(r.bg, 0, 0);
    r.animate(ctx, reducedMotion.matches ? 0 : time);
    for (const a of r.actors) sprites.push({ y: a.y * T, draw: () => a.draw(ctx, a.x * T, a.y * T, reducedMotion.matches ? 0 : time, p) });
  }
  sprites.sort((a, b) => a.y - b.y).forEach(s => s.draw());

  if (fade > 0) { ctx.fillStyle = `rgba(18,15,30,${fade.toFixed(2)})`; ctx.fillRect(0, 0, cv.width, cv.height); }
}

/* ---------- title screen ---------- */
const title = createTitle();
let mode = 'title', titleStart = performance.now();
const onTitle = () => mode === 'title';

/**
 * PRESS START. During the intro it skips to the finished title first, the way old games do.
 * `then` runs instead of the usual opening when the game was started by another button.
 */
function startGame(then) {
  const tt = performance.now() - titleStart;
  if (tt < INTRO_MS && !reducedMotion.matches && !then) { titleStart = performance.now() - INTRO_MS; return; }
  mode = 'game'; fade = 1;
  hud.hidden = false;
  if (then) {
    // a first-time visitor still makes a character before going anywhere
    if (!saved && !loadVisitor()) openPanel('creator', { first: true }, then);
    else then();
    return;
  }
  if (saved) {
    openPanel('map', null, () => say(WELCOME_BACK(visitorName()), null, true));
  } else {
    // first visit: make a character, see the map, then get the welcome
    openPanel('creator', { first: true }, () => openPanel('map', null, () => say(INTRO(visitorName()), null, true)));
  }
}

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (mode === 'title') title.draw(ctx, now - titleStart, reducedMotion.matches);
  else { update(dt); render(now); }
  requestAnimationFrame(tick);
}

hud.hidden = true;
title.draw(ctx, 0, reducedMotion.matches);
requestAnimationFrame(tick);
