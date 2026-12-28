import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RULE_DESCRIPTIONS, RULE_NAMES } from "../copy";
import type { Market, Pack } from "../data/types";
import { MARKETS, useStore } from "../store/store";
import { RuleSwitch } from "./RuleSwitch";

const pack = (markets: Market[]) =>
  ({
    markets: Object.fromEntries(markets.map((m) => [m, {}])),
  }) as unknown as Pack;

const real = useStore.getState().setMarket;
let setMarket = vi.fn(real);

beforeEach(() => {
  useStore.setState({
    market: "independent",
    pack: pack([...MARKETS]),
    load: "ready",
  });
  setMarket = vi.fn(real);
  useStore.setState({ setMarket });
});

afterEach(() => {
  cleanup();
  useStore.setState({ setMarket: real });
});

function liveRegion(container: HTMLElement) {
  return container.querySelector('[aria-live="polite"]');
}

describe("RuleSwitch", () => {
  it("selecting a rule sets the market and its description", () => {
    render(<RuleSwitch />);
    const before = useStore.getState();

    for (const id of ["sharing", "auction", "independent"] as const) {
      const radio = screen.getByRole("radio", { name: RULE_NAMES[id] });
      fireEvent.click(radio);

      expect(setMarket).toHaveBeenLastCalledWith(id);
      expect(radio).toBeChecked();

      const description = document.getElementById("rule-description");
      expect(description).toHaveTextContent(RULE_DESCRIPTIONS[id]);
      for (const other of MARKETS) {
        if (other !== id) {
          expect(description).not.toHaveTextContent(RULE_DESCRIPTIONS[other]);
        }
      }
    }

    const after = useStore.getState();
    expect({
      ...after,
      market: before.market,
      setMarket: before.setMarket,
    }).toEqual(before);
  });

  it("a rule whose market has not loaded is disabled", () => {
    useStore.setState({ pack: pack(["independent"]) });
    render(<RuleSwitch />);

    expect(
      screen.getByRole("radio", { name: RULE_NAMES.sharing }),
    ).toBeDisabled();
    expect(
      screen.getByRole("radio", { name: RULE_NAMES.auction }),
    ).toBeDisabled();

    const independent = screen.getByRole("radio", {
      name: RULE_NAMES.independent,
    });
    expect(independent).toBeEnabled();
    expect(independent).toBeChecked();
  });

  it("choosing a rule is announced", () => {
    const { container } = render(<RuleSwitch />);
    const region = liveRegion(container);
    expect(region).toBeEmptyDOMElement();

    fireEvent.click(screen.getByRole("radio", { name: RULE_NAMES.sharing }));

    expect(region).toHaveTextContent("Showing Capacity sharing");
  });

  it("with no pack every rule is disabled", () => {
    useStore.setState({ pack: null });
    render(<RuleSwitch />);

    for (const id of MARKETS) {
      expect(
        screen.getByRole("radio", { name: RULE_NAMES[id] }),
      ).toBeDisabled();
    }

    const independent = screen.getByRole("radio", {
      name: RULE_NAMES.independent,
    });
    expect(independent).toBeChecked();
    expect(document.getElementById("rule-description")).toHaveTextContent(
      RULE_DESCRIPTIONS.independent,
    );
  });
});
