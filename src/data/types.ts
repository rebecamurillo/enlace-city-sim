export type Market = "independent" | "sharing" | "auction";

export interface Manifest {
  schema_version: number;
  scenario: string;
  seed: number;
  engine: {
    name: string;
    version: string;
    commit: string;
    environment: string;
  };
  evidence: string;
  clock: {
    unit: string;
    start_label: string;
    duration_s: number;
  };
  baseline: Market;
  markets: {
    id: Market;
    label: string;
    rule: string;
    mechanism: string;
    fingerprint: string;
    config_replayable: boolean;
    files: {
      trips: string;
      orders: string;
      events: string;
      kpis: string;
    };
  }[];
  shared: {
    world: string;
    paths: string;
    comparison: string;
  };
  city: {
    name: string;
    box: [number, number, number, number];
    roads: string;
    context: string;
    building_tiles: {
      file: string;
      tile: [number, number];
      bbox: [number, number, number, number];
      buildings: number;
      max_height_m: number;
    }[];
    building_height_sources: Record<string, number>;
    building_height_sources_kept: string[];
    building_heights_set_to_default: number;
  };
  credits: {
    text: string;
    license: string;
    url: string;
  }[];
  files: {
    path: string;
    bytes: number;
    gzip_bytes: number;
    sha256: string;
  }[];
}

export interface World {
  scenario: string;
  city: {
    name: string;
    box: [number, number, number, number];
    center: [number, number];
  };
  clock: {
    unit: string;
    start_label: string;
    duration_s: number;
  };
  units: {
    time: string;
    distance: string;
    quantity: string;
    money: string;
    emissions: string;
  };
  companies: {
    id: string;
    name: string;
    color: string;
    depot: number;
    vans: number[];
    orders: number[];
  }[];
  places: {
    id: string;
    kind: "depot" | "delivery";
    company: number;
    lon: number;
    lat: number;
  }[];
  vans: {
    id: string;
    company: number;
    depot: number;
    capacity: number;
    speed_kmh: number;
  }[];
  orders: {
    id: string;
    company: number;
    origin: number;
    destination: number;
    parcels: number;
    t_release: number;
    t_deadline: number;
  }[];
  parameters: Record<string, unknown>;
}

export interface Paths {
  attribution: string;
  license: string;
  columns: ["from", "to", "km", "xy", "m"];
  paths: [number, number, number, number[], number[]][];
}

export interface Trips {
  market: Market;
  kinds: ["drive", "wait", "load", "unload"];
  columns: ["van", "kind", "t0", "t1", "from", "to", "path", "order", "load"];
  legs: [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ][];
}

export interface Orders {
  market: Market;
  columns: [
    "order",
    "status",
    "company",
    "van",
    "payment",
    "t_awarded",
    "t_pickup",
    "t_delivered",
    "bids",
  ];
  bid_columns: ["company", "amount"];
  orders: [
    number,
    "delivered" | "unserved" | "defaulted" | "pending",
    number,
    number,
    number | null,
    number | null,
    number | null,
    number | null,
    [number, number][],
  ][];
}

export interface MarketEvents {
  market: Market;
  types: ["released", "awarded", "pickup", "delivered"];
  columns: ["t", "type", "order", "company", "van", "amount"];
  events: [number, number, number, number, number, number | null][];
}

export interface Kpis {
  market: Market;
  summary: {
    orders: number;
    served: number;
    unserved: number;
    service_rate: number;
    km_total: number;
    km_loaded: number;
    km_empty: number;
    empty_distance_share: number;
    km_per_delivery: number;
    van_time_in_use: number;
    capacity_in_use: number;
    co2_kg: number;
    cost_total: number;
    cost_fuel: number;
    cost_per_delivery: number;
    payments: number;
    mean_price: number;
    orders_served_by_another_company: number;
    bids: number;
  };
  companies: {
    company: number;
    deliveries_made: number;
    own_orders: number;
    own_orders_delivered: number;
    own_orders_served_by_another_company: number;
    km: number;
    km_empty: number;
    van_time_in_use: number;
    capacity_in_use: number;
    revenue: number;
    cost: number;
    profit: number;
  }[];
  vans: {
    van: number;
    km: number;
    km_empty: number;
    van_time_in_use: number;
    capacity_in_use: number;
    co2_kg: number;
    deliveries: number;
  }[];
  series: {
    step_s: number;
    t: number[];
    released: number[];
    awarded: number[];
    delivered: number[];
    km_loaded: number[];
    km_empty: number[];
    cost_fuel: number[];
    cost_total: number[];
    co2_kg: number[];
    payments: number[];
    vans_driving: number[];
    vans_busy: number[];
    parcels_on_board: number[];
    by_company: {
      km: number[][];
      delivered: number[][];
    };
  };
  marketlab_summary: Record<string, unknown>;
}

export interface Roads {
  attribution: string;
  license: string;
  osm_timestamp: string;
  classes: string[];
  structures: string[];
  columns: ["class", "width_m", "structure", "xy"];
  roads: [number, number, number, number[]][];
}

export interface CityContext {
  attribution: string;
  license: string;
  green_kinds: string[];
  green_columns: ["kind", "xy", "holes"];
  green: [number, number[], number[]?][];
  water_columns: ["xy", "holes"];
  water: [number[], number[]?][];
  landmarks: {
    id: string;
    name: string;
    kind: string;
    lon: number;
    lat: number;
    height_m: number;
    elevation_m: number | null;
  }[];
}

export interface BuildingTile {
  attribution: string;
  license: string;
  tile: [number, number];
  bbox: [number, number, number, number];
  columns: ["height_m", "xy", "holes"];
  buildings: [number, number[], number[]?][];
}

export interface MarketData {
  trips: Trips;
  orders: Orders;
}

export interface Pack {
  manifest: Manifest;
  world: World;
  paths: Paths;
  city: {
    roads: Roads;
    context: CityContext;
    buildings: Partial<Record<string, BuildingTile>>;
  };
  kpis: Record<Market, Kpis>;
  events: Partial<Record<Market, MarketEvents>>;
  markets: Partial<Record<Market, MarketData>>;
}
