// The night's work, in order: thread the aurora rings, drop mail parcels
// over both villages, then bring her home onto the frozen lake.

import { PACKAGES_CARRIED, RINGS, RUNWAY, SCORING, VILLAGES } from "./config.js";

export function newMission() {
  return {
    stage: 0, // 0 rings, 1 deliveries, 2 landing, 3 done
    ringIndex: 0,
    delivered: VILLAGES.map(() => false),
    packagesLeft: PACKAGES_CARRIED,
    falling: [], // { x, y, z, vy, vx, vz, sway }
    score: 0,
    message: "",
    messageUntil: 0,
    finished: false,
    won: false,
  };
}

export function objective(m) {
  if (m.stage === 0) {
    const r = RINGS[m.ringIndex];
    return { label: `Aurora ring ${m.ringIndex + 1} of ${RINGS.length}`, x: r.x, y: r.y, z: r.z };
  }
  if (m.stage === 1) {
    const i = m.delivered.findIndex((d) => !d);
    const v = VILLAGES[i];
    return { label: `Mail drop: ${v.name} (SPACE)`, x: v.x, y: v.y + 30, z: v.z };
  }
  if (m.stage === 2) {
    return { label: "Land on the ice strip · 000", x: RUNWAY.x, y: RUNWAY.y + 20, z: RUNWAY.z - RUNWAY.length / 2 };
  }
  return { label: "Mail run complete", x: RUNWAY.x, y: RUNWAY.y, z: RUNWAY.z };
}

function say(m, text, time) {
  m.message = text;
  m.messageUntil = time + 3.4;
}

// Returns event names ("ring", "delivery", "miss", "stage") for sound cues.
export function stepMission(m, flight, dt, time) {
  const events = [];
  if (m.stage === 0) {
    const r = RINGS[m.ringIndex];
    const d = Math.hypot(flight.pos.x - r.x, flight.pos.y - r.y, flight.pos.z - r.z);
    if (d < r.radius) {
      m.score += SCORING.ring;
      m.ringIndex += 1;
      events.push("ring");
      if (m.ringIndex >= RINGS.length) {
        m.stage = 1;
        say(m, "All rings threaded. The villages are waiting for their mail.", time);
        events.push("stage");
      } else {
        say(m, `Ring ${m.ringIndex} threaded. +${SCORING.ring}`, time);
      }
    }
  }

  // Parcels drift down under little parachutes, pushed by the same wind.
  for (const p of m.falling) {
    p.vy = Math.max(p.vy - dt * 14, -9);
    p.sway += dt * 2.2;
    p.x += (p.vx + flight.windX * 0.7 + Math.sin(p.sway) * 2.4) * dt;
    p.z += p.vz * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - dt * 0.55;
    p.vz *= 1 - dt * 0.55;
  }
  const landed = m.falling.filter((p) => p.y <= 14);
  m.falling = m.falling.filter((p) => p.y > 14);
  for (const p of landed) {
    let best = -1;
    let bestDist = Infinity;
    VILLAGES.forEach((v, i) => {
      const d = Math.hypot(p.x - v.x, p.z - v.z);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    const village = VILLAGES[best];
    if (m.stage === 1 && !m.delivered[best] && bestDist <= village.dropRadius) {
      m.delivered[best] = true;
      m.score += SCORING.delivery;
      events.push("delivery");
      say(m, `Mail delivered to ${village.name}. +${SCORING.delivery}`, time);
      if (m.delivered.every(Boolean)) {
        m.stage = 2;
        say(m, "Both villages served. Bring her home to the ice strip.", time);
        events.push("stage");
      }
    } else if (bestDist <= village.dropRadius * 1.9) {
      m.score += SCORING.nearMissDelivery;
      events.push("miss");
      say(m, `Parcel landed near ${village.name}. The dogsled will fetch it.`, time);
    } else {
      events.push("miss");
      say(m, "That parcel vanished into the snow.", time);
    }
  }
  return events;
}

export function dropPackage(m, flight, time) {
  if (m.packagesLeft <= 0) {
    say(m, "Mail sacks are empty.", time);
    return false;
  }
  m.packagesLeft -= 1;
  m.falling.push({
    x: flight.pos.x, y: flight.pos.y - 3, z: flight.pos.z,
    vx: Math.sin(flight.heading) * flight.speed * 0.82,
    vz: Math.cos(flight.heading) * flight.speed * 0.82,
    vy: flight.vspeed - 2,
    sway: 0,
  });
  return true;
}

export function finishRun(m, flight) {
  m.finished = true;
  m.won = flight.landed && m.stage >= 2;
  if (flight.landed) {
    m.score += SCORING.landingBase;
    m.score += Math.round(flight.fuel) * SCORING.fuelBonusPerPercent;
    m.score += Math.round(flight.hull) * SCORING.hullBonusPerPercent;
    if (m.stage < 2) m.stage = 3;
  }
}
