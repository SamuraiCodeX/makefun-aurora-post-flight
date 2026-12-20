// Flight model: thrust, quadratic drag, gravity along the flight path,
// banked turns, stall behaviour, crosswind, fuel burn and ground contact.

import { PLANE, RUNWAY, WIND } from "./config.js";
import { clamp, wrapAngle } from "./rng.js";
import { isWater, onRunway, terrainHeight } from "./terrain.js";

export function newFlightState() {
  return {
    pos: { ...PLANE.start },
    heading: PLANE.startHeading,
    pitch: 0.02,
    roll: 0,
    speed: PLANE.startSpeed,
    throttle: PLANE.startThrottle,
    vspeed: 0,
    fuel: PLANE.fuelCapacity,
    hull: 100,
    stalled: false,
    engineOn: true,
    landed: false,
    crashed: false,
    crashReason: "",
    landingGrade: "",
    windX: 0,
  };
}

// controls: { rollInput, pitchInput, throttleDelta } each roughly -1..1.
export function stepFlight(s, controls, dt, time) {
  if (s.landed || s.crashed) return;
  s.throttle = clamp(s.throttle + controls.throttleDelta * dt * 0.55, 0, 1);
  if (s.fuel <= 0) { s.fuel = 0; s.engineOn = false; }
  if (s.engineOn) s.fuel = Math.max(0, s.fuel - PLANE.fuelBurn * s.throttle * dt);

  // Attitude chases the pilot's input; the airframe answers a little slowly.
  const targetRoll = controls.rollInput * PLANE.maxRoll;
  const targetPitch = controls.pitchInput * PLANE.maxPitch;
  s.roll += (targetRoll - s.roll) * Math.min(1, dt * 3.4);
  s.pitch += (targetPitch - s.pitch) * Math.min(1, dt * 2.6);

  s.stalled = s.speed < PLANE.stallSpeed;
  if (s.stalled) {
    // Nose drops, wing buffets, altitude bleeds away until speed returns.
    s.pitch -= dt * 0.55;
    s.roll += Math.sin(time * 13) * dt * 0.35;
  }

  // Energy: engine thrust minus drag minus gravity pulling along the slope.
  const thrust = s.engineOn ? s.throttle * PLANE.maxThrust : 0;
  const drag = PLANE.dragK * s.speed * s.speed * (1 + Math.abs(s.roll) * 0.35);
  const gravityAlongPath = 9.81 * Math.sin(s.pitch);
  s.speed = clamp(s.speed + (thrust - drag - gravityAlongPath) * dt, 8, 118);

  // Banked turn: heading rate grows with bank, eases with speed.
  const turnRate = (9.81 * Math.tan(clamp(s.roll, -1.2, 1.2))) / Math.max(28, s.speed);
  s.heading = wrapAngle(s.heading + turnRate * dt);

  // Crosswind off the fjord, gusting slowly.
  s.windX = WIND.base + Math.sin(time * 0.23) * WIND.gust;

  const liftFactor = s.stalled ? 0.35 : 1;
  s.vspeed = Math.sin(s.pitch) * s.speed * liftFactor - (s.stalled ? 7.5 : 0.6);
  s.pos.x += (Math.sin(s.heading) * Math.cos(s.pitch) * s.speed + s.windX) * dt;
  s.pos.z += Math.cos(s.heading) * Math.cos(s.pitch) * s.speed * dt;
  s.pos.y += s.vspeed * dt;
  s.pos.y = Math.min(s.pos.y, 900);

  groundContact(s);
}

function groundContact(s) {
  const ground = terrainHeight(s.pos.x, s.pos.z);
  const clearance = 2.2; // skis below the fuselage centreline
  if (s.pos.y > ground + clearance) return;

  const aligned = Math.abs(wrapAngle(s.heading - RUNWAY.heading)) < 0.32 ||
    Math.abs(wrapAngle(s.heading - RUNWAY.heading - Math.PI)) < 0.32;
  const gentle = s.vspeed > -6.5 && Math.abs(s.roll) < 0.38;

  if (onRunway(s.pos.x, s.pos.z) && aligned && gentle && s.speed < 78) {
    s.pos.y = RUNWAY.y + clearance;
    s.landed = true;
    const sink = Math.abs(s.vspeed);
    const centreOff = Math.abs(s.pos.x - RUNWAY.x);
    s.landingGrade =
      sink < 2.2 && centreOff < 9 ? "Silk-smooth on the ice" :
      sink < 4.2 && centreOff < 18 ? "Firm but tidy" : "A thump, but she holds";
    if (sink > 4.2) s.hull = Math.max(5, s.hull - 18);
    return;
  }

  if (isWater(ground)) {
    s.crashed = true;
    s.crashReason = "Ditched in the black fjord water.";
    s.hull = 0;
    return;
  }
  // Terrain strike: survivable only as a slow, flat belly flop on snow.
  const impact = Math.abs(s.vspeed) + s.speed * 0.22 + Math.abs(s.roll) * 22;
  s.hull -= impact * 2.4;
  if (s.hull <= 0 || impact > 30) {
    s.hull = Math.max(0, s.hull);
    s.crashed = true;
    s.crashReason = "Struck the snowy mountainside.";
  } else {
    s.pos.y = ground + clearance + 6;
    s.pitch = Math.abs(s.pitch) * 0.4;
    s.speed = Math.max(38, s.speed * 0.72);
  }
}

export function headingDegrees(s) {
  const deg = Math.round(((s.heading * 180) / Math.PI) % 360);
  return (deg + 360) % 360;
}
