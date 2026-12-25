import { fillTemplate, SMALL_PRINT } from "../copy";
import type { Pack } from "../data/types";
import { formatCount } from "../sim/format";

export function SmallPrint({ pack }: { pack: Pack }) {
  return (
    <p className="mt-auto text-fine text-pewter">
      {fillTemplate(SMALL_PRINT, {
        deliveries: formatCount(pack.world.orders.length),
        version: pack.manifest.engine.version,
      })}
    </p>
  );
}
