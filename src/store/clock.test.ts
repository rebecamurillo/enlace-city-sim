import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useStore } from "./store";

type FrameCallback = (ts: number) => void;

function installFakeFrames() {
  let nextId = 1;
  const queue = new Map<number, FrameCallback>();

  vi.stubGlobal("requestAnimationFrame", (cb: FrameCallback) => {
    const id = nextId++;
    queue.set(id, cb);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    queue.delete(id);
  });

  return {
    pendingCount: () => queue.size,
    fire(ts: number) {
      const callbacks = [...queue.values()];
      queue.clear();
      for (const cb of callbacks) cb(ts);
    },
  };
}

describe("clock", () => {
  let frames: ReturnType<typeof installFakeFrames>;
  let stop: () => void;

  beforeEach(() => {
    useStore.setState({ t: 0, playing: false, speed: 360, announceSeq: 0 });
    frames = installFakeFrames();
  });

  afterEach(() => {
    stop?.();
    vi.unstubAllGlobals();
  });

  it("the loop ticks only while playing", async () => {
    const { startClock } = await import("./clock");
    stop = startClock();

    useStore.getState().play();
    expect(frames.pendingCount()).toBe(1);

    frames.fire(1000);
    expect(useStore.getState().t).toBe(0);
    expect(frames.pendingCount()).toBe(1);

    frames.fire(1500);
    expect(useStore.getState().t).toBe((500 / 1000) * 360);

    useStore.getState().pause();
    expect(frames.pendingCount()).toBe(0);

    const before = useStore.getState().t;
    frames.fire(2000);
    expect(useStore.getState().t).toBe(before);
  });

  it("requestAnimationFrame appears only in clock.ts", () => {
    const srcDir = join(process.cwd(), "src");
    const entries = readdirSync(srcDir, {
      recursive: true,
      withFileTypes: true,
    });

    const matches: string[] = [];
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      if (!/\.tsx?$/.test(entry.name)) continue;
      if (entry.name.includes(".test.")) continue;

      const entryPath = join(entry.parentPath, entry.name);
      const relativePath = relative(process.cwd(), entryPath)
        .split(sep)
        .join("/");
      const contents = readFileSync(entryPath, "utf8");
      if (contents.includes("requestAnimationFrame")) {
        matches.push(relativePath);
      }
    }

    expect(matches).toEqual(["src/store/clock.ts"]);
  });

  it("a pause is not counted", async () => {
    const { startClock } = await import("./clock");
    stop = startClock();

    useStore.getState().play();
    frames.fire(1000); // first frame after play: baseline only
    frames.fire(1016); // 16 ms later: one real tick
    const afterOneFrame = useStore.getState().t;
    expect(afterOneFrame).toBeCloseTo((16 / 1000) * 360);

    useStore.getState().pause();

    useStore.getState().play();
    frames.fire(61016); // 60 s after the pause: baseline only, no jump
    expect(useStore.getState().t).toBe(afterOneFrame);

    frames.fire(61032); // 16 ms later: one real tick, not a 60 s one
    expect(useStore.getState().t).toBeCloseTo(
      afterOneFrame + (16 / 1000) * 360,
    );
  });

  it("the end of the day stops the loop", async () => {
    const { startClock } = await import("./clock");
    stop = startClock();

    useStore.setState({ t: 43_199 });
    useStore.getState().play();
    frames.fire(1000);
    frames.fire(2000);
    expect(useStore.getState().playing).toBe(false);
    expect(frames.pendingCount()).toBe(0);
  });
});
