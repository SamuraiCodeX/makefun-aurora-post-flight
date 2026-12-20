// World rendering: the faceted fjord terrain mesh, ice runway with edge
// lights, lamplit villages, the lighthouse, aurora rings, drop targets,
// falling parcels and snow-dusted pines. All painter-sorted by depth.

import { LIGHTHOUSE, RINGS, RUNWAY, VILLAGES } from "./config.js";
import { poly } from "./project.js";
import { hash2, makeRng } from "./rng.js";
import { fogMix, groundColor, isWater, rgb, terrainHeight } from "./terrain.js";

const rng = makeRng(4242);
const HOUSES = [];
for (const v of VILLAGES) {
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2;
    const d = 26 + rng() * 128;
    HOUSES.push({
      x: v.x + Math.cos(a) * d,
      z: v.z + Math.sin(a) * d * 0.8,
      w: 15 + rng() * 13,
      h: 9 + rng() * 8,
      hue: rng(),
      rot: rng() * 0.9 - 0.45,
    });
  }
}
const PINES = [];
for (let i = 0; i < 340 && PINES.length < 260; i++) {
  const z = -1500 + rng() * 3900;
  const side = rng() < 0.5 ? -1 : 1;
  const x = 260 * Math.sin(z * 0.0011) + side * (255 + rng() * 260);
  // Keep the ice strip, its approach and the villages clear of trees.
  if (Math.abs(x - RUNWAY.x) < 190 && z > RUNWAY.z - 640 && z < RUNWAY.z + 420) continue;
  if (VILLAGES.some((v) => Math.hypot(x - v.x, z - v.z) < 175)) continue;
  PINES.push({ x, z, s: 13 + rng() * 15 });
}

export function drawWorld(ctx, cam, state) {
  drawTerrainMesh(ctx, cam);
  drawRunway(ctx, cam, state.time);
  drawDropTargets(ctx, cam, state);
  drawVillage(ctx, cam);
  drawPines(ctx, cam);
  drawLighthouse(ctx, cam, state.time);
  drawRings(ctx, cam, state);
  drawParcels(ctx, cam, state.mission.falling);
}

function drawTerrainMesh(ctx, cam) {
  const step = 95;
  const range = 1750;
  const cx = Math.round(cam.pos.x / step) * step;
  const cz = Math.round(cam.pos.z / step) * step;
  const cells = [];
  for (let gx = cx - range; gx < cx + range; gx += step) {
    for (let gz = cz - range; gz < cz + range; gz += step) {
      const corners = [
        [gx, gz], [gx + step, gz], [gx + step, gz + step], [gx, gz + step],
      ].map(([x, z]) => {
        const h = terrainHeight(x, z);
        return { x, z, h: isWater(h) ? 0 : h };
      });
      const pts = corners.map((c) => cam.project(c.x, c.h, c.z));
      if (pts.some((p) => !p)) continue;
      const depth = pts.reduce((sum, p) => sum + p.z, 0) / 4;
      if (depth > 2350) continue;
      if (pts.every((p) => p.x < -80 || p.x > cam.width + 80 || p.y < -80 || p.y > cam.height + 80)) continue;
      const avgH = corners.reduce((sum, c) => sum + c.h, 0) / 4;
      const slope = Math.max(...corners.map((c) => c.h)) - Math.min(...corners.map((c) => c.h));
      cells.push({ pts, depth, avgH, slope: slope / step, gx, gz });
    }
  }
  cells.sort((a, b) => b.depth - a.depth);
  for (const cell of cells) {
    const variation = hash2(cell.gx, cell.gz);
    let color = groundColor(cell.avgH, cell.slope, variation);
    // Aurora shimmer laid across the fjord water.
    if (cell.avgH <= 0 && variation > 0.86) color = [18, 82, 82];
    // The frozen lake around the ice strip reads pale blue-white.
    const lakeD = Math.hypot((cell.gx - RUNWAY.x) / 330, (cell.gz - (RUNWAY.z - 180)) / 700);
    if (lakeD < 1.15 && cell.avgH < 20) color = [148, 178, 208];
    color = fogMix(color, cell.depth);
    poly(ctx, cell.pts, rgb(color), "rgba(10,18,40,0.10)");
  }
}

function drawRunway(ctx, cam, time) {
  const hw = RUNWAY.width / 2;
  const hl = RUNWAY.length / 2;
  const y = RUNWAY.y + 0.6;
  const corners = [
    cam.project(RUNWAY.x - hw, y, RUNWAY.z - hl),
    cam.project(RUNWAY.x + hw, y, RUNWAY.z - hl),
    cam.project(RUNWAY.x + hw, y, RUNWAY.z + hl),
    cam.project(RUNWAY.x - hw, y, RUNWAY.z + hl),
  ];
  if (!poly(ctx, corners, "#b9d2e8", "rgba(230,244,255,0.8)")) return;
  // Ice cracks and centreline dashes.
  ctx.strokeStyle = "rgba(90,130,170,0.5)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    const z = RUNWAY.z - hl + 40 + i * 78;
    const a = cam.project(RUNWAY.x - hw + 6 + (i % 3) * 9, y, z);
    const b = cam.project(RUNWAY.x + hw - 8, y, z + 26);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (let z = RUNWAY.z - hl + 26; z < RUNWAY.z + hl - 20; z += 58) {
    const a = cam.project(RUNWAY.x, y, z);
    const b = cam.project(RUNWAY.x, y, z + 30);
    if (!a || !b) continue;
    ctx.strokeStyle = "rgba(255,214,120,0.95)";
    ctx.lineWidth = Math.max(1.5, a.s * 1.6);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // Threshold piano keys.
  for (let i = -2; i <= 2; i++) {
    const a = cam.project(RUNWAY.x + i * 8 - 2.4, y, RUNWAY.z - hl + 8);
    const b = cam.project(RUNWAY.x + i * 8 + 2.4, y, RUNWAY.z - hl + 8);
    const c = cam.project(RUNWAY.x + i * 8 + 2.4, y, RUNWAY.z - hl + 42);
    const d = cam.project(RUNWAY.x + i * 8 - 2.4, y, RUNWAY.z - hl + 42);
    poly(ctx, [a, b, c, d], "rgba(248,252,255,0.92)");
  }
  // Amber edge lights, gently pulsing in sequence.
  for (let z = RUNWAY.z - hl; z <= RUNWAY.z + hl; z += 58) {
    for (const side of [-1, 1]) {
      const p = cam.project(RUNWAY.x + side * (hw + 4), y + 1.6, z);
      if (!p) continue;
      const pulse = 0.65 + 0.35 * Math.sin(time * 3 - z * 0.02);
      const r = Math.max(1.6, p.s * 1.5);
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
      glow.addColorStop(0, `rgba(255,190,80,${0.85 * pulse})`);
      glow.addColorStop(1, "rgba(255,190,80,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd98a";
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawDropTargets(ctx, cam, state) {
  if (state.mission.stage !== 1) return;
  VILLAGES.forEach((v, i) => {
    if (state.mission.delivered[i]) return;
    const pts = [];
    for (let a = 0; a <= Math.PI * 2 + 0.1; a += Math.PI / 22) {
      pts.push(cam.project(v.x + Math.cos(a) * 62, v.y + 2, v.z + Math.sin(a) * 62));
    }
    if (pts.some((p) => !p)) return;
    ctx.strokeStyle = `rgba(255,196,64,${0.75 + 0.25 * Math.sin(state.time * 4)})`;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([14, 9]);
    ctx.beginPath();
    pts.forEach((p, j) => (j === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);
    // Beacon pillar so the village reads from altitude.
    const base = cam.project(v.x, v.y, v.z);
    const top = cam.project(v.x, v.y + 190, v.z);
    if (base && top) {
      const grad = ctx.createLinearGradient(base.x, base.y, top.x, top.y);
      grad.addColorStop(0, "rgba(255,196,64,0.34)");
      grad.addColorStop(1, "rgba(255,196,64,0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(3, base.s * 7);
      ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    }
  });
}

function drawVillage(ctx, cam) {
  const sorted = HOUSES
    .map((house) => ({ house, p: cam.project(house.x, 12, house.z) }))
    .filter((e) => e.p && e.p.z < 1900)
    .sort((a, b) => b.p.z - a.p.z);
  for (const { house, p } of sorted) {
    const w = house.w * p.s;
    const hgt = house.h * p.s;
    if (w < 2) continue;
    const wall = house.hue < 0.45 ? "#7a3b34" : house.hue < 0.75 ? "#8a6a44" : "#5d6d80";
    // Walls, snowy roof, and warm lamplit windows.
    ctx.fillStyle = wall;
    ctx.fillRect(p.x - w / 2, p.y - hgt, w, hgt);
    ctx.fillStyle = "#dfeaf6";
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.62, p.y - hgt);
    ctx.lineTo(p.x, p.y - hgt - w * 0.34);
    ctx.lineTo(p.x + w * 0.62, p.y - hgt);
    ctx.closePath();
    ctx.fill();
    if (w > 9) {
      ctx.fillStyle = "#ffca6a";
      const cols = Math.max(1, Math.floor(w / 13));
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < 2; r++) {
          if (hash2(house.x + c * 7, house.z + r * 13) < 0.35) continue;
          ctx.fillRect(
            p.x - w / 2 + 4 + c * ((w - 8) / cols),
            p.y - hgt + 4 + r * (hgt / 2),
            Math.max(2, w * 0.09), Math.max(2, hgt * 0.2),
          );
        }
      }
      // Lamp glow spilling onto the snow.
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, w * 0.9);
      glow.addColorStop(0, "rgba(255,180,80,0.20)");
      glow.addColorStop(1, "rgba(255,180,80,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, w * 0.9, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Harbour boats with mast lights.
  for (const v of VILLAGES) {
    for (let i = 0; i < 4; i++) {
      const p = cam.project(v.x + (v.x < 0 ? 120 : -130) + i * 26, 2, v.z - 60 + i * 38);
      if (!p || p.z > 1500) continue;
      const s = Math.max(2, p.s * 9);
      ctx.fillStyle = "#31435c";
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y);
      ctx.lineTo(p.x + s, p.y);
      ctx.lineTo(p.x + s * 0.6, p.y + s * 0.32);
      ctx.lineTo(p.x - s * 0.6, p.y + s * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(220,232,248,0.7)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - s * 1.5); ctx.stroke();
      ctx.fillStyle = "#ffd98a";
      ctx.beginPath(); ctx.arc(p.x, p.y - s * 1.5, Math.max(1.2, s * 0.12), 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawPines(ctx, cam) {
  const visible = PINES
    .map((tree) => {
      const ground = Math.max(2, terrainHeight(tree.x, tree.z));
      return { tree, ground, p: cam.project(tree.x, ground, tree.z) };
    })
    .filter((e) => e.p && e.p.z < 1300 && e.ground < 240)
    .sort((a, b) => b.p.z - a.p.z);
  for (const { tree, p } of visible) {
    const hgt = tree.s * p.s;
    if (hgt < 3) continue;
    ctx.fillStyle = "#17352c";
    ctx.beginPath();
    ctx.moveTo(p.x - hgt * 0.32, p.y);
    ctx.lineTo(p.x, p.y - hgt);
    ctx.lineTo(p.x + hgt * 0.32, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(225,238,250,0.75)";
    ctx.beginPath();
    ctx.moveTo(p.x - hgt * 0.13, p.y - hgt * 0.68);
    ctx.lineTo(p.x, p.y - hgt);
    ctx.lineTo(p.x + hgt * 0.13, p.y - hgt * 0.68);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLighthouse(ctx, cam, time) {
  const base = cam.project(LIGHTHOUSE.x, LIGHTHOUSE.y, LIGHTHOUSE.z);
  const top = cam.project(LIGHTHOUSE.x, LIGHTHOUSE.y + LIGHTHOUSE.height, LIGHTHOUSE.z);
  if (!base || !top || base.z > 2200) return;
  const wBase = Math.max(3, base.s * 13);
  const wTop = Math.max(2, top.s * 8);
  // Rotating beam first, so the tower draws over it.
  const beamAngle = time * 0.55;
  const beamLen = Math.min(cam.width * 0.55, base.s * 620);
  for (const dir of [0, Math.PI]) {
    const a = beamAngle + dir;
    const ex = top.x + Math.cos(a) * beamLen;
    const ey = top.y + Math.sin(a) * beamLen * 0.16;
    const grad = ctx.createLinearGradient(top.x, top.y, ex, ey);
    grad.addColorStop(0, "rgba(255,240,190,0.42)");
    grad.addColorStop(1, "rgba(255,240,190,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(ex, ey - beamLen * 0.055);
    ctx.lineTo(ex, ey + beamLen * 0.055);
    ctx.closePath();
    ctx.fill();
  }
  const bands = 5;
  for (let i = 0; i < bands; i++) {
    const t0 = i / bands;
    const t1 = (i + 1) / bands;
    const y0 = base.y + (top.y - base.y) * t0;
    const y1 = base.y + (top.y - base.y) * t1;
    const w0 = wBase + (wTop - wBase) * t0;
    const w1 = wBase + (wTop - wBase) * t1;
    ctx.fillStyle = i % 2 === 0 ? "#c8403a" : "#eef2f6";
    ctx.beginPath();
    ctx.moveTo(base.x - w0 / 2, y0);
    ctx.lineTo(base.x + w0 / 2, y0);
    ctx.lineTo(base.x + w1 / 2, y1);
    ctx.lineTo(base.x - w1 / 2, y1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#26334a";
  ctx.fillRect(top.x - wTop * 0.62, top.y - wTop * 0.5, wTop * 1.24, wTop * 0.55);
  const lampGlow = ctx.createRadialGradient(top.x, top.y - wTop * 0.22, 0, top.x, top.y - wTop * 0.22, wTop * 2.6);
  lampGlow.addColorStop(0, "rgba(255,244,200,0.95)");
  lampGlow.addColorStop(1, "rgba(255,244,200,0)");
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(top.x, top.y - wTop * 0.22, wTop * 2.6, 0, Math.PI * 2); ctx.fill();
}

function drawRings(ctx, cam, state) {
  RINGS.forEach((ring, i) => {
    const done = state.mission.stage > 0 || i < state.mission.ringIndex;
    const active = state.mission.stage === 0 && i === state.mission.ringIndex;
    const pts = [];
    for (let a = 0; a <= Math.PI * 2 + 0.05; a += Math.PI / 36) {
      pts.push(cam.project(
        ring.x + Math.cos(a) * ring.radius,
        ring.y + Math.sin(a) * ring.radius,
        ring.z,
      ));
    }
    if (pts.some((p) => !p)) return;
    const centre = cam.project(ring.x, ring.y, ring.z);
    const colour = done ? "90,140,170" : active ? "255,205,80" : "80,255,190";
    const alpha = done ? 0.25 : active ? 0.95 : 0.55;
    // Soft filled disc so the hoop reads against the mountains.
    ctx.beginPath();
    pts.forEach((p, j) => (j === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = `rgba(${colour},${active ? 0.10 : 0.045})`;
    ctx.fill();
    for (const [width, a] of [[13, 0.16], [6.5, 0.4], [3.2, 1]]) {
      ctx.strokeStyle = `rgba(${colour},${a * alpha})`;
      ctx.lineWidth = Math.max(1.4, width * Math.min(1.6, centre.s * 1.5));
      ctx.beginPath();
      pts.forEach((p, j) => (j === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.stroke();
    }
    // Orbiting sparkles on the active ring.
    if (active) {
      for (let k = 0; k < 8; k++) {
        const a = state.time * 1.6 + (k * Math.PI) / 4;
        const p = cam.project(
          ring.x + Math.cos(a) * ring.radius,
          ring.y + Math.sin(a) * ring.radius,
          ring.z,
        );
        if (!p) continue;
        ctx.fillStyle = "rgba(255,240,190,0.95)";
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      if (centre && centre.z < 900) {
        ctx.fillStyle = "rgba(255,226,150,0.98)";
        ctx.font = `700 ${Math.max(15, Math.min(30, centre.s * 30))}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(`RING ${i + 1}`, centre.x, centre.y - ring.radius * centre.s - 16);
      }
    }
  });
}

function drawParcels(ctx, cam, falling) {
  for (const p of falling) {
    const s = cam.project(p.x, p.y, p.z);
    if (!s) continue;
    const size = Math.max(3, s.s * 7);
    // Parachute canopy, lines, and the mail sack beneath.
    ctx.fillStyle = "#e8b64c";
    ctx.beginPath();
    ctx.arc(s.x, s.y - size * 1.5, size * 1.25, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(240,246,255,0.85)";
    ctx.lineWidth = 1;
    for (const dx of [-1.1, 0, 1.1]) {
      ctx.beginPath();
      ctx.moveTo(s.x + dx * size, s.y - size * 1.5);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
    }
    ctx.fillStyle = "#8a5a34";
    ctx.fillRect(s.x - size * 0.55, s.y, size * 1.1, size * 0.85);
    ctx.fillStyle = "#f4ead2";
    ctx.fillRect(s.x - size * 0.34, s.y + size * 0.18, size * 0.68, size * 0.4);
  }
}
