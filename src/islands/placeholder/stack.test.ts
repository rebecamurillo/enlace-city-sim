import { describe, expect, it } from "vitest";
import { isStackResolved, probeStack, STACK_MODULES } from "./stack";

describe("probeStack", () => {
  it("reports every module id as resolved", () => {
    const report = probeStack();
    expect(Object.keys(report).sort()).toEqual([...STACK_MODULES].sort());
    for (const id of STACK_MODULES) {
      expect(report[id], id).toBe(true);
    }
  });
});

describe("isStackResolved", () => {
  it("is true when every module resolved", () => {
    expect(isStackResolved()).toBe(true);
  });
});
