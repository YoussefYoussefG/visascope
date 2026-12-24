import type { Feature, FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryObject, Topology } from "topojson-specification";
import worldAtlas from "world-atlas/countries-110m.json";
import { numericIdToIso3 } from "@/lib/countries";

export interface WorldCountryFeature {
  feature: Feature<Geometry>;
  iso3: string | null;
  geoName: string;
}

const rawTopology = worldAtlas as unknown as Topology & {
  objects: { countries: GeometryObject };
};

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
    return {
      feature: feat,
      iso3: numericIdToIso3(feat.id, geoName),
      geoName,
    };
  });

export const POLYGON_ISO3_SET: Set<string> = (() => {
  const set = new Set<string>();
  for (const item of WORLD_COUNTRY_FEATURES) {
    if (item.iso3) set.add(item.iso3);
  }
  return set;
})();
