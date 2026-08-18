import OBR from "@owlbear-rodeo/sdk";

const DIRECTIONS = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

// Owlbear expires an interaction's network updates after 30s of it being
// open (see the Interaction API docs) so if a direction is held longer than
// this we quietly restart the interaction to keep it syncing to other
// players.
const INTERACTION_REFRESH_MS = 20000;

/**
 * Creates an independent "mover" - something that can be told a direction
 * is held or released, and drives a requestAnimationFrame loop that nudges
 * the current selection while any direction is active.
 *
 * getSpeed: () => number - called every frame, so live speed changes (from
 * room metadata) apply immediately without needing to restart movement.
 */
export function createMover(getSpeed) {
  const held = new Set();
  let interactionHandle = null; // [update, stop] from OBR.interaction
  let rafId = null;
  let lastTime = 0;
  let refreshTimer = null;

  function anyHeld() {
    return held.size > 0;
  }

  async function beginInteraction() {
    const selection = await OBR.player.getSelection();
    if (!selection || selection.length === 0) {
      return false;
    }
    const items = await OBR.scene.items.getItems(selection);
    const movable = items.filter((item) => !item.locked);
    if (movable.length === 0) {
      return false;
    }
    interactionHandle = await OBR.interaction.startItemInteraction(movable);
    scheduleRefresh();
    return true;
  }

  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(async () => {
      if (!interactionHandle || !anyHeld()) return;
      const [, stop] = interactionHandle;
      stop();
      interactionHandle = null;
      const restarted = await beginInteraction();
      if (!restarted) stopAll();
    }, INTERACTION_REFRESH_MS);
  }

  function tick(now) {
    if (!interactionHandle) return;

    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    let dx = 0;
    let dy = 0;
    for (const dir of held) {
      const [x, y] = DIRECTIONS[dir];
      dx += x;
      dy += y;
    }

    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy) || 1;
      const distance = getSpeed() * dt;
      const moveX = (dx / length) * distance;
      const moveY = (dy / length) * distance;
      const [update] = interactionHandle;
      update((items) => {
        for (const item of items) {
          item.position.x += moveX;
          item.position.y += moveY;
        }
      });
    }

    if (anyHeld()) {
      rafId = requestAnimationFrame(tick);
    } else {
      stopAll();
    }
  }

  async function press(direction) {
    if (!DIRECTIONS[direction] || held.has(direction)) return;
    const wasEmpty = !anyHeld();
    held.add(direction);
    if (wasEmpty) {
      const started = await beginInteraction();
      if (!started) {
        held.delete(direction);
        return;
      }
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function release(direction) {
    held.delete(direction);
    // tick() notices `held` is empty on its next frame and calls stopAll(),
    // but if nothing is currently animating (e.g. the very first press
    // failed) there's nothing left to clean up.
  }

  function stopAll() {
    held.clear();
    clearTimeout(refreshTimer);
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (interactionHandle) {
      const [, stop] = interactionHandle;
      stop();
      interactionHandle = null;
    }
  }

  return { press, release, stopAll };
}
