import OBR from "@owlbear-rodeo/sdk";

const ID = "com.example.wasd-mover";
const SPEED_KEY = `${ID}/speed`;
const CONTROLS_PREF_KEY = `${ID}/showControls`;
const DEFAULT_SPEED = 300;

const speedRow = document.getElementById("speed-row");
const speedInput = document.getElementById("speed-input");
const speedValue = document.getElementById("speed-value");
const speedReadonly = document.getElementById("speed-readonly");
const controlsCheckbox = document.getElementById("controls-checkbox");

let speedWriteTimer = null;

OBR.onReady(async () => {
  const role = await OBR.player.getRole();
  const isGM = role === "GM";
  speedRow.hidden = !isGM;
  speedReadonly.hidden = isGM;

  const roomMetadata = await OBR.room.getMetadata();
  applySpeed(
    typeof roomMetadata[SPEED_KEY] === "number"
      ? roomMetadata[SPEED_KEY]
      : DEFAULT_SPEED,
  );

  const playerMetadata = await OBR.player.getMetadata();
  controlsCheckbox.checked = Boolean(playerMetadata[CONTROLS_PREF_KEY]);

  OBR.room.onMetadataChange((metadata) => {
    if (typeof metadata[SPEED_KEY] !== "number") return;
    // Don't fight the GM's own slider while they're actively dragging it.
    if (document.activeElement === speedInput) return;
    applySpeed(metadata[SPEED_KEY]);
  });
});

function applySpeed(value) {
  speedInput.value = String(value);
  speedValue.textContent = `${value}`;
  speedReadonly.textContent = `Movement speed: ${value} (set by the GM)`;
}

speedInput.addEventListener("input", () => {
  const value = Number(speedInput.value);
  speedValue.textContent = `${value}`;
  clearTimeout(speedWriteTimer);
  speedWriteTimer = setTimeout(() => {
    OBR.room.setMetadata({ [SPEED_KEY]: value });
  }, 120);
});

controlsCheckbox.addEventListener("change", () => {
  OBR.player.setMetadata({ [CONTROLS_PREF_KEY]: controlsCheckbox.checked });
});
