import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DAY_LENGTH_S,
  SPEEDS,
  TIMELINE_PAGE_S,
  TIMELINE_STEP_S,
} from "../constants";
import {
  DAY_COMPLETE,
  fillTemplate,
  PLAY,
  REPLAY,
  RESTART,
  SPEED_OPTION,
  TIMELINE_LABEL,
} from "../copy";
import type { Pack } from "../data/types";
import { formatClock, formatCount } from "../sim/format";
import { type StoreState, useStore } from "../store/store";
import { PlaybackFooter } from "./PlaybackFooter";

const initial = useStore.getState();

const pack = {
  world: { clock: { start_label: "08:00" } },
} as unknown as Pack;

function seed(overrides: Partial<StoreState>) {
  useStore.setState({
    load: "ready",
    pack,
    t: 0,
    playing: false,
    speed: 360,
    announceSeq: 0,
    ...overrides,
  });
}

function speedOptionName(v: number) {
  return fillTemplate(SPEED_OPTION, {
    factor: String(v),
    minutes: formatCount(DAY_LENGTH_S / v / 60),
  });
}

afterEach(() => {
  cleanup();
  useStore.setState(initial, true);
});

describe("PlaybackFooter", () => {
  it("the controls drive the store", () => {
    const play = vi.fn();
    const restart = vi.fn();
    const setSpeed = vi.fn();
    const seek = vi.fn();
    seed({ play, restart, setSpeed, seek, t: 7200 });
    render(<PlaybackFooter />);

    fireEvent.click(screen.getByRole("button", { name: PLAY }));
    expect(play).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: RESTART }));
    expect(restart).toHaveBeenCalledTimes(1);

    for (const v of SPEEDS) {
      const other = SPEEDS.find((s) => s !== v) as (typeof SPEEDS)[number];
      act(() => {
        useStore.setState({ speed: other });
      });
      fireEvent.click(screen.getByRole("radio", { name: speedOptionName(v) }));
      expect(setSpeed).toHaveBeenLastCalledWith(v);
    }

    const slider = screen.getByRole("slider", { name: TIMELINE_LABEL });

    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(seek).toHaveBeenLastCalledWith(7200 - TIMELINE_STEP_S);

    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(seek).toHaveBeenLastCalledWith(7200 + TIMELINE_STEP_S);

    fireEvent.keyDown(slider, { key: "PageDown" });
    expect(seek).toHaveBeenLastCalledWith(7200 - TIMELINE_PAGE_S);

    fireEvent.keyDown(slider, { key: "PageUp" });
    expect(seek).toHaveBeenLastCalledWith(7200 + TIMELINE_PAGE_S);

    fireEvent.keyDown(slider, { key: "Home" });
    expect(seek).toHaveBeenLastCalledWith(0);

    fireEvent.keyDown(slider, { key: "End" });
    expect(seek).toHaveBeenLastCalledWith(DAY_LENGTH_S);

    fireEvent.change(slider, { target: { value: "5000" } });
    expect(seek).toHaveBeenLastCalledWith(5000);
  });

  it("end of day shows Replay", () => {
    const replay = vi.fn();
    seed({ t: DAY_LENGTH_S, playing: false, replay });
    render(<PlaybackFooter />);

    const clock = formatClock(DAY_LENGTH_S, "08:00");
    expect(
      screen.getByText(fillTemplate(DAY_COMPLETE, { clock })),
    ).toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: REPLAY });
    fireEvent.click(toggle);
    expect(replay).toHaveBeenCalledTimes(1);
  });

  it("the clock is announced only on announceSeq", () => {
    seed({ playing: true, t: 0, announceSeq: 0 });
    render(<PlaybackFooter />);

    const status = screen.getByRole("status");
    const before = status.textContent;

    for (let i = 0; i < 10; i++) {
      act(() => {
        useStore.getState().tick(16);
      });
    }
    expect(status.textContent).toBe(before);

    act(() => {
      useStore.getState().seek(5000);
    });
    expect(status.textContent).toBe(formatClock(5000, "08:00"));
  });

  it("controls are disabled until the data is ready", () => {
    const play = vi.fn();
    seed({ load: "loading", play });
    render(<PlaybackFooter />);

    expect(screen.getByRole("button", { name: PLAY })).toBeDisabled();
    expect(screen.getByRole("button", { name: RESTART })).toBeDisabled();
    expect(screen.getByRole("slider", { name: TIMELINE_LABEL })).toBeDisabled();
    for (const v of SPEEDS) {
      expect(
        screen.getByRole("radio", { name: speedOptionName(v) }),
      ).toBeDisabled();
    }

    fireEvent.click(screen.getByRole("button", { name: PLAY }));
    expect(play).not.toHaveBeenCalled();
    expect(useStore.getState().playing).toBe(false);

    cleanup();
    seed({ load: "failed", play });
    render(<PlaybackFooter />);
    expect(screen.getByRole("button", { name: PLAY })).toBeDisabled();

    cleanup();
    seed({ load: "ready" });
    render(<PlaybackFooter />);
    expect(screen.getByRole("button", { name: PLAY })).toBeEnabled();
    expect(screen.getByRole("button", { name: RESTART })).toBeEnabled();
    expect(screen.getByRole("slider", { name: TIMELINE_LABEL })).toBeEnabled();
    for (const v of SPEEDS) {
      expect(
        screen.getByRole("radio", { name: speedOptionName(v) }),
      ).toBeEnabled();
    }
  });
});
