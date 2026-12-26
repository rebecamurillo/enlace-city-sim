export interface VanState {
  van: number;
  company: number;
  lon: number;
  lat: number;
  bearingDeg: number;
}

export interface Trail {
  van: number;
  company: number;
  path: [number, number][];
  times: number[];
}

export interface PointState {
  order: number;
  place: number;
  state: "pending" | "delivered";
  owner: number;
  deliverer: number;
}
