import { MapView } from "@deck.gl/core";
import DeckGL from "@deck.gl/react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { NO_3D } from "../copy";
import type { Pack } from "../data/types";
import { useStore } from "../store/store";
import { contextLayer } from "./layers/context";
import { roadsLayer } from "./layers/roads";
import { openingViewState } from "./opening-view";
import { style } from "./style";

export function CityMap({ pack }: { pack: Pack }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  const gl = useStore((s) => s.gl);

  useLayoutEffect(() => {
    const probe = document.createElement("canvas").getContext("webgl2");
    const ok = probe !== null;
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    setSupported(ok);
    if (!ok) useStore.getState().setGl("unsupported");
  }, []);

  useLayoutEffect(() => {
    if (!supported || !containerRef.current) return;
    setHeight(containerRef.current.clientHeight);
  }, [supported]);

  const view = useMemo(
    () => new MapView({ fovy: style["map-camera"]["fov-deg"], repeat: false }),
    [],
  );

  const layers = useMemo(
    () => [
      contextLayer(pack.city.context, null, style),
      roadsLayer(pack.city.roads, null, style),
    ],
    [pack.city.context, pack.city.roads],
  );

  if (supported === false || gl === "unsupported") {
    return (
      <p className="absolute inset-0 flex items-center justify-center px-lg text-center text-ui text-vellum">
        {NO_3D}
      </p>
    );
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0"
      style={{ backgroundColor: style["map-night-ground"] }}
    >
      {height != null && (
        <DeckGL
          views={view}
          initialViewState={openingViewState(
            pack.world.city.center,
            style["map-camera"],
            height,
          )}
          controller={false}
          layers={layers}
          onAfterRender={() => {
            if (useStore.getState().gl !== "ok")
              useStore.getState().setGl("ok");
          }}
          onError={() => {
            if (useStore.getState().gl === "unknown") {
              useStore.getState().setGl("unsupported");
            }
          }}
        />
      )}
    </div>
  );
}
