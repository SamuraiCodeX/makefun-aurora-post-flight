// Heads-up display, always on: big ALT / SPD / HDG readouts, compass strip,
// mission banner with a bearing arrow to the objective, throttle/fuel/hull
// bars, score, warnings, and the title / pause / end overlays.

import { objective } from "./missions.js";
import { headingDegrees } from "./physics.js";
import { clamp, wrapAngle } from "./rng.js";

const FONT = "system-ui, sans-serif";

function panel(ctx, x, y, w, h, alpha = 0.52) {
  ctx.fillStyle = `rgba(6,14,32,${alpha})`;
  ctx.strokeStyle = "rgba(140,200,255,0.35)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

export function drawHud(ctx, w, h, state) {
  const { flight, mission, time } = state;
  const u = Math.min(w, h) / 720;

  // --- Primary flight readouts, top left, deliberately large. ---
  panel(ctx, 18, 16, 292 * u + 44, 118 * u + 26);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const rows = [
    ["ALT", `${Math.max(0, Math.round(flight.pos.y))}`, "m"],
    ["SPD", `${Math.round(flight.speed * 3.6)}`, "km/h"],
    ["HDG", `${String(headingDegrees(flight)).padStart(3, "0")}°`, compassPoint(headingDegrees(flight))],
  ];
  rows.forEach(([label, value, unit], i) => {
    const y = 16 + (38 + i * 40) * u + 14;
    ctx.fillStyle = "#8fd0ff";
    ctx.font = `700 ${Math.max(15, 19 * u)}px ${FONT}`;
    ctx.fillText(label, 36, y);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${Math.max(24, 34 * u)}px ${FONT}`;
    ctx.fillText(value, 36 + 74 * u + 12, y);
    ctx.fillStyle = "rgba(200,224,250,0.85)";
    ctx.font = `600 ${Math.max(13, 16 * u)}px ${FONT}`;
    ctx.fillText(unit, 36 + 196 * u + 26, y);
  });

  // --- Score / mail / bars, top right. ---
  const bw = 238 * u + 36;
  panel(ctx, w - bw - 18, 16, bw, 118 * u + 26);
  ctx.fillStyle = "#ffe9bd";
  ctx.font = `800 ${Math.max(20, 27 * u)}px ${FONT}`;
  ctx.textAlign = "right";
  ctx.fillText(`SCORE ${mission.score}`, w - 36, 16 + 38 * u + 12);
  ctx.fillStyle = "#cfe6ff";
  ctx.font = `600 ${Math.max(13, 16 * u)}px ${FONT}`;
  ctx.fillText(`✉ parcels aboard: ${mission.packagesLeft}`, w - 36, 16 + 64 * u + 12);
  bar(ctx, w - bw - 2, 16 + 82 * u + 12, bw - 34, 13, flight.fuel / 100, "FUEL",
    flight.fuel < 20 ? "#f87171" : "#fbbf24", u);
  bar(ctx, w - bw - 2, 16 + 108 * u + 12, bw - 34, 13, flight.hull / 100, "HULL",
    flight.hull < 45 ? "#f87171" : "#51e08a", u);

  // --- Compass strip, top centre. ---
  drawCompass(ctx, w, flight, u);

  // --- Mission banner under the compass. ---
  const obj = objective(mission);
  const dist = Math.round(Math.hypot(flight.pos.x - obj.x, flight.pos.z - obj.z));
  const label = `${stagePips(mission)}  ${obj.label}  ·  ${dist} m`;
  ctx.font = `700 ${Math.max(16, 21 * u)}px ${FONT}`;
  const tw = ctx.measureText(label).width + 78;
  panel(ctx, w / 2 - tw / 2, 88 * u + 26, tw, 42 * u + 12, 0.62);
  ctx.fillStyle = "#fff3d6";
  ctx.textAlign = "center";
  ctx.fillText(label, w / 2 + 16, 88 * u + 26 + 30 * u + 8);

  // Bearing arrow to the objective, beside the banner.
  const bearing = Math.atan2(obj.x - flight.pos.x, obj.z - flight.pos.z);
  const rel = wrapAngle(bearing - flight.heading);
  ctx.save();
  ctx.translate(w / 2 - tw / 2 + 26, 88 * u + 47);
  ctx.rotate(rel);
  ctx.fillStyle = "#ffd34d";
  ctx.beginPath();
  ctx.moveTo(0, -17); ctx.lineTo(11, 12); ctx.lineTo(0, 5); ctx.lineTo(-11, 12);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // --- Throttle arc, bottom left; view + wind, bottom right.
  // (Chase view only: the cockpit panel carries these instruments itself.)
  if (state.view !== "cockpit") {
  panel(ctx, 18, h - 104 * u - 22, 210 * u + 34, 88 * u + 14);
  ctx.textAlign = "left";
  ctx.fillStyle = "#8fd0ff";
  ctx.font = `700 ${Math.max(13, 16 * u)}px ${FONT}`;
  ctx.fillText("THROTTLE", 36, h - 78 * u - 12);
  ctx.fillStyle = "rgba(120,150,190,0.35)";
  ctx.fillRect(36, h - 66 * u - 10, 176 * u + 20, 16);
  ctx.fillStyle = flight.engineOn ? "#ffb020" : "#f87171";
  ctx.fillRect(36, h - 66 * u - 10, (176 * u + 20) * flight.throttle, 16);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${Math.max(14, 18 * u)}px ${FONT}`;
  ctx.fillText(`${Math.round(flight.throttle * 100)}%${flight.engineOn ? "" : "  ENGINE OUT"}`,
    36, h - 34 * u - 8);

  panel(ctx, w - 248 * u - 52, h - 104 * u - 22, 230 * u + 34, 88 * u + 14);
  ctx.fillStyle = "#cfe6ff";
  ctx.font = `600 ${Math.max(13, 16 * u)}px ${FONT}`;
  ctx.fillText(`VIEW  ${state.view === "cockpit" ? "COCKPIT" : "CHASE"}  (C)`, w - 230 * u - 34, h - 74 * u - 12);
  ctx.fillText(`WIND  ${flight.windX >= 0 ? "→" : "←"} ${Math.abs(flight.windX).toFixed(1)} m/s`,
    w - 230 * u - 34, h - 48 * u - 10);
  ctx.fillText(`V/S   ${flight.vspeed >= 0 ? "+" : ""}${flight.vspeed.toFixed(1)} m/s`,
    w - 230 * u - 34, h - 24 * u - 8);
  }

  // --- Centre warnings and transient message. ---
  if (flight.stalled && !flight.crashed && !flight.landed) {
    ctx.fillStyle = Math.sin(time * 9) > 0 ? "#ff5040" : "#ffd0c8";
    ctx.font = `800 ${Math.max(26, 38 * u)}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("⚠ STALL — nose down, add power", w / 2, h * 0.30);
  }
  if (mission.message && time < mission.messageUntil) {
    ctx.font = `700 ${Math.max(17, 23 * u)}px ${FONT}`;
    const mw = ctx.measureText(mission.message).width + 48;
    panel(ctx, w / 2 - mw / 2, h * 0.80, mw, 46, 0.62);
    ctx.fillStyle = "#eaf6ff";
    ctx.textAlign = "center";
    ctx.fillText(mission.message, w / 2, h * 0.80 + 31);
  }

  // --- Controls hint, bottom centre (hidden in screenshot mode). ---
  if (!state.shot) {
    ctx.fillStyle = "rgba(190,216,246,0.78)";
    ctx.font = `600 ${Math.max(12, 14.5 * u)}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(
      "W/S throttle · ←→↑↓ or A/D steer · drag mouse · SPACE drop mail · C view · P pause · M mute · R reset",
      w / 2, h - 14,
    );
  }
}

function bar(ctx, x, y, w, h, frac, label, colour, u) {
  ctx.fillStyle = "#9fc6ee";
  ctx.font = `700 ${Math.max(11, 13 * u)}px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillText(label, x, y + h - 1);
  ctx.fillStyle = "rgba(120,150,190,0.32)";
  ctx.fillRect(x + 52, y, w - 52, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x + 52, y, (w - 52) * clamp(frac, 0, 1), h);
}

function drawCompass(ctx, w, flight, u) {
  const cw = 360 * u + 70;
  const x0 = w / 2 - cw / 2;
  panel(ctx, x0, 14, cw, 46 * u + 12, 0.5);
  const hdg = headingDegrees(flight);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 + 8, 16, cw - 16, 46 * u + 8);
  ctx.clip();
  ctx.textAlign = "center";
  for (let deg = 0; deg < 360; deg += 5) {
    let d = deg - hdg;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    if (Math.abs(d) > 72) continue;
    const x = w / 2 + d * (cw / 150);
    if (deg % 45 === 0) {
      ctx.fillStyle = deg === 0 ? "#ffd34d" : "#ffffff";
      ctx.font = `800 ${Math.max(16, 21 * u)}px ${FONT}`;
      ctx.fillText(compassPoint(deg), x, 14 + 32 * u + 8);
    } else if (deg % 30 === 0) {
      ctx.fillStyle = "rgba(200,224,250,0.9)";
      ctx.font = `600 ${Math.max(11, 13 * u)}px ${FONT}`;
      ctx.fillText(String(deg / 10).padStart(2, "0"), x, 14 + 30 * u + 8);
    } else {
      ctx.fillStyle = "rgba(160,190,230,0.6)";
      ctx.fillRect(x - 1, 14 + 18 * u + 6, 2, 10);
    }
  }
  ctx.restore();
  ctx.fillStyle = "#ffd34d";
  ctx.beginPath();
  ctx.moveTo(w / 2 - 8, 12);
  ctx.lineTo(w / 2 + 8, 12);
  ctx.lineTo(w / 2, 24);
  ctx.closePath();
  ctx.fill();
}

function compassPoint(deg) {
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(deg / 45) % 8];
}

function stagePips(mission) {
  const names = ["RINGS", "MAIL", "LAND"];
  return names.map((n, i) => (i < mission.stage ? `✓${n}` : i === mission.stage ? `▸${n}` : n)).join("  ");
}

export function drawOverlay(ctx, w, h, state) {
  const { flight, mission } = state;
  const u = Math.min(w, h) / 720;
  ctx.fillStyle = "rgba(4,9,24,0.55)";
  ctx.fillRect(0, 0, w, h);
  const bw = Math.min(w * 0.82, 760);
  const bh = state.mode === "title" ? 430 * u + 90 : 360 * u + 80;
  const x = w / 2 - bw / 2;
  const y = h / 2 - bh / 2;
  panel(ctx, x, y, bw, bh, 0.86);
  ctx.textAlign = "center";

  if (state.mode === "title") {
    ctx.fillStyle = "#ffd98a";
    ctx.font = `800 ${Math.max(34, 52 * u)}px ${FONT}`;
    ctx.fillText("✉ Aurora Post", w / 2, y + 78 * u + 22);
    ctx.fillStyle = "#a7f3d0";
    ctx.font = `700 ${Math.max(20, 28 * u)}px ${FONT}`;
    ctx.fillText("— Fjord Mail Run —", w / 2, y + 118 * u + 22);
    ctx.fillStyle = "#e6f1ff";
    ctx.font = `500 ${Math.max(15, 19 * u)}px ${FONT}`;
    const lines = [
      "Night mail over an arctic fjord, under the aurora.",
      "1 · Thread the three glowing aurora rings",
      "2 · Drop mail parcels over Skardvik and Nordhavn",
      "3 · Land on the frozen-lake ice strip, heading 000",
      "",
      "W/S throttle · arrows / A,D / mouse-drag steer",
      "SPACE drop parcel · C cockpit view · P pause · M mute",
      "Watch your fuel, mind the crosswind, don't stall her.",
    ];
    lines.forEach((line, i) => ctx.fillText(line, w / 2, y + (162 + i * 30) * u + 22));
    ctx.fillStyle = "#ffd34d";
    ctx.font = `800 ${Math.max(19, 25 * u)}px ${FONT}`;
    ctx.fillText("Press ENTER to take off into the night", w / 2, y + bh - 34);
    return;
  }

  if (state.mode === "paused") {
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${Math.max(34, 48 * u)}px ${FONT}`;
    ctx.fillText("Paused", w / 2, y + 110 * u + 20);
    ctx.fillStyle = "#cfe6ff";
    ctx.font = `500 ${Math.max(16, 20 * u)}px ${FONT}`;
    ctx.fillText("The aurora waits. Press P to fly on, R to restart.", w / 2, y + 160 * u + 20);
    return;
  }

  // End of run.
  const won = mission.won;
  ctx.fillStyle = won ? "#a7f3d0" : "#ffb4a2";
  ctx.font = `800 ${Math.max(32, 46 * u)}px ${FONT}`;
  ctx.fillText(
    won ? "✉ Mail delivered. She's home." :
      flight.landed ? "Down safely — but the mail run is unfinished." : "The fjord keeps her tonight.",
    w / 2, y + 84 * u + 20,
  );
  ctx.fillStyle = "#e6f1ff";
  ctx.font = `500 ${Math.max(16, 20 * u)}px ${FONT}`;
  const detail = flight.landed
    ? `Landing: ${flight.landingGrade}. Fuel left ${Math.round(flight.fuel)}%, hull ${Math.round(flight.hull)}%.`
    : flight.crashReason;
  ctx.fillText(detail, w / 2, y + 130 * u + 20);
  ctx.fillStyle = "#ffe9bd";
  ctx.font = `800 ${Math.max(26, 36 * u)}px ${FONT}`;
  ctx.fillText(`Final score  ${mission.score}`, w / 2, y + 192 * u + 20);
  ctx.fillStyle = "#ffd34d";
  ctx.font = `700 ${Math.max(17, 22 * u)}px ${FONT}`;
  ctx.fillText("Press ENTER or R for another mail run", w / 2, y + bh - 36);
}
