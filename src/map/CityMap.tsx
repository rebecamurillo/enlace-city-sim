import { MapView, type MapViewState } from "@deck.gl/core";
import DeckGL from "@deck.gl/react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { NO_3D } from "../copy";
import type { Pack } from "../data/types";
import { closerViewCenter } from "../sim/closer-view";
import { trails, vanStates } from "../sim/motion";
import { pointStates } from "../sim/points";
import { useStore } from "../store/store";
import { cameraTarget, clampViewState } from "./camera";
import { buildingsLayer } from "./layers/buildings";
import { contextLayer } from "./layers/context";
import { deliveryPointsLayer } from "./layers/delivery-points";
import { roadsLayer } from "./layers/roads";
import { trailsLayer } from "./layers/trails";
import { vansLayer } from "./layers/vans";
import { warehousesLayer } from "./layers/warehouses";
import { openingViewState } from "./opening-view";
import { style } from "./style";

const CONTROLLER = {
  dragPan: true,
  dragRotate: true,
  scrollZoom: true,
  touchZoom: true,
  keyboard: true,
  doubleClickZoom: true,
};

export function CityMap({ pack }: { pack: Pack }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [viewState, setViewState] = useState<MapViewState | null>(null);
  const [drawnTiles, setDrawnTiles] = useState(0);
  const drawnTilesRef = useRef(0);
  const lastCameraSeqRef = useRef(0);
  const gl = useStore((s) => s.gl);
  const camera = useStore((s) => s.camera);
  const t = useStore((s) => s.t);
  const market = useStore((s) => s.market);

  function writeProbe(name: string, value: string) {
    containerRef.current
      ?.closest<HTMLElement>('[data-island="city-demo"]')
      ?.setAttribute(`data-${name}`, value);
  }

  useLayoutEffect(() => {
    const probe = document.createElement("canvas").getContext("webgl2");
    const ok = probe !== null;
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    setSupported(ok);
    if (!ok) useStore.getState().setGl("unsupported");
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: sets the opening view once per mount, like the probe it follows
  useLayoutEffect(() => {
    if (!supported || !containerRef.current) return;
    const h = containerRef.current.clientHeight;
    setHeight(h);
    const opening = openingViewState(
      pack.world.city.center,
      style["map-camera"],
      h,
    );
    setViewState(opening);
    writeProbe("camera", "whole");
    writeProbe("zoom", opening.zoom.toFixed(3));
  }, [supported]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: fires only on a new camera.seq, never on pack, viewState or t
  useEffect(() => {
    if (camera.seq === 0) return;
    if (camera.seq === lastCameraSeqRef.current) return;
    if (viewState === null || height === null || !containerRef.current) return;
    lastCameraSeqRef.current = camera.seq;

    const closerCenter = closerViewCenter(pack);
    const target = cameraTarget(camera, {
      center: pack.world.city.center,
      closerCenter,
      heightPx: containerRef.current.clientHeight,
      reducedMotion:
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
        false,
    });
    if (target === null) return;

    const { transitionDuration, transitionInterpolator, ...rest } = target;
    const unchanged =
      rest.longitude === viewState.longitude &&
      rest.latitude === viewState.latitude &&
      rest.zoom === viewState.zoom &&
      rest.pitch === viewState.pitch &&
      rest.bearing === viewState.bearing;

    if (transitionDuration === 0 || unchanged) {
      setViewState(rest);
      writeProbe("camera", camera.preset);
      writeProbe("zoom", rest.zoom.toFixed(3));
    } else {
      setViewState({
        ...rest,
        transitionDuration,
        transitionInterpolator,
        onTransitionEnd: () => writeProbe("camera", camera.preset),
      });
    }
  }, [camera]);

  const view = useMemo(
    () => new MapView({ fovy: style["map-camera"]["fov-deg"], repeat: false }),
    [],
  );

  const staticLayers = useMemo(
    () =>
      supported !== true
        ? []
        : [
            contextLayer(pack.city.context, null, style),
            roadsLayer(pack.city.roads, null, style),
            ...Object.values(pack.city.buildings ?? {}).flatMap((tile) =>
              tile ? [buildingsLayer(tile, null, style)] : [],
            ),
            ...warehousesLayer(pack.world, null, style),
          ],
    [
      pack.city.context,
      pack.city.roads,
      pack.city.buildings,
      pack.world,
      supported,
    ],
  );

  const movingLayers = useMemo(() => {
    if (supported !== true) return [];
    if (!pack.markets?.[market]?.trips) return [];
    const vans = vanStates(pack, market, t);
    const trailRows = trails(pack, market, t);
    if (!vans || !trailRows) return [];
    const points = pack.markets[market]?.orders
      ? pointStates(pack, market, t)
      : null;
    return [
      ...(points ? deliveryPointsLayer(pack.world, points, style) : []),
      trailsLayer(pack.world, trailRows, style, t),
      ...vansLayer(pack.world, vans, style),
    ];
  }, [pack, market, t, supported]);

  const layers = [...staticLayers, ...movingLayers];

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
      className="absolute inset-0 has-[.deck-events-root:focus-visible]:outline-2 has-[.deck-events-root:focus-visible]:-outline-offset-2 has-[.deck-events-root:focus-visible]:outline-teal"
      style={{ backgroundColor: style["map-night-ground"] }}
      data-building-tiles={drawnTiles}
    >
      {viewState != null && (
        <DeckGL
          views={view}
          viewState={viewState}
          controller={CONTROLLER}
          layers={layers}
          onViewStateChange={({ viewState: next }) => {
            const v = clampViewState(next, pack.world.city.box);
            setViewState(v);
            writeProbe("zoom", v.zoom.toFixed(3));
            return v;
          }}
          onAfterRender={() => {
            if (useStore.getState().gl !== "ok")
              useStore.getState().setGl("ok");
            const count = layers.filter((l) =>
              l.id.startsWith("buildings-"),
            ).length;
            if (drawnTilesRef.current !== count) {
              drawnTilesRef.current = count;
              setDrawnTiles(count);
            }
          }}
          onError={() => {
            if (useStore.getState().gl === "unknown") {
              useStore.getState().setGl("unsupported");
            }
          }}
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0"
        style={{
          height: `${style["map-light"]["blur-top"] * 100}%`,
          backdropFilter: `blur(${style["map-light"]["blur-px"]}px)`,
          WebkitBackdropFilter: `blur(${style["map-light"]["blur-px"]}px)`,
          maskImage: "linear-gradient(to bottom, black, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, black, transparent)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0"
        style={{
          height: `${style["map-light"]["blur-bottom"] * 100}%`,
          backdropFilter: `blur(${style["map-light"]["blur-px"]}px)`,
          WebkitBackdropFilter: `blur(${style["map-light"]["blur-px"]}px)`,
          maskImage: "linear-gradient(to top, black, transparent)",
          WebkitMaskImage: "linear-gradient(to top, black, transparent)",
        }}
      />
    </div>
  );
}
