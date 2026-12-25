import { useEffect } from "react";
import { MAP_REGION_LABEL, PANEL_LABEL } from "../copy";
import { loadPack } from "../data/loader";
import { CityMap } from "../map/CityMap";
import { useStore } from "../store/store";
import { ComparisonTable } from "./ComparisonTable";
import { Credit } from "./Credit";
import { Header } from "./Header";
import { LoadStates } from "./LoadStates";
import { RuleSwitch } from "./RuleSwitch";
import { SmallPrint } from "./SmallPrint";

export default function CityDemo() {
  const load = useStore((s) => s.load);
  const pack = useStore((s) => s.pack);
  const gl = useStore((s) => s.gl);

  useEffect(() => {
    loadPack();
  }, []);

  return (
    <div
      data-island="city-demo"
      data-ready={load === "ready" ? "true" : undefined}
      data-gl={gl}
      className="grid h-dvh grid-cols-[1fr_var(--spacing-panel-width)] grid-rows-[var(--spacing-header-height)_1fr_var(--spacing-footer-height)]"
    >
      <Header />
      <section aria-label={MAP_REGION_LABEL} className="relative bg-damson">
        {load === "ready" && pack && <CityMap pack={pack} />}
        <LoadStates />
      </section>
      <aside
        aria-label={PANEL_LABEL}
        className="flex flex-col bg-graphite border-l border-line p-lg"
      >
        <RuleSwitch />
        {load === "ready" && pack && <ComparisonTable pack={pack} />}
        {pack && <SmallPrint pack={pack} />}
      </aside>
      <footer className="col-span-2 flex items-center justify-end px-lg bg-graphite border-t border-line">
        <Credit />
      </footer>
    </div>
  );
}
