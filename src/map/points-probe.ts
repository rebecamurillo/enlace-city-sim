import { pointStates } from "../sim/points";
import { useStore } from "../store/store";

export function startPointsProbe(el: HTMLElement): () => void {
  let last: string | null = null;

  function write() {
    const { load, pack, market, t } = useStore.getState();
    if (load !== "ready" || !pack?.markets[market]?.orders) {
      if (last !== null) {
        last = null;
        el.removeAttribute("data-points");
      }
      return;
    }

    const points = pointStates(pack, market, t) ?? [];
    let pending = 0;
    let delivered = 0;
    let byAnother = 0;
    for (const point of points) {
      if (point.state === "pending") {
        pending++;
      } else {
        delivered++;
        if (point.deliverer !== point.owner) byAnother++;
      }
    }

    const value = JSON.stringify({ pending, delivered, byAnother });
    if (value === last) return;
    last = value;
    el.setAttribute("data-points", value);
  }

  write();

  const unsubscribe = useStore.subscribe((state, prev) => {
    if (
      state.t === prev.t &&
      state.market === prev.market &&
      state.pack === prev.pack &&
      state.load === prev.load
    ) {
      return;
    }
    write();
  });

  return unsubscribe;
}
