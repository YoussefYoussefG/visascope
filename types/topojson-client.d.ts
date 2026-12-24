declare module "topojson-client" {
  import type { Feature, FeatureCollection, Geometry } from "geojson";
  import type { GeometryObject, Topology } from "topojson-specification";

  export function feature(
    topology: Topology,
    object: GeometryObject
  ): FeatureCollection<Geometry> | Feature<Geometry>;
}
