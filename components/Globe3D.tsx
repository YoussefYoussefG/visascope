"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  geoContains,
  geoGraticule10,
  geoOrthographic,
  geoPath,
} from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { useLocale } from "@/components/LocaleProvider";
import { getCountryCoordinates, getCountryMeta } from "@/lib/countries";
import { VISA_CATEGORIES } from "@/lib/utils";
import {
  WORLD_BORDERS_MESH,
  WORLD_COUNTRY_FEATURES,
  WORLD_FEATURE_BY_ISO3,
} from "@/lib/worldGeo";
import type { VisaCategory, VisaDestinationItem } from "@/types/database";

type FilterCategory = "all" | Exclude<VisaCategory, "own_country">;

export interface GlobeTooltipPayload {
  x: number;
  y: number;
  iso3: string;
  iso2: string | null;
  name: string;
  category: VisaCategory | "unknown";
  detail: string;
  clickable: boolean;
  grantedVia?: string;
  areaKm2: number | null;
  capital: string | null;
  subregion: string | null;
}

export interface ShuffleRequest {
  iso3: string;
  nonce: number;
}

interface Globe3DProps {
  passportIso3: string;
  destinations: VisaDestinationItem[];
  destinationMap: Map<string, VisaDestinationItem>;
  smallCountryMarkers: Array<{ dest: VisaDestinationItem; coords: [number, number] }>;
  activeCategory: FilterCategory;
  isDark: boolean;
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
  resetSignal: number;
  autoRotate: boolean;
  onAutoRotatePause: () => void;
  onSelectCountry: (iso3: string) => void;
  onTooltipChange: (tooltip: GlobeTooltipPayload | null) => void;
  onTouchInspect?: (tooltip: GlobeTooltipPayload | null) => void;
  spotlightIso3: string | null;
  shuffleRequest: ShuffleRequest | null;
  onShuffleLanded?: (iso3: string) => void;
  grantedBy?: Record<string, string>;
  minZoom: number;
  maxZoom: number;
}

interface ColorBucket {
  color: string;
  collection: FeatureCollection<Geometry>;
}

interface ShuffleAnimation {
  iso3: string;
  startTime: number;
  duration: number;
  startLon: number;
  deltaLon: number;
  startLat: number;
  endLat: number;
  startZoom: number;
  endZoom: number;
}

interface MarkerWithVector {
  dest: VisaDestinationItem;
  coords: [number, number];
  vx: number;
  vy: number;
  vz: number;
}

const GRATICULE = geoGraticule10();
const DEG_TO_RAD = Math.PI / 180;
const MIN_VISIBLE_DOT = 0.03;

// Offscreen sphere cache dimensions (radius 212 inside 512px leaves room for halo glow)
const CACHE_SIZE = 512;
const CACHE_CENTER = CACHE_SIZE / 2;
const CACHE_RADIUS = 212;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function shortestLonDelta(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

function getBaseFillColor(
  iso3: string | null,
  category: VisaCategory | "unknown",
  passportIso3: string,
  activeCategory: FilterCategory,
  isDark: boolean
): string {
  if (iso3 === "ATA") {
    if (activeCategory !== "all") {
      return isDark ? "#263449" : "#e2ebf5";
    }
    return isDark ? "#4a6180" : "#e6f0fa";
  }
  if (!iso3 || category === "unknown") {
    return isDark ? "#334155" : "#cbd5e1";
  }
  if (iso3 === passportIso3 || category === "own_country") {
    return VISA_CATEGORIES.own_country.hex;
  }
  if (activeCategory !== "all" && category !== activeCategory) {
    return isDark ? "#1e293b" : "#e2e8f0";
  }
  return VISA_CATEGORIES[category].hex;
}

function getHoverFillColor(
  iso3: string | null,
  category: VisaCategory | "unknown",
  passportIso3: string,
  activeCategory: FilterCategory,
  isDark: boolean
): string {
  if (iso3 === "ATA") {
    return isDark ? "#6482a8" : "#cfe3f7";
  }
  if (!iso3 || category === "unknown") {
    return isDark ? "#475569" : "#94a3b8";
  }
  if (iso3 === passportIso3 || category === "own_country") {
    return VISA_CATEGORIES.own_country.hoverHex;
  }
  if (activeCategory !== "all" && category !== activeCategory) {
    return isDark ? "#334155" : "#cbd5e1";
  }
  return VISA_CATEGORIES[category].hoverHex;
}

function clampTooltipPosition(
  rawX: number,
  rawY: number,
  width: number,
  height: number
): { x: number; y: number } {
  const tooltipWidth = 236;
  const tooltipHeight = 132;
  const x = Math.max(12, Math.min(rawX + 14, width - tooltipWidth - 12));
  const y =
    rawY > height - tooltipHeight - 20
      ? Math.max(12, rawY - tooltipHeight - 12)
      : Math.max(12, rawY + 14);
  return { x, y };
}

function createOffscreenLayers(dark: boolean): {
  backdrop: HTMLCanvasElement;
  lighting: HTMLCanvasElement;
} {
  // 1. Halo glow + shaded ocean sphere
  const backdrop = document.createElement("canvas");
  backdrop.width = CACHE_SIZE;
  backdrop.height = CACHE_SIZE;
  const bCtx = backdrop.getContext("2d");
  if (bCtx) {
    const haloGradient = bCtx.createRadialGradient(
      CACHE_CENTER,
      CACHE_CENTER,
      CACHE_RADIUS * 0.88,
      CACHE_CENTER,
      CACHE_CENTER,
      CACHE_RADIUS * 1.18
    );
    if (dark) {
      haloGradient.addColorStop(0, "rgba(99, 102, 241, 0.24)");
      haloGradient.addColorStop(0.55, "rgba(56, 189, 248, 0.10)");
      haloGradient.addColorStop(1, "rgba(11, 18, 32, 0)");
    } else {
      haloGradient.addColorStop(0, "rgba(99, 102, 241, 0.14)");
      haloGradient.addColorStop(0.55, "rgba(56, 189, 248, 0.08)");
      haloGradient.addColorStop(1, "rgba(241, 245, 249, 0)");
    }
    bCtx.beginPath();
    bCtx.arc(CACHE_CENTER, CACHE_CENTER, CACHE_RADIUS * 1.18, 0, Math.PI * 2);
    bCtx.fillStyle = haloGradient;
    bCtx.fill();

    const oceanGradient = bCtx.createRadialGradient(
      CACHE_CENTER - CACHE_RADIUS * 0.3,
      CACHE_CENTER - CACHE_RADIUS * 0.3,
      CACHE_RADIUS * 0.08,
      CACHE_CENTER,
      CACHE_CENTER,
      CACHE_RADIUS
    );
    if (dark) {
      oceanGradient.addColorStop(0, "#192946");
      oceanGradient.addColorStop(0.6, "#0f1c33");
      oceanGradient.addColorStop(1, "#091122");
    } else {
      oceanGradient.addColorStop(0, "#f8fbff");
      oceanGradient.addColorStop(0.65, "#e6effa");
      oceanGradient.addColorStop(1, "#d0e0f3");
    }
    bCtx.beginPath();
    bCtx.arc(CACHE_CENTER, CACHE_CENTER, CACHE_RADIUS, 0, Math.PI * 2);
    bCtx.fillStyle = oceanGradient;
    bCtx.fill();
  }

  // 2. Specular highlight & limb darkening overlay
  const lighting = document.createElement("canvas");
  lighting.width = CACHE_SIZE;
  lighting.height = CACHE_SIZE;
  const lCtx = lighting.getContext("2d");
  if (lCtx) {
    lCtx.beginPath();
    lCtx.arc(CACHE_CENTER, CACHE_CENTER, CACHE_RADIUS, 0, Math.PI * 2);
    lCtx.clip();

    const lightGradient = lCtx.createRadialGradient(
      CACHE_CENTER - CACHE_RADIUS * 0.34,
      CACHE_CENTER - CACHE_RADIUS * 0.34,
      CACHE_RADIUS * 0.05,
      CACHE_CENTER,
      CACHE_CENTER,
      CACHE_RADIUS
    );
    if (dark) {
      lightGradient.addColorStop(0, "rgba(255, 255, 255, 0.14)");
      lightGradient.addColorStop(0.45, "rgba(255, 255, 255, 0.01)");
      lightGradient.addColorStop(0.82, "rgba(2, 6, 23, 0.06)");
      lightGradient.addColorStop(1, "rgba(2, 6, 23, 0.32)");
    } else {
      lightGradient.addColorStop(0, "rgba(255, 255, 255, 0.28)");
      lightGradient.addColorStop(0.42, "rgba(255, 255, 255, 0)");
      lightGradient.addColorStop(0.82, "rgba(15, 23, 42, 0.03)");
      lightGradient.addColorStop(1, "rgba(15, 23, 42, 0.16)");
    }
    lCtx.fillStyle = lightGradient;
    lCtx.fillRect(0, 0, CACHE_SIZE, CACHE_SIZE);
  }

  return { backdrop, lighting };
}

export function Globe3D({
  passportIso3,
  destinations,
  destinationMap,
  smallCountryMarkers,
  activeCategory,
  isDark,
  zoom,
  onZoomChange,
  resetSignal,
  autoRotate,
  onAutoRotatePause,
  onSelectCountry,
  onTooltipChange,
  onTouchInspect,
  spotlightIso3,
  shuffleRequest,
  onShuffleLanded,
  grantedBy,
  minZoom,
  maxZoom,
}: Globe3DProps) {
  const { dict, getCountryName, translateRegion, formatRequirement } = useLocale();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const hoverRafRef = useRef<number | null>(null);
  const dragRafRef = useRef<number | null>(null);
  const pendingHoverRef = useRef<{ x: number; y: number } | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(zoom);
  const isPinchingRef = useRef<boolean>(false);
  const isCoarseRef = useRef<boolean>(false);
  const lastFrameTimeRef = useRef<number>(0);
  const lastEmittedZoomRef = useRef<number>(zoom);
  const lastShuffleNonceRef = useRef<number | null>(null);
  const wasMovingRef = useRef<boolean>(false);
  const cacheRef = useRef<{
    isDark: boolean;
    backdrop: HTMLCanvasElement;
    lighting: HTMLCanvasElement;
  } | null>(null);
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 0,
    height: 0,
    dpr: 1,
  });

  // Precompute unit sphere vectors for markers so hemisphere visibility is a fast dot product
  const markersWithVectors = useMemo<MarkerWithVector[]>(() => {
    return smallCountryMarkers.map(({ dest, coords }) => {
      const lon = coords[0] * DEG_TO_RAD;
      const lat = coords[1] * DEG_TO_RAD;
      const cosLat = Math.cos(lat);
      return {
        dest,
        coords,
        vx: cosLat * Math.cos(lon),
        vy: cosLat * Math.sin(lon),
        vz: Math.sin(lat),
      };
    });
  }, [smallCountryMarkers]);

  // Pre-group all 168 country polygons into ~5-6 color buckets so fill() runs ~6 times per frame
  const colorBuckets = useMemo<ColorBucket[]>(() => {
    const grouped = new Map<string, Feature<Geometry>[]>();
    for (let i = 0; i < WORLD_COUNTRY_FEATURES.length; i++) {
      const item = WORLD_COUNTRY_FEATURES[i];
      const dest = item.iso3 ? destinationMap.get(item.iso3) : undefined;
      const category: VisaCategory | "unknown" =
        item.iso3 === passportIso3 ? "own_country" : (dest?.category ?? "unknown");
      const color = getBaseFillColor(
        item.iso3,
        category,
        passportIso3,
        activeCategory,
        isDark
      );
      let list = grouped.get(color);
      if (!list) {
        list = [];
        grouped.set(color, list);
      }
      list.push(item.feature);
    }
    return Array.from(grouped.entries()).map(([color, features]) => ({
      color,
      collection: { type: "FeatureCollection", features },
    }));
  }, [destinationMap, passportIso3, activeCategory, isDark]);

  // Mutable physics & interaction state (keeps 60fps rotation completely off React state)
  const stateRef = useRef<{
    rotLon: number;
    rotLat: number;
    velLon: number;
    velLat: number;
    targetRot: [number, number] | null;
    shuffleAnim: ShuffleAnimation | null;
    currentZoom: number;
    targetZoom: number;
    hoveredIso3: string | null;
    dragging: boolean;
    pointerId: number | null;
    pointerDownX: number;
    pointerDownY: number;
    lastPointerX: number;
    lastPointerY: number;
    lastMoveTime: number;
    dragMoved: boolean;
  }>({
    rotLon: -30,
    rotLat: -24,
    velLon: 0,
    velLat: 0,
    targetRot: null,
    shuffleAnim: null,
    currentZoom: zoom,
    targetZoom: zoom,
    hoveredIso3: null,
    dragging: false,
    pointerId: null,
    pointerDownX: 0,
    pointerDownY: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    lastMoveTime: 0,
    dragMoved: false,
  });

  // Latest props ref so animation loop & listeners never go stale
  const propsRef = useRef({
    passportIso3,
    destinations,
    destinationMap,
    smallCountryMarkers,
    markersWithVectors,
    colorBuckets,
    activeCategory,
    isDark,
    autoRotate,
    spotlightIso3,
    onAutoRotatePause,
    onZoomChange,
    onSelectCountry,
    onTooltipChange,
    onTouchInspect,
    onShuffleLanded,
    grantedBy,
    minZoom,
    maxZoom,
    dict,
    getCountryName,
    translateRegion,
    formatRequirement,
  });

  useEffect(() => {
    propsRef.current = {
      passportIso3,
      destinations,
      destinationMap,
      smallCountryMarkers,
      markersWithVectors,
      colorBuckets,
      activeCategory,
      isDark,
      autoRotate,
      spotlightIso3,
      onAutoRotatePause,
      onZoomChange,
      onSelectCountry,
      onTooltipChange,
      onTouchInspect,
      onShuffleLanded,
      grantedBy,
      minZoom,
      maxZoom,
      dict,
      getCountryName,
      translateRegion,
      formatRequirement,
    };
  });

  const drawRef = useRef<(isMoving?: boolean) => void>(() => {});
  const startLoopRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const projection = geoOrthographic().clipAngle(90);
    const path = geoPath(projection, ctx);

    const ensureCache = (dark: boolean) => {
      if (!cacheRef.current || cacheRef.current.isDark !== dark) {
        const layers = createOffscreenLayers(dark);
        cacheRef.current = { isDark: dark, ...layers };
      }
      return cacheRef.current;
    };

    const draw = (isMoving = false) => {
      const { width, height, dpr } = sizeRef.current;
      if (width <= 0 || height <= 0) return;

      const s = stateRef.current;
      const p = propsRef.current;
      const dark = p.isDark;
      const layers = ensureCache(dark);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const baseRadius = Math.min(width, height) * 0.44;
      const radius = baseRadius * s.currentZoom;

      const isCoarse = isCoarseRef.current;

      // Adaptive resampling: faster during motion (especially on mobile), razor-sharp when settled
      projection
        .translate([cx, cy])
        .scale(radius)
        .rotate([s.rotLon, s.rotLat, 0])
        .precision(isMoving ? (isCoarse ? 2.6 : 1.2) : 0.4);

      // Map cached 512px canvas (sphere radius 212) onto live canvas radius
      const stampSize = (CACHE_SIZE / CACHE_RADIUS) * radius;
      const stampX = cx - stampSize / 2;
      const stampY = cy - stampSize / 2;

      // 1. Stamped atmospheric halo + shaded 3D ocean sphere
      ctx.drawImage(layers.backdrop, stampX, stampY, stampSize, stampSize);

      // 2. Curved latitude/longitude graticule (skip during active mobile motion for 60fps)
      if (!(isMoving && isCoarse)) {
        ctx.beginPath();
        path(GRATICULE);
        ctx.strokeStyle = dark
          ? "rgba(148, 163, 184, 0.14)"
          : "rgba(100, 116, 139, 0.16)";
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      // 3. Batched country fills (~5-6 fill calls instead of 168!)
      for (let i = 0; i < p.colorBuckets.length; i++) {
        const bucket = p.colorBuckets[i];
        ctx.beginPath();
        path(bucket.collection);
        ctx.fillStyle = bucket.color;
        ctx.fill();
      }

      // Single polygon hover fill override
      const hoveredItem = s.hoveredIso3
        ? WORLD_FEATURE_BY_ISO3.get(s.hoveredIso3)
        : undefined;
      if (hoveredItem) {
        const dest = hoveredItem.iso3
          ? p.destinationMap.get(hoveredItem.iso3)
          : undefined;
        const category: VisaCategory | "unknown" =
          hoveredItem.iso3 === p.passportIso3
            ? "own_country"
            : (dest?.category ?? "unknown");
        ctx.beginPath();
        path(hoveredItem.feature);
        ctx.fillStyle = getHoverFillColor(
          hoveredItem.iso3,
          category,
          p.passportIso3,
          p.activeCategory,
          dark
        );
        ctx.fill();
      }

      // 4. All country borders in 1 single TopoJSON mesh stroke
      const borderStroke = dark ? "#0f172a" : "#ffffff";
      const hoverStroke = dark ? "#f8fafc" : "#0f172a";
      ctx.beginPath();
      path(WORLD_BORDERS_MESH);
      ctx.strokeStyle = borderStroke;
      ctx.lineWidth = 0.55;
      ctx.stroke();

      // Overlay stroke for selected passport country
      const ownItem = WORLD_FEATURE_BY_ISO3.get(p.passportIso3);
      if (ownItem) {
        ctx.beginPath();
        path(ownItem.feature);
        ctx.strokeStyle = dark ? "#e0e7ff" : "#312e81";
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // Overlay stroke for spotlighted "Visit Me" destination polygon
      const spotlightItem = p.spotlightIso3
        ? WORLD_FEATURE_BY_ISO3.get(p.spotlightIso3)
        : undefined;
      if (spotlightItem) {
        ctx.beginPath();
        path(spotlightItem.feature);
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // Overlay stroke for hovered country
      if (hoveredItem) {
        ctx.beginPath();
        path(hoveredItem.feature);
        ctx.strokeStyle = hoverStroke;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // 5. Small islands & microstates markers on visible hemisphere (dot-product culled)
      const cLon = -s.rotLon * DEG_TO_RAD;
      const cLat = -s.rotLat * DEG_TO_RAD;
      const cosCLat = Math.cos(cLat);
      const cvx = cosCLat * Math.cos(cLon);
      const cvy = cosCLat * Math.sin(cLon);
      const cvz = Math.sin(cLat);

      for (let i = 0; i < p.markersWithVectors.length; i++) {
        const { dest, coords, vx, vy, vz } = p.markersWithVectors[i];
        if (vx * cvx + vy * cvy + vz * cvz <= MIN_VISIBLE_DOT) continue;

        const projected = projection(coords);
        if (!projected) continue;

        const iso3 = dest.destination_iso3;
        const isOwn = iso3 === p.passportIso3 || dest.category === "own_country";
        const isSpotlight = iso3 === p.spotlightIso3;
        const category: VisaCategory = isOwn ? "own_country" : dest.category;
        const isHovered = s.hoveredIso3 === iso3;
        const isHighlightedFilter =
          p.activeCategory !== "all" && category === p.activeCategory;
        const isDimmed =
          p.activeCategory !== "all" &&
          !isOwn &&
          !isSpotlight &&
          category !== p.activeCategory;
        const r = isSpotlight
          ? 6.0
          : isHovered
            ? 5.6
            : isHighlightedFilter
              ? 4.6
              : isOwn
                ? 5.2
                : 3.3;

        ctx.beginPath();
        ctx.arc(projected[0], projected[1], r, 0, Math.PI * 2);
        ctx.globalAlpha = isDimmed ? 0.35 : 0.96;
        ctx.fillStyle = isHovered
          ? getHoverFillColor(iso3, category, p.passportIso3, p.activeCategory, dark)
          : getBaseFillColor(iso3, category, p.passportIso3, p.activeCategory, dark);
        ctx.fill();
        ctx.strokeStyle = isSpotlight ? "#f59e0b" : isHovered ? hoverStroke : borderStroke;
        ctx.lineWidth = isSpotlight ? 2.2 : isHovered ? 1.5 : 0.9;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // 6. Glowing target beacon pin for spotlighted "Visit Me" country
      if (p.spotlightIso3) {
        const spotCoords =
          getCountryCoordinates(p.spotlightIso3) ?? spotlightItem?.centroid ?? null;
        if (spotCoords) {
          const sLon = spotCoords[0] * DEG_TO_RAD;
          const sLat = spotCoords[1] * DEG_TO_RAD;
          const sCosLat = Math.cos(sLat);
          const sDot =
            sCosLat * Math.cos(sLon) * cvx +
            sCosLat * Math.sin(sLon) * cvy +
            Math.sin(sLat) * cvz;
          if (sDot > MIN_VISIBLE_DOT) {
            const pt = projection(spotCoords);
            if (pt) {
              ctx.beginPath();
              ctx.arc(pt[0], pt[1], 12, 0, Math.PI * 2);
              ctx.strokeStyle = "rgba(245, 158, 11, 0.75)";
              ctx.lineWidth = 2;
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(pt[0], pt[1], 4.5, 0, Math.PI * 2);
              ctx.fillStyle = "#f59e0b";
              ctx.fill();
              ctx.strokeStyle = "#ffffff";
              ctx.lineWidth = 1.6;
              ctx.stroke();
            }
          }
        }
      }

      // 7. Stamped specular highlight & limb darkening overlay
      ctx.drawImage(layers.lighting, stampX, stampY, stampSize, stampSize);

      // 8. Crisp live vector sphere rim outline
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = dark
        ? "rgba(148, 163, 184, 0.25)"
        : "rgba(100, 116, 139, 0.28)";
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    const tick = (now: number) => {
      rafRef.current = null;
      const dt = lastFrameTimeRef.current
        ? Math.min((now - lastFrameTimeRef.current) / 1000, 0.05)
        : 1 / 60;
      lastFrameTimeRef.current = now;

      const s = stateRef.current;
      const p = propsRef.current;
      let keepGoing = false;
      let landedShuffleIso: string | null = null;

      if (s.shuffleAnim) {
        const anim = s.shuffleAnim;
        const t = clamp((now - anim.startTime) / anim.duration, 0, 1);
        const easeOutCubic = 1 - Math.pow(1 - t, 3);
        const smoothZoom = t * t * (3 - 2 * t);

        s.rotLon = anim.startLon + anim.deltaLon * easeOutCubic;
        s.rotLat = clamp(
          anim.startLat + (anim.endLat - anim.startLat) * easeOutCubic,
          -88,
          88
        );
        s.currentZoom = anim.startZoom + (anim.endZoom - anim.startZoom) * smoothZoom;
        s.targetZoom = s.currentZoom;

        if (t >= 1) {
          s.rotLon = anim.startLon + anim.deltaLon;
          s.rotLat = anim.endLat;
          s.currentZoom = anim.endZoom;
          s.targetZoom = anim.endZoom;
          landedShuffleIso = anim.iso3;
          s.shuffleAnim = null;
        } else {
          keepGoing = true;
        }
      } else {
        // Smooth zoom interpolation
        const zoomDiff = s.targetZoom - s.currentZoom;
        if (Math.abs(zoomDiff) > 0.002) {
          s.currentZoom += zoomDiff * Math.min(1, dt * 12);
          keepGoing = true;
        } else if (s.currentZoom !== s.targetZoom) {
          s.currentZoom = s.targetZoom;
        }

        if (s.targetRot) {
          const dLon = shortestLonDelta(s.rotLon, s.targetRot[0]);
          const dLat = s.targetRot[1] - s.rotLat;
          const factor = Math.min(1, dt * 6.5);
          if (Math.abs(dLon) > 0.08 || Math.abs(dLat) > 0.08) {
            s.rotLon += dLon * factor;
            s.rotLat = clamp(s.rotLat + dLat * factor, -88, 88);
            keepGoing = true;
          } else {
            s.rotLon = s.targetRot[0];
            s.rotLat = s.targetRot[1];
            s.targetRot = null;
          }
        } else if (!s.dragging) {
          if (Math.abs(s.velLon) > 0.08 || Math.abs(s.velLat) > 0.08) {
            s.rotLon += s.velLon * dt;
            s.rotLat = clamp(s.rotLat + s.velLat * dt, -88, 88);
            const damping = Math.exp(-5.2 * dt);
            s.velLon *= damping;
            s.velLat *= damping;
            keepGoing = true;
          } else {
            s.velLon = 0;
            s.velLat = 0;
            if (p.autoRotate && !s.hoveredIso3 && !document.hidden) {
              s.rotLon += 7.5 * dt;
              keepGoing = true;
            }
          }
        }
      }

      // Sync rounded zoom back to parent only when meaningfully changed
      const roundedZoom = Number(s.currentZoom.toFixed(2));
      if (Math.abs(roundedZoom - lastEmittedZoomRef.current) >= 0.05) {
        lastEmittedZoomRef.current = roundedZoom;
        p.onZoomChange(roundedZoom);
      }

      const isMoving = keepGoing || s.dragging;
      draw(isMoving);
      wasMovingRef.current = isMoving;

      if (landedShuffleIso) {
        lastEmittedZoomRef.current = Number(s.currentZoom.toFixed(2));
        p.onZoomChange(lastEmittedZoomRef.current);
        draw(false);
        p.onShuffleLanded?.(landedShuffleIso);
      }

      if (keepGoing && !document.hidden) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        lastFrameTimeRef.current = 0;
        if (wasMovingRef.current && !s.dragging) {
          wasMovingRef.current = false;
          draw(false);
        }
      }
    };

    const startLoop = () => {
      if (rafRef.current !== null || document.hidden) return;
      rafRef.current = window.requestAnimationFrame(tick);
    };

    drawRef.current = draw;
    startLoopRef.current = startLoop;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const isCoarse =
        window.matchMedia("(pointer: coarse)").matches || rect.width < 640;
      isCoarseRef.current = isCoarse;
      const dpr = Math.min(window.devicePixelRatio || 1, isCoarse ? 1.25 : 1.5);
      sizeRef.current = { width: rect.width, height: rect.height, dpr };
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      draw(false);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const handleVisibility = () => {
      if (document.hidden && rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        lastFrameTimeRef.current = 0;
      } else if (!document.hidden && (propsRef.current.autoRotate || stateRef.current.shuffleAnim)) {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // Non-passive wheel zoom listener so scrolling zooms globe instead of page
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const s = stateRef.current;
      const p = propsRef.current;
      s.shuffleAnim = null;
      const delta = -event.deltaY * 0.0014;
      const factor = Math.exp(delta);
      const next = clamp(s.targetZoom * factor, p.minZoom, p.maxZoom);
      s.targetZoom = next;
      const rounded = Number(next.toFixed(2));
      if (rounded !== lastEmittedZoomRef.current) {
        lastEmittedZoomRef.current = rounded;
        p.onZoomChange(rounded);
      }
      startLoop();
    };
    canvas.addEventListener("wheel", handleWheel, { passive: false });

    if (propsRef.current.autoRotate) {
      startLoop();
    }

    return () => {
      ro.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      canvas.removeEventListener("wheel", handleWheel);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (hoverRafRef.current !== null) {
        window.cancelAnimationFrame(hoverRafRef.current);
        hoverRafRef.current = null;
      }
      if (dragRafRef.current !== null) {
        window.cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }
    };
  }, []);

  // Sync external zoom button changes smoothly into targetZoom
  useEffect(() => {
    const s = stateRef.current;
    if (s.shuffleAnim) return;
    if (Math.abs(zoom - s.targetZoom) > 0.01) {
      s.targetZoom = clamp(zoom, minZoom, maxZoom);
      lastEmittedZoomRef.current = zoom;
      startLoopRef.current();
    }
  }, [zoom, minZoom, maxZoom]);

  // Smoothly fly to selected passport country (and on explicit reset)
  useEffect(() => {
    // Do not hijack an incoming "Visit Me" shuffle animation on mount
    if (shuffleRequest && shuffleRequest.nonce !== lastShuffleNonceRef.current) {
      return;
    }

    const coords =
      getCountryCoordinates(passportIso3) ??
      WORLD_FEATURE_BY_ISO3.get(passportIso3)?.centroid ??
      null;
    if (!coords) {
      drawRef.current(false);
      return;
    }

    const targetLon = -coords[0];
    const targetLat = clamp(-coords[1], -50, 50);
    const s = stateRef.current;
    s.shuffleAnim = null;
    s.velLon = 0;
    s.velLat = 0;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      s.rotLon = targetLon;
      s.rotLat = targetLat;
      s.targetRot = null;
      drawRef.current(false);
    } else {
      s.targetRot = [targetLon, targetLat];
      startLoopRef.current();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passportIso3, resetSignal]);

  // Smooth 360°+ shuffle-and-land animation for "Visit Me"
  useEffect(() => {
    if (!shuffleRequest) return;
    if (shuffleRequest.nonce === lastShuffleNonceRef.current) return;
    lastShuffleNonceRef.current = shuffleRequest.nonce;

    const iso3 = shuffleRequest.iso3;
    const coords =
      getCountryCoordinates(iso3) ?? WORLD_FEATURE_BY_ISO3.get(iso3)?.centroid ?? null;
    if (!coords) {
      propsRef.current.onShuffleLanded?.(iso3);
      return;
    }

    const endLon = -coords[0];
    const endLat = clamp(-coords[1], -55, 55);
    const endZoom = 1.35;
    const s = stateRef.current;
    s.targetRot = null;
    s.velLon = 0;
    s.velLat = 0;
    s.hoveredIso3 = null;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      s.rotLon = endLon;
      s.rotLat = endLat;
      s.currentZoom = endZoom;
      s.targetZoom = endZoom;
      lastEmittedZoomRef.current = endZoom;
      propsRef.current.onZoomChange(endZoom);
      drawRef.current(false);
      propsRef.current.onShuffleLanded?.(iso3);
      return;
    }

    s.shuffleAnim = {
      iso3,
      startTime: performance.now(),
      duration: 1350,
      startLon: s.rotLon,
      deltaLon: shortestLonDelta(s.rotLon, endLon) + 360,
      startLat: s.rotLat,
      endLat,
      startZoom: s.currentZoom,
      endZoom,
    };
    startLoopRef.current();
  }, [shuffleRequest]);

  // Redraw immediately on visual prop changes or autoRotate toggle
  useEffect(() => {
    drawRef.current(false);
    if (autoRotate) {
      startLoopRef.current();
    }
  }, [colorBuckets, isDark, autoRotate, smallCountryMarkers, spotlightIso3]);

  function hitTestAt(
    x: number,
    y: number
  ): {
    iso3: string | null;
    geoName: string;
  } | null {
    const { width, height } = sizeRef.current;
    if (width <= 0 || height <= 0) return null;

    const s = stateRef.current;
    const p = propsRef.current;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.44 * s.currentZoom;

    const dx = x - cx;
    const dy = y - cy;
    if (dx * dx + dy * dy > radius * radius * 1.02) {
      return null;
    }

    const projection = geoOrthographic()
      .clipAngle(90)
      .translate([cx, cy])
      .scale(radius)
      .rotate([s.rotLon, s.rotLat, 0]);

    // 1. Check small island / microstate markers first (easier to click/hover)
    const cLon = -s.rotLon * DEG_TO_RAD;
    const cLat = -s.rotLat * DEG_TO_RAD;
    const cosCLat = Math.cos(cLat);
    const cvx = cosCLat * Math.cos(cLon);
    const cvy = cosCLat * Math.sin(cLon);
    const cvz = Math.sin(cLat);
    let closestMarker: { dest: VisaDestinationItem; distSq: number } | null = null;
    const hitRadiusSq = isCoarseRef.current ? 18 * 18 : 11 * 11;

    for (let i = 0; i < p.markersWithVectors.length; i++) {
      const { dest, coords, vx, vy, vz } = p.markersWithVectors[i];
      if (vx * cvx + vy * cvy + vz * cvz <= MIN_VISIBLE_DOT) continue;
      const projected = projection(coords);
      if (!projected) continue;
      const mdx = x - projected[0];
      const mdy = y - projected[1];
      const distSq = mdx * mdx + mdy * mdy;
      if (distSq <= hitRadiusSq && (!closestMarker || distSq < closestMarker.distSq)) {
        closestMarker = { dest, distSq };
      }
    }

    if (closestMarker) {
      return {
        iso3: closestMarker.dest.destination_iso3,
        geoName: closestMarker.dest.destination_name,
      };
    }

    // 2. Invert pixel to [lon, lat] and reject ~98% of polygons via bounding boxes first
    const geoPoint = projection.invert?.([x, y]);
    if (!geoPoint || Number.isNaN(geoPoint[0]) || Number.isNaN(geoPoint[1])) {
      return null;
    }
    const [lon, lat] = geoPoint;

    for (let i = WORLD_COUNTRY_FEATURES.length - 1; i >= 0; i--) {
      const item = WORLD_COUNTRY_FEATURES[i];
      const b = item.bounds;
      if (lat < b.minLat || lat > b.maxLat) continue;
      if (!b.wrapsAntimeridian && (lon < b.minLon || lon > b.maxLon)) continue;
      if (geoContains(item.feature, geoPoint)) {
        return { iso3: item.iso3, geoName: item.geoName };
      }
    }

    return null;
  }

  function buildTooltipPayload(
    x: number,
    y: number,
    hit: { iso3: string | null; geoName: string }
  ): GlobeTooltipPayload {
    const p = propsRef.current;
    const { width, height } = sizeRef.current;
    const pos = clampTooltipPosition(x, y, width, height);
    const iso3 = hit.iso3;
    const dest = iso3 ? p.destinationMap.get(iso3) : undefined;
    const meta = iso3 ? getCountryMeta(iso3) : null;

    const isAntarctica = iso3 === "ATA";
    const category: VisaCategory | "unknown" =
      iso3 === p.passportIso3 ? "own_country" : (dest?.category ?? "unknown");
    const name = iso3
      ? p.getCountryName(iso3, dest?.destination_name ?? meta?.name ?? hit.geoName)
      : hit.geoName;
    const iso2 = dest?.destination_iso2 ?? meta?.iso2 ?? null;
    const detail = isAntarctica
      ? p.dict.antarcticDetail
      : dest
        ? p.formatRequirement(dest.category, dest.requirement, dest.days)
        : category === "own_country"
          ? p.dict.reqHomeCountry
          : p.dict.unavailable;
    const clickable = isAntarctica
      ? false
      : Boolean(iso3 && (dest || iso3 === p.passportIso3));

    return {
      x: pos.x,
      y: pos.y,
      iso3: iso3 ?? "—",
      iso2,
      name,
      category,
      detail,
      clickable,
      grantedVia: iso3 && p.grantedBy ? p.grantedBy[iso3] : undefined,
      areaKm2: meta?.areaKm2 ?? null,
      capital: meta?.capital ?? null,
      subregion: isAntarctica
        ? p.dict.antarcticSubregion
        : p.translateRegion(meta?.subregion ?? meta?.region),
    };
  }

  function emitTooltipForHit(
    x: number,
    y: number,
    hit: { iso3: string | null; geoName: string } | null
  ) {
    const p = propsRef.current;
    if (!hit) {
      p.onTooltipChange(null);
      return;
    }
    p.onTooltipChange(buildTooltipPayload(x, y, hit));
  }

  function scheduleDragDraw() {
    if (dragRafRef.current !== null) return;
    dragRafRef.current = window.requestAnimationFrame(() => {
      dragRafRef.current = null;
      drawRef.current(true);
    });
  }

  function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(event.pointerId);

    const pointers = activePointersRef.current;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    const s = stateRef.current;
    s.targetRot = null;
    s.shuffleAnim = null;
    s.velLon = 0;
    s.velLat = 0;

    // 2-finger pinch-to-zoom initialization
    if (pointers.size === 2) {
      const [a, b] = Array.from(pointers.values());
      pinchStartDistRef.current = Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1);
      pinchStartZoomRef.current = s.currentZoom;
      isPinchingRef.current = true;
      s.dragMoved = true;
      s.dragging = false;
      s.pointerId = null;
      propsRef.current.onTooltipChange(null);
      return;
    }

    if (pointers.size === 1) {
      isPinchingRef.current = false;
      s.dragging = true;
      s.pointerId = event.pointerId;
      s.pointerDownX = event.clientX;
      s.pointerDownY = event.clientY;
      s.lastPointerX = event.clientX;
      s.lastPointerY = event.clientY;
      s.lastMoveTime = performance.now();
      s.dragMoved = false;
    }
  }

  function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pointers = activePointersRef.current;
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }

    const s = stateRef.current;

    // Handle 2-finger pinch-to-zoom
    if (pointers.size >= 2 && pinchStartDistRef.current !== null) {
      const [a, b] = Array.from(pointers.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const scale = dist / pinchStartDistRef.current;
      const p = propsRef.current;
      const nextZoom = clamp(pinchStartZoomRef.current * scale, p.minZoom, p.maxZoom);
      s.currentZoom = nextZoom;
      s.targetZoom = nextZoom;
      const rounded = Number(nextZoom.toFixed(2));
      if (Math.abs(rounded - lastEmittedZoomRef.current) >= 0.05) {
        lastEmittedZoomRef.current = rounded;
        p.onZoomChange(rounded);
      }
      scheduleDragDraw();
      return;
    }

    if (s.dragging && s.pointerId === event.pointerId) {
      const dx = event.clientX - s.lastPointerX;
      const dy = event.clientY - s.lastPointerY;
      const now = performance.now();
      const dtSec = Math.max((now - s.lastMoveTime) / 1000, 0.008);

      const totalDist = Math.hypot(
        event.clientX - s.pointerDownX,
        event.clientY - s.pointerDownY
      );
      if (totalDist >= 6) {
        s.dragMoved = true;
        propsRef.current.onTooltipChange(null);
      }

      const sensitivity = 0.34 / Math.max(s.currentZoom, 0.8);
      const dLon = dx * sensitivity;
      const dLat = -dy * sensitivity;

      s.rotLon += dLon;
      s.rotLat = clamp(s.rotLat + dLat, -88, 88);

      // Exponentially smooth velocity for natural release inertia
      s.velLon = s.velLon * 0.45 + (dLon / dtSec) * 0.55;
      s.velLat = s.velLat * 0.45 + (dLat / dtSec) * 0.55;

      s.lastPointerX = event.clientX;
      s.lastPointerY = event.clientY;
      s.lastMoveTime = now;

      scheduleDragDraw();
      return;
    }

    // Never run hover raycasting on touch screens (eliminates wasted geoContains work)
    if (event.pointerType === "touch") return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Throttle hover hit-testing to at most once per animation frame
    pendingHoverRef.current = { x, y };
    if (hoverRafRef.current === null) {
      hoverRafRef.current = window.requestAnimationFrame(() => {
        hoverRafRef.current = null;
        const pos = pendingHoverRef.current;
        if (!pos || s.dragging) return;
        const hit = hitTestAt(pos.x, pos.y);
        const nextHoverIso = hit?.iso3 ?? null;
        if (nextHoverIso !== s.hoveredIso3) {
          s.hoveredIso3 = nextHoverIso;
          drawRef.current(Boolean(s.shuffleAnim || s.targetRot));
          if (!nextHoverIso && propsRef.current.autoRotate) {
            startLoopRef.current();
          }
        }
        emitTooltipForHit(pos.x, pos.y, hit);
      });
    }
  }

  function handlePointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const pointers = activePointersRef.current;
    pointers.delete(event.pointerId);

    if (canvas?.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    const s = stateRef.current;

    if (isPinchingRef.current) {
      if (pointers.size === 0) {
        isPinchingRef.current = false;
        pinchStartDistRef.current = null;
        lastEmittedZoomRef.current = Number(s.currentZoom.toFixed(2));
        propsRef.current.onZoomChange(lastEmittedZoomRef.current);
        drawRef.current(false);
      } else if (pointers.size === 1) {
        // Transition cleanly back to single-finger drag without jump
        const [[remainingId, pos]] = Array.from(pointers.entries());
        pinchStartDistRef.current = null;
        s.dragging = true;
        s.pointerId = remainingId;
        s.lastPointerX = pos.x;
        s.lastPointerY = pos.y;
        s.lastMoveTime = performance.now();
        s.velLon = 0;
        s.velLat = 0;
      }
      return;
    }

    if (!s.dragging || s.pointerId !== event.pointerId) return;

    const wasDrag = s.dragMoved;
    s.dragging = false;
    s.pointerId = null;

    if (!wasDrag && canvas) {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const hit = hitTestAt(x, y);

      if (event.pointerType === "touch" && propsRef.current.onTouchInspect) {
        s.hoveredIso3 = hit?.iso3 ?? null;
        propsRef.current.onTooltipChange(null);
        propsRef.current.onTouchInspect(hit ? buildTooltipPayload(x, y, hit) : null);
        drawRef.current(false);
        return;
      }

      const iso3 = hit?.iso3;
      if (iso3 && iso3 !== propsRef.current.passportIso3) {
        const dest = propsRef.current.destinationMap.get(iso3);
        if (dest) {
          propsRef.current.onTooltipChange(null);
          propsRef.current.onSelectCountry(iso3);
        }
      }
      drawRef.current(false);
    } else {
      s.velLon = clamp(s.velLon, -140, 140);
      s.velLat = clamp(s.velLat, -90, 90);
      startLoopRef.current();
    }
  }

  function handlePointerLeave() {
    pendingHoverRef.current = null;
    if (hoverRafRef.current !== null) {
      window.cancelAnimationFrame(hoverRafRef.current);
      hoverRafRef.current = null;
    }
    const s = stateRef.current;
    if (s.hoveredIso3 !== null) {
      s.hoveredIso3 = null;
      drawRef.current(false);
    }
    propsRef.current.onTooltipChange(null);
    if (propsRef.current.autoRotate) {
      startLoopRef.current();
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLCanvasElement>) {
    const s = stateRef.current;
    const p = propsRef.current;
    const step = 12;

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      s.shuffleAnim = null;
      s.targetRot = [s.rotLon + step, s.rotLat];
      p.onAutoRotatePause();
      startLoopRef.current();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      s.shuffleAnim = null;
      s.targetRot = [s.rotLon - step, s.rotLat];
      p.onAutoRotatePause();
      startLoopRef.current();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      s.shuffleAnim = null;
      s.targetRot = [s.rotLon, clamp(s.rotLat - step, -88, 88)];
      p.onAutoRotatePause();
      startLoopRef.current();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      s.shuffleAnim = null;
      s.targetRot = [s.rotLon, clamp(s.rotLat + step, -88, 88)];
      p.onAutoRotatePause();
      startLoopRef.current();
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      s.shuffleAnim = null;
      const next = clamp(Number((s.targetZoom * 1.25).toFixed(2)), p.minZoom, p.maxZoom);
      s.targetZoom = next;
      p.onZoomChange(next);
      startLoopRef.current();
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      s.shuffleAnim = null;
      const next = clamp(Number((s.targetZoom / 1.25).toFixed(2)), p.minZoom, p.maxZoom);
      s.targetZoom = next;
      p.onZoomChange(next);
      startLoopRef.current();
    } else if (event.key === "0" || event.key === "Home") {
      event.preventDefault();
      s.shuffleAnim = null;
      const coords =
        getCountryCoordinates(p.passportIso3) ??
        WORLD_FEATURE_BY_ISO3.get(p.passportIso3)?.centroid ??
        null;
      if (coords) {
        s.targetRot = [-coords[0], clamp(-coords[1], -50, 50)];
      }
      s.targetZoom = 1;
      p.onZoomChange(1);
      startLoopRef.current();
    }
  }

  return (
    <canvas
      ref={canvasRef}
      tabIndex={0}
      role="application"
      aria-label="Interactive 3D visa globe. Drag or use arrow keys to rotate, scroll or use plus and minus keys to zoom, click any country to select its passport."
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      className="block h-full w-full cursor-grab select-none active:cursor-grabbing"
      style={{ touchAction: "none" }}
    />
  );
}
