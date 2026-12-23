import * as deckCore from "@deck.gl/core";
import * as deckGeoLayers from "@deck.gl/geo-layers";
import * as deckLayers from "@deck.gl/layers";
import * as deckMeshLayers from "@deck.gl/mesh-layers";
import * as deckReact from "@deck.gl/react";
import * as deckWidgets from "@deck.gl/widgets";
import { create } from "zustand";

export const STACK_MODULES = [
  "@deck.gl/core",
  "@deck.gl/layers",
  "@deck.gl/geo-layers",
  "@deck.gl/mesh-layers",
  "@deck.gl/react",
  "@deck.gl/widgets",
  "zustand",
  "store",
] as const;

export type StackModuleId = (typeof STACK_MODULES)[number];

function resolvesNamespace(namespace: unknown): boolean {
  return (
    typeof namespace === "object" &&
    namespace !== null &&
    Object.keys(namespace).length > 0
  );
}

export function probeStack(): Record<StackModuleId, boolean> {
  const store = create<Record<string, never>>()(() => ({}));

  return {
    "@deck.gl/core": resolvesNamespace(deckCore),
    "@deck.gl/layers": resolvesNamespace(deckLayers),
    "@deck.gl/geo-layers": resolvesNamespace(deckGeoLayers),
    "@deck.gl/mesh-layers": resolvesNamespace(deckMeshLayers),
    "@deck.gl/react": resolvesNamespace(deckReact),
    "@deck.gl/widgets": resolvesNamespace(deckWidgets),
    zustand: typeof create === "function",
    store: typeof store.getState() === "object",
  };
}

export function isStackResolved(): boolean {
  return Object.values(probeStack()).every(Boolean);
}
