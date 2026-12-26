import { LEGEND_LABEL, LEGEND_OTHER_COMPANY, LEGEND_PENDING } from "../copy";
import type { World } from "../data/types";
import { style } from "../map/style";

export function Legend({ world }: { world: World }) {
  return (
    <ul
      aria-label={LEGEND_LABEL}
      className="absolute left-md bottom-md bg-damson/85 text-vellum rounded-md px-md py-sm text-label-sm flex flex-col gap-xs"
    >
      {world.companies.map((company, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: company order is fixed by world.json
        <li key={i} className="flex items-center gap-xs">
          <span
            aria-hidden="true"
            className="size-md rounded-sm"
            style={{
              backgroundColor: company.color,
              outline: `1px solid ${style["company-outline"]}`,
            }}
          />
          {company.name}
        </li>
      ))}
      <li className="flex items-center gap-xs">
        <span
          aria-hidden="true"
          className="size-md rounded-full border-vellum"
          style={{
            borderWidth: style["delivery-by-another-company"]["ring-px"],
            borderStyle: "solid",
          }}
        />
        {LEGEND_OTHER_COMPANY}
      </li>
      <li className="flex items-center gap-xs">
        <span
          aria-hidden="true"
          className="size-md rounded-full"
          style={{
            borderWidth: style["delivery-pending"]["ring-px"],
            borderStyle: "solid",
            borderColor: style["map-night-pending"],
          }}
        />
        {LEGEND_PENDING}
      </li>
    </ul>
  );
}
