declare module "topojson-client" {
  import type {
    Feature,
    FeatureCollection,
    Geometry,
    MultiLineString,
  } from "geojson";
  import type { GeometryObject, Topology } from "topojson-specification";

  export function feature(
    topology: Topology,
    object: GeometryObject
  ): FeatureCollection<Geometry> | Feature<Geometry>;

  export function mesh(
    topology: Topology,
    object: GeometryObject,
    filter?: (a: GeometryObject, b: GeometryObject) => boolean
  ): MultiLineString;
}
