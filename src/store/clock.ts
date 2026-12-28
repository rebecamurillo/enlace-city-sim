import { useStore } from "./store";

export function startClock(): () => void {
  let frameId: number | null = null;
  let last: number | null = null;

  function requestFrame() {
    if (frameId !== null) return;
    frameId = globalThis.requestAnimationFrame(onFrame);
  }

  function onFrame(ts: number) {
    frameId = null;
    if (!useStore.getState().playing) {
      last = null;
      return;
    }
    if (last !== null) {
      useStore.getState().tick(Math.max(0, ts - last));
      // The tick may have ended the day and stopped playback.
      if (!useStore.getState().playing) {
        last = null;
        return;
      }
    }
    last = ts;
    requestFrame();
  }

  const unsubscribe = useStore.subscribe((state, prev) => {
    if (state.playing === prev.playing) return;
    if (state.playing) {
      last = null;
      requestFrame();
    } else {
      if (frameId !== null) {
        globalThis.cancelAnimationFrame(frameId);
        frameId = null;
      }
      last = null;
    }
  });

  if (useStore.getState().playing) {
    requestFrame();
  }

  return () => {
    unsubscribe();
    if (frameId !== null) {
      globalThis.cancelAnimationFrame(frameId);
      frameId = null;
    }
    last = null;
  };
}
