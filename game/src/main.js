// Aurora Post — Fjord Mail Run: game loop wiring together flight physics,
// missions, input, procedural audio and the layered canvas renderer.

import { createAudio } from "./audio.js";
import { drawCockpit } from "./render-cockpit.js";
import { drawHud, drawOverlay } from "./hud.js";
import { createInput } from "./input.js";
import { dropPackage, finishRun, newMission, stepMission } from "./missions.js";
import { newFlightState, stepFlight } from "./physics.js";
import { makeCamera } from "./project.js";
import { drawChasePlane } from "./render-plane.js";
import { drawSnow, drawSky, makeSnow } from "./render-sky.js";
import { drawWorld } from "./render-terrain.js";
import { applyShot, shotFromUrl } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const audio = createAudio();
const snow = makeSnow();

const state = {
  mode: "title", // title | flying | paused | ended
  view: "chase",
  shot: null,
  time: 0,
  flight: newFlightState(),
  mission: newMission(),
  lagX: 0,
  lagY: 0,
  stallBeepAt: 0,
};

function reset() {
  state.flight = newFlightState();
  state.mission = newMission();
  state.view = "chase";
  state.mode = "flying";
}

const input = createInput(canvas, (action) => {
  if (state.shot) return;
  if (action === "interact") audio.start();
  if (action === "confirm") {
    if (state.mode === "title" || state.mode === "ended") reset();
  } else if (action === "reset") {
    reset();
  } else if (action === "pause") {
    if (state.mode === "flying") state.mode = "paused";
    else if (state.mode === "paused") state.mode = "flying";
  } else if (action === "camera") {
    state.view = state.view === "chase" ? "cockpit" : "chase";
  } else if (action === "mute") {
    audio.toggleMute();
  } else if (action === "drop") {
    if (state.mode === "flying" && dropPackage(state.mission, state.flight, state.time)) {
      audio.drop();
    }
  }
});

const shot = shotFromUrl();
if (shot) applyShot(state, shot);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener("resize", resize);
resize();

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const w = canvas.width;
  const h = canvas.height;
  const { flight, mission } = state;

  if (!state.shot) {
    state.time += dt;
    if (state.mode === "flying") {
      stepFlight(flight, input.read(), dt, state.time);
      const events = stepMission(mission, flight, dt, state.time);
      for (const e of events) {
        if (e === "ring" || e === "stage") audio.chime();
        else if (e === "delivery") audio.delivery();
        else if (e === "miss") audio.thud();
      }
      if (flight.stalled && state.time > state.stallBeepAt) {
        audio.stall();
        state.stallBeepAt = state.time + 0.9;
      }
      if ((flight.landed || flight.crashed) && !mission.finished) {
        finishRun(mission, flight);
        state.mode = "ended";
        if (flight.crashed) audio.thud();
        else audio.delivery();
      }
    } else if (state.mode === "title") {
      // Gentle autopilot drift behind the title card.
      flight.heading = Math.sin(state.time * 0.08) * 0.12;
      flight.roll = Math.sin(state.time * 0.08 + 0.6) * 0.14;
    }
    audio.update(flight.throttle, flight.speed, flight.engineOn && state.mode === "flying");
  }

  // Camera: chase sits behind/above the plane; cockpit sits at the pilot.
  let camPos;
  let camPitch;
  let camRoll;
  if (state.view === "cockpit") {
    camPos = {
      x: flight.pos.x + Math.sin(flight.heading) * 3,
      y: flight.pos.y + 1.6,
      z: flight.pos.z + Math.cos(flight.heading) * 3,
    };
    camPitch = flight.pitch;
    camRoll = flight.roll;
  } else {
    const back = 34;
    camPos = {
      x: flight.pos.x - Math.sin(flight.heading) * back,
      y: flight.pos.y + 10.5,
      z: flight.pos.z - Math.cos(flight.heading) * back,
    };
    camPitch = flight.pitch * 0.55 - 0.045;
    camRoll = flight.roll * 0.55;
  }
  const cam = makeCamera(camPos, flight.heading, camPitch, camRoll, w, h);

  drawSky(ctx, w, h, flight.heading, camPitch, camRoll, state.time);
  drawWorld(ctx, cam, state);
  if (state.view === "cockpit") {
    drawCockpit(ctx, w, h, flight, state.time);
  } else {
    // The plane lags a touch against the camera when banking/climbing.
    const targetLagX = -flight.roll * w * 0.045;
    const targetLagY = flight.pitch * h * 0.10;
    state.lagX += (targetLagX - state.lagX) * Math.min(1, dt * 4 + (state.shot ? 1 : 0));
    state.lagY += (targetLagY - state.lagY) * Math.min(1, dt * 4 + (state.shot ? 1 : 0));
    drawChasePlane(ctx, w, h, flight, state.time, state.lagX, state.lagY);
  }
  drawSnow(ctx, w, h, snow, state.shot ? 0 : dt, state.time, flight.speed / 70);
  drawHud(ctx, w, h, state);
  if (state.mode !== "flying") drawOverlay(ctx, w, h, state);
}
requestAnimationFrame(frame);
