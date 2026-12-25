import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useStore } from "../store/store";
import CityDemo from "./CityDemo";

const loadPack = vi.fn(async () => {});
vi.mock("../data/loader", () => ({
  loadPack: () => loadPack(),
}));

beforeEach(() => {
  loadPack.mockClear();
  useStore.setState({ load: "loading" });
});

describe("CityDemo", () => {
  it("the island starts the loader once and carries the probe", () => {
    const { container } = render(<CityDemo />);

    const islands = container.querySelectorAll('[data-island="city-demo"]');
    expect(islands).toHaveLength(1);
    expect(loadPack).toHaveBeenCalledTimes(1);
    expect(islands[0]).not.toHaveAttribute("data-ready");
  });

  it("data-ready follows load", () => {
    const { container } = render(<CityDemo />);
    const island = container.querySelector('[data-island="city-demo"]');

    act(() => {
      useStore.setState({ load: "ready" });
    });
    expect(island).toHaveAttribute("data-ready", "true");

    act(() => {
      useStore.setState({ load: "failed" });
    });
    expect(island).not.toHaveAttribute("data-ready");
  });
});
