// Aurora Post — Fjord Mail Run: world layout and tuning constants.
// Coordinates are metres: x east, y up, z north. Heading 0 faces north (+z).

export const TITLE = "Aurora Post — Fjord Mail Run";

export const PLANE = {
  start: { x: -191, y: 218, z: -760 },
  startHeading: 0,
  startSpeed: 64,          // m/s, about 230 km/h on the HUD
  startThrottle: 0.68,
  maxThrust: 15.5,         // m/s^2 at full throttle before drag
  dragK: 0.00245,          // quadratic drag coefficient
  stallSpeed: 33,          // m/s; below this the wing stops holding her up
  maxRoll: 1.05,           // radians of bank
  maxPitch: 0.42,          // radians nose up/down
  fuelCapacity: 100,
  fuelBurn: 0.42,          // percent per second at full throttle
};

export const WIND = { base: 3.2, gust: 2.1 }; // m/s of sideways arctic air

// The three aurora rings threaded along the fjord, south to north.
export const RINGS = [
  { x: 43, y: 178, z: 170, radius: 46 },
  { x: 164, y: 238, z: 640, radius: 46 },
  { x: 248, y: 196, z: 1160, radius: 46 },
];

// Fishing villages waiting for their mail, one on each shore.
export const VILLAGES = [
  { name: "Skardvik", x: -238, y: 12, z: 330, dropRadius: 150 },
  { name: "Nordhavn", x: 548, y: 12, z: 1030, dropRadius: 150 },
];

export const LIGHTHOUSE = { x: 448, y: 14, z: 705, height: 54 };

// Frozen-lake ice strip north-east of Nordhavn, aligned north (heading 000).
export const RUNWAY = {
  x: 620, y: 6, z: 1860, length: 580, width: 50, heading: 0,
};

export const SCORING = {
  ring: 300,
  delivery: 450,
  nearMissDelivery: 120,
  landingBase: 800,
  fuelBonusPerPercent: 6,
  hullBonusPerPercent: 4,
};

export const PACKAGES_CARRIED = 5;
