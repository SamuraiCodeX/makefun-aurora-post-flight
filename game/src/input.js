// Keyboard and mouse steering. Held keys are tracked in a set; one-shot
// actions (drop, camera, pause...) are reported through a callback queue.

export function createInput(canvas, onAction) {
  const keys = new Set();
  const mouse = { down: false, x: 0, y: 0, roll: 0, pitch: 0, active: false };

  const actionKeys = {
    Space: "drop",
    KeyC: "camera",
    KeyR: "reset",
    KeyP: "pause",
    KeyM: "mute",
    Enter: "confirm",
  };

  window.addEventListener("keydown", (e) => {
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat && actionKeys[e.code]) onAction(actionKeys[e.code]);
    keys.add(e.code);
    onAction("interact");
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => keys.clear());

  canvas.addEventListener("pointerdown", (e) => {
    mouse.down = true;
    mouse.active = true;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    onAction("interact");
  });
  window.addEventListener("pointermove", (e) => {
    if (!mouse.down) return;
    // Dragging away from the grab point banks and pitches the plane.
    mouse.roll = Math.max(-1, Math.min(1, (e.clientX - mouse.x) / 190));
    mouse.pitch = Math.max(-1, Math.min(1, (mouse.y - e.clientY) / 170));
  });
  window.addEventListener("pointerup", () => {
    mouse.down = false;
    mouse.roll = 0;
    mouse.pitch = 0;
  });

  return {
    read() {
      let roll = 0;
      let pitch = 0;
      let throttle = 0;
      if (keys.has("ArrowLeft") || keys.has("KeyA")) roll -= 1;
      if (keys.has("ArrowRight") || keys.has("KeyD")) roll += 1;
      if (keys.has("ArrowUp")) pitch += 1;
      if (keys.has("ArrowDown")) pitch -= 1;
      if (keys.has("KeyW") || keys.has("ShiftLeft") || keys.has("ShiftRight")) throttle += 1;
      if (keys.has("KeyS") || keys.has("ControlLeft") || keys.has("ControlRight")) throttle -= 1;
      if (mouse.down) {
        roll = mouse.roll;
        pitch = mouse.pitch;
      }
      return { rollInput: roll, pitchInput: pitch, throttleDelta: throttle };
    },
  };
}
