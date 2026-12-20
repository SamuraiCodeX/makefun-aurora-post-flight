// The mail plane seen from the chase camera: a cream-and-red high-wing
// bush plane on skis, big in frame, banking with the pilot's roll, with
// blinking nav lights, a blurred propeller and exhaust puffs.

export function drawChasePlane(ctx, w, h, flight, time, lagX, lagY) {
  const cx = w / 2 + lagX;
  const cy = h * 0.63 + lagY;
  const scale = Math.min(w, h) / 720; // designed around a 720p frame
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(flight.roll * 0.88);
  ctx.scale(scale, scale * 0.88);

  const cream = "#f2e7cf";
  const creamShade = "#d9c8a4";
  const red = "#c0392f";
  const redDark = "#93302a";
  const outline = "rgba(24,20,28,0.55)";

  // Soft shadow-glow under the airframe to lift it from the terrain.
  ctx.fillStyle = "rgba(4,8,20,0.30)";
  ctx.beginPath();
  ctx.ellipse(0, 118, 250, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main wing: long tapered span across the upper fuselage.
  const wing = (side) => {
    ctx.beginPath();
    ctx.moveTo(side * 26, -64);
    ctx.lineTo(side * 238, -40);
    ctx.quadraticCurveTo(side * 252, -34, side * 246, -22);
    ctx.lineTo(side * 30, -30);
    ctx.closePath();
    ctx.fillStyle = cream;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Red tip band and aileron hinge line.
    ctx.beginPath();
    ctx.moveTo(side * 196, -45);
    ctx.lineTo(side * 238, -40);
    ctx.quadraticCurveTo(side * 252, -34, side * 246, -22);
    ctx.lineTo(side * 198, -27);
    ctx.closePath();
    ctx.fillStyle = red;
    ctx.fill();
    ctx.strokeStyle = "rgba(120,100,70,0.6)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(side * 60, -38);
    ctx.lineTo(side * 210, -26);
    ctx.stroke();
    // Wing strut down to the fuselage.
    ctx.strokeStyle = "#6b5a44";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side * 118, -34);
    ctx.lineTo(side * 26, 34);
    ctx.stroke();
  };
  wing(-1);
  wing(1);

  // Tailplane near the camera, wider than the fuselage, red-tipped.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 12, 96);
    ctx.lineTo(side * 118, 112);
    ctx.quadraticCurveTo(side * 128, 116, side * 120, 126);
    ctx.lineTo(side * 14, 122);
    ctx.closePath();
    ctx.fillStyle = creamShade;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = red;
    ctx.beginPath();
    ctx.moveTo(side * 92, 108);
    ctx.lineTo(side * 118, 112);
    ctx.quadraticCurveTo(side * 128, 116, side * 120, 126);
    ctx.lineTo(side * 94, 123);
    ctx.closePath();
    ctx.fill();
  }

  // Fuselage: a tapering body from the tail (near) to the engine (far).
  const bodyGrad = ctx.createLinearGradient(-46, 0, 46, 0);
  bodyGrad.addColorStop(0, creamShade);
  bodyGrad.addColorStop(0.5, cream);
  bodyGrad.addColorStop(1, creamShade);
  ctx.beginPath();
  ctx.moveTo(-17, 118);
  ctx.quadraticCurveTo(-46, 40, -42, -28);
  ctx.quadraticCurveTo(-38, -78, -20, -104);
  ctx.lineTo(20, -104);
  ctx.quadraticCurveTo(38, -78, 42, -28);
  ctx.quadraticCurveTo(46, 40, 17, 118);
  ctx.quadraticCurveTo(0, 128, -17, 118);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Red cheatline running the length of the body.
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.moveTo(-40, -6);
  ctx.quadraticCurveTo(0, 6, 40, -6);
  ctx.lineTo(38, 12);
  ctx.quadraticCurveTo(0, 24, -38, 12);
  ctx.closePath();
  ctx.fill();

  // Cabin windows glowing warm from the instrument panel.
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath();
    ctx.moveTo(side * 14, -88);
    ctx.lineTo(side * 36, -80);
    ctx.lineTo(side * 38, -52);
    ctx.lineTo(side * 15, -56);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Mail roundel on the rear fuselage.
  ctx.fillStyle = "#fdf6e0";
  ctx.beginPath();
  ctx.arc(0, 62, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = redDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = red;
  ctx.font = "700 17px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✉", 0, 63);

  // Vertical fin rising toward the camera, with a red flash.
  ctx.beginPath();
  ctx.moveTo(-4, 122);
  ctx.quadraticCurveTo(-6, 58, -2, 26);
  ctx.quadraticCurveTo(16, 30, 20, 66);
  ctx.quadraticCurveTo(20, 104, 12, 124);
  ctx.closePath();
  ctx.fillStyle = red;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#fdf6e0";
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.fillText("AP", 7, 78);

  // Engine cowling and blurred propeller disc ahead of the wing.
  ctx.fillStyle = redDark;
  ctx.beginPath();
  ctx.ellipse(0, -108, 24, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.30;
  ctx.fillStyle = "#cfd9e8";
  ctx.beginPath();
  ctx.ellipse(0, -116, 86, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(230,238,250,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -116, 86, 17, 0, 0, Math.PI * 2);
  ctx.stroke();
  const bladeAngle = time * 38;
  ctx.strokeStyle = "rgba(40,34,40,0.75)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(Math.cos(bladeAngle) * -80, -116 + Math.sin(bladeAngle) * -14);
  ctx.lineTo(Math.cos(bladeAngle) * 80, -116 + Math.sin(bladeAngle) * 14);
  ctx.stroke();
  ctx.fillStyle = "#e8c85a";
  ctx.beginPath();
  ctx.arc(0, -116, 7, 0, Math.PI * 2);
  ctx.fill();

  // Skis under the fuselage for the ice strip.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = "#54463a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side * 24, 30);
    ctx.lineTo(side * 44, 86);
    ctx.stroke();
    ctx.fillStyle = "#3c4656";
    ctx.beginPath();
    ctx.moveTo(side * 30, 92);
    ctx.lineTo(side * 62, 86);
    ctx.quadraticCurveTo(side * 70, 84, side * 68, 92);
    ctx.lineTo(side * 34, 100);
    ctx.closePath();
    ctx.fill();
  }

  // Navigation lights: red port, green starboard, white strobe on the tail.
  const blink = (Math.sin(time * 4.4) > 0.55) ? 1 : 0.25;
  const navLight = (x, y, colour, alpha) => {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 26);
    glow.addColorStop(0, colour.replace("A", String(alpha)));
    glow.addColorStop(1, colour.replace("A", "0"));
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = colour.replace("A", "1");
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
  };
  navLight(-246, -28, "rgba(255,70,60,A)", 0.8);
  navLight(246, -28, "rgba(70,255,140,A)", 0.8);
  navLight(0, 126, "rgba(255,255,255,A)", blink);

  // Landing light beam spilling ahead-down from the wing root.
  const beam = ctx.createLinearGradient(0, -60, 0, -260);
  beam.addColorStop(0, "rgba(255,240,190,0.20)");
  beam.addColorStop(1, "rgba(255,240,190,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(-16, -58);
  ctx.lineTo(16, -58);
  ctx.lineTo(120, -268);
  ctx.lineTo(-120, -268);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Exhaust puffs trailing behind, drawn unrotated in screen space.
  for (let i = 0; i < 7; i++) {
    const t = (time * 1.7 + i / 7) % 1;
    const px = cx + Math.sin(flight.roll) * 30 + t * 46 * Math.sign(flight.roll || 1);
    const py = cy + 92 * scale + t * 66;
    ctx.fillStyle = `rgba(200,214,232,${0.20 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(px, py, (7 + t * 20) * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}
