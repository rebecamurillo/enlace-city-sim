import { CREDIT, OSM_COPYRIGHT_URL } from "../copy";

export function Credit() {
  return (
    <a
      href={OSM_COPYRIGHT_URL}
      className="text-fine text-pewter underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
    >
      {CREDIT}
    </a>
  );
}
