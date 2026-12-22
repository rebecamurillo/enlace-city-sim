import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Placeholder from "./Placeholder";

describe("Placeholder", () => {
  it('renders exactly one element carrying data-island="placeholder"', () => {
    const { container } = render(<Placeholder />);
    const matches = container.querySelectorAll('[data-island="placeholder"]');
    expect(matches).toHaveLength(1);
  });

  it("renders no text", () => {
    const { container } = render(<Placeholder />);
    const element = container.querySelector('[data-island="placeholder"]');
    expect(element?.textContent).toBe("");
  });

  it('carries data-stack-resolved="true"', () => {
    const { container } = render(<Placeholder />);
    const element = container.querySelector('[data-island="placeholder"]');
    expect(element?.getAttribute("data-stack-resolved")).toBe("true");
  });
});
