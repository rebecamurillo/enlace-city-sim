import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  COST_PER_DELIVERY_NOTE,
  EXPLAIN_FIGURE,
  fillTemplate,
  ON_THE_MAP,
  TABLE_ROW_LABELS,
  VAN_UTILISATION_NOTE,
} from "../copy";
import type { Pack } from "../data/types";
import { MARKETS, useStore } from "../store/store";
import { ComparisonTable } from "./ComparisonTable";

const pack = {
  kpis: {
    independent: {
      summary: {
        km_total: 200,
        empty_distance_share: 0.5,
        capacity_in_use: 0.1,
        co2_kg: 50,
        cost_per_delivery: 10,
      },
    },
    sharing: {
      summary: {
        km_total: 150,
        empty_distance_share: 0.25,
        capacity_in_use: 0.15,
        co2_kg: 40,
        cost_per_delivery: 12,
      },
    },
    auction: {
      summary: {
        km_total: 100,
        empty_distance_share: 0.4,
        capacity_in_use: 0.05,
        co2_kg: 55,
        cost_per_delivery: 9.5,
      },
    },
  },
  world: {
    orders: Array.from({ length: 42 }, (_, i) => ({ id: `o${i}` })),
  },
} as unknown as Pack;

beforeEach(() => {
  useStore.setState({ market: "independent" });
});

afterEach(() => {
  cleanup();
});

function cell(container: HTMLElement, market: string, figure: string) {
  return container.querySelector(
    `td[data-market="${market}"][data-figure="${figure}"]`,
  );
}

function value(el: Element | null) {
  return el?.querySelector("[data-value]")?.textContent;
}

function change(el: Element | null) {
  return el?.querySelector("[data-change]");
}

describe("ComparisonTable", () => {
  it("values come from the pack, not the source", () => {
    const { container } = render(<ComparisonTable pack={pack} />);

    expect(value(cell(container, "independent", "km_total"))).toBe("200.0 km");
    expect(value(cell(container, "independent", "empty_distance_share"))).toBe(
      "50.0%",
    );
    expect(value(cell(container, "independent", "capacity_in_use"))).toBe(
      "10.0%",
    );
    expect(value(cell(container, "independent", "co2_kg"))).toBe(
      "50.0 kg CO\u2082",
    );
    expect(value(cell(container, "independent", "cost_per_delivery"))).toBe(
      "10.00",
    );
    for (const figure of [
      "km_total",
      "empty_distance_share",
      "capacity_in_use",
      "co2_kg",
      "cost_per_delivery",
    ]) {
      expect(change(cell(container, "independent", figure))).toBeNull();
    }

    expect(value(cell(container, "sharing", "km_total"))).toBe("150.0 km");
    expect(change(cell(container, "sharing", "km_total"))?.textContent).toBe(
      "\u221225.0%",
    );
    expect(value(cell(container, "sharing", "empty_distance_share"))).toBe(
      "25.0%",
    );
    expect(
      change(cell(container, "sharing", "empty_distance_share"))?.textContent,
    ).toBe("\u221250.0%");
    expect(value(cell(container, "sharing", "capacity_in_use"))).toBe("15.0%");
    expect(
      change(cell(container, "sharing", "capacity_in_use"))?.textContent,
    ).toBe("+50.0%");
    expect(value(cell(container, "sharing", "co2_kg"))).toBe(
      "40.0 kg CO\u2082",
    );
    expect(change(cell(container, "sharing", "co2_kg"))?.textContent).toBe(
      "\u221220.0%",
    );
    expect(value(cell(container, "sharing", "cost_per_delivery"))).toBe(
      "12.00",
    );
    expect(
      change(cell(container, "sharing", "cost_per_delivery"))?.textContent,
    ).toBe("+20.0%");

    expect(value(cell(container, "auction", "km_total"))).toBe("100.0 km");
    expect(change(cell(container, "auction", "km_total"))?.textContent).toBe(
      "\u221250.0%",
    );
    expect(value(cell(container, "auction", "empty_distance_share"))).toBe(
      "40.0%",
    );
    expect(
      change(cell(container, "auction", "empty_distance_share"))?.textContent,
    ).toBe("\u221220.0%");
    expect(value(cell(container, "auction", "capacity_in_use"))).toBe("5.0%");
    expect(
      change(cell(container, "auction", "capacity_in_use"))?.textContent,
    ).toBe("\u221250.0%");
    expect(value(cell(container, "auction", "co2_kg"))).toBe(
      "55.0 kg CO\u2082",
    );
    expect(change(cell(container, "auction", "co2_kg"))?.textContent).toBe(
      "+10.0%",
    );
    expect(value(cell(container, "auction", "cost_per_delivery"))).toBe("9.50");
    expect(
      change(cell(container, "auction", "cost_per_delivery"))?.textContent,
    ).toBe("\u22125.0%");
  });

  it("sharing and auction look alike", () => {
    const { container } = render(<ComparisonTable pack={pack} />);

    const figures = [
      "km_total",
      "empty_distance_share",
      "capacity_in_use",
      "co2_kg",
      "cost_per_delivery",
    ];
    for (const figure of figures) {
      const sharingCell = cell(container, "sharing", figure);
      const auctionCell = cell(container, "auction", figure);
      expect(sharingCell?.className).toBe(auctionCell?.className);

      const sharingValue = sharingCell?.querySelector("[data-value]");
      const auctionValue = auctionCell?.querySelector("[data-value]");
      expect(sharingValue?.className).toBe(auctionValue?.className);

      const sharingChange = sharingCell?.querySelector("[data-change]");
      const auctionChange = auctionCell?.querySelector("[data-change]");
      expect(sharingChange?.className).toBe(auctionChange?.className);
    }

    const sharingHead = container.querySelector('th[data-market="sharing"]');
    const auctionHead = container.querySelector('th[data-market="auction"]');
    expect(sharingHead?.className).toBe(auctionHead?.className);
    expect(sharingHead?.textContent).not.toContain(ON_THE_MAP);
    expect(auctionHead?.textContent).not.toContain(ON_THE_MAP);
  });

  it("On the map follows the selection", () => {
    const { container } = render(<ComparisonTable pack={pack} />);

    for (const id of MARKETS) {
      act(() => {
        useStore.setState({ market: id });
      });

      const tableText = container.querySelector("table")?.textContent ?? "";
      expect(tableText.split(ON_THE_MAP).length - 1).toBe(1);

      const markedHead = [...container.querySelectorAll("th")].find((th) =>
        th.textContent?.includes(ON_THE_MAP),
      );
      expect(markedHead?.getAttribute("data-market")).toBe(id);
    }
  });

  it("the explanations open and close", () => {
    render(<ComparisonTable pack={pack} />);

    const vanButton = screen.getByRole("button", {
      name: fillTemplate(EXPLAIN_FIGURE, {
        figure: TABLE_ROW_LABELS.capacity_in_use.toLowerCase(),
      }),
    });

    fireEvent.click(vanButton);
    expect(screen.getByText(VAN_UTILISATION_NOTE)).toBeInTheDocument();
    expect(vanButton).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByText(VAN_UTILISATION_NOTE)).not.toBeInTheDocument();
    expect(vanButton).toHaveAttribute("aria-expanded", "false");

    const costButton = screen.getByRole("button", {
      name: fillTemplate(EXPLAIN_FIGURE, {
        figure: TABLE_ROW_LABELS.cost_per_delivery.toLowerCase(),
      }),
    });
    fireEvent.click(costButton);
    expect(
      screen.getByText(
        fillTemplate(COST_PER_DELIVERY_NOTE, { deliveries: "42" }),
      ),
    ).toBeInTheDocument();

    fireEvent.pointerDown(document.body);
    expect(
      screen.queryByText(
        fillTemplate(COST_PER_DELIVERY_NOTE, { deliveries: "42" }),
      ),
    ).not.toBeInTheDocument();
    expect(costButton).toHaveAttribute("aria-expanded", "false");
  });
});
