// Title screen: a RAM stick streaks across the night sky, the logo drops in, then PRESS START blinks.
import { TYPES, SKILLS } from './content.js';
import { R, hash, drawKid, creature, WILL_PAL } from './world.js';

const W = 384, H = 240;
const FONT = '"Press Start 2P", ui-monospace, monospace';
export const INTRO_MS = 1900;   // when the logo has landed and PRESS START can show

const easeOutBounce = x => {
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
};
const clamp01 = v => Math.max(0, Math.min(1, v));

/* ---------- sprites ---------- */
function ramStick() {
  const c = document.createElement('canvas'); c.width = 58; c.height = 18;
  const g = c.getContext('2d');
  R(g, '#0e3a20', 0, 0, 58, 14);
  R(g, '#1f7a42', 1, 1, 56, 12);
  R(g, '#35a35c', 1, 1, 56, 1);
  for (let i = 0; i < 6; i++) {
    const x = 3 + i * 9;
    R(g, '#14141c', x, 3, 7, 7); R(g, '#3a3a4c', x, 3, 7, 1); R(g, '#24242f', x + 1, 5, 5, 1);
  }
  R(g, '#f3efe2', 44, 11, 10, 1);
  for (let x = 2; x < 56; x += 2) if (x < 27 || x > 30) R(g, '#e8b84a', x, 14, 1, 3);
  R(g, '#f6d88a', 2, 14, 25, 1); R(g, '#f6d88a', 31, 14, 25, 1);
  g.clearRect(27, 12, 4, 6); // key notch
  return c;
}

function scaled(src, s) {
  const c = document.createElement('canvas'); c.width = src.width * s; c.height = src.height * s;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

/** Draws text with hard pixel edges (no anti-aliasing) and returns it as a white mask. */
function textMask(lines, size, lineGap, pad) {
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = `${size}px ${FONT}`;
  const w = Math.ceil(Math.max(...lines.map(l => meas.measureText(l).width))) + pad * 2;
  const h = lines.length * size + (lines.length - 1) * lineGap + pad * 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.font = `${size}px ${FONT}`; g.textBaseline = 'top'; g.textAlign = 'center'; g.fillStyle = '#fff';
  lines.forEach((l, i) => g.fillText(l, w / 2, pad + i * (size + lineGap)));
  const img = g.getImageData(0, 0, w, h);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 110 ? 255 : 0;
  g.putImageData(img, 0, 0);
  return c;
}

function tinted(mask, fill) {
  const c = document.createElement('canvas'); c.width = mask.width; c.height = mask.height;
  const g = c.getContext('2d');
  g.drawImage(mask, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = typeof fill === 'function' ? fill(g, c) : fill;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/** The BYTE TOWN logo: gold letters, a deep 3D edge and a thick plum outline. */
function buildLogo() {
  const mask = textMask(['BYTE', 'TOWN'], 32, 10, 10);
  const out = document.createElement('canvas'); out.width = mask.width; out.height = mask.height;
  const g = out.getContext('2d');
  const outline = tinted(mask, '#2b1640');
  const edge = tinted(mask, '#b4501c');
  const edgeDark = tinted(mask, '#7d3214');
  const face = tinted(mask, (tg, c) => {
    const gr = tg.createLinearGradient(0, 0, 0, c.height);
    gr.addColorStop(0, '#fff3a8'); gr.addColorStop(0.3, '#ffd84a'); gr.addColorStop(0.55, '#ffb52e');
    gr.addColorStop(0.56, '#fff3a8'); gr.addColorStop(0.75, '#ffd84a'); gr.addColorStop(1, '#ff9a1f');
    return gr;
  });
  const DEPTH = 4;
  for (let d = 0; d <= DEPTH; d++) {
    for (const [ox, oy] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]]) g.drawImage(outline, ox + d, oy + d);
  }
  for (let d = DEPTH; d >= 1; d--) g.drawImage(d > 2 ? edgeDark : edge, d, d);
  g.drawImage(face, 0, 0);
  return out;
}

function buildSubtitle() {
  const mask = textMask(['IT VERSION'], 8, 0, 3);
  const out = document.createElement('canvas'); out.width = mask.width + 2; out.height = mask.height + 2;
  const g = out.getContext('2d');
  g.drawImage(tinted(mask, '#2b1640'), 1, 1);
  g.drawImage(tinted(mask, '#7fd4ff'), 0, 0);
  return out;
}

/* ---------- scene ---------- */
export function createTitle() {
  const ram = ramStick();
  const ramBig = scaled(ram, 2);
  const will = document.createElement('canvas'); will.width = will.height = 16;
  drawKid(will.getContext('2d'), 0, 0, 'down', 0, WILL_PAL);
  const will2 = scaled(will, 2);
  const buddy = scaled(creature(SKILLS[0].n, TYPES[SKILLS[0].t]), 2);
  const buddy2 = scaled(creature(SKILLS[6].n, TYPES[SKILLS[6].t]), 2);
  let logo = null, subtitle = null;
  let fontAsked = false;

  function ensureText(tt) {
    if (logo) return true;
    if (!fontAsked && document.fonts) { fontAsked = true; document.fonts.load(`32px ${FONT}`).catch(() => {}); }
    const ready = !document.fonts || document.fonts.check(`32px ${FONT}`);
    if (ready || tt > 3000) { logo = buildLogo(); subtitle = buildSubtitle(); }
    return !!logo;
  }

  function sky(g, tt) {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#0d1238'); gr.addColorStop(0.6, '#2a1d5c'); gr.addColorStop(1, '#5a2f6e');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const x = Math.floor(hash(i, 1, 3) * W), y = Math.floor(hash(i, 2, 3) * 170);
      const tw = Math.sin(tt / 300 + i * 1.7) > 0.6;
      R(g, tw ? '#ffffff' : (hash(i, 3, 3) > 0.5 ? '#9fb4ff' : '#6a6fae'), x, y, 1, 1);
      if (tw && hash(i, 4, 3) > 0.7) { R(g, 'rgba(255,255,255,.5)', x - 1, y, 3, 1); R(g, 'rgba(255,255,255,.5)', x, y - 1, 1, 3); }
    }
  }

  function skyline(g) {
    // distant town: rooftops with lit windows
    let x = 0, i = 0;
    while (x < W) {
      const w = 18 + Math.floor(hash(i, 5, 9) * 26), h = 10 + Math.floor(hash(i, 6, 9) * 14);
      const top = 184 - h;
      R(g, '#1c1640', x, top, w - 2, h);
      R(g, '#2a2156', x, top, w - 2, 1);
      for (let wy = top + 4; wy < 180; wy += 6) for (let wx = x + 3; wx < x + w - 5; wx += 5) {
        if (hash(wx, wy, 2) > 0.62) R(g, hash(wx, wy, 4) > 0.3 ? '#ffd46a' : '#7fd4ff', wx, wy, 2, 2);
      }
      x += w; i++;
    }
    R(g, '#140f2c', 0, 184, W, H - 184);
    R(g, '#2f7d4a', 0, 184, W, 3); R(g, '#44a061', 0, 184, W, 1);
    for (let gx = 0; gx < W; gx += 7) R(g, '#245f39', gx + Math.floor(hash(gx, 7, 1) * 4), 187, 2, 1);
  }

  /** A RAM stick flying along a line with a glowing streak behind it. */
  function shootingRam(g, sprite, x0, y0, x1, y1, k, trailLen) {
    const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k;
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    const cx = x + sprite.width / 2, cy = y + sprite.height / 2;
    for (let i = trailLen; i >= 1; i--) {
      const a = (1 - i / trailLen);
      const tx = Math.round(cx - ux * i * 6), ty = Math.round(cy - uy * i * 6);
      g.fillStyle = `rgba(127,212,255,${(a * 0.55).toFixed(2)})`;
      g.fillRect(tx - 1, ty - 1, 3, 3);
      if (i % 3 === 0) { g.fillStyle = `rgba(255,236,150,${(a * 0.9).toFixed(2)})`; g.fillRect(tx + Math.round(hash(i, 1, 1) * 8 - 4), ty + Math.round(hash(i, 2, 1) * 8 - 4), 2, 2); }
    }
    g.drawImage(sprite, Math.round(x), Math.round(y));
  }

  function draw(g, tt, reduced) {
    if (reduced) tt = Math.max(tt, INTRO_MS + 600);
    g.imageSmoothingEnabled = false;
    sky(g, tt);

    // background RAM sticks every few seconds once the intro is done
    if (tt > INTRO_MS + 400 && !reduced) {
      const cycle = Math.floor((tt - INTRO_MS) / 3800), k = ((tt - INTRO_MS) % 3800) / 1100;
      if (k <= 1) {
        const y = 20 + Math.floor(hash(cycle, 9, 9) * 90);
        shootingRam(g, ram, -70, y + 30, W + 10, y - 20, k, 14);
      }
    }

    skyline(g);

    // the big opening shot: a RAM stick streaks from top right to bottom left
    if (tt < 1000) shootingRam(g, ramBig, W + 20, -40, -140, 150, tt / 1000, 26);

    // characters stand on the ground once the logo is in
    const charA = clamp01((tt - INTRO_MS) / 400);
    if (charA > 0) {
      g.globalAlpha = charA;
      const bob = Math.floor(tt / 450) % 2;
      g.drawImage(will2, 306, 152);
      g.drawImage(buddy, 272, 158 - bob);
      g.drawImage(buddy2, 52, 158 - ((bob + 1) % 2));
      g.globalAlpha = 1;
    }

    // logo drops in with a bounce
    if (tt > 1050 && ensureText(tt)) {
      const k = clamp01((tt - 1050) / 750);
      const ty = 10, y = Math.round(-logo.height + (ty + logo.height) * easeOutBounce(k));
      g.drawImage(logo, Math.round((W - logo.width) / 2), y);
      if (k >= 1) {
        // a glint that sweeps across the letters
        const sweep = ((tt - INTRO_MS) % 3000) / 600;
        if (sweep < 1 && !reduced) {
          const sx = Math.round((W - logo.width) / 2 + sweep * logo.width);
          g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(sx, ty + 12, 3, logo.height - 28);
        }
        const sa = clamp01((tt - INTRO_MS) / 300);
        g.globalAlpha = sa;
        g.drawImage(subtitle, Math.round((W - subtitle.width) / 2), ty + logo.height + 2);
        g.globalAlpha = 1;
      }
    }

    // white flash when the RAM stick passes
    if (tt > 850 && tt < 1250) {
      const a = 1 - Math.abs(tt - 1000) / 250;
      g.fillStyle = `rgba(255,255,255,${clamp01(a).toFixed(2)})`; g.fillRect(0, 0, W, H);
    }

    if (tt > INTRO_MS + 300) {
      g.font = `8px ${FONT}`; g.textBaseline = 'top'; g.textAlign = 'center';
      if (Math.floor(tt / 550) % 2 === 0 || reduced) {
        g.fillStyle = '#2b1640'; g.fillText('PRESS START', W / 2 + 1, 135);
        g.fillStyle = '#ffffff'; g.fillText('PRESS START', W / 2, 134);
      }
      g.fillStyle = '#b9b0d6'; g.fillText('E · ENTER · TAP', W / 2, 148);
      g.fillStyle = '#8f89b3'; g.fillText('© 2026 WILL DOMINGUE-FRASER', W / 2, 222);
    }
  }

  return { draw };
}
