import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { MARKETS, useStore } from "./store";

beforeEach(() => {
  useStore.setState(useStore.getInitialState(), true);
});

describe("useStore", () => {
  it("initial state", () => {
    expect(useStore.getState()).toMatchObject({
      t: 0,
      playing: false,
      speed: 360,
      market: "independent",
      camera: { preset: "whole", seq: 0 },
      announceSeq: 0,
      load: "loading",
      pack: null,
      gl: "unknown",
    });
  });

  it("play", () => {
    useStore.getState().play();
    expect(useStore.getState().playing).toBe(true);
  });

  it("pause", () => {
    useStore.getState().play();
    const announceSeqBefore = useStore.getState().announceSeq;
    useStore.getState().pause();
    expect(useStore.getState().playing).toBe(false);
    expect(useStore.getState().announceSeq).toBe(announceSeqBefore + 1);
  });

  it("restart keeps playing", () => {
    useStore.getState().play();
    useStore.setState({ t: 1234 });
    useStore.getState().restart();
    expect(useStore.getState().t).toBe(0);
    expect(useStore.getState().playing).toBe(true);

    useStore.getState().pause();
    useStore.setState({ t: 4321 });
    useStore.getState().restart();
    expect(useStore.getState().t).toBe(0);
    expect(useStore.getState().playing).toBe(false);
  });

  it("replay", () => {
    useStore.setState({ t: 1234, playing: false });
    useStore.getState().replay();
    expect(useStore.getState().t).toBe(0);
    expect(useStore.getState().playing).toBe(true);

    useStore.setState({ t: 5678, playing: true });
    useStore.getState().replay();
    expect(useStore.getState().t).toBe(0);
    expect(useStore.getState().playing).toBe(true);
  });

  it("announceSeq on restart and replay", () => {
    useStore.setState({ playing: true });
    let before = useStore.getState().announceSeq;
    useStore.getState().restart();
    expect(useStore.getState().announceSeq).toBe(before + 1);
    expect(useStore.getState().playing).toBe(true);

    useStore.setState({ playing: false });
    before = useStore.getState().announceSeq;
    useStore.getState().restart();
    expect(useStore.getState().announceSeq).toBe(before + 1);
    expect(useStore.getState().playing).toBe(false);

    before = useStore.getState().announceSeq;
    useStore.getState().replay();
    expect(useStore.getState().announceSeq).toBe(before + 1);
    expect(useStore.getState().playing).toBe(true);
  });

  it("seek clamps", () => {
    useStore.getState().seek(-5);
    expect(useStore.getState().t).toBe(0);

    useStore.getState().seek(50_000);
    expect(useStore.getState().t).toBe(43_200);

    useStore.getState().seek(100.5);
    expect(useStore.getState().t).toBe(100.5);
  });

  it("setSpeed accepts only the three speeds", () => {
    useStore.getState().setSpeed(120);
    expect(useStore.getState().speed).toBe(120);

    useStore.getState().setSpeed(720);
    expect(useStore.getState().speed).toBe(720);

    useStore.getState().setSpeed(360);
    expect(useStore.getState().speed).toBe(360);

    useStore.getState().setSpeed(240);
    expect(useStore.getState().speed).toBe(360);

    useStore.getState().setSpeed(0);
    expect(useStore.getState().speed).toBe(360);
  });

  it("setMarket changes only market", () => {
    const before = useStore.getState();
    useStore.getState().setMarket("auction");
    const after = useStore.getState();
    expect(after.market).toBe("auction");
    expect({ ...after, market: before.market }).toEqual(before);
  });

  it("requestCamera increments seq", () => {
    useStore.getState().requestCamera("whole");
    useStore.getState().requestCamera("whole");
    expect(useStore.getState().camera).toEqual({ preset: "whole", seq: 2 });
  });

  it("tick advances by speed", () => {
    useStore.setState({ playing: true, speed: 360 });
    useStore.getState().tick(1000);
    expect(useStore.getState().t).toBe(360);

    useStore.setState({ playing: false });
    const before = useStore.getState().t;
    useStore.getState().tick(1000);
    expect(useStore.getState().t).toBe(before);
  });

  it("tick stops at the end of the day", () => {
    useStore.setState({ playing: true, speed: 720, t: 43_100 });
    const announceSeqBefore = useStore.getState().announceSeq;
    useStore.getState().tick(1000);
    expect(useStore.getState().t).toBe(43_200);
    expect(useStore.getState().playing).toBe(false);
    expect(useStore.getState().announceSeq).toBe(announceSeqBefore + 1);

    const stateAfterEnd = useStore.getState();
    useStore.getState().tick(1000);
    expect(useStore.getState()).toEqual(stateAfterEnd);
  });

  it("announceSeq on seek, pause and end of day", () => {
    let before = useStore.getState().announceSeq;
    useStore.getState().seek(500);
    expect(useStore.getState().announceSeq).toBe(before + 1);

    useStore.getState().play();
    before = useStore.getState().announceSeq;
    useStore.getState().pause();
    expect(useStore.getState().announceSeq).toBe(before + 1);

    useStore.setState({ playing: true, speed: 720, t: 43_100 });
    before = useStore.getState().announceSeq;
    useStore.getState().tick(1000);
    expect(useStore.getState().announceSeq).toBe(before + 1);
  });

  it("MARKETS is the market order", () => {
    const manifest = JSON.parse(
      readFileSync(join(process.cwd(), "public/data/manifest.json"), "utf8"),
    );
    expect(MARKETS).toEqual(["independent", "sharing", "auction"]);
    expect(manifest.markets.map((m: { id: string }) => m.id)).toEqual([
      ...MARKETS,
    ]);
  });
});
