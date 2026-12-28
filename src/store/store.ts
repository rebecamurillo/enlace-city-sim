import { create } from "zustand";
import { DAY_LENGTH_S, SPEEDS, type Speed } from "../constants";
import type { Market, Pack } from "../data/types";

export const MARKETS = [
  "independent",
  "sharing",
  "auction",
] as const satisfies readonly Market[];

export type CameraPreset = "whole" | "closer";
export type LoadState = "loading" | "ready" | "failed";
export type GlState = "unknown" | "ok" | "unsupported";

export interface StoreState {
  t: number;
  playing: boolean;
  speed: Speed;
  market: Market;
  camera: { preset: CameraPreset; seq: number };
  announceSeq: number;
  load: LoadState;
  pack: Pack | null;
  gl: GlState;
  play: () => void;
  pause: () => void;
  restart: () => void;
  replay: () => void;
  seek: (t: number) => void;
  setSpeed: (speed: number) => void;
  setMarket: (market: Market) => void;
  requestCamera: (preset: CameraPreset) => void;
  tick: (dtMs: number) => void;
  setLoad: (load: LoadState) => void;
  setPack: (pack: Pack) => void;
  setGl: (gl: GlState) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export const useStore = create<StoreState>()((set, get) => ({
  t: 0,
  playing: false,
  speed: SPEEDS[1],
  market: "independent",
  camera: { preset: "whole", seq: 0 },
  announceSeq: 0,
  load: "loading",
  pack: null,
  gl: "unknown",

  play: () => set({ playing: true }),

  pause: () =>
    set((state) => ({ playing: false, announceSeq: state.announceSeq + 1 })),

  restart: () => set((state) => ({ t: 0, announceSeq: state.announceSeq + 1 })),

  replay: () =>
    set((state) => ({
      t: 0,
      playing: true,
      announceSeq: state.announceSeq + 1,
    })),

  seek: (t) =>
    set((state) => ({
      t: clamp(t, 0, DAY_LENGTH_S),
      announceSeq: state.announceSeq + 1,
    })),

  setSpeed: (speed) => {
    if (!(SPEEDS as readonly number[]).includes(speed)) return;
    set({ speed: speed as Speed });
  },

  setMarket: (market) => set({ market }),

  requestCamera: (preset) =>
    set((state) => ({ camera: { preset, seq: state.camera.seq + 1 } })),

  tick: (dtMs) => {
    const state = get();
    if (!state.playing) return;
    const next = state.t + (dtMs / 1000) * state.speed;
    if (next >= DAY_LENGTH_S) {
      set((s) => ({
        t: DAY_LENGTH_S,
        playing: false,
        announceSeq: s.announceSeq + 1,
      }));
    } else {
      set({ t: next });
    }
  },

  setLoad: (load) => set({ load }),
  setPack: (pack) => set({ pack }),
  setGl: (gl) => set({ gl }),
}));
