import { useAdventure } from "../../lib/stores/useAdventure";

/** Keyboard pause is independent of the canvas, including while it is suspended. */
export function bindAdventurePauseKeyboard(target: Window): () => void {
  const onKeyDown = (event: KeyboardEvent) => {
    const state = useAdventure.getState();
    const isPause = event.code === "Escape" ||
      (event.code === "KeyP" && (state.isPaused || !state.nearbyPizzaId));
    if (!isPause) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) state.togglePause();
  };
  target.addEventListener("keydown", onKeyDown, true);
  return () => target.removeEventListener("keydown", onKeyDown, true);
}
