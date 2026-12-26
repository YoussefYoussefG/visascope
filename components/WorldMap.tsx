"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import dynamic from "next/dynamic";
import {
  ComposableMap,
  Geographies,
  Geography,
  Graticule,
  Marker,
  Sphere,
  ZoomableGroup,
} from "react-simple-maps";
import {
  ArrowRight,
  Dices,
  Globe,
  Landmark,
  Loader2,
  Map as MapIcon,
  Maximize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import worldAtlas from "world-atlas/countries-110m.json";
import type { GlobeTooltipPayload, ShuffleRequest } from "@/components/Globe3D";

const Globe3D = dynamic(
  () => import("@/components/Globe3D").then((mod) => mod.Globe3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-500 dark:bg-[#0b1220] dark:text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-500" aria-hidden="true" />
      </div>
    ),
  }
);
import { useLocale } from "@/components/LocaleProvider";
import { useTheme } from "@/components/ThemeProvider";
import {
  formatAreaKm2,
  getCountryCoordinates,
  getCountryMeta,
  iso2ToFlagEmoji,
  numericIdToIso3,
} from "@/lib/countries";
import { cn, VISA_CATEGORIES } from "@/lib/utils";
import { POLYGON_ISO3_SET } from "@/lib/worldGeo";
import type { VisaCategory, VisaDestinationItem } from "@/types/database";

type FilterCategory = "all" | Exclude<VisaCategory, "own_country">;
type MapViewMode = "2d" | "3d";

interface WorldMapProps {
  passportIso3: string;
  destinations: VisaDestinationItem[];
  activeCategory: FilterCategory;
  onSelectCountry: (iso3: string) => void;
  grantedBy?: Record<string, string>;
}

interface TooltipState {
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

interface GeoFeature {
  rsmKey: string;
  id?: string | number;
  properties?: { name?: string };
}

const DEFAULT_CENTER: [number, number] = [10, 8];
const DEFAULT_ZOOM = 1;
const MIN_ZOOM = 1;
const MAX_ZOOM = 6;

const LEGEND_ITEMS: Array<{ key: VisaCategory; label: string }> = [
  { key: "own_country", label: "Selected Passport" },
  { key: "visa_free", label: "Visa-Free" },
  { key: "visa_on_arrival", label: "Visa on Arrival" },
  { key: "e_visa", label: "e-Visa / eTA" },
  { key: "visa_required", label: "Visa Required" },
];

export function WorldMap({
  passportIso3,
  destinations,
  activeCategory,
  onSelectCountry,
  grantedBy,
}: WorldMapProps) {
  const { theme } = useTheme();
  const { dict, t, getCountryName, translateRegion, formatRequirement } = useLocale();
  const isDark = theme === "dark";
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [viewMode, setViewMode] = useState<MapViewMode>("2d");
  // Default off so the 3D globe uses 0% CPU at rest until dragged, shuffled, or spun
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const [shuffleRequest, setShuffleRequest] = useState<ShuffleRequest | null>(null);
  const [shuffling, setShuffling] = useState(false);
  const [spotlightDest, setSpotlightDest] = useState<VisaDestinationItem | null>(null);

  const [center, setCenter] = useState<[number, number]>(DEFAULT_CENTER);
  const [zoom, setZoom] = useState<number>(DEFAULT_ZOOM);
  const [hoveredIso3, setHoveredIso3] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [inspectedCountry, setInspectedCountry] =
    useState<GlobeTooltipPayload | null>(null);

  const destinationMap = useMemo(() => {
    const map = new Map<string, VisaDestinationItem>();
    for (const item of destinations) {
      map.set(item.destination_iso3, item);
    }
    return map;
  }, [destinations]);

  // Clear random spotlight and mobile inspect card when switching the active passport
  useEffect(() => {
    setSpotlightDest(null);
    setShuffling(false);
    setShuffleRequest(null);
    setInspectedCountry(null);
  }, [passportIso3]);

  const smallCountryMarkers = useMemo(() => {
    const items: Array<{ dest: VisaDestinationItem; coords: [number, number] }> = [];
    for (const dest of destinations) {
      if (POLYGON_ISO3_SET.has(dest.destination_iso3)) continue;
      const coords = getCountryCoordinates(dest.destination_iso3);
      if (coords) {
        items.push({ dest, coords });
      }
    }
    items.sort((a, b) => {
      const score = (d: VisaDestinationItem) => {
        if (d.destination_iso3 === passportIso3 || d.category === "own_country") {
          return 3;
        }
        if (activeCategory !== "all" && d.category === activeCategory) {
          return 2;
        }
        if (hoveredIso3 && d.destination_iso3 === hoveredIso3) {
          return 4;
        }
        return 1;
      };
      return score(a.dest) - score(b.dest);
    });
    return items;
  }, [destinations, passportIso3, activeCategory, hoveredIso3]);

  const filterBreakdown = useMemo(() => {
    if (activeCategory === "all") return null;
    let polygons = 0;
    let markers = 0;
    for (const dest of destinations) {
      if (dest.category !== activeCategory) continue;
      if (POLYGON_ISO3_SET.has(dest.destination_iso3)) {
        polygons++;
      } else if (getCountryCoordinates(dest.destination_iso3)) {
        markers++;
      }
    }
    return { total: polygons + markers, polygons, markers };
  }, [destinations, activeCategory]);

  const strokeColor = isDark ? "#0f172a" : "#ffffff";
  const oceanFill = isDark ? "#0b1220" : "#f1f5f9";
  const graticuleStroke = isDark ? "#1e293b" : "#e2e8f0";
  const unmappedFill = isDark ? "#334155" : "#cbd5e1";

  function getFillColor(
    iso3: string | null,
    category: VisaCategory | "unknown",
    isHovered: boolean
  ) {
    if (iso3 === "ATA") {
      if (isHovered) return isDark ? "#6482a8" : "#cfe3f7";
      if (activeCategory !== "all") return isDark ? "#263449" : "#e2ebf5";
      return isDark ? "#4a6180" : "#e6f0fa";
    }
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

  function updateTooltipPosition(
    event: React.MouseEvent<SVGElement>,
    base: Omit<TooltipState, "x" | "y">
  ) {
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rawX = event.clientX - rect.left;
    const rawY = event.clientY - rect.top;
    const tooltipWidth = 236;
    const tooltipHeight = 132;

    const clampedX = Math.max(
      12,
      Math.min(rawX + 14, rect.width - tooltipWidth - 12)
    );
    const clampedY =
      rawY > rect.height - tooltipHeight - 20
        ? Math.max(12, rawY - tooltipHeight - 12)
        : Math.max(12, rawY + 14);

    setTooltip({
      ...base,
      x: clampedX,
      y: clampedY,
    });
  }

  function handleSwitchMode(nextMode: MapViewMode) {
    if (nextMode === viewMode) return;
    setTooltip(null);
    setHoveredIso3(null);
    setInspectedCountry(null);
    setZoom(DEFAULT_ZOOM);
    if (nextMode === "3d") {
      setResetSignal((prev) => prev + 1);
    } else {
      setCenter(DEFAULT_CENTER);
      setSpotlightDest(null);
      setShuffling(false);
      setShuffleRequest(null);
    }
    setViewMode(nextMode);
  }

  const handleVisitMe = useCallback(() => {
    const nonOwn = destinations.filter(
      (d) =>
        d.category !== "own_country" && d.destination_iso3 !== passportIso3
    );
    if (nonOwn.length === 0) return;

    let pool: VisaDestinationItem[];
    if (activeCategory !== "all") {
      pool = nonOwn.filter((d) => d.category === activeCategory);
    } else {
      const easy = nonOwn.filter(
        (d) =>
          d.category === "visa_free" ||
          d.category === "visa_on_arrival" ||
          d.category === "e_visa"
      );
      pool = easy.length > 0 ? easy : nonOwn;
    }

    if (pool.length === 0) pool = nonOwn;
    if (spotlightDest && pool.length > 1) {
      pool = pool.filter(
        (d) => d.destination_iso3 !== spotlightDest.destination_iso3
      );
    }

    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (!chosen) return;

    setAutoRotate(false);
    setTooltip(null);
    setHoveredIso3(null);
    setInspectedCountry(null);
    setSpotlightDest(null);
    setShuffling(true);
    setShuffleRequest({ iso3: chosen.destination_iso3, nonce: Date.now() });
    if (viewMode !== "3d") {
      setViewMode("3d");
    }
  }, [destinations, passportIso3, activeCategory, spotlightDest, viewMode]);

  const handleShuffleLanded = useCallback(
    (iso3: string) => {
      setShuffling(false);
      setSpotlightDest(destinationMap.get(iso3) ?? null);
    },
    [destinationMap]
  );

  function handleZoomIn() {
    setZoom((prev) => Math.min(Number((prev * 1.4).toFixed(2)), MAX_ZOOM));
  }

  function handleZoomOut() {
    setZoom((prev) => Math.max(Number((prev / 1.4).toFixed(2)), MIN_ZOOM));
  }

  function handleReset() {
    setCenter(DEFAULT_CENTER);
    setZoom(DEFAULT_ZOOM);
    setSpotlightDest(null);
    setInspectedCountry(null);
    setShuffling(false);
    setShuffleRequest(null);
    if (viewMode === "3d") {
      setResetSignal((prev) => prev + 1);
    }
  }

  const spotlightMeta = spotlightDest
    ? getCountryMeta(spotlightDest.destination_iso3)
    : null;

  return (
    <section
      aria-label="Interactive global visa map"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3 sm:px-5 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
            {dict.mapTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {viewMode === "3d" ? dict.mapSubtitle3d : dict.mapSubtitle2d}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Random Destination Shuffle ("Visit Me") */}
          <button
            type="button"
            onClick={handleVisitMe}
            aria-label={dict.visitMeAria}
            title={dict.visitMeAria}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3 text-xs font-semibold text-white shadow-xs transition-all hover:from-emerald-600 hover:to-teal-600 active:scale-95 sm:h-8"
          >
            <Dices
              className={cn("h-3.5 w-3.5 shrink-0", shuffling && "animate-spin")}
              aria-hidden="true"
            />
            <span>{shuffling ? dict.spinning : dict.visitMe}</span>
          </button>

          {/* 2D Map / 3D Globe Switcher */}
          <div
            role="group"
            aria-label={dict.mapTitle}
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
          >
            <button
              type="button"
              aria-pressed={viewMode === "2d"}
              onClick={() => handleSwitchMode("2d")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all",
                viewMode === "2d"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              )}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.view2d}</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "3d"}
              onClick={() => handleSwitchMode("3d")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all",
                viewMode === "3d"
                  ? "bg-indigo-600 text-white shadow-xs dark:bg-indigo-500"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              )}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.view3d}</span>
            </button>
          </div>

          {/* 3D Auto-Spin Toggle */}
          {viewMode === "3d" && (
            <button
              type="button"
              aria-pressed={autoRotate}
              aria-label={autoRotate ? dict.pauseSpinAria : dict.resumeSpinAria}
              onClick={() => setAutoRotate((prev) => !prev)}
              className={cn(
                "flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors sm:h-8",
                autoRotate
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              )}
            >
              {autoRotate ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{dict.spin}</span>
            </button>
          )}

          {/* Zoom & Reset Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label={dict.zoomIn}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:h-8 sm:w-8 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label={dict.zoomOut}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:h-8 sm:w-8 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label={dict.resetMap}
              className="flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:h-8 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{dict.reset}</span>
            </button>
          </div>
        </div>
      </div>

      <div
        ref={wrapperRef}
        className="isolated-widget relative min-h-[340px] w-full overflow-hidden bg-slate-100 sm:min-h-[380px] dark:bg-[#0b1220]"
        style={{ aspectRatio: "16 / 8.5", maxHeight: "560px" }}
      >
        {viewMode === "2d" ? (
          <ComposableMap
            projection="geoEqualEarth"
            projectionConfig={{ scale: 155, center: [0, 4] }}
            width={900}
            height={470}
            className="h-full w-full select-none"
          >
            <ZoomableGroup
              center={center}
              zoom={zoom}
              minZoom={MIN_ZOOM}
              maxZoom={MAX_ZOOM}
              onMoveEnd={({ coordinates, zoom: nextZoom }) => {
                if (coordinates) {
                  setCenter(coordinates);
                }
                if (typeof nextZoom === "number") {
                  setZoom(nextZoom);
                }
              }}
            >
              <Sphere
                id="visa-map-sphere"
                fill={oceanFill}
                stroke={graticuleStroke}
                strokeWidth={0.5}
              />
              <Graticule stroke={graticuleStroke} strokeWidth={0.35} />
              <Geographies
                geography={
                  worldAtlas as unknown as ComponentProps<typeof Geographies>["geography"]
                }
              >
                {({ geographies }) =>
                  (geographies as GeoFeature[]).map((geo) => {
                    const geoName = geo.properties?.name ?? "Unknown territory";
                    const iso3 = numericIdToIso3(geo.id, geoName);
                    const isAntarctica = iso3 === "ATA";
                    const dest = iso3 ? destinationMap.get(iso3) : undefined;
                    const meta = iso3 ? getCountryMeta(iso3) : null;

                    const category: VisaCategory | "unknown" =
                      iso3 === passportIso3
                        ? "own_country"
                        : (dest?.category ?? "unknown");

                    const isHovered = Boolean(iso3 && hoveredIso3 === iso3);
                    const fill = getFillColor(iso3, category, isHovered);

                    const displayName = iso3
                      ? getCountryName(iso3, dest?.destination_name ?? meta?.name ?? geoName)
                      : geoName;
                    const displayIso2 =
                      dest?.destination_iso2 ?? meta?.iso2 ?? null;
                    const detail = isAntarctica
                      ? dict.antarcticDetail
                      : dest
                        ? formatRequirement(
                            dest.category,
                            dest.requirement,
                            dest.days
                          )
                        : category === "own_country"
                          ? dict.reqHomeCountry
                          : dict.unavailable;

                    const clickable = isAntarctica
                      ? false
                      : Boolean(iso3 && (dest || iso3 === passportIso3));

                    const tooltipPayload = {
                      iso3: iso3 ?? "—",
                      iso2: displayIso2,
                      name: displayName,
                      category,
                      detail,
                      clickable,
                      grantedVia: iso3 && grantedBy ? grantedBy[iso3] : undefined,
                      areaKm2: meta?.areaKm2 ?? null,
                      capital: meta?.capital ?? null,
                      subregion: isAntarctica
                        ? dict.antarcticSubregion
                        : translateRegion(meta?.subregion ?? meta?.region),
                    };

                    return (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo as never}
                        fill={fill}
                        stroke={
                          isHovered
                            ? isDark
                              ? "#f8fafc"
                              : "#0f172a"
                            : strokeColor
                        }
                        strokeWidth={isHovered ? 0.9 : 0.45}
                        tabIndex={clickable ? 0 : -1}
                        className={cn(
                          "outline-none transition-[fill,stroke] duration-150",
                          clickable ? "cursor-pointer" : "cursor-default"
                        )}
                        onMouseEnter={(e) => {
                          if (window.matchMedia("(pointer: coarse)").matches) return;
                          setHoveredIso3(iso3);
                          updateTooltipPosition(e, tooltipPayload);
                        }}
                        onMouseMove={(e) => {
                          if (window.matchMedia("(pointer: coarse)").matches) return;
                          updateTooltipPosition(e, tooltipPayload);
                        }}
                        onMouseLeave={() => {
                          setHoveredIso3(null);
                          setTooltip(null);
                        }}
                        onClick={() => {
                          if (window.matchMedia("(pointer: coarse)").matches) {
                            setTooltip(null);
                            setHoveredIso3(iso3);
                            setInspectedCountry({ ...tooltipPayload, x: 0, y: 0 });
                            return;
                          }
                          if (!isAntarctica && iso3 && dest && iso3 !== passportIso3) {
                            setTooltip(null);
                            onSelectCountry(iso3);
                          }
                        }}
                      />
                    );
                  })
                }
              </Geographies>

              {/* Interactive dots for islands & microstates omitted from 110m polygons */}
              {smallCountryMarkers.map(({ dest, coords }) => {
                const iso3 = dest.destination_iso3;
                const meta = getCountryMeta(iso3);
                const isOwn =
                  iso3 === passportIso3 || dest.category === "own_country";
                const category: VisaCategory = isOwn
                  ? "own_country"
                  : dest.category;
                const isHovered = hoveredIso3 === iso3;
                const isHighlightedFilter =
                  activeCategory !== "all" && category === activeCategory;
                const isDimmed =
                  activeCategory !== "all" &&
                  !isOwn &&
                  category !== activeCategory;
                const fill = getFillColor(iso3, category, isHovered);
                const baseR = isHighlightedFilter ? 4.4 : isOwn ? 4.8 : 3.1;
                const radius = (isHovered ? baseR + 1.5 : baseR) / Math.sqrt(zoom);
                const detail = formatRequirement(
                  dest.category,
                  dest.requirement,
                  dest.days
                );
                const tooltipPayload = {
                  iso3,
                  iso2: dest.destination_iso2,
                  name: getCountryName(iso3, dest.destination_name),
                  category,
                  detail,
                  clickable: true,
                  grantedVia: grantedBy ? grantedBy[iso3] : undefined,
                  areaKm2: meta.areaKm2,
                  capital: meta.capital,
                  subregion: translateRegion(meta.subregion ?? meta.region),
                };

                return (
                  <Marker key={`marker-${iso3}`} coordinates={coords}>
                    <circle
                      r={radius}
                      fill={fill}
                      stroke={
                        isHovered ? (isDark ? "#f8fafc" : "#0f172a") : strokeColor
                      }
                      strokeWidth={(isHovered ? 1.4 : 0.9) / Math.sqrt(zoom)}
                      opacity={isDimmed ? 0.35 : 0.95}
                      tabIndex={0}
                      className="cursor-pointer outline-none transition-[fill,stroke,opacity] duration-150"
                      onMouseEnter={(e) => {
                        if (window.matchMedia("(pointer: coarse)").matches) return;
                        setHoveredIso3(iso3);
                        updateTooltipPosition(e, tooltipPayload);
                      }}
                      onMouseMove={(e) => {
                        if (window.matchMedia("(pointer: coarse)").matches) return;
                        updateTooltipPosition(e, tooltipPayload);
                      }}
                      onMouseLeave={() => {
                        setHoveredIso3(null);
                        setTooltip(null);
                      }}
                      onClick={() => {
                        if (window.matchMedia("(pointer: coarse)").matches) {
                          setTooltip(null);
                          setHoveredIso3(iso3);
                          setInspectedCountry({ ...tooltipPayload, x: 0, y: 0 });
                          return;
                        }
                        if (iso3 !== passportIso3) {
                          setTooltip(null);
                          onSelectCountry(iso3);
                        }
                      }}
                    />
                  </Marker>
                );
              })}
            </ZoomableGroup>
          </ComposableMap>
        ) : (
          <Globe3D
            passportIso3={passportIso3}
            destinations={destinations}
            destinationMap={destinationMap}
            smallCountryMarkers={smallCountryMarkers}
            activeCategory={activeCategory}
            isDark={isDark}
            zoom={zoom}
            onZoomChange={setZoom}
            resetSignal={resetSignal}
            autoRotate={autoRotate}
            onAutoRotatePause={() => setAutoRotate(false)}
            onSelectCountry={(iso3) => {
              setTooltip(null);
              setSpotlightDest(null);
              setInspectedCountry(null);
              onSelectCountry(iso3);
            }}
            onTooltipChange={setTooltip}
            onTouchInspect={(payload) => {
              if (payload) {
                setSpotlightDest(null);
              }
              setInspectedCountry(payload);
            }}
            spotlightIso3={spotlightDest?.destination_iso3 ?? null}
            shuffleRequest={shuffleRequest}
            onShuffleLanded={handleShuffleLanded}
            grantedBy={grantedBy}
            minZoom={MIN_ZOOM}
            maxZoom={MAX_ZOOM}
          />
        )}

        {/* Random Destination Spotlight Card (after "Visit Me" lands) */}
        {viewMode === "3d" && spotlightDest && spotlightMeta && (
          <div
            role="status"
            aria-live="polite"
            className="absolute bottom-3 left-3 z-20 w-[calc(100%-1.5rem)] max-w-xs rounded-2xl border border-amber-300/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-md dark:border-amber-500/40 dark:bg-slate-900/95"
          >
            <button
              type="button"
              onClick={() => setSpotlightDest(null)}
              aria-label={dict.close}
              className="absolute end-2.5 top-2.5 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <div className="pe-6">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                {dict.visitMePick}
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-2xl leading-none" aria-hidden="true">
                  {iso2ToFlagEmoji(spotlightDest.destination_iso2)}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {getCountryName(
                      spotlightDest.destination_iso3,
                      spotlightDest.destination_name
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{spotlightDest.destination_iso3}</span>
                    {spotlightMeta.subregion && (
                      <span> &middot; {translateRegion(spotlightMeta.subregion)}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                  VISA_CATEGORIES[spotlightDest.category].badgeClass
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    VISA_CATEGORIES[spotlightDest.category].dotClass
                  )}
                />
                {dict.categories[spotlightDest.category].label}
              </span>
              <span className="text-[11px] text-slate-600 dark:text-slate-300">
                {formatRequirement(
                  spotlightDest.category,
                  spotlightDest.requirement,
                  spotlightDest.days
                )}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-300">
              {spotlightMeta.areaKm2 !== null && (
                <span className="inline-flex items-center gap-1">
                  <Maximize2 className="h-3 w-3 text-indigo-500" aria-hidden="true" />
                  <strong className="font-mono-tabular text-slate-900 dark:text-white">
                    {formatAreaKm2(spotlightMeta.areaKm2)}
                  </strong>
                </span>
              )}
              {spotlightMeta.capital && (
                <span className="inline-flex items-center gap-1 truncate">
                  <Landmark className="h-3 w-3 text-amber-500" aria-hidden="true" />
                  <span>{spotlightMeta.capital}</span>
                </span>
              )}
            </div>

            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleVisitMe}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.spinAgain}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const iso = spotlightDest.destination_iso3;
                  setSpotlightDest(null);
                  onSelectCountry(iso);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                <span>{dict.explore}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Mobile Tap-to-Inspect Country Card */}
        {inspectedCountry && (
          <div
            role="status"
            aria-live="polite"
            className="absolute bottom-3 left-3 right-3 z-20 mx-auto max-w-sm rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-md dark:border-slate-700/90 dark:bg-slate-900/95 sm:right-auto"
          >
            <button
              type="button"
              onClick={() => {
                setInspectedCountry(null);
                setHoveredIso3(null);
              }}
              aria-label={dict.close}
              className="absolute end-2.5 top-2.5 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2.5 pe-8">
              <span className="text-2xl leading-none" aria-hidden="true">
                {iso2ToFlagEmoji(inspectedCountry.iso2)}
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  {inspectedCountry.name}
                </div>
                <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-mono">{inspectedCountry.iso3}</span>
                  {inspectedCountry.subregion && (
                    <span> &middot; {inspectedCountry.subregion}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              {inspectedCountry.iso3 === "ATA" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                  {dict.antarcticTreaty}
                </span>
              ) : inspectedCountry.category === "unknown" ? (
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {dict.reqNoData}
                </span>
              ) : (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                    VISA_CATEGORIES[inspectedCountry.category].badgeClass
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      VISA_CATEGORIES[inspectedCountry.category].dotClass
                    )}
                  />
                  {dict.categories[inspectedCountry.category].label}
                </span>
              )}
              <span className="text-[11px] text-slate-600 dark:text-slate-300">
                {inspectedCountry.detail}
              </span>
            </div>

            {(inspectedCountry.areaKm2 !== null || inspectedCountry.capital) && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-300">
                {inspectedCountry.areaKm2 !== null && (
                  <span className="inline-flex items-center gap-1">
                    <Maximize2 className="h-3 w-3 text-indigo-500" aria-hidden="true" />
                    <strong className="font-mono-tabular text-slate-900 dark:text-white">
                      {formatAreaKm2(inspectedCountry.areaKm2)}
                    </strong>
                  </span>
                )}
                {inspectedCountry.capital && (
                  <span className="inline-flex items-center gap-1 truncate">
                    <Landmark className="h-3 w-3 text-amber-500" aria-hidden="true" />
                    <span>{inspectedCountry.capital}</span>
                  </span>
                )}
              </div>
            )}

            {inspectedCountry.grantedVia && (
              <p className="mt-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                {t("bestAccessVia", { iso: inspectedCountry.grantedVia })}
              </p>
            )}

            {inspectedCountry.clickable &&
              inspectedCountry.iso3 !== passportIso3 && (
                <button
                  type="button"
                  onClick={() => {
                    const iso = inspectedCountry.iso3;
                    setInspectedCountry(null);
                    setHoveredIso3(null);
                    onSelectCountry(iso);
                  }}
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
                >
                  <span>{dict.explorePassport}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
          </div>
        )}

        {tooltip && (
          <div
            role="tooltip"
            style={{
              left: `${tooltip.x}px`,
              top: `${tooltip.y}px`,
            }}
            className="pointer-events-none absolute z-30 w-58 max-w-[calc(100%-1.5rem)] rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-lg backdrop-blur-sm dark:border-slate-700/90 dark:bg-slate-900/95"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="text-lg leading-none" aria-hidden="true">
                  {iso2ToFlagEmoji(tooltip.iso2)}
                </span>
                <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {tooltip.name}
                </span>
              </div>
              <span className="font-mono text-[10px] font-medium text-slate-400">
                {tooltip.iso3}
              </span>
            </div>

            <div className="mt-2 flex items-center gap-2">
              {tooltip.iso3 === "ATA" ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                  {dict.antarcticTreaty}
                </span>
              ) : tooltip.category === "unknown" ? (
                <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {dict.reqNoData}
                </span>
              ) : (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                    VISA_CATEGORIES[tooltip.category].badgeClass
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      VISA_CATEGORIES[tooltip.category].dotClass
                    )}
                  />
                  {dict.categories[tooltip.category].label}
                </span>
              )}
            </div>

            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
              {tooltip.detail}
            </p>

            {(tooltip.areaKm2 !== null || tooltip.capital) && (
              <div className="mt-1.5 space-y-1 border-t border-slate-100 pt-1.5 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-300">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  {tooltip.areaKm2 !== null && (
                    <span className="inline-flex items-center gap-1">
                      <Maximize2
                        className="h-3 w-3 shrink-0 text-indigo-500"
                        aria-hidden="true"
                      />
                      <strong className="font-mono-tabular text-slate-900 dark:text-white">
                        {formatAreaKm2(tooltip.areaKm2)}
                      </strong>
                    </span>
                  )}
                  {tooltip.capital && (
                    <span className="inline-flex items-center gap-1 truncate">
                      <Landmark
                        className="h-3 w-3 shrink-0 text-amber-500"
                        aria-hidden="true"
                      />
                      <strong className="truncate font-semibold text-slate-900 dark:text-white">
                        {tooltip.capital}
                      </strong>
                    </span>
                  )}
                </div>
                {tooltip.subregion && (
                  <div className="truncate text-[10px] text-slate-400">
                    {tooltip.subregion}
                    {tooltip.iso3 === "USA" ? ` · ${dict.plus50States}` : ""}
                  </div>
                )}
              </div>
            )}

            {tooltip.grantedVia && (
              <p className="mt-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                {t("bestAccessVia", { iso: tooltip.grantedVia })}
              </p>
            )}
            {tooltip.clickable && tooltip.iso3 !== passportIso3 && (
              <p className="mt-1 text-[10px] font-medium text-indigo-600 dark:text-indigo-400">
                {t("clickToExplore", { country: tooltip.name })}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50/70 px-4 py-2.5 sm:px-5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {LEGEND_ITEMS.map(({ key }) => (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: VISA_CATEGORIES[key].hex }}
                aria-hidden="true"
              />
              {key === "own_country" ? dict.legendSelected : dict.categories[key].label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span
              className="h-2.5 w-2.5 rounded-full border border-slate-400 bg-slate-200 dark:border-slate-500 dark:bg-slate-700"
              aria-hidden="true"
            />
            {dict.legendDots}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
          {filterBreakdown && (
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {t("showingMapBreakdown", {
                total: filterBreakdown.total,
                polygons: filterBreakdown.polygons,
                markers: filterBreakdown.markers,
              })}
            </span>
          )}
          <span>
            {dict.zoomLabel}: {zoom.toFixed(1)}x
          </span>
        </div>
      </div>
    </section>
  );
}
