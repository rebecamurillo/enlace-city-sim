import { isStackResolved } from "./stack";

export default function Placeholder() {
  return (
    <div
      data-island="placeholder"
      data-stack-resolved={String(isStackResolved())}
    />
  );
}
