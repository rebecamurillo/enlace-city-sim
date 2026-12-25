import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NO_3D } from "../copy";
import type { Pack } from "../data/types";
import { useStore } from "../store/store";
import { CityMap } from "./CityMap";

vi.mock("@deck.gl/react", () => ({
  default: () => null,
  DeckGL: () => null,
}));

const fixturePack = {
  world: { city: { center: [-70.6, -33.4] } },
  city: {
    roads: { classes: [], roads: [] },
    context: { green: [], water: [] },
  },
} as unknown as Pack;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  useStore.setState({ gl: "unknown" });
});

describe("CityMap", () => {
  it("without WebGL2 the map shows the no-3D message and sets gl", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    render(<CityMap pack={fixturePack} />);

    expect(screen.getByText(NO_3D)).toBeInTheDocument();
    expect(useStore.getState().gl).toBe("unsupported");
  });
});
