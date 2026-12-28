import { useEffect, useState } from "react";
import { SLOW_LOAD_MS } from "../constants";
import { LOAD_FAILED, LOADING_CITY, RELOAD, STILL_LOADING } from "../copy";
import { useStore } from "../store/store";

export function LoadStates({
  reload = () => window.location.reload(),
}: {
  reload?: () => void;
}) {
  const load = useStore((s) => s.load);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (load !== "loading") return;
    setSlow(false);
    const id = setTimeout(() => setSlow(true), SLOW_LOAD_MS);
    return () => clearTimeout(id);
  }, [load]);

  if (load === "ready") return null;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-md px-lg text-center text-ui text-vellum">
      {load === "loading" && (
        <p role="status">
          {LOADING_CITY}
          {slow && (
            <>
              {" "}
              <span>{STILL_LOADING}</span>
            </>
          )}
        </p>
      )}
      {load === "failed" && (
        <>
          <p role="alert">{LOAD_FAILED}</p>
          <button
            type="button"
            onClick={reload}
            className="min-h-control cursor-pointer rounded-md bg-teal px-lg text-ui font-semibold text-on-teal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vellum"
          >
            {RELOAD}
          </button>
        </>
      )}
    </div>
  );
}
