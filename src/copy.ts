import type { Market } from "./data/types";
import type { TableFigure } from "./sim/table";

export const PAGE_TITLE = "One delivery day, three market rules — Enlace";

export const MAP_REGION_LABEL = "City map";
export const PANEL_LABEL = "Comparison panel";

export const LOADING_CITY = "Loading the city…";
export const STILL_LOADING =
  "Still loading — this can take longer on a slow connection.";
export const LOAD_FAILED =
  "The day's data could not load. Check your connection, then reload the page.";
export const RELOAD = "Reload";
export const NO_3D =
  "This demo needs a browser with 3D graphics turned on. Try a current version of Chrome, Edge, Firefox or Safari.";

export const BRAND_NAME = "Enlace";

export const CLAIM =
  "Same delivery day, three market rules. Coordinating through a market cuts distance and empty running compared with each company working alone.";

export const ABOUT_LINK = "About this demo";
export const ABOUT_TITLE = "About this demo";
export const ABOUT_CLOSE = "Close";

export const RULE_NAMES: Record<Market, string> = {
  independent: "Independent operations",
  sharing: "Capacity sharing",
  auction: "Auction",
};

export const RULE_DESCRIPTIONS: Record<Market, string> = {
  independent:
    "Each company delivers its own orders with its own vans. No orders change hands.",
  sharing:
    "Each company keeps its own orders. A partner company takes one only when the owner cannot deliver it, or when the partner's cost is at least 20% lower. The order is then paid at the midpoint of the two costs. This rule is illustrative.",
  auction:
    "Every order is offered to all three companies. Each bids the price it would deliver for; the lowest bid wins, and the winner is paid the second-lowest bid.",
};

export const RULE_SWITCH_LABEL = "Market rule";

export const SHOWING_RULE = "Showing {rule}";

export const ILLUSTRATIVE =
  "The numbers are illustrative, not calibrated. Simulated with MarketLab {version}.";

export const VAN_UTILISATION_NOTE =
  "Van utilisation is the share of the vans' load capacity in use.";

export const COST_PER_DELIVERY_NOTE =
  "Cost per delivery is the day's operating cost, with the fleet paid all day, divided by the {deliveries} deliveries.";

export const SMALL_PRINT =
  "Change shown against independent operations. " +
  COST_PER_DELIVERY_NOTE +
  " " +
  VAN_UTILISATION_NOTE +
  " " +
  ILLUSTRATIVE;

export const CREDIT = "© OpenStreetMap contributors, Open Database License";
export const OSM_COPYRIGHT_URL = "https://www.openstreetmap.org/copyright";

export const ABOUT_INTRO =
  "The page plays one delivery day in Providencia and Las Condes, Santiago: three fictional companies, {vans} vans and {orders} orders over {hours} hours. The same day is played under three market rules. Only the rule changes.";

export const ABOUT_RULES_HEADING = "The three rules";

export const ABOUT_FIGURES_HEADING = "The figures";

export const ABOUT_FIGURES =
  "Distance driven, the share of it driven empty, van utilisation (the share of the vans' load capacity in use), emissions, and cost per delivery: the day's operating cost, with the fleet paid all day, divided by the {deliveries} deliveries.";

export const ABOUT_SOURCE_HEADING = "Where they come from";

export const ABOUT_SOURCE =
  "Every vehicle movement, delivery and figure comes from a MarketLab run of the same day under each rule; nothing is hand-edited.";

export const ABOUT_MAP_CREDIT = `Map data ${CREDIT}.`;

export const TABLE_ROW_LABELS: Record<TableFigure, string> = {
  km_total: "Distance driven",
  empty_distance_share: "Share of distance driven empty",
  capacity_in_use: "Van utilisation",
  co2_kg: "Emissions",
  cost_per_delivery: "Cost per delivery",
};

export const TABLE_UNITS: Partial<Record<TableFigure, string>> = {
  km_total: "km",
  co2_kg: "kg CO₂",
};

export const TABLE_COLUMN_HEADERS: Record<Market, string> = {
  independent: "Independent",
  sharing: RULE_NAMES.sharing,
  auction: RULE_NAMES.auction,
};

export const CAMERA_CONTROLS_LABEL = "Camera";
export const CAMERA_WHOLE = "Whole area";
export const CAMERA_CLOSER = "Closer view";

export const LEGEND_LABEL = "Legend";
export const LEGEND_OTHER_COMPANY = "Delivered by another company";
export const LEGEND_PENDING = "Not yet delivered";

export const ON_THE_MAP = "On the map";
export const INFO_MARK = "ⓘ";
export const EXPLAIN_FIGURE = "What {figure} means";

export const PLAY = "Play";
export const PAUSE = "Pause";
export const REPLAY = "Replay";
export const RESTART = "Restart";
export const PLAY_GLYPH = "▶";
export const PAUSE_GLYPH = "❚❚";
export const RESTART_GLYPH = "↺";
export const TIMELINE_LABEL = "Time of day";
export const SPEED_LABEL = "Playback speed";
export const SPEED_OPTION = "{factor}× · {minutes} min day";
export const DAY_COMPLETE = "{clock} · Day complete";
export const PLAYBACK_LABEL = "Playback";

export function fillTemplate(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    if (!(key in values)) {
      throw new Error(`fillTemplate: no value for placeholder "{${key}}"`);
    }
    return values[key];
  });
}
