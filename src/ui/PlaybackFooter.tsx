import { type KeyboardEvent, useEffect, useState } from "react";
import {
  DAY_LENGTH_S,
  SPEEDS,
  TIMELINE_PAGE_S,
  TIMELINE_STEP_S,
} from "../constants";
import {
  DAY_COMPLETE,
  fillTemplate,
  PAUSE,
  PAUSE_GLYPH,
  PLAY,
  PLAY_GLYPH,
  PLAYBACK_LABEL,
  REPLAY,
  RESTART,
  RESTART_GLYPH,
  SPEED_LABEL,
  SPEED_OPTION,
  TIMELINE_LABEL,
} from "../copy";
import { formatClock, formatCount } from "../sim/format";
import { useStore } from "../store/store";
import { Credit } from "./Credit";

const TOGGLE_BASE_CLASS =
  "rounded-full bg-teal text-on-teal cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal";

const RESTART_CLASS =
  "min-h-control rounded-md border border-line px-md text-ui text-vellum cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal";

const SPEED_OPTION_CLASS =
  "flex flex-1 min-h-control items-center justify-center rounded-md border border-line px-xs text-center font-figure text-label-sm text-vellum cursor-pointer has-checked:bg-teal has-checked:border-teal has-checked:text-on-teal has-checked:font-semibold has-disabled:opacity-45 has-disabled:cursor-not-allowed has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal";

function clockText(t: number, start: string | undefined): string {
  if (!start) return "";
  const clock = formatClock(t, start);
  return t >= DAY_LENGTH_S ? fillTemplate(DAY_COMPLETE, { clock }) : clock;
}

function PlayToggle() {
  const playing = useStore((s) => s.playing);
  const load = useStore((s) => s.load);
  const ended = useStore((s) => s.t >= DAY_LENGTH_S);
  const play = useStore((s) => s.play);
  const pause = useStore((s) => s.pause);
  const replay = useStore((s) => s.replay);
  const disabled = load !== "ready";

  if (ended && !playing) {
    return (
      <button
        type="button"
        className={`${TOGGLE_BASE_CLASS} min-h-control w-auto px-lg text-ui font-semibold`}
        disabled={disabled}
        onClick={replay}
      >
        {REPLAY}
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-label={playing ? PAUSE : PLAY}
      className={`${TOGGLE_BASE_CLASS} size-control flex items-center justify-center`}
      disabled={disabled}
      onClick={playing ? pause : play}
    >
      <span aria-hidden="true">{playing ? PAUSE_GLYPH : PLAY_GLYPH}</span>
    </button>
  );
}

function Restart() {
  const load = useStore((s) => s.load);
  const restart = useStore((s) => s.restart);

  return (
    <button
      type="button"
      className={RESTART_CLASS}
      disabled={load !== "ready"}
      onClick={restart}
    >
      <span aria-hidden="true">{RESTART_GLYPH}</span> {RESTART}
    </button>
  );
}

function Clock() {
  const t = useStore((s) => s.t);
  const start = useStore((s) => s.pack?.world?.clock?.start_label);

  return (
    <span
      data-clock
      className="font-figure text-clock text-vellum tabular-nums"
    >
      {clockText(t, start)}
    </span>
  );
}

function Timeline() {
  const t = useStore((s) => s.t);
  const load = useStore((s) => s.load);
  const start = useStore((s) => s.pack?.world?.clock?.start_label);
  const seek = useStore((s) => s.seek);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        event.preventDefault();
        seek(t - TIMELINE_STEP_S);
        break;
      case "ArrowRight":
      case "ArrowUp":
        event.preventDefault();
        seek(t + TIMELINE_STEP_S);
        break;
      case "PageDown":
        event.preventDefault();
        seek(t - TIMELINE_PAGE_S);
        break;
      case "PageUp":
        event.preventDefault();
        seek(t + TIMELINE_PAGE_S);
        break;
      case "Home":
        event.preventDefault();
        seek(0);
        break;
      case "End":
        event.preventDefault();
        seek(DAY_LENGTH_S);
        break;
      default:
        break;
    }
  }

  return (
    <input
      type="range"
      min={0}
      max={DAY_LENGTH_S}
      step={60}
      value={t}
      aria-label={TIMELINE_LABEL}
      aria-valuetext={clockText(t, start)}
      className="flex-1 accent-teal"
      disabled={load !== "ready"}
      onChange={(event) => seek(Number(event.target.value))}
      onKeyDown={onKeyDown}
    />
  );
}

function SpeedChoice() {
  const speed = useStore((s) => s.speed);
  const load = useStore((s) => s.load);
  const setSpeed = useStore((s) => s.setSpeed);

  return (
    <div role="radiogroup" aria-label={SPEED_LABEL} className="flex gap-sm">
      {SPEEDS.map((v) => (
        <label key={v} className={SPEED_OPTION_CLASS}>
          <input
            type="radio"
            name="playback-speed"
            className="sr-only"
            checked={speed === v}
            disabled={load !== "ready"}
            onChange={() => setSpeed(v)}
          />
          {fillTemplate(SPEED_OPTION, {
            factor: String(v),
            minutes: formatCount(DAY_LENGTH_S / v / 60),
          })}
        </label>
      ))}
    </div>
  );
}

function ClockAnnouncer() {
  const announceSeq = useStore((s) => s.announceSeq);
  const [text, setText] = useState("");

  useEffect(() => {
    if (announceSeq === 0) return;
    const { t, pack } = useStore.getState();
    setText(clockText(t, pack?.world?.clock?.start_label));
  }, [announceSeq]);

  return (
    <p role="status" className="sr-only">
      {text}
    </p>
  );
}

export function PlaybackFooter() {
  return (
    <footer className="col-span-2 flex items-center gap-md px-lg bg-graphite border-t border-line">
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's default browser chrome does not match the footer controls' look */}
      <div
        role="group"
        aria-label={PLAYBACK_LABEL}
        className="flex flex-1 min-w-0 items-center gap-md"
      >
        <PlayToggle />
        <Restart />
        <Clock />
        <Timeline />
        <SpeedChoice />
      </div>
      <ClockAnnouncer />
      <div className="ml-auto">
        <Credit />
      </div>
    </footer>
  );
}
