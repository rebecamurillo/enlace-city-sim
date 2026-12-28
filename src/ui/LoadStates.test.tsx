import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  LOAD_FAILED,
  LOADING_CITY,
  MAP_REGION_LABEL,
  PANEL_LABEL,
  RELOAD,
  RULE_DESCRIPTIONS,
  RULE_SWITCH_LABEL,
  STILL_LOADING,
} from "../copy";
import type { Pack } from "../data/types";
import { useStore } from "../store/store";
import CityDemo from "./CityDemo";
import { LoadStates } from "./LoadStates";
import { RuleSwitch } from "./RuleSwitch";

const loadPack = vi.fn(async () => {});
vi.mock("../data/loader", () => ({
  loadPack: () => loadPack(),
}));

const fixturePack = {
  manifest: { engine: { version: "0.0.0-test" } },
  world: {
    orders: Array.from({ length: 42 }, (_, i) => ({ id: `o${i}` })),
    vans: [],
    clock: { duration_s: 0 },
  },
  kpis: {
    independent: { summary: {} },
    sharing: { summary: {} },
    auction: { summary: {} },
  },
  markets: { independent: {} },
} as unknown as Pack;

const threeMarketsPack = {
  markets: { independent: {}, sharing: {}, auction: {} },
} as unknown as Pack;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  useStore.setState({ load: "loading", pack: null, market: "independent" });
});

describe("LoadStates", () => {
  it("loading message and disabled controls", () => {
    useStore.setState({ load: "loading", pack: null });
    render(<CityDemo />);

    const map = screen.getByRole("region", { name: MAP_REGION_LABEL });
    expect(map).toHaveTextContent(LOADING_CITY);
    expect(map).not.toHaveTextContent(STILL_LOADING);

    const radios = within(
      screen.getByRole("radiogroup", { name: RULE_SWITCH_LABEL }),
    ).getAllByRole("radio");
    expect(radios).toHaveLength(3);
    for (const radio of radios) {
      expect(radio).toBeDisabled();
    }

    cleanup();
    useStore.setState({ load: "loading", pack: threeMarketsPack });
    render(<RuleSwitch />);
    const radiosWithPack = within(
      screen.getByRole("radiogroup", { name: RULE_SWITCH_LABEL }),
    ).getAllByRole("radio");
    expect(radiosWithPack).toHaveLength(3);
    for (const radio of radiosWithPack) {
      expect(radio).toBeDisabled();
    }
  });

  it("the slow-connection sentence after 5 s", () => {
    vi.useFakeTimers();
    useStore.setState({ load: "loading", pack: null });
    render(<LoadStates />);

    act(() => {
      vi.advanceTimersByTime(4_900);
    });
    expect(screen.queryByText(STILL_LOADING)).not.toBeInTheDocument();
    expect(
      screen.getByText(LOADING_CITY, { exact: false }),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByText(STILL_LOADING)).toBeInTheDocument();
  });

  it("the failure state", () => {
    useStore.setState({
      load: "failed",
      pack: fixturePack,
      market: "independent",
    });
    render(<CityDemo />);

    const map = screen.getByRole("region", { name: MAP_REGION_LABEL });
    expect(map).toHaveTextContent(LOAD_FAILED);
    expect(screen.getByRole("button", { name: RELOAD })).toBeInTheDocument();
    const panel = screen.getByRole("complementary", { name: PANEL_LABEL });
    expect(
      within(panel).getByText(RULE_DESCRIPTIONS.independent),
    ).toBeInTheDocument();
    expect(document.querySelector("table")).toBeNull();
    expect(screen.queryByText(LOADING_CITY)).not.toBeInTheDocument();

    cleanup();
    const spy = vi.fn();
    useStore.setState({ load: "failed" });
    render(<LoadStates reload={spy} />);
    fireEvent.click(screen.getByRole("button", { name: RELOAD }));
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
