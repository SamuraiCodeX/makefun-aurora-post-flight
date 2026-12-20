// Deterministic screenshot poses (?shot=chase|cockpit|bank|landing).
// Each pose freezes a composed moment of the real game — same renderer,
// same HUD — so the store screenshots are honest frames of play.

export function shotFromUrl() {
  const name = new URLSearchParams(window.location.search).get("shot");
  return ["chase", "cockpit", "bank", "landing"].includes(name) ? name : null;
}

export function applyShot(state, shot) {
  const { flight, mission } = state;
  state.shot = shot;
  state.mode = "flying";
  state.time = 14.25; // fixed aurora phase, lighthouse beam and blink cycle

  if (shot === "chase") {
    // Cover: climbing the fjord toward the first golden ring.
    Object.assign(flight.pos, { x: 4, y: 192, z: -88 });
    flight.heading = 0.07;
    flight.pitch = 0.045;
    flight.roll = -0.10;
    flight.speed = 63;
    flight.throttle = 0.74;
    flight.fuel = 88;
    flight.hull = 100;
    mission.stage = 0;
    mission.ringIndex = 0;
    mission.score = 0;
    state.view = "chase";
  } else if (shot === "cockpit") {
    // On final for the ice strip, instruments lit, runway dead ahead.
    Object.assign(flight.pos, { x: 618, y: 88, z: 1322 });
    flight.heading = 0.005;
    flight.pitch = -0.075;
    flight.roll = 0.02;
    flight.speed = 47;
    flight.throttle = 0.38;
    flight.fuel = 41;
    flight.hull = 92;
    mission.stage = 2;
    mission.ringIndex = 3;
    mission.delivered = [true, true];
    mission.packagesLeft = 3;
    mission.score = 1800;
    state.view = "cockpit";
  } else if (shot === "bank") {
    // Banking over Nordhavn, mail sack ready, village lamps below.
    Object.assign(flight.pos, { x: 398, y: 208, z: 758 });
    flight.heading = 0.46;
    flight.pitch = 0.02;
    flight.roll = 0.66;
    flight.speed = 58;
    flight.throttle = 0.62;
    flight.fuel = 63;
    flight.hull = 100;
    mission.stage = 1;
    mission.ringIndex = 3;
    mission.delivered = [true, false];
    mission.packagesLeft = 4;
    mission.score = 1350;
    mission.falling = [{
      x: 472, y: 142, z: 902, vx: 18, vz: 26, vy: -8, sway: 1.2,
    }];
    state.view = "chase";
  } else if (shot === "landing") {
    // Short final over the threshold lights of the frozen lake.
    Object.assign(flight.pos, { x: 548, y: 78, z: 1306 });
    flight.heading = 0.075;
    flight.pitch = -0.02;
    flight.roll = -0.04;
    flight.speed = 44;
    flight.throttle = 0.30;
    flight.fuel = 36;
    flight.hull = 92;
    mission.stage = 2;
    mission.ringIndex = 3;
    mission.delivered = [true, true];
    mission.packagesLeft = 3;
    mission.score = 1800;
    state.view = "chase";
  }
  flight.vspeed = Math.sin(flight.pitch) * flight.speed;
  flight.stalled = false;
  flight.engineOn = true;
}
