import OBR from "@owlbear-rodeo/sdk";
import { createMover } from "./movement.js";

const ID = "com.example.wasd-mover";
const SPEED_KEY = `${ID}/speed`;
const DEFAULT_SPEED = 300;

let speed = DEFAULT_SPEED;
const mover = createMover(() => speed);

OBR.onReady(async () => {
  const metadata = await OBR.room.getMetadata();
  if (typeof metadata[SPEED_KEY] === "number") {
    speed = metadata[SPEED_KEY];
  }
  OBR.room.onMetadataChange((metadata) => {
    if (typeof metadata[SPEED_KEY] === "number") {
      speed = metadata[SPEED_KEY];
    }
  });
});

function wireButton(buttonId, direction) {
  const button = document.getElementById(buttonId);

  const start = (event) => {
    event.preventDefault();
    button.classList.add("is-active");
    mover.press(direction);
  };
  const end = (event) => {
    event.preventDefault();
    button.classList.remove("is-active");
    mover.release(direction);
  };

  // pointer events cover both touch and mouse; pointercancel/leave are
  // included so a finger sliding off the button doesn't leave it "stuck".
  button.addEventListener("pointerdown", start);
  button.addEventListener("pointerup", end);
  button.addEventListener("pointercancel", end);
  button.addEventListener("pointerleave", end);
}

wireButton("btn-up", "up");
wireButton("btn-down", "down");
wireButton("btn-left", "left");
wireButton("btn-right", "right");

window.addEventListener("blur", () => mover.stopAll());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) mover.stopAll();
});
