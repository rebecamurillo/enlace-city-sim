import { vanStates } from "../sim/motion";
import { useStore } from "../store/store";

const round5 = (x: number) => Math.round(x * 1e5) / 1e5;

export function startVansProbe(el: HTMLElement): () => void {
  let last: string | null = null;

  function write() {
    const { load, pack, market, t } = useStore.getState();
    if (load !== "ready" || !pack?.markets[market]?.trips) {
      if (last !== null) {
        last = null;
        el.removeAttribute("data-vans");
      }
      return;
    }

    const vans = vanStates(pack, market, t) ?? [];
    const value = JSON.stringify(
      vans.map((v) => [round5(v.lon), round5(v.lat)]),
    );
    if (value === last) return;
    last = value;
    el.setAttribute("data-vans", value);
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
