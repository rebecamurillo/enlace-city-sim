import { useEffect, useRef } from "react";
import {
  ABOUT_CLOSE,
  ABOUT_FIGURES,
  ABOUT_FIGURES_HEADING,
  ABOUT_INTRO,
  ABOUT_MAP_CREDIT,
  ABOUT_RULES_HEADING,
  ABOUT_SOURCE,
  ABOUT_SOURCE_HEADING,
  ABOUT_TITLE,
  fillTemplate,
  ILLUSTRATIVE,
  RULE_DESCRIPTIONS,
  RULE_NAMES,
} from "../copy";
import { formatCount } from "../sim/format";
import { MARKETS, useStore } from "../store/store";

export function AboutDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pack = useStore((s) => s.pack);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (open) {
      dialogRef.current?.showModal();
      headingRef.current?.focus();
    } else if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [open]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Esc is the native keyboard path for this dialog
    <dialog
      ref={dialogRef}
      aria-labelledby="about-dialog-heading"
      className="m-auto p-0 bg-graphite text-vellum text-ui rounded-md border border-line max-w-xl backdrop:bg-damson/70 motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:animate-none"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialogRef.current?.close();
      }}
    >
      <div className="flex flex-col gap-sm p-lg">
        <div className="flex items-center justify-between gap-md">
          <h2 id="about-dialog-heading" ref={headingRef} tabIndex={-1}>
            {ABOUT_TITLE}
          </h2>
          <button
            type="button"
            aria-label={ABOUT_CLOSE}
            onClick={() => dialogRef.current?.close()}
          >
            ✕
          </button>
        </div>
        {pack && (
          <p>
            {fillTemplate(ABOUT_INTRO, {
              vans: formatCount(pack.world.vans.length),
              orders: formatCount(pack.world.orders.length),
              hours: formatCount(pack.world.clock.duration_s / 3600),
            })}
          </p>
        )}
        <h3>{ABOUT_RULES_HEADING}</h3>
        <p>
          {MARKETS.map((id) => (
            <span key={id} className="block">
              <strong>{RULE_NAMES[id]}.</strong> {RULE_DESCRIPTIONS[id]}
            </span>
          ))}
        </p>
        <h3>{ABOUT_FIGURES_HEADING}</h3>
        {pack && (
          <p>
            {fillTemplate(ABOUT_FIGURES, {
              deliveries: formatCount(pack.world.orders.length),
            })}
          </p>
        )}
        <h3>{ABOUT_SOURCE_HEADING}</h3>
        {pack && (
          <p>
            {ABOUT_SOURCE}{" "}
            {fillTemplate(ILLUSTRATIVE, {
              version: pack.manifest.engine.version,
            })}
          </p>
        )}
        <p className="text-fine text-pewter">{ABOUT_MAP_CREDIT}</p>
      </div>
    </dialog>
  );
}
