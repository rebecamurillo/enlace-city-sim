import { useState } from "react";
import {
  fillTemplate,
  RULE_DESCRIPTIONS,
  RULE_NAMES,
  RULE_SWITCH_LABEL,
  SHOWING_RULE,
} from "../copy";
import type { Market } from "../data/types";
import { MARKETS, useStore } from "../store/store";

const OPTION_CLASS =
  "flex flex-1 min-h-control items-center justify-center rounded-md border border-line px-xs text-center text-ui text-vellum cursor-pointer has-checked:bg-teal has-checked:border-teal has-checked:text-on-teal has-checked:font-semibold has-disabled:opacity-45 has-disabled:cursor-not-allowed has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:animate-none";

export function RuleSwitch() {
  const market = useStore((s) => s.market);
  const pack = useStore((s) => s.pack);
  const load = useStore((s) => s.load);
  const setMarket = useStore((s) => s.setMarket);
  const [announcement, setAnnouncement] = useState("");

  function choose(id: Market) {
    setMarket(id);
    setAnnouncement(fillTemplate(SHOWING_RULE, { rule: RULE_NAMES[id] }));
  }

  return (
    <div className="flex flex-col gap-md">
      <div
        role="radiogroup"
        aria-label={RULE_SWITCH_LABEL}
        aria-describedby="rule-description"
        className="flex gap-sm"
      >
        {MARKETS.map((id) => (
          <label key={id} className={OPTION_CLASS}>
            <input
              type="radio"
              name="market-rule"
              value={id}
              className="sr-only"
              checked={market === id}
              disabled={load !== "ready" || !pack?.markets[id]}
              onChange={() => choose(id)}
            />
            {RULE_NAMES[id]}
          </label>
        ))}
      </div>
      <p id="rule-description" className="text-ui text-vellum">
        <strong>{RULE_NAMES[market]}.</strong> {RULE_DESCRIPTIONS[market]}
      </p>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
