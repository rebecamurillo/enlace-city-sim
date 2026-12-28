import { useEffect, useRef, useState } from "react";
import {
  COST_PER_DELIVERY_NOTE,
  EXPLAIN_FIGURE,
  fillTemplate,
  INFO_MARK,
  ON_THE_MAP,
  TABLE_COLUMN_HEADERS,
  TABLE_ROW_LABELS,
  TABLE_UNITS,
  VAN_UTILISATION_NOTE,
} from "../copy";
import type { Pack } from "../data/types";
import { formatChange, formatCount } from "../sim/format";
import {
  changeAgainstIndependent,
  formatFigure,
  TABLE_FIGURES,
  type TableFigure,
} from "../sim/table";
import { MARKETS, useStore } from "../store/store";

const COL_HEAD =
  "border-b border-line px-xs py-sm text-left align-bottom text-label-sm font-semibold";
const MARKER = "block text-label-sm font-normal text-teal";
const ROW_HEAD =
  "relative border-b border-line px-xs py-sm text-left align-top font-normal";
const CELL = "border-b border-line px-xs py-sm text-left align-bottom";
const VALUE = "block font-figure tabular-nums text-figure";
const CHANGE = "block font-figure tabular-nums text-label-sm text-pewter";

const EXPLAINED_FIGURES = new Set<TableFigure>([
  "capacity_in_use",
  "cost_per_delivery",
]);

function noteFor(figure: TableFigure, pack: Pack): string {
  if (figure === "cost_per_delivery") {
    return fillTemplate(COST_PER_DELIVERY_NOTE, {
      deliveries: formatCount(pack.world.orders.length),
    });
  }
  return VAN_UTILISATION_NOTE;
}

function Toggletip({
  figure,
  pack,
  open,
  onToggle,
  onClose,
}: {
  figure: TableFigure;
  pack: Pack;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    function onPointerDown(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, onClose]);

  return (
    <span className="inline" ref={ref}>
      <button
        type="button"
        aria-label={fillTemplate(EXPLAIN_FIGURE, {
          figure: TABLE_ROW_LABELS[figure].toLowerCase(),
        })}
        aria-expanded={open}
        onClick={onToggle}
        className="ml-xs cursor-pointer rounded-sm text-pewter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
      >
        {INFO_MARK}
      </button>
      <span role="status">
        {open && (
          <span className="absolute left-0 top-full z-10 mt-xs w-64 rounded-md bg-vellum px-md py-sm text-fine text-graphite">
            {noteFor(figure, pack)}
          </span>
        )}
      </span>
    </span>
  );
}

export function ComparisonTable({ pack }: { pack: Pack }) {
  const market = useStore((s) => s.market);
  const [open, setOpen] = useState<TableFigure | null>(null);

  return (
    <table className="mt-lg w-full border-collapse text-ui text-vellum">
      <thead>
        <tr>
          <td />
          {MARKETS.map((id) => (
            <th key={id} scope="col" data-market={id} className={COL_HEAD}>
              {id === market && <span className={MARKER}>{ON_THE_MAP}</span>}
              {TABLE_COLUMN_HEADERS[id]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {TABLE_FIGURES.map((figure) => (
          <tr key={figure}>
            <th scope="row" className={ROW_HEAD}>
              {TABLE_ROW_LABELS[figure]}
              {EXPLAINED_FIGURES.has(figure) && (
                <Toggletip
                  figure={figure}
                  pack={pack}
                  open={open === figure}
                  onToggle={() => setOpen(open === figure ? null : figure)}
                  onClose={() => setOpen(null)}
                />
              )}
            </th>
            {MARKETS.map((id) => {
              const v = pack.kpis[id].summary[figure];
              const unit = TABLE_UNITS[figure];
              const c =
                id === "independent"
                  ? null
                  : changeAgainstIndependent(
                      v,
                      pack.kpis.independent.summary[figure],
                    );
              return (
                <td
                  key={id}
                  data-market={id}
                  data-figure={figure}
                  className={CELL}
                >
                  <span data-value className={VALUE}>
                    {formatFigure(figure, v)}
                    {unit ? ` ${unit}` : ""}
                  </span>
                  {c !== null && (
                    <span data-change className={CHANGE}>
                      {formatChange(c)}
                    </span>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
