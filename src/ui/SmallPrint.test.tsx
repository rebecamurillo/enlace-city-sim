import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fillTemplate, SMALL_PRINT } from "../copy";
import type { Pack } from "../data/types";
import { SmallPrint } from "./SmallPrint";

describe("SmallPrint", () => {
  it("the small print is the copy template filled from the pack", () => {
    const pack = {
      manifest: { engine: { version: "9.9.9" } },
      world: {
        orders: Array.from({ length: 42 }, (_, i) => ({ id: `o${i}` })),
      },
    } as unknown as Pack;

    const { container } = render(<SmallPrint pack={pack} />);
    const paragraph = container.querySelector("p");

    const expected = fillTemplate(SMALL_PRINT, {
      deliveries: "42",
      version: "9.9.9",
    });

    expect(paragraph?.textContent).toBe(expected);
    expect(paragraph?.textContent).toContain("42 deliveries");
    expect(paragraph?.textContent).toContain("MarketLab 9.9.9");
    expect(paragraph?.textContent).not.toContain("{");
  });
});
