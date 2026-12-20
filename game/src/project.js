// Pseudo-3D camera: builds an orthonormal basis from heading/pitch/roll and
// projects world points (metres) onto the 2D canvas. Returns null behind us.

export function makeCamera(pos, heading, pitch, roll, width, height) {
  const cp = Math.cos(pitch);
  const fwd = [Math.sin(heading) * cp, Math.sin(pitch), Math.cos(heading) * cp];
  const right0 = [Math.cos(heading), 0, -Math.sin(heading)];
  const up0 = [
    fwd[1] * right0[2] - fwd[2] * right0[1],
    fwd[2] * right0[0] - fwd[0] * right0[2],
    fwd[0] * right0[1] - fwd[1] * right0[0],
  ];
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const right = right0.map((v, i) => v * cr - up0[i] * sr);
  const up = up0.map((v, i) => v * cr + right0[i] * sr);
  const focal = height * 1.02;
  return {
    pos, heading, pitch, roll, width, height, focal, fwd, right, up,
    project(x, y, z) {
      const dx = x - pos.x;
      const dy = y - pos.y;
      const dz = z - pos.z;
      const cz = dx * fwd[0] + dy * fwd[1] + dz * fwd[2];
      if (cz < 4) return null;
      const cx = dx * right[0] + dy * right[1] + dz * right[2];
      const cy = dx * up[0] + dy * up[1] + dz * up[2];
      const s = focal / cz;
      return { x: width / 2 + cx * s, y: height / 2 - cy * s, z: cz, s };
    },
  };
}

export function poly(ctx, points, fill, stroke) {
  if (points.some((p) => !p)) return false;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  return true;
}
