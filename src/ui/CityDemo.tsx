import { useEffect } from "react";
import { MAP_REGION_LABEL, PANEL_LABEL } from "../copy";
import { loadPack } from "../data/loader";
import { useStore } from "../store/store";

export default function CityDemo() {
  const load = useStore((s) => s.load);

  useEffect(() => {
    loadPack();
  }, []);

  return (
    <div
      data-island="city-demo"
      data-ready={load === "ready" ? "true" : undefined}
      className="grid h-dvh grid-cols-[1fr_var(--spacing-panel-width)] grid-rows-[var(--spacing-header-height)_1fr_var(--spacing-footer-height)]"
    >
      <header className="col-span-2 bg-graphite border-b border-line" />
      <section aria-label={MAP_REGION_LABEL} className="bg-damson" />
      <aside
        aria-label={PANEL_LABEL}
        className="bg-graphite border-l border-line p-lg"
      />
      <footer className="col-span-2 bg-graphite border-t border-line" />
    </div>
  );
}
