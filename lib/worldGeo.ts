import { geoBounds, geoCentroid } from "d3-geo";
import type { Feature, FeatureCollection, Geometry, MultiLineString } from "geojson";
import { feature, mesh } from "topojson-client";
import type { GeometryObject, Topology } from "topojson-specification";
import worldAtlas from "world-atlas/countries-110m.json";
import { numericIdToIso3 } from "@/lib/countries";

export interface GeoBoundsBox {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
  wrapsAntimeridian: boolean;
}

export interface WorldCountryFeature {
  feature: Feature<Geometry>;
  iso3: string | null;
  geoName: string;
  bounds: GeoBoundsBox;
  centroid: [number, number];
}

const rawTopology = worldAtlas as unknown as Topology & {
  objects: { countries: GeometryObject };
};

const isNotAntarctica = (geom: GeometryObject | undefined) =>
  String((geom as { id?: string | number } | undefined)?.id ?? "") !== "010";

const countriesCollection = feature(
  rawTopology,
  rawTopology.objects.countries
) as FeatureCollection<Geometry>;

export const WORLD_COUNTRY_FEATURES: WorldCountryFeature[] = (
  countriesCollection.features ?? []
)
  .filter((feat) => String(feat.id ?? "") !== "010") // Exclude Antarctica
  .map((feat) => {
    const geoName =
      typeof feat.properties?.name === "string" && feat.properties.name.trim()
        ? feat.properties.name
        : "Unknown territory";
    const [[minLon, minLat], [maxLon, maxLat]] = geoBounds(feat);
    const wrapsAntimeridian =
      !Number.isFinite(minLon) ||
      !Number.isFinite(maxLon) ||
      minLon > maxLon ||
      maxLon - minLon > 170 ||
      minLat < -85 ||
      maxLat > 85;
    const centroidRaw = geoCentroid(feat);
    const centroid: [number, number] =
      Number.isFinite(centroidRaw[0]) && Number.isFinite(centroidRaw[1])
        ? centroidRaw
        : [0, 0];

    return {
      feature: feat,
      iso3: numericIdToIso3(feat.id, geoName),
      geoName,
      bounds: { minLon, maxLon, minLat, maxLat, wrapsAntimeridian },
      centroid,
    };
  });

export const WORLD_BORDERS_MESH: MultiLineString = mesh(
  rawTopology,
  rawTopology.objects.countries,
  (a, b) => isNotAntarctica(a) && isNotAntarctica(b)
);

export const POLYGON_ISO3_SET: Set<string> = (() => {
  const set = new Set<string>();
  for (const item of WORLD_COUNTRY_FEATURES) {
    if (item.iso3) set.add(item.iso3);
  }
  return set;
})();

export const WORLD_FEATURE_BY_ISO3: Map<string, WorldCountryFeature> = (() => {
  const map = new Map<string, WorldCountryFeature>();
  for (const item of WORLD_COUNTRY_FEATURES) {
    if (item.iso3 && !map.has(item.iso3)) {
      map.set(item.iso3, item);
    }
  }
  return map;
})();
