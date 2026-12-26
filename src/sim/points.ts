import type { Market, Pack } from "../data/types";
import type { PointState } from "./types";

const ORDER_ID = 0;
const ORDER_COMPANY = 2;
const ORDER_T_DELIVERED = 7;

export function pointStates(
  pack: Pack,
  market: Market,
  t: number,
): PointState[] | null {
  const data = pack.markets[market];
  if (!data) return null;

  return data.orders.orders.map((row) => {
    const order = row[ORDER_ID];
    const owner = pack.world.orders[order].company;
    const place = pack.world.orders[order].destination;
    const tDelivered = row[ORDER_T_DELIVERED];

    if (tDelivered !== null && t >= tDelivered) {
      return {
        order,
        place,
        state: "delivered" as const,
        owner,
        deliverer: row[ORDER_COMPANY],
      };
    }

    return {
      order,
      place,
      state: "pending" as const,
      owner,
      deliverer: -1,
    };
  });
}
