// How see-through each of a map's area layers is, from 0 to 1
export interface LayerOpacities {
  census: number;
  hawaiianHomelands: number;
  countyBoundaries: number;
}

export interface MapState {
  id: string;
  title: string;
  // The indicator's key, "" for none; metric2 is the comparison indicator's key
  metric: string;
  metric2?: string;
  bivariateColorScheme?: string;
  visible: boolean;
  colorScheme: string;
  baseMap: string;
  opacities: LayerOpacities;
  activeFeature?: {
    geoid: string;
  };
}

export type ReliabilityTier = "reliable" | "usable" | "caution" | "severe" | "unreliable" | "neutral" | "no_data";

export interface Reliability {
  label: string;
  tier: ReliabilityTier;
}

export interface MetricValue {
  absolute: number | null;
  margin_of_error: number | null;
  percentage: number | null;
  moe_percentage_points: number | null;
  reliability: Reliability;
  moe_derived: boolean | null;
}

export interface GeographyMetadata {
  name: string | null;
  block_group: string | null;
  census_tract: string | null;
  county: string | null;
  population: number | null;
}

export type GeographiesData = Record<string, GeographyMetadata>;

export interface BlockGroupProperties {
  objectid: number;
  geoid20: string;
  aland20: number;
  awater20: number;
  pop20: number;
  st_areasha: number;
  st_perimet: number;
}

export interface HawaiianHomelandProperties {
  GEOID: string;
  NAME: string;
}

export interface CountyBoundariesProperties {
  NAME20: string;
  POP20: number;
}

// Where a layer's data comes from, as the "metadata" field of the layer files: author, title and
// period for the short source line, then the source's own citation where it gives one, else the
// publisher for an APA citation
export type LayerMetadata = {
  author: string;
  title: string;
  period: string;
  note?: string;
  link?: string;
} & ({ citation: string } | { publisher: string });

// A layer file's "metadata" field: a layer's is complete (the layer check makes sure), a sub-layer's
// holds only what differs from its layer's
export type LayerFileMetadata = Partial<LayerMetadata>;

// Exact source values to replace when displaying a layer property
export type LayerDisplayValues = Record<string, Record<string, string>>;

// A point layer as written in config/layers/points.json (the fields the app reads)
export interface PointLayerConfig {
  id: string;
  name: string;
  description?: string;
  exportable?: boolean;
  displayValues?: LayerDisplayValues;
  // Where its data comes from
  metadata?: LayerFileMetadata;
  icon: string;
  color: string;
  // The map file is point_data/<file>.geojson
  file: string;
  clusterStrategy?: "markercluster" | "supercluster";
  // Properties that together identify one point in this layer's file
  idFields: string[];
  // title: the column whose value heads the popup and names the point; fields: columns shown under hand-written labels
  popup: {
    title: string;
    fields?: { key: string; label: string }[];
  };
  // Switched off: kept in the file, left out of the app
  off?: boolean;
}

// A line or polygon layer or sub-layer as written in config/layers/lines.json and polygons.json
// (the fields the app reads)
export interface SubHazardLayerConfig {
  id: string;
  name: string;
  description?: string;
  exportable?: boolean;
  displayValues?: LayerDisplayValues;
  // Where its data comes from; a sub-layer's holds only what differs from its layer's
  metadata?: LayerFileMetadata;
  color: string;
  // Map tiles are hazards/<file>.pmtiles, whose layer is also named <file>
  file?: string;
  // title: the column whose value heads the popup; fields: columns shown under hand-written labels
  popup?: {
    title?: string;
    fields?: { key: string; label: string }[];
  };
  // Switched off: kept in the file, left out of the app
  off?: boolean;
}

export interface HazardLayerConfig extends SubHazardLayerConfig {
  icon?: string;
  subLayers?: SubHazardLayerConfig[];
}

// A raster layer or sub-layer as written in config/layers/rasters.json (the fields the app reads)
export interface SubRasterLayerConfig {
  id: string;
  name: string;
  description?: string;
  exportable?: boolean;
  // Where its data comes from; a sub-layer's holds only what differs from its layer's
  metadata?: LayerFileMetadata;
  color?: string;
  // TiTiler built-in colormap name; set on every layer that has a file
  colormap?: string;
  // Shown on the map legend, popup and table
  units: string;
  opacity: number;
  // Switched off: kept in the file, left out of the app
  off?: boolean;
}

export interface RasterLayerConfig extends SubRasterLayerConfig {
  icon?: string;
  subLayers?: SubRasterLayerConfig[];
}

export interface RasterInfo {
  min: number;
  max: number;
  // [[south, west], [north, east]]
  bounds: [[number, number], [number, number]];
}

// A raster the tile server draws: a layer from config/layers/rasters.json by id, or one HCDP
// selection and date (datatype, period, date, and aggregation / production / timescale if it has one)
export type RasterSource =
  | { kind: "cog"; id: string }
  | { kind: "hcdp"; params: Record<string, string> };

export interface AreaResult {
  geoid: string;
  name: string | null;
  population: number | null;
  [key: string]: number | string | null;
}

// A dataset's table as the server sends it: its columns, then one row per area with its cells in column order
export interface TableColumn {
  heading: string;
  type: "number" | "text";
}

export interface TableRow {
  geoid: string;
  cells: (string | number | null)[];
}

export interface DatasetTable {
  columns: TableColumn[];
  rows: TableRow[];
}

// A column's allowed values, both ends included; no max means no upper limit
export interface ValueRange {
  min: number;
  max?: number;
}

// Block groups or Homelands within each column's range
export interface AreaCriteria {
  homelands: boolean;
  ranges: Record<string, ValueRange>;
}

// Whether a metric is shown as its percentage or as its count, as the server says
export type MetricKind = "percentage" | "count";

// A metric the app looks up: its dataset, its name in the data, and whether it's shown as a percentage or a count
export interface CatalogMetric {
  dataset: string;
  name: string;
  kind: MetricKind;
}

// Every metric the app looks up, by its key (also its filter column's name)
export type MetricCatalog = Record<string, CatalogMetric>;

export interface CatalogDataset {
  label: string;
  hawaiian_homelands: boolean;
  // 'census', 'point' or 'raster'
  source_type: string;
  // The map layer a point or raster dataset belongs to; null for census
  layer_id: string | null;
  // A census table's citation, in the Census Bureau's recommended form
  metadata?: Extract<LayerMetadata, { citation: string }> | null;
}

export type DatasetCatalog = Record<string, CatalogDataset>;
