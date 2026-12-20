// Night sky: deep blue gradient, seeded stars, a pale moon, waving aurora
// ribbons in green/teal/violet, and light falling snow in the foreground.

import { makeRng } from "./rng.js";

const rng = makeRng(20261220);
const STARS = Array.from({ length: 340 }, () => ({
  az: rng() * Math.PI * 2,
  el: Math.pow(rng(), 1.6) * 1.25 + 0.04,
  r: 0.6 + rng() * 1.7,
  tw: rng() * Math.PI * 2,
}));

export function makeSnow(count = 170) {
  const r = makeRng(777);
  return Array.from({ length: count }, () => ({
    x: r(), y: r(), s: 0.7 + r() * 2.1, drift: r() * Math.PI * 2,
  }));
}

export function drawSky(ctx, w, h, heading, pitch, roll, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#03071c");
  grad.addColorStop(0.42, "#0a1a3e");
  grad.addColorStop(0.72, "#14315c");
  grad.addColorStop(1, "#1b3d63");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const horizonY = h / 2 + Math.tan(pitch) * h * 1.02;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-roll * 0.92);
  ctx.translate(-w / 2, -h / 2);

  // Stars, placed by azimuth/elevation so they swing as you turn.
  for (const star of STARS) {
    let rel = star.az - heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.25) continue;
    const x = w / 2 + Math.tan(rel) * h * 1.02;
    const y = horizonY - Math.tan(star.el) * h * 1.02;
    if (y < -8 || y > h) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 2.1 + star.tw);
    ctx.fillStyle = `rgba(226,238,255,${0.75 * tw})`;
    ctx.beginPath();
    ctx.arc(x, y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  drawMoon(ctx, w, h, heading, horizonY);
  drawAurora(ctx, w, h, heading, horizonY, time);
  ctx.restore();
}

function drawMoon(ctx, w, h, heading, horizonY) {
  let rel = 2.35 - heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  if (Math.abs(rel) > 1.3) return;
  const x = w / 2 + Math.tan(rel) * h * 1.02;
  const y = horizonY - h * 0.52;
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 90);
  glow.addColorStop(0, "rgba(220,232,255,0.5)");
  glow.addColorStop(1, "rgba(220,232,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - 95, y - 95, 190, 190);
  ctx.fillStyle = "#e8eef7";
  ctx.beginPath();
  ctx.arc(x, y, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(170,186,208,0.55)";
  for (const [dx, dy, r] of [[-8, -4, 5], [7, 8, 4], [10, -10, 3]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Three layered curtains. Each is a wavy band whose lower edge glows bright
// green and fades up through teal into violet, with vertical ray striations.
function drawAurora(ctx, w, h, heading, horizonY, time) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const curtains = [
    { base: 0.13, amp: 0.055, thick: 0.30, phase: 0.0, alpha: 1.0 },
    { base: 0.26, amp: 0.045, thick: 0.24, phase: 2.1, alpha: 0.65 },
    { base: 0.05, amp: 0.065, thick: 0.20, phase: 4.4, alpha: 0.5 },
  ];
  for (const c of curtains) {
    const step = 26;
    const top = [];
    const bottom = [];
    for (let x = -step; x <= w + step; x += step) {
      const u = x / w;
      const wave =
        Math.sin(u * 5.2 + time * 0.32 + c.phase + heading * 1.4) * c.amp +
        Math.sin(u * 11.7 - time * 0.21 + c.phase * 2) * c.amp * 0.45;
      const yBottom = horizonY - h * (c.base + wave);
      const yTop = yBottom - h * c.thick * (0.75 + 0.25 * Math.sin(u * 7 + time * 0.4 + c.phase));
      bottom.push([x, yBottom]);
      top.push([x, yTop]);
    }
    const grad = ctx.createLinearGradient(0, horizonY - h * (c.base + c.thick), 0, horizonY - h * c.base + 30);
    grad.addColorStop(0, "rgba(124,58,237,0)");
    grad.addColorStop(0.38, `rgba(45,212,191,${0.20 * c.alpha})`);
    grad.addColorStop(0.78, `rgba(52,255,150,${0.34 * c.alpha})`);
    grad.addColorStop(0.96, `rgba(170,255,205,${0.55 * c.alpha})`);
    grad.addColorStop(1, "rgba(170,255,205,0)");
    ctx.beginPath();
    ctx.moveTo(bottom[0][0], bottom[0][1]);
    for (const [x, y] of bottom) ctx.lineTo(x, y);
    for (let i = top.length - 1; i >= 0; i--) ctx.lineTo(top[i][0], top[i][1]);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    // Ray striations hanging from the bright lower edge.
    ctx.lineWidth = 2;
    for (let i = 0; i < bottom.length; i += 2) {
      const [x, y] = bottom[i];
      const len = 26 + 44 * (0.5 + 0.5 * Math.sin(i * 1.7 + time * 0.9 + c.phase));
      ctx.strokeStyle = `rgba(120,255,190,${0.13 * c.alpha})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(i + time * 0.3) * 7, y - len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawSnow(ctx, w, h, snow, dt, time, speedFactor) {
  ctx.fillStyle = "rgba(240,247,255,0.85)";
  for (const flake of snow) {
    flake.y += dt * (0.045 + flake.s * 0.02) * (0.6 + speedFactor);
    flake.x += dt * (0.012 * Math.sin(time + flake.drift) - speedFactor * 0.01);
    if (flake.y > 1.02) { flake.y = -0.02; flake.x = (flake.x + 0.37) % 1; }
    if (flake.x < -0.02) flake.x = 1.02;
    if (flake.x > 1.02) flake.x = -0.02;
    ctx.globalAlpha = 0.28 + flake.s * 0.2;
    ctx.beginPath();
    ctx.arc(flake.x * w, flake.y * h, flake.s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
