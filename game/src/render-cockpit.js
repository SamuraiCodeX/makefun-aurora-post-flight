// Cockpit view: windshield frame, engine cowling and propeller ahead, and a
// lamplit instrument panel — airspeed, attitude, altimeter, heading gyro,
// vertical speed, fuel and throttle — with a yoke that moves as you steer.

import { headingDegrees } from "./physics.js";

export function drawCockpit(ctx, w, h, flight, time) {
  const dashTop = h * 0.66;

  // Engine cowling nose and propeller arc in the middle of the windshield.
  ctx.fillStyle = "#93302a";
  ctx.beginPath();
  ctx.moveTo(w * 0.40, dashTop + 6);
  ctx.quadraticCurveTo(w * 0.5, h * 0.52, w * 0.60, dashTop + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(242,231,207,0.9)";
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.575, w * 0.028, h * 0.016, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = "#d7e2f2";
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.565, w * 0.145, h * 0.135, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(215,228,246,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.565, w * 0.145, h * 0.135, 0, 0, Math.PI * 2);
  ctx.stroke();
  const blade = time * 34;
  ctx.strokeStyle = "rgba(30,26,34,0.45)";
  ctx.lineWidth = Math.max(4, h * 0.008);
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - Math.cos(blade) * w * 0.14, h * 0.565 - Math.sin(blade) * h * 0.13);
  ctx.lineTo(w * 0.5 + Math.cos(blade) * w * 0.14, h * 0.565 + Math.sin(blade) * h * 0.13);
  ctx.stroke();

  // Windshield pillars and header.
  ctx.fillStyle = "#1c2434";
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w * 0.085, 0); ctx.lineTo(w * 0.16, dashTop); ctx.lineTo(0, dashTop);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w, 0); ctx.lineTo(w * 0.915, 0); ctx.lineTo(w * 0.84, dashTop); ctx.lineTo(w, dashTop);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, w, h * 0.045);
  ctx.fillRect(w * 0.492, h * 0.045, w * 0.016, h * 0.10);
  // Glass reflection streak.
  ctx.fillStyle = "rgba(190,220,255,0.055)";
  ctx.beginPath();
  ctx.moveTo(w * 0.22, 0); ctx.lineTo(w * 0.38, 0); ctx.lineTo(w * 0.24, dashTop); ctx.lineTo(w * 0.13, dashTop);
  ctx.closePath(); ctx.fill();

  // Instrument panel.
  const panelGrad = ctx.createLinearGradient(0, dashTop, 0, h);
  panelGrad.addColorStop(0, "#2b3448");
  panelGrad.addColorStop(1, "#141a29");
  ctx.fillStyle = panelGrad;
  ctx.fillRect(0, dashTop, w, h - dashTop);
  ctx.fillStyle = "#c0392f";
  ctx.fillRect(0, dashTop, w, 4);
  ctx.fillStyle = "rgba(255,201,106,0.16)";
  ctx.fillRect(0, dashTop + 4, w, h * 0.05);

  const cy = dashTop + (h - dashTop) * 0.46;
  const r = Math.min(w, h) * 0.085;
  const speedKmh = flight.speed * 3.6;
  gauge(ctx, w * 0.235, cy, r, "AIRSPEED", `${Math.round(speedKmh)}`, "km/h",
    -2.25 + Math.min(1, speedKmh / 420) * 4.5, "#7dd3fc");
  attitudeGauge(ctx, w * 0.375, cy, r, flight);
  gauge(ctx, w * 0.515, cy, r, "ALTITUDE", `${Math.max(0, Math.round(flight.pos.y))}`, "metres",
    -2.25 + ((flight.pos.y % 1000) / 1000) * Math.PI * 2, "#a7f3d0");
  gauge(ctx, w * 0.655, cy, r, "HEADING", `${String(headingDegrees(flight)).padStart(3, "0")}°`, "gyro",
    (flight.heading * 1.0) - Math.PI / 2, "#fcd34d");
  gauge(ctx, w * 0.785, cy, r * 0.82, "VERT SPD", `${flight.vspeed >= 0 ? "+" : ""}${flight.vspeed.toFixed(1)}`, "m/s",
    Math.max(-2.2, Math.min(2.2, flight.vspeed * 0.14)), "#f0abfc");
  gauge(ctx, w * 0.885, cy, r * 0.82, "FUEL", `${Math.round(flight.fuel)}%`, flight.engineOn ? "tanks" : "EMPTY",
    -2.25 + (flight.fuel / 100) * 4.5, flight.fuel < 20 ? "#f87171" : "#fbbf24");

  // Throttle quadrant with a red knob.
  const qx = w * 0.115;
  const qTop = dashTop + (h - dashTop) * 0.18;
  const qBot = dashTop + (h - dashTop) * 0.78;
  ctx.fillStyle = "#0d1220";
  ctx.fillRect(qx - 13, qTop, 26, qBot - qTop);
  ctx.strokeStyle = "rgba(255,220,160,0.5)";
  ctx.strokeRect(qx - 13, qTop, 26, qBot - qTop);
  const knobY = qBot - flight.throttle * (qBot - qTop);
  ctx.strokeStyle = "#c8b490";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(qx, qBot); ctx.lineTo(qx, knobY); ctx.stroke();
  ctx.fillStyle = "#d63a30";
  ctx.beginPath(); ctx.arc(qx, knobY, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffe9bd";
  ctx.font = `700 ${Math.max(11, h * 0.018)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("THR", qx, qBot + 20);

  // Warning lamps.
  lamp(ctx, w * 0.30, dashTop + 24, "STALL", flight.stalled, "#ff5040");
  lamp(ctx, w * 0.40, dashTop + 24, "FUEL", flight.fuel < 20, "#ffb020");
  lamp(ctx, w * 0.60, dashTop + 24, "HULL", flight.hull < 45, "#ff5040");
  lamp(ctx, w * 0.70, dashTop + 24, "MAIL", true, "#51e08a");

  // Yoke, tilting with roll and pushing with pitch.
  const yokeX = w * 0.5;
  const yokeY = h * 0.94 + flight.pitch * h * 0.05;
  ctx.save();
  ctx.translate(yokeX, yokeY);
  ctx.rotate(flight.roll * 0.8);
  ctx.strokeStyle = "#0d1220";
  ctx.lineWidth = Math.max(9, h * 0.016);
  ctx.beginPath();
  ctx.moveTo(-w * 0.085, -h * 0.035);
  ctx.quadraticCurveTo(0, h * 0.02, w * 0.085, -h * 0.035);
  ctx.stroke();
  ctx.strokeStyle = "#39445e";
  ctx.lineWidth = Math.max(5, h * 0.009);
  ctx.beginPath();
  ctx.moveTo(-w * 0.085, -h * 0.035);
  ctx.quadraticCurveTo(0, h * 0.02, w * 0.085, -h * 0.035);
  ctx.stroke();
  ctx.fillStyle = "#1c2434";
  ctx.beginPath(); ctx.arc(0, h * 0.005, h * 0.028, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd98a";
  ctx.font = `700 ${Math.max(12, h * 0.02)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✉", 0, h * 0.006);
  ctx.restore();
}

function gauge(ctx, x, y, r, label, value, unit, needleAngle, accent) {
  ctx.fillStyle = "#0a0f1c";
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,220,160,0.65)";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = -2.25 - Math.PI / 2 + (i / 10) * 4.5 + Math.PI / 2 - 2.25 + 2.25;
    const ang = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    void a;
    ctx.strokeStyle = "rgba(226,238,255,0.75)";
    ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * r * 0.78, y + Math.sin(ang) * r * 0.78);
    ctx.lineTo(x + Math.cos(ang) * r * 0.92, y + Math.sin(ang) * r * 0.92);
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + ((needleAngle + 2.25) / 4.5) * Math.PI * 1.5;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(na) * r * 0.16, y - Math.sin(na) * r * 0.16);
  ctx.lineTo(x + Math.cos(na) * r * 0.74, y + Math.sin(na) * r * 0.74);
  ctx.stroke();
  ctx.fillStyle = "#e8eef7";
  ctx.beginPath(); ctx.arc(x, y, r * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe9bd";
  ctx.font = `700 ${Math.max(12, r * 0.30)}px system-ui, sans-serif`;
  ctx.fillText(value, x, y + r * 0.52);
  ctx.fillStyle = "rgba(220,232,248,0.85)";
  ctx.font = `600 ${Math.max(9, r * 0.19)}px system-ui, sans-serif`;
  ctx.fillText(label, x, y - r * 0.42);
  ctx.fillStyle = "rgba(180,196,220,0.7)";
  ctx.font = `${Math.max(8, r * 0.16)}px system-ui, sans-serif`;
  ctx.fillText(unit, x, y + r * 0.74);
}

function attitudeGauge(ctx, x, y, r, flight) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-flight.roll);
  const pitchPx = flight.pitch * r * 1.5;
  ctx.fillStyle = "#1d4e79";
  ctx.fillRect(-r, -r + pitchPx, r * 2, r);
  ctx.fillStyle = "#5b4632";
  ctx.fillRect(-r, pitchPx, r * 2, r);
  ctx.fillStyle = "#f4f8ff";
  ctx.fillRect(-r, pitchPx - 1.5, r * 2, 3);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,220,160,0.65)";
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#ffd34d";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y); ctx.lineTo(x - r * 0.18, y); ctx.lineTo(x, y + r * 0.14);
  ctx.lineTo(x + r * 0.18, y); ctx.lineTo(x + r * 0.55, y);
  ctx.stroke();
  ctx.fillStyle = "rgba(220,232,248,0.9)";
  ctx.font = `600 ${Math.max(9, r * 0.19)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("ATTITUDE", x, y - r * 0.62);
}

function lamp(ctx, x, y, label, on, colour) {
  ctx.fillStyle = on ? colour : "rgba(90,104,130,0.4)";
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  if (on) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 20);
    glow.addColorStop(0, colour);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "rgba(230,240,252,0.9)";
  ctx.font = "600 11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(label, x + 10, y + 4);
}
