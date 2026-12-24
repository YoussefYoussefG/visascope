"use client";

import { useEffect, useRef } from "react";
import {
  geoContains,
  geoDistance,
  geoGraticule10,
  geoOrthographic,
  geoPath,
} from "d3-geo";
import { getCountryCoordinates, getCountryMeta } from "@/lib/countries";
import { formatRequirementDetail, VISA_CATEGORIES } from "@/lib/utils";
import { WORLD_COUNTRY_FEATURES } from "@/lib/worldGeo";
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
  subregion: string | null;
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
  grantedBy?: Record<string, string>;
  minZoom: number;
  maxZoom: number;
}

const GRATICULE = geoGraticule10();
const HALF_PI = Math.PI / 2;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function shortestLonDelta(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

function getFillColor(
  iso3: string | null,
  category: VisaCategory | "unknown",
  isHovered: boolean,
  passportIso3: string,
  activeCategory: FilterCategory,
  isDark: boolean
): string {
  const unmappedFill = isDark ? "#334155" : "#cbd5e1";
  if (!iso3 || category === "unknown") {
    return isHovered ? (isDark ? "#475569" : "#94a3b8") : unmappedFill;
  }

  const meta = VISA_CATEGORIES[category];
  if (iso3 === passportIso3 || category === "own_country") {
    return isHovered
      ? VISA_CATEGORIES.own_country.hoverHex
      : VISA_CATEGORIES.own_country.hex;
  }

  if (activeCategory !== "all" && category !== activeCategory) {
    return isDark ? "#1e293b" : "#e2e8f0";
  }

  return isHovered ? meta.hoverHex : meta.hex;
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
  grantedBy,
  minZoom,
  maxZoom,
}: Globe3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const lastEmittedZoomRef = useRef<number>(zoom);
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 0,
    height: 0,
    dpr: 1,
  });

  // Mutable physics & interaction state (keeps 60fps rotation completely off React state)
  const stateRef = useRef<{
    rotLon: number;
    rotLat: number;
    velLon: number;
    velLat: number;
    targetRot: [number, number] | null;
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

  // Store latest props inside a ref so rAF loop & event handlers never go stale
  const propsRef = useRef({
    passportIso3,
    destinations,
    destinationMap,
    smallCountryMarkers,
    activeCategory,
    isDark,
    autoRotate,
    onAutoRotatePause,
    onZoomChange,
    onSelectCountry,
    onTooltipChange,
    grantedBy,
    minZoom,
    maxZoom,
  });

  useEffect(() => {
    propsRef.current = {
      passportIso3,
      destinations,
      destinationMap,
      smallCountryMarkers,
      activeCategory,
      isDark,
      autoRotate,
      onAutoRotatePause,
      onZoomChange,
      onSelectCountry,
      onTooltipChange,
      grantedBy,
      minZoom,
      maxZoom,
    };
  });

  const drawRef = useRef<() => void>(() => {});
  const startLoopRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const projection = geoOrthographic().clipAngle(90);
    const path = geoPath(projection, ctx);

    const draw = () => {
      const { width, height, dpr } = sizeRef.current;
      if (width <= 0 || height <= 0) return;

      const s = stateRef.current;
      const p = propsRef.current;
      const dark = p.isDark;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const baseRadius = Math.min(width, height) * 0.44;
      const radius = baseRadius * s.currentZoom;

      projection
        .translate([cx, cy])
        .scale(radius)
        .rotate([s.rotLon, s.rotLat, 0]);

      // 1. Subtle atmospheric outer halo
      const haloGradient = ctx.createRadialGradient(
        cx,
        cy,
        radius * 0.88,
        cx,
        cy,
        radius * 1.18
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
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
      ctx.fillStyle = haloGradient;
      ctx.fill();

      // 2. Ocean sphere with spherical radial shading
      const oceanGradient = ctx.createRadialGradient(
        cx - radius * 0.3,
        cy - radius * 0.3,
        radius * 0.08,
        cx,
        cy,
        radius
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

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = oceanGradient;
      ctx.fill();

      // Clip interior layers strictly to the sphere disk
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // 3. Curved latitude/longitude graticule
      ctx.beginPath();
      path(GRATICULE);
      ctx.strokeStyle = dark
        ? "rgba(148, 163, 184, 0.14)"
        : "rgba(100, 116, 139, 0.16)";
      ctx.lineWidth = 0.5;
      ctx.stroke();

      // 4. Country polygons
      const borderStroke = dark ? "#0f172a" : "#ffffff";
      const hoverStroke = dark ? "#f8fafc" : "#0f172a";

      let hoveredFeature: (typeof WORLD_COUNTRY_FEATURES)[number] | null = null;

      for (let i = 0; i < WORLD_COUNTRY_FEATURES.length; i++) {
        const item = WORLD_COUNTRY_FEATURES[i];
        const iso3 = item.iso3;
        const dest = iso3 ? p.destinationMap.get(iso3) : undefined;
        const category: VisaCategory | "unknown" =
          iso3 === p.passportIso3 ? "own_country" : (dest?.category ?? "unknown");
        const isHovered = Boolean(iso3 && s.hoveredIso3 === iso3);
        const isOwn = iso3 === p.passportIso3 || category === "own_country";

        ctx.beginPath();
        path(item.feature);
        ctx.fillStyle = getFillColor(
          iso3,
          category,
          isHovered,
          p.passportIso3,
          p.activeCategory,
          dark
        );
        ctx.fill();

        if (isHovered) {
          hoveredFeature = item;
        } else {
          ctx.strokeStyle = isOwn ? (dark ? "#e0e7ff" : "#312e81") : borderStroke;
          ctx.lineWidth = isOwn ? 1.0 : 0.5;
          ctx.stroke();
        }
      }

      // Draw hovered country border on top so it stays crisp
      if (hoveredFeature) {
        ctx.beginPath();
        path(hoveredFeature.feature);
        ctx.strokeStyle = hoverStroke;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // 5. Small islands & microstates markers on visible hemisphere
      const centerGeo: [number, number] = [-s.rotLon, -s.rotLat];
      const maxVisibleAngle = HALF_PI - 0.03;

      for (let i = 0; i < p.smallCountryMarkers.length; i++) {
        const { dest, coords } = p.smallCountryMarkers[i];
        if (geoDistance(coords, centerGeo) >= maxVisibleAngle) continue;

        const projected = projection(coords);
        if (!projected) continue;

        const iso3 = dest.destination_iso3;
        const isOwn = iso3 === p.passportIso3 || dest.category === "own_country";
        const category: VisaCategory = isOwn ? "own_country" : dest.category;
        const isHovered = s.hoveredIso3 === iso3;
        const isHighlightedFilter =
          p.activeCategory !== "all" && category === p.activeCategory;
        const isDimmed =
          p.activeCategory !== "all" && !isOwn && category !== p.activeCategory;
        const r = isHovered ? 5.6 : isHighlightedFilter ? 4.6 : isOwn ? 5.2 : 3.3;

        ctx.beginPath();
        ctx.arc(projected[0], projected[1], r, 0, Math.PI * 2);
        ctx.globalAlpha = isDimmed ? 0.35 : 0.96;
        ctx.fillStyle = getFillColor(
          iso3,
          category,
          isHovered,
          p.passportIso3,
          p.activeCategory,
          dark
        );
        ctx.fill();
        ctx.strokeStyle = isHovered ? hoverStroke : borderStroke;
        ctx.lineWidth = isHovered ? 1.5 : 0.9;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // 6. Specular highlight & limb darkening for 3D spherical lighting
      const lightGradient = ctx.createRadialGradient(
        cx - radius * 0.34,
        cy - radius * 0.34,
        radius * 0.05,
        cx,
        cy,
        radius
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
      ctx.fillStyle = lightGradient;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      ctx.restore();

      // 7. Crisp sphere rim outline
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

      // Smooth zoom interpolation
      const zoomDiff = s.targetZoom - s.currentZoom;
      if (Math.abs(zoomDiff) > 0.002) {
        s.currentZoom += zoomDiff * Math.min(1, dt * 12);
        keepGoing = true;
      } else if (s.currentZoom !== s.targetZoom) {
        s.currentZoom = s.targetZoom;
      }

      // Sync rounded zoom back to parent only when meaningfully changed
      const roundedZoom = Number(s.currentZoom.toFixed(2));
      if (Math.abs(roundedZoom - lastEmittedZoomRef.current) >= 0.05) {
        lastEmittedZoomRef.current = roundedZoom;
        p.onZoomChange(roundedZoom);
      }

      if (s.targetRot) {
        const dLon = shortestLonDelta(s.rotLon, s.targetRot[0]);
        const dLat = s.targetRot[1] - s.rotLat;
        const factor = Math.min(1, dt * 6.5);
        if (Math.abs(dLon) > 0.08 || Math.abs(dLat) > 0.08) {
          s.rotLon += dLon * factor;
          s.rotLat = clamp(s.rotLat + dLat * factor, -78, 78);
          keepGoing = true;
        } else {
          s.rotLon = s.targetRot[0];
          s.rotLat = s.targetRot[1];
          s.targetRot = null;
        }
      } else if (!s.dragging) {
        if (Math.abs(s.velLon) > 0.08 || Math.abs(s.velLat) > 0.08) {
          s.rotLon += s.velLon * dt;
          s.rotLat = clamp(s.rotLat + s.velLat * dt, -78, 78);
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

      draw();

      if (keepGoing && !document.hidden) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        lastFrameTimeRef.current = 0;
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { width: rect.width, height: rect.height, dpr };
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      draw();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const handleVisibility = () => {
      if (document.hidden && rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        lastFrameTimeRef.current = 0;
      } else if (!document.hidden && propsRef.current.autoRotate) {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // Non-passive wheel zoom listener so scrolling zooms globe instead of page
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const s = stateRef.current;
      const p = propsRef.current;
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

    // Initial render / auto-spin kick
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
    };
  }, []);

  // Sync external zoom button changes smoothly into targetZoom
  useEffect(() => {
    const s = stateRef.current;
    if (Math.abs(zoom - s.targetZoom) > 0.01) {
      s.targetZoom = clamp(zoom, minZoom, maxZoom);
      lastEmittedZoomRef.current = zoom;
      startLoopRef.current();
    }
  }, [zoom, minZoom, maxZoom]);

  // Smoothly fly to selected passport country (and on explicit reset)
  useEffect(() => {
    const coords = getCountryCoordinates(passportIso3);
    if (!coords) {
      drawRef.current();
      return;
    }
    const targetLon = -coords[0];
    const targetLat = clamp(-coords[1], -50, 50);
    const s = stateRef.current;
    s.velLon = 0;
    s.velLat = 0;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      s.rotLon = targetLon;
      s.rotLat = targetLat;
      s.targetRot = null;
      drawRef.current();
    } else {
      s.targetRot = [targetLon, targetLat];
      startLoopRef.current();
    }
  }, [passportIso3, resetSignal]);

  // Redraw immediately on visual prop changes or autoRotate toggle
  useEffect(() => {
    drawRef.current();
    if (autoRotate) {
      startLoopRef.current();
    }
  }, [destinations, activeCategory, isDark, autoRotate, smallCountryMarkers]);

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
    const centerGeo: [number, number] = [-s.rotLon, -s.rotLat];
    const maxVisibleAngle = HALF_PI - 0.03;
    let closestMarker: { dest: VisaDestinationItem; distSq: number } | null = null;

    for (let i = 0; i < p.smallCountryMarkers.length; i++) {
      const { dest, coords } = p.smallCountryMarkers[i];
      if (geoDistance(coords, centerGeo) >= maxVisibleAngle) continue;
      const projected = projection(coords);
      if (!projected) continue;
      const mdx = x - projected[0];
      const mdy = y - projected[1];
      const distSq = mdx * mdx + mdy * mdy;
      if (distSq <= 11 * 11 && (!closestMarker || distSq < closestMarker.distSq)) {
        closestMarker = { dest, distSq };
      }
    }

    if (closestMarker) {
      return {
        iso3: closestMarker.dest.destination_iso3,
        geoName: closestMarker.dest.destination_name,
      };
    }

    // 2. Invert pixel to geographic [lon, lat] and test polygon containment
    const geoPoint = projection.invert?.([x, y]);
    if (!geoPoint || Number.isNaN(geoPoint[0]) || Number.isNaN(geoPoint[1])) {
      return null;
    }

    for (let i = WORLD_COUNTRY_FEATURES.length - 1; i >= 0; i--) {
      const item = WORLD_COUNTRY_FEATURES[i];
      if (geoContains(item.feature, geoPoint)) {
        return { iso3: item.iso3, geoName: item.geoName };
      }
    }

    return null;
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

    const { width, height } = sizeRef.current;
    const pos = clampTooltipPosition(x, y, width, height);
    const iso3 = hit.iso3;
    const dest = iso3 ? p.destinationMap.get(iso3) : undefined;
    const meta = iso3 ? getCountryMeta(iso3) : null;

    const category: VisaCategory | "unknown" =
      iso3 === p.passportIso3 ? "own_country" : (dest?.category ?? "unknown");
    const name = dest?.destination_name ?? meta?.name ?? hit.geoName;
    const iso2 = dest?.destination_iso2 ?? meta?.iso2 ?? null;
    const detail = dest
      ? formatRequirementDetail(dest.category, dest.requirement, dest.days)
      : category === "own_country"
        ? "Home passport country"
        : "Data unavailable";
    const clickable = Boolean(iso3 && (dest || iso3 === p.passportIso3));

    p.onTooltipChange({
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
      subregion: meta?.subregion ?? meta?.region ?? null,
    });
  }

  function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(event.pointerId);

    const s = stateRef.current;
    s.dragging = true;
    s.pointerId = event.pointerId;
    s.pointerDownX = event.clientX;
    s.pointerDownY = event.clientY;
    s.lastPointerX = event.clientX;
    s.lastPointerY = event.clientY;
    s.lastMoveTime = performance.now();
    s.dragMoved = false;
    s.targetRot = null;
    s.velLon = 0;
    s.velLat = 0;
  }

  function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const s = stateRef.current;

    if (s.dragging && s.pointerId === event.pointerId) {
      const dx = event.clientX - s.lastPointerX;
      const dy = event.clientY - s.lastPointerY;
      const now = performance.now();
      const dtSec = Math.max((now - s.lastMoveTime) / 1000, 0.008);

      const totalDist = Math.hypot(
        event.clientX - s.pointerDownX,
        event.clientY - s.pointerDownY
      );
      if (totalDist >= 5) {
        s.dragMoved = true;
        propsRef.current.onTooltipChange(null);
      }

      const sensitivity = 0.34 / Math.max(s.currentZoom, 0.8);
      const dLon = dx * sensitivity;
      const dLat = -dy * sensitivity;

      s.rotLon += dLon;
      s.rotLat = clamp(s.rotLat + dLat, -78, 78);

      // Exponentially smooth velocity for natural release inertia
      s.velLon = s.velLon * 0.45 + (dLon / dtSec) * 0.55;
      s.velLat = s.velLat * 0.45 + (dLat / dtSec) * 0.55;

      s.lastPointerX = event.clientX;
      s.lastPointerY = event.clientY;
      s.lastMoveTime = now;

      drawRef.current();
      return;
    }

    // Hover hit-testing when not dragging
    const hit = hitTestAt(x, y);
    const nextHoverIso = hit?.iso3 ?? null;
    if (nextHoverIso !== s.hoveredIso3) {
      s.hoveredIso3 = nextHoverIso;
      drawRef.current();
      if (!nextHoverIso && propsRef.current.autoRotate) {
        startLoopRef.current();
      }
    }
    emitTooltipForHit(x, y, hit);
  }

  function handlePointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const s = stateRef.current;
    if (!s.dragging || s.pointerId !== event.pointerId) return;

    if (canvas?.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    const wasDrag = s.dragMoved;
    s.dragging = false;
    s.pointerId = null;

    if (!wasDrag && canvas) {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const hit = hitTestAt(x, y);
      const iso3 = hit?.iso3;
      if (iso3 && iso3 !== propsRef.current.passportIso3) {
        const dest = propsRef.current.destinationMap.get(iso3);
        if (dest) {
          propsRef.current.onTooltipChange(null);
          propsRef.current.onSelectCountry(iso3);
        }
      }
    } else {
      // Gentle speed cap for inertia glide
      s.velLon = clamp(s.velLon, -140, 140);
      s.velLat = clamp(s.velLat, -90, 90);
      startLoopRef.current();
    }
  }

  function handlePointerLeave() {
    const s = stateRef.current;
    if (s.hoveredIso3 !== null) {
      s.hoveredIso3 = null;
      drawRef.current();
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
      s.targetRot = [s.rotLon + step, s.rotLat];
      p.onAutoRotatePause();
      startLoopRef.current();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      s.targetRot = [s.rotLon - step, s.rotLat];
      p.onAutoRotatePause();
      startLoopRef.current();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      s.targetRot = [s.rotLon, clamp(s.rotLat - step, -78, 78)];
      p.onAutoRotatePause();
      startLoopRef.current();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      s.targetRot = [s.rotLon, clamp(s.rotLat + step, -78, 78)];
      p.onAutoRotatePause();
      startLoopRef.current();
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      const next = clamp(Number((s.targetZoom * 1.25).toFixed(2)), p.minZoom, p.maxZoom);
      s.targetZoom = next;
      p.onZoomChange(next);
      startLoopRef.current();
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      const next = clamp(Number((s.targetZoom / 1.25).toFixed(2)), p.minZoom, p.maxZoom);
      s.targetZoom = next;
      p.onZoomChange(next);
      startLoopRef.current();
    } else if (event.key === "0" || event.key === "Home") {
      event.preventDefault();
      const coords = getCountryCoordinates(p.passportIso3);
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
