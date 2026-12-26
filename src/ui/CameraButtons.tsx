import { useMemo } from "react";
import { CAMERA_CLOSER, CAMERA_CONTROLS_LABEL, CAMERA_WHOLE } from "../copy";
import type { Pack } from "../data/types";
import { closerViewCenter } from "../sim/closer-view";
import { useStore } from "../store/store";

const BUTTON_CLASS =
  "min-h-control rounded-md border border-line bg-graphite px-md text-ui text-vellum cursor-pointer aria-pressed:bg-teal aria-pressed:border-teal aria-pressed:text-on-teal disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal";

export function CameraButtons({ pack }: { pack: Pack }) {
  const requestCamera = useStore((s) => s.requestCamera);
  const preset = useStore((s) => s.camera.preset);
  const closerReady = useMemo(() => closerViewCenter(pack) !== null, [pack]);

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset's default browser chrome does not match the map controls' look
    <div
      role="group"
      aria-label={CAMERA_CONTROLS_LABEL}
      className="col-start-1 row-start-2 self-start justify-self-end m-md z-10 flex flex-col items-end gap-sm"
    >
      <button
        type="button"
        className={BUTTON_CLASS}
        aria-pressed={preset === "whole"}
        onClick={() => requestCamera("whole")}
      >
        {CAMERA_WHOLE}
      </button>
      <button
        type="button"
        className={BUTTON_CLASS}
        aria-pressed={preset === "closer"}
        disabled={!closerReady}
        onClick={() => requestCamera("closer")}
      >
        {CAMERA_CLOSER}
      </button>
    </div>
  );
}
