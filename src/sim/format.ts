export function formatChange(pct: number): string {
  const rounded = Math.abs(pct).toFixed(1);
  const sign = pct >= 0 || rounded === "0.0" ? "+" : "\u2212";
  return `${sign}${rounded}%`;
}

export function formatShare(share: number): string {
  return `${(share * 100).toFixed(1)}%`;
}

export function formatKm(km: number): string {
  return km.toFixed(1);
}

export function formatCo2Kg(kg: number): string {
  return kg.toFixed(1);
}

export function formatCostPerDelivery(cost: number): string {
  return cost.toFixed(2);
}

export function formatCount(n: number): string {
  return String(Math.round(n));
}

export function formatClock(seconds: number, startLabel: string): string {
  const [startHours, startMinutes] = startLabel.split(":").map(Number);
  const totalMinutes =
    startHours * 60 + startMinutes + Math.floor(seconds / 60);
  const wrapped = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const hours = Math.floor(wrapped / 60);
  const minutes = wrapped % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
