import OBR from "@owlbear-rodeo/sdk";
import { createMover } from "./movement.js";

// Change this to something unique to you (e.g. based on a domain you own)
// before sharing the extension, so your IDs never collide with someone
// else's extension.
const ID = "com.example.wasd-mover";

const TOOL_ID = `${ID}/tool`;
const MODE_ID = `${ID}/move-mode`;
const CONTROLS_POPOVER_ID = `${ID}/controls-popover`;

const SPEED_KEY = `${ID}/speed`;
const CONTROLS_PREF_KEY = `${ID}/showControls`;
const DEFAULT_SPEED = 300; // scene units per second

// Where the on-screen D-pad docks. This is the one spot worth eyeballing
// after your first install - see the README for how to nudge it.
const CONTROLS_ANCHOR = { left: 12, top: 220 };

let speed = DEFAULT_SPEED;
const mover = createMover(() => speed);

const KEY_TO_DIRECTION = {
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};

OBR.onReady(async () => {
  await loadSpeed();
  OBR.room.onMetadataChange(applyRoomMetadata);

  registerTool();

  const player = await OBR.player.getMetadata();
  await syncControlsPopover(Boolean(player[CONTROLS_PREF_KEY]));
  OBR.player.onChange((player) =>
    syncControlsPopover(Boolean(player.metadata[CONTROLS_PREF_KEY])),
  );

  // Safety nets so a held direction never gets "stuck" if focus leaves the
  // page entirely (e.g. alt-tab) while a key is physically held down.
  window.addEventListener("blur", () => mover.stopAll());
});

async function loadSpeed() {
  const metadata = await OBR.room.getMetadata();
  applyRoomMetadata(metadata);
}

function applyRoomMetadata(metadata) {
  const stored = metadata[SPEED_KEY];
  if (typeof stored === "number") {
    speed = stored;
  }
}

function registerTool() {
  OBR.tool.create({
    id: TOOL_ID,
    icons: [
      {
        icon: "/icon.svg",
        label: "WASD Move",
      },
    ],
    defaultMode: MODE_ID,
  });

  OBR.tool.createMode({
    id: MODE_ID,
    icons: [
      {
        icon: "/icon.svg",
        label: "WASD Move",
        filter: {
          activeTools: [TOOL_ID],
        },
      },
    ],
    onKeyDown(context, event) {
      const direction = KEY_TO_DIRECTION[event.code];
      if (direction && !event.repeat) {
        mover.press(direction);
      }
    },
    onKeyUp(context, event) {
      const direction = KEY_TO_DIRECTION[event.code];
      if (direction) {
        mover.release(direction);
      }
    },
    onDeactivate() {
      // Switching tools mid-move should stop movement cleanly, the same
      // way Owlbear cancels an in-progress drag when you switch tools.
      mover.stopAll();
    },
  });
}

let controlsOpen = false;

async function syncControlsPopover(enabled) {
  if (enabled === controlsOpen) return;
  controlsOpen = enabled;

  if (enabled) {
    await OBR.popover.open({
      id: CONTROLS_POPOVER_ID,
      url: "/controls.html",
      width: 152,
      height: 176,
      hidePaper: true,
      disableClickAway: true,
      anchorReference: "POSITION",
      anchorPosition: CONTROLS_ANCHOR,
      anchorOrigin: { horizontal: "LEFT", vertical: "TOP" },
      transformOrigin: { horizontal: "LEFT", vertical: "TOP" },
    });
  } else {
    await OBR.popover.close(CONTROLS_POPOVER_ID);
  }
}
