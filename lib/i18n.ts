import type { VisaCategory } from "@/types/database";

export type Locale = "en" | "zh" | "hi" | "es" | "ar";

export interface LocaleOption {
  code: Locale;
  bcp47: string;
  dir: "ltr" | "rtl";
  nativeName: string;
  shortLabel: string;
}

export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  { code: "en", bcp47: "en-US", dir: "ltr", nativeName: "English", shortLabel: "EN" },
  { code: "zh", bcp47: "zh-Hans", dir: "ltr", nativeName: "简体中文", shortLabel: "中文" },
  { code: "hi", bcp47: "hi-IN", dir: "ltr", nativeName: "हिन्दी", shortLabel: "हिन्दी" },
  { code: "es", bcp47: "es-ES", dir: "ltr", nativeName: "Español", shortLabel: "ES" },
  { code: "ar", bcp47: "ar", dir: "rtl", nativeName: "العربية", shortLabel: "العربية" },
];

export const LOCALE_STORAGE_KEY = "visascope_locale_v1";

export function isLocale(value: unknown): value is Locale {
  return (
    value === "en" ||
    value === "zh" ||
    value === "hi" ||
    value === "es" ||
    value === "ar"
  );
}

export function getLocaleOption(locale: Locale): LocaleOption {
  return (
    LOCALE_OPTIONS.find((opt) => opt.code === locale) ?? LOCALE_OPTIONS[0]
  );
}

export function detectBrowserLocale(): Locale {
  if (typeof navigator === "undefined") return "en";
  const list =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];
  for (const raw of list) {
    const lower = String(raw || "").toLowerCase();
    if (lower.startsWith("zh")) return "zh";
    if (lower.startsWith("hi")) return "hi";
    if (lower.startsWith("es")) return "es";
    if (lower.startsWith("ar")) return "ar";
    if (lower.startsWith("en")) return "en";
  }
  return "en";
}

export interface CategoryLabels {
  label: string;
  shortLabel: string;
}

export interface TranslationDict {
  // Common & Nav
  skipToMain: string;
  brandTagline: string;
  navExplorer: string;
  navRanking: string;
  navAnalytics: string;
  supportFull: string;
  supportShort: string;
  hub: string;
  openHubAria: string;
  languageLabel: string;
  switchToLight: string;
  switchToDark: string;
  visits: string;
  totalVisitors: string;
  close: string;
  reset: string;
  clearSearch: string;
  explore: string;
  explorePassport: string;
  allRegions: string;
  other: string;
  unavailable: string;
  loading: string;
  updated: string;
  lastUpdated: string;
  previewModeNotice: string;
  remove: string;
  send: string;

  // Categories & Visa Details
  categories: Record<VisaCategory, CategoryLabels>;
  reqUpToDays: string;
  reqHomeCountry: string;
  reqEta: string;
  reqNoAdmission: string;
  reqOnlineEvisa: string;
  reqIssuedOnArrival: string;
  reqFreedomOfMovement: string;
  reqEmbassyVisa: string;
  reqNoData: string;
  antarcticTreaty: string;
  antarcticDetail: string;
  antarcticSubregion: string;

  // Explorer Hero & Area Profile
  passportBadge: string;
  save: string;
  saved: string;
  explorerTitle: string;
  explorerSubtitle: string;
  totalArea: string;
  capital: string;
  globalSizeRank: string;
  largestRank: string;
  ofWorldLand: string;
  geographicArea: string;
  worldRegion: string;
  federalCapitalHint: string;
  dualPassportMode: string;
  addSecondPassport: string;
  unlockedVs: string;

  // Passport Combobox
  selectPassportAria: string;
  searchAnyLanguage: string;
  noPassportFound: string;
  quickPick: string;

  // KPI Summary Bar
  globalRank: string;
  ofTotal: string;
  mobilityScore: string;

  // World Map & 3D Globe
  mapTitle: string;
  mapSubtitle2d: string;
  mapSubtitle3d: string;
  visitMe: string;
  spinning: string;
  visitMeAria: string;
  view2d: string;
  view3d: string;
  spin: string;
  pauseSpinAria: string;
  resumeSpinAria: string;
  zoomIn: string;
  zoomOut: string;
  resetMap: string;
  legendSelected: string;
  legendDots: string;
  showingMapBreakdown: string;
  zoomLabel: string;
  visitMePick: string;
  spinAgain: string;
  bestAccessVia: string;
  clickToExplore: string;
  plus50States: string;

  // Destination Directory
  directoryTitle: string;
  showingDestinations: string;
  combinedAccessHint: string;
  searchDestinationPlaceholder: string;
  allTab: string;
  watchlist: string;
  emptyWatchlist: string;
  emptyFilter: string;
  resetFilters: string;
  colDestination: string;
  colRegion: string;
  colVisaStatus: string;
  colStayDetails: string;
  colBestVia: string;
  colAction: string;

  // U.S. State Capitals Panel
  usCapitalsTitle: string;
  us50States: string;
  usFederalCapital: string;
  collapse: string;
  show: string;
  usSearchPlaceholder: string;
  usNoMatch: string;
  usRegionAll: string;
  usRegionSouth: string;
  usRegionWest: string;
  usRegionMidwest: string;
  usRegionNortheast: string;

  // Ranking Page
  liveGlobalIndex: string;
  rankingTitle: string;
  rankingSubtitle: string;
  rankingPreviewNotice: string;
  rankBadge: string;
  leadingMobility: string;
  destinationsCount: string;
  showingPassports: string;
  searchRankingPlaceholder: string;
  noPassportsMatch: string;
  colGlobalRank: string;
  colCountry: string;
  colMobilityScore: string;

  // Analytics Page
  analyticsBadge: string;
  analyticsTitle: string;
  analyticsSubtitle: string;
  sourceLabel: string;
  avgMobilityScore: string;
  medianLabel: string;
  strongestPassport: string;
  easyEntryDestinations: string;
  mostWelcomingCountry: string;
  passportsWelcomed: string;
  datasetCompleteness: string;
  pairsLabel: string;
  regionalBreakdownTitle: string;
  regionalBreakdownSubtitle: string;
  stackedPct: string;
  avgScore: string;
  passportsCount: string;
  topLabel: string;
  avgLabel: string;
  comparatorTitle: string;
  comparatorSubtitle: string;
  vsLabel: string;
  comparingPassports: string;
  combinedDualPower: string;
  easyEntryTogether: string;
  scoreDifference: string;
  tied: string;
  openOnMap: string;
  exclusiveOver: string;
  dataQualityTitle: string;
  dataQualitySubtitle: string;
  bigQueryActive: string;
  bigQueryReady: string;
  matrixCoverage: string;
  nullRegions: string;
  nullIso2: string;
  lastSynced: string;
  opennessTitle: string;
  opennessSubtitle: string;
  searchOpennessPlaceholder: string;
  colRank: string;
  colWelcomingScore: string;
  colVisaFreeIn: string;
  colVoaIn: string;
  colEvisaIn: string;
  colRequiredIn: string;
  showingTop60: string;

  // Travel Hub Drawer
  travelHub: string;
  savedLocally: string;
  savedPassportsHeading: string;
  savedPassportsEmpty: string;
  tripWatchlistHeading: string;
  tripWatchlistEmpty: string;

  // Sponsor Popup & Footer
  sponsorTitle: string;
  sponsorBody: string;
  sponsorCta: string;
  footerTagline: string;
  footerDisclaimer: string;

  // AI Visa Advisor
  askAi: string;
  aiTitle: string;
  aiLocalEngine: string;
  aiWelcome: string;
  aiPlaceholder: string;
  aiThinking: string;
  aiPrompts: [string, string, string, string];
}

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  en: {
    skipToMain: "Skip to main content",
    brandTagline: "Global Passport Intelligence",
    navExplorer: "Explorer",
    navRanking: "Ranking",
    navAnalytics: "Analytics",
    supportFull: "Buy Me a Coffee",
    supportShort: "Support",
    hub: "Hub",
    openHubAria: "Open Travel Hub",
    languageLabel: "Language",
    switchToLight: "Switch to light mode",
    switchToDark: "Switch to dark mode",
    visits: "visits",
    totalVisitors: "{count} total visitors",
    close: "Close",
    reset: "Reset",
    clearSearch: "Clear search",
    explore: "Explore",
    explorePassport: "Explore Passport",
    allRegions: "All Regions",
    other: "Other",
    unavailable: "Unavailable",
    loading: "Loading…",
    updated: "Updated",
    lastUpdated: "Last Updated",
    previewModeNotice:
      "Preview mode: Supabase environment variables are not configured yet, so live data is served directly from the Passport Index GitHub CSV.",
    remove: "Remove",
    send: "Send question",

    categories: {
      visa_free: { label: "Visa-Free", shortLabel: "Visa-Free" },
      visa_on_arrival: { label: "Visa on Arrival", shortLabel: "On Arrival" },
      e_visa: { label: "e-Visa", shortLabel: "e-Visa / eTA" },
      visa_required: { label: "Visa Required", shortLabel: "Required" },
      own_country: { label: "Home Country", shortLabel: "Home" },
    },
    reqUpToDays: "Up to {days} days",
    reqHomeCountry: "Home passport country",
    reqEta: "eTA required",
    reqNoAdmission: "No admission",
    reqOnlineEvisa: "Online e-Visa",
    reqIssuedOnArrival: "Issued on arrival",
    reqFreedomOfMovement: "Freedom of movement",
    reqEmbassyVisa: "Embassy visa required",
    reqNoData: "No data",
    antarcticTreaty: "Antarctic Treaty",
    antarcticDetail:
      "Antarctic Treaty territory · Expedition permit required (no national visa)",
    antarcticSubregion: "Antarctic · South Pole",

    passportBadge: "{country} Passport",
    save: "Save",
    saved: "Saved",
    explorerTitle: "Global Visa Requirements Explorer",
    explorerSubtitle:
      "Select any passport — or combine dual passports — to visualize visa-free access, visas on arrival, e-Visas, and embassy rules across {count} destinations worldwide.",
    totalArea: "Total Area",
    capital: "Capital",
    globalSizeRank: "Global Size Rank",
    largestRank: "#{rank} largest",
    ofWorldLand: "{pct} of world land",
    geographicArea: "Geographic Area",
    worldRegion: "World Region",
    federalCapitalHint: "Federal capital · 50 states below",
    dualPassportMode: "Dual-Passport Mode:",
    addSecondPassport: "+ Add 2nd passport…",
    unlockedVs: "+{count} unlocked vs {iso}",

    selectPassportAria: "Select passport country",
    searchAnyLanguage: "Search in any language (Egypt, مصر, 日本, मिस्र)...",
    noPassportFound: "No passport found matching “{query}”",
    quickPick: "Quick pick:",

    globalRank: "Global Rank",
    ofTotal: "of {total}",
    mobilityScore: "Mobility Score",

    mapTitle: "Global Visa Access Map",
    mapSubtitle2d:
      "Hover for entry rules & area · Click any country to switch passport · Scroll or drag to zoom",
    mapSubtitle3d:
      "Drag to spin 3D globe · Scroll to zoom · Hover for visa rules & km² area · Click Visit Me to shuffle",
    visitMe: "Visit Me",
    spinning: "Spinning…",
    visitMeAria: "Pick a random destination on the 3D globe",
    view2d: "2D Map",
    view3d: "3D Globe",
    spin: "Spin",
    pauseSpinAria: "Pause globe auto-rotation",
    resumeSpinAria: "Resume globe auto-rotation",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    resetMap: "Reset map view",
    legendSelected: "Selected Passport",
    legendDots: "Dots = islands & microstates",
    showingMapBreakdown: "Showing {total} ({polygons} regions + {markers} dots)",
    zoomLabel: "Zoom",
    visitMePick: "Visit Me Pick",
    spinAgain: "Spin Again",
    bestAccessVia: "Best access via {iso} passport",
    clickToExplore: "Click to explore {country} passport",
    plus50States: "+ 50 state capitals",

    directoryTitle: "Destination Directory",
    showingDestinations: "Showing {shown} of {total} destinations",
    combinedAccessHint: "(best access across combined passports)",
    searchDestinationPlaceholder: "Search destination (any language)...",
    allTab: "All",
    watchlist: "Watchlist",
    emptyWatchlist: "Your watchlist has no matching destinations yet.",
    emptyFilter: "No destinations match your current filters.",
    resetFilters: "Reset filters",
    colDestination: "Destination",
    colRegion: "Region",
    colVisaStatus: "Visa Status",
    colStayDetails: "Stay / Details",
    colBestVia: "Best Via",
    colAction: "Action",

    usCapitalsTitle: "U.S. State Capitals",
    us50States: "50 States",
    usFederalCapital: "Federal Capital",
    collapse: "Collapse",
    show: "Show",
    usSearchPlaceholder: "Search state, code, or capital (e.g. Texas, Austin, CA)...",
    usNoMatch: "No U.S. state or capital matches “{query}”.",
    usRegionAll: "All",
    usRegionSouth: "South",
    usRegionWest: "West",
    usRegionMidwest: "Midwest",
    usRegionNortheast: "Northeast",

    liveGlobalIndex: "Live Global Index",
    rankingTitle: "Live Passport Ranking",
    rankingSubtitle:
      "Dynamically calculated across {total} passports using Mobility Score (Visa-Free + Visa on Arrival) with dense ranking. Click any row to explore on the map.",
    rankingPreviewNotice:
      "Preview mode: Rankings are computed in real time from the Passport Index CSV until Supabase env vars are configured.",
    rankBadge: "Rank #{rank}",
    leadingMobility: "Leading Mobility",
    destinationsCount: "{count} destinations",
    showingPassports: "Showing {shown} of {total} passports",
    searchRankingPlaceholder: "Search country (any language)...",
    noPassportsMatch: "No passports match “{query}”",
    colGlobalRank: "Global Rank",
    colCountry: "Country",
    colMobilityScore: "Mobility Score",

    analyticsBadge: "Data Agent Kit Analytics",
    analyticsTitle: "Global Mobility & Openness Analytics",
    analyticsSubtitle:
      "Compare regions, benchmark passports side-by-side, inspect the most welcoming countries, and monitor dataset quality & BigQuery warehouse readiness.",
    sourceLabel: "Source",
    avgMobilityScore: "Average Mobility Score",
    medianLabel: "Median",
    strongestPassport: "Strongest Passport",
    easyEntryDestinations: "easy-entry destinations",
    mostWelcomingCountry: "Most Welcoming Country",
    passportsWelcomed: "passports welcomed",
    datasetCompleteness: "Dataset Completeness",
    pairsLabel: "pairs",
    regionalBreakdownTitle: "Regional Mobility Breakdown",
    regionalBreakdownSubtitle:
      "Average visa access distribution across all passports per world region",
    stackedPct: "Stacked %",
    avgScore: "Avg Score",
    passportsCount: "{count} passports",
    topLabel: "Top",
    avgLabel: "avg",
    comparatorTitle: "Passport vs. Passport Comparator",
    comparatorSubtitle:
      "Compare two passports head-to-head and see their combined dual-citizenship power",
    vsLabel: "vs",
    comparingPassports: "Comparing passports…",
    combinedDualPower: "Combined Dual Power",
    easyEntryTogether: "easy-entry destinations together",
    scoreDifference: "Score difference",
    tied: "Tied",
    openOnMap: "Open on Map",
    exclusiveOver: "exclusive easy-entry destinations over {iso}",
    dataQualityTitle: "Data Quality & BigQuery Warehouse Pipeline",
    dataQualitySubtitle:
      "Automated hygiene checks inspired by DAK data profiling & dbt tests",
    bigQueryActive: "BigQuery Active · {dataset}",
    bigQueryReady: "BigQuery Ready (Configure Env Vars)",
    matrixCoverage: "Matrix Coverage",
    nullRegions: "Null Regions",
    nullIso2: "Null ISO2 Codes",
    lastSynced: "Last Synced",
    opennessTitle: "Destination Openness Index (Most Welcoming Countries)",
    opennessSubtitle:
      "Ranked by how many passports enter Visa-Free or with Visa on Arrival",
    searchOpennessPlaceholder: "Search destination...",
    colRank: "Rank",
    colWelcomingScore: "Welcoming Score",
    colVisaFreeIn: "Visa-Free In",
    colVoaIn: "VoA In",
    colEvisaIn: "e-Visa In",
    colRequiredIn: "Required In",
    showingTop60:
      "Showing top 60 of {total} matching destinations — use search or region filter to inspect any country.",

    travelHub: "Travel Hub",
    savedLocally: "Saved locally in your browser",
    savedPassportsHeading: "Saved Passports ({count})",
    savedPassportsEmpty:
      "Save passports from the Explorer header to quickly combine them for dual-passport travel access.",
    tripWatchlistHeading: "Trip Watchlist ({count})",
    tripWatchlistEmpty:
      "Click the star icon next to any destination to bookmark it here.",

    sponsorTitle: "Like my work?",
    sponsorBody:
      "VisaScope is built and maintained independently for free. If it helped you explore visas or plan a trip, you can support me on Buy Me a Coffee!",
    sponsorCta: "Support me on Buy Me a Coffee",
    footerTagline: "VisaScope · Next.js 15, Supabase, Firebase & BigQuery Analytics",
    footerDisclaimer:
      "Verify entry rules with official embassy advisories before travel.",

    askAi: "Ask AI",
    aiTitle: "VisaScope AI Advisor",
    aiLocalEngine: "Instant Local Data Engine",
    aiWelcome:
      "Ask anything about visa-free destinations, stay durations, e-Visa options, or your watchlist for {profile}.",
    aiPlaceholder: "Ask about {profile} travel rules...",
    aiThinking: "Thinking…",
    aiPrompts: [
      "Where can I travel visa-free in Europe?",
      "What are my longest visa-free stays?",
      "Which countries offer e-Visa in Asia?",
      "Check my watchlist status",
    ],
  },

  zh: {
    skipToMain: "跳转到主要内容",
    brandTagline: "全球护照情报平台",
    navExplorer: "探索",
    navRanking: "排名",
    navAnalytics: "分析",
    supportFull: "请我喝咖啡",
    supportShort: "支持",
    hub: "收藏夹",
    openHubAria: "打开旅行收藏夹",
    languageLabel: "语言",
    switchToLight: "切换到浅色模式",
    switchToDark: "切换到深色模式",
    visits: "次访问",
    totalVisitors: "共 {count} 次访问",
    close: "关闭",
    reset: "重置",
    clearSearch: "清除搜索",
    explore: "探索",
    explorePassport: "探索护照",
    allRegions: "所有地区",
    other: "其他",
    unavailable: "暂无数据",
    loading: "加载中…",
    updated: "更新于",
    lastUpdated: "最后更新",
    previewModeNotice:
      "预览模式：尚未配置 Supabase 环境变量，当前直接从 Passport Index GitHub CSV 读取实时数据。",
    remove: "移除",
    send: "发送问题",

    categories: {
      visa_free: { label: "免签", shortLabel: "免签" },
      visa_on_arrival: { label: "落地签", shortLabel: "落地签" },
      e_visa: { label: "电子签", shortLabel: "电子签 / eTA" },
      visa_required: { label: "需要签证", shortLabel: "需签证" },
      own_country: { label: "本国", shortLabel: "本国" },
    },
    reqUpToDays: "最多停留 {days} 天",
    reqHomeCountry: "所选护照签发国",
    reqEta: "需要电子旅行授权 (eTA)",
    reqNoAdmission: "禁止入境",
    reqOnlineEvisa: "在线电子签证",
    reqIssuedOnArrival: "口岸办理落地签",
    reqFreedomOfMovement: "自由通行",
    reqEmbassyVisa: "需提前向使馆申请签证",
    reqNoData: "暂无数据",
    antarcticTreaty: "南极条约",
    antarcticDetail: "南极条约区域 · 需申请考察许可（无需国家签证）",
    antarcticSubregion: "南极 · 南极点",

    passportBadge: "{country}护照",
    save: "保存",
    saved: "已保存",
    explorerTitle: "全球签证要求探索器",
    explorerSubtitle:
      "选择任意护照（或叠加双重护照），直观查看全球 {count} 个目的地的免签、落地签、电子签及使馆签证规则。",
    totalArea: "国土面积",
    capital: "首都",
    globalSizeRank: "面积排名",
    largestRank: "第 {rank} 大",
    ofWorldLand: "占全球陆地 {pct}",
    geographicArea: "地理区域",
    worldRegion: "世界地区",
    federalCapitalHint: "联邦首都 · 下方查看 50 个州",
    dualPassportMode: "双护照模式：",
    addSecondPassport: "+ 添加第 2 本护照…",
    unlockedVs: "相比 {iso} 新增 {count} 个",

    selectPassportAria: "选择护照国家",
    searchAnyLanguage: "支持多语言搜索（中国、Egypt、مصر、मिस्र）...",
    noPassportFound: "未找到匹配“{query}”的护照",
    quickPick: "快速选择：",

    globalRank: "全球排名",
    ofTotal: "/ {total}",
    mobilityScore: "通行自由度",

    mapTitle: "全球签证通行地图",
    mapSubtitle2d: "悬停查看入境规则与面积 · 点击任意国家切换护照 · 滚轮或拖动缩放",
    mapSubtitle3d: "拖动旋转 3D 地球 · 滚轮缩放 · 悬停查看签证与面积 · 点击「带我去」随机探索",
    visitMe: "带我去",
    spinning: "旋转中…",
    visitMeAria: "在 3D 地球上随机选择一个目的地",
    view2d: "2D 地图",
    view3d: "3D 地球",
    spin: "自动旋转",
    pauseSpinAria: "暂停地球自动旋转",
    resumeSpinAria: "恢复地球自动旋转",
    zoomIn: "放大",
    zoomOut: "缩小",
    resetMap: "重置视图",
    legendSelected: "当前护照",
    legendDots: "圆点 = 岛屿与微型国家",
    showingMapBreakdown: "显示 {total} 个（{polygons} 个区域 + {markers} 个圆点）",
    zoomLabel: "缩放",
    visitMePick: "随机推荐目的地",
    spinAgain: "再转一次",
    bestAccessVia: "最佳通行方式：{iso} 护照",
    clickToExplore: "点击探索{country}护照",
    plus50States: "+ 50 个州首府",

    directoryTitle: "目的地名录",
    showingDestinations: "显示 {shown} / {total} 个目的地",
    combinedAccessHint: "（合并多本护照的最佳通行待遇）",
    searchDestinationPlaceholder: "搜索目的地（支持多语言）...",
    allTab: "全部",
    watchlist: "关注列表",
    emptyWatchlist: "关注列表中暂无匹配的目的地。",
    emptyFilter: "没有符合当前筛选条件的目的地。",
    resetFilters: "重置筛选",
    colDestination: "目的地",
    colRegion: "地区",
    colVisaStatus: "签证状态",
    colStayDetails: "停留 / 详情",
    colBestVia: "最佳护照",
    colAction: "操作",

    usCapitalsTitle: "美国各州首府",
    us50States: "50 个州",
    usFederalCapital: "联邦首都",
    collapse: "收起",
    show: "展开",
    usSearchPlaceholder: "搜索州名、缩写或首府（如 Texas、Austin、CA）...",
    usNoMatch: "未找到匹配“{query}”的美国州或首府。",
    usRegionAll: "全部",
    usRegionSouth: "南部",
    usRegionWest: "西部",
    usRegionMidwest: "中西部",
    usRegionNortheast: "东北部",

    liveGlobalIndex: "实时全球指数",
    rankingTitle: "实时护照排名",
    rankingSubtitle:
      "基于通行自由度（免签 + 落地签）对全球 {total} 本护照进行动态密集排名。点击任意行即可在地图中查看。",
    rankingPreviewNotice:
      "预览模式：在配置 Supabase 环境变量前，排名将根据 Passport Index CSV 实时计算。",
    rankBadge: "第 #{rank} 名",
    leadingMobility: "最高通行力",
    destinationsCount: "{count} 个目的地",
    showingPassports: "显示 {shown} / {total} 本护照",
    searchRankingPlaceholder: "搜索国家（支持多语言）...",
    noPassportsMatch: "没有匹配“{query}”的护照",
    colGlobalRank: "全球排名",
    colCountry: "国家 / 地区",
    colMobilityScore: "通行分数",

    analyticsBadge: "数据分析中心",
    analyticsTitle: "全球通行力与开放度分析",
    analyticsSubtitle:
      "对比各地区表现、并排比较两本护照、查看最开放的目的地，并监控数据质量与 BigQuery 数仓状态。",
    sourceLabel: "数据源",
    avgMobilityScore: "平均通行分数",
    medianLabel: "中位数",
    strongestPassport: "最强护照",
    easyEntryDestinations: "个便捷入境目的地",
    mostWelcomingCountry: "最开放国家",
    passportsWelcomed: "本护照便捷入境",
    datasetCompleteness: "数据完整度",
    pairsLabel: "对",
    regionalBreakdownTitle: "各地区通行分布",
    regionalBreakdownSubtitle: "全球各地区所有护照的平均签证待遇分布",
    stackedPct: "堆叠 %",
    avgScore: "平均分",
    passportsCount: "{count} 本护照",
    topLabel: "最高",
    avgLabel: "平均",
    comparatorTitle: "双护照对比器",
    comparatorSubtitle: "对比两本护照并查看叠加后的双重国籍通行优势",
    vsLabel: "对比",
    comparingPassports: "正在对比护照…",
    combinedDualPower: "合并通行实力",
    easyEntryTogether: "个便捷入境目的地（合并）",
    scoreDifference: "分差",
    tied: "持平",
    openOnMap: "在地图中打开",
    exclusiveOver: "个独享便捷入境目的地（相比 {iso}）",
    dataQualityTitle: "数据质量与 BigQuery 数仓管线",
    dataQualitySubtitle: "基于 DAK 数据分析与 dbt 测试规范的自动化质检",
    bigQueryActive: "BigQuery 已启用 · {dataset}",
    bigQueryReady: "BigQuery 已就绪（待配置环境变量）",
    matrixCoverage: "矩阵覆盖",
    nullRegions: "空地区数",
    nullIso2: "空 ISO2 编码",
    lastSynced: "最近同步",
    opennessTitle: "目的地开放指数（最受欢迎国家）",
    opennessSubtitle: "按免签或落地签入境的护照数量排名",
    searchOpennessPlaceholder: "搜索目的地...",
    colRank: "排名",
    colWelcomingScore: "开放分数",
    colVisaFreeIn: "免签入境",
    colVoaIn: "落地签入境",
    colEvisaIn: "电子签入境",
    colRequiredIn: "需签证入境",
    showingTop60: "显示前 60 / {total} 个匹配目的地 — 使用搜索或地区筛选查看全部。",

    travelHub: "旅行收藏夹",
    savedLocally: "已保存在您的本地浏览器",
    savedPassportsHeading: "已保存护照（{count}）",
    savedPassportsEmpty: "在探索页顶部保存护照，方便快速切换或组合对比。",
    tripWatchlistHeading: "目的地关注（{count}）",
    tripWatchlistEmpty: "点击任意目的地旁的星标即可收藏到此处。",

    sponsorTitle: "喜欢这个项目吗？",
    sponsorBody:
      "VisaScope 由个人独立开发并免费维护。如果它帮助您了解签证或规划行程，欢迎请我喝杯咖啡支持持续更新！",
    sponsorCta: "在 Buy Me a Coffee 支持我",
    footerTagline: "VisaScope · Next.js 15、Supabase、Firebase 与 BigQuery 分析",
    footerDisclaimer: "出行前请务必向官方使领馆核实最新入境规定。",

    askAi: "AI 顾问",
    aiTitle: "VisaScope AI 签证顾问",
    aiLocalEngine: "即时本地数据引擎",
    aiWelcome: "欢迎咨询有关 {profile} 的免签目的地、停留天数、电子签选项或关注列表。",
    aiPlaceholder: "询问 {profile} 的旅行与签证规则...",
    aiThinking: "思考中…",
    aiPrompts: [
      "我在欧洲有哪些免签目的地？",
      "我最长可以免签停留的国家有哪些？",
      "亚洲哪些国家支持电子签？",
      "检查我的关注列表状态",
    ],
  },

  hi: {
    skipToMain: "मुख्य सामग्री पर जाएं",
    brandTagline: "वैश्विक पासपोर्ट इंटेलिजेंस",
    navExplorer: "एक्सप्लोरर",
    navRanking: "रैंकिंग",
    navAnalytics: "एनालिटिक्स",
    supportFull: "मुझे कॉफी पिलाएं",
    supportShort: "सहयोग",
    hub: "हब",
    openHubAria: "ट्रैवल हब खोलें",
    languageLabel: "भाषा",
    switchToLight: "लाइट मोड पर स्विच करें",
    switchToDark: "डार्क मोड पर स्विच करें",
    visits: "विज़िट",
    totalVisitors: "कुल {count} विज़िटर",
    close: "बंद करें",
    reset: "रीसेट",
    clearSearch: "खोज साफ करें",
    explore: "देखें",
    explorePassport: "पासपोर्ट देखें",
    allRegions: "सभी क्षेत्र",
    other: "अन्य",
    unavailable: "उपलब्ध नहीं",
    loading: "लोड हो रहा है…",
    updated: "अपडेटेड",
    lastUpdated: "अंतिम अपडेट",
    previewModeNotice:
      "प्रीव्यू मोड: Supabase एनवायरनमेंट वेरिएबल अभी सेट नहीं हैं, इसलिए लाइव डेटा सीधे Passport Index GitHub CSV से दिखाया जा रहा है।",
    remove: "हटाएं",
    send: "सवाल भेजें",

    categories: {
      visa_free: { label: "वीज़ा-मुक्त", shortLabel: "वीज़ा-मुक्त" },
      visa_on_arrival: { label: "आगमन पर वीज़ा", shortLabel: "आगमन वीज़ा" },
      e_visa: { label: "ई-वीज़ा", shortLabel: "ई-वीज़ा / eTA" },
      visa_required: { label: "वीज़ा आवश्यक", shortLabel: "वीज़ा चाहिए" },
      own_country: { label: "अपना देश", shortLabel: "गृह देश" },
    },
    reqUpToDays: "{days} दिनों तक",
    reqHomeCountry: "चयनित पासपोर्ट देश",
    reqEta: "eTA आवश्यक",
    reqNoAdmission: "प्रवेश की अनुमति नहीं",
    reqOnlineEvisa: "ऑनलाइन ई-वीज़ा",
    reqIssuedOnArrival: "आगमन पर जारी",
    reqFreedomOfMovement: "मुक्त आवागमन",
    reqEmbassyVisa: "दूतावास वीज़ा आवश्यक",
    reqNoData: "कोई डेटा नहीं",
    antarcticTreaty: "अंटार्कटिक संधि",
    antarcticDetail:
      "अंटार्कटिक संधि क्षेत्र · अभियान परमिट आवश्यक (कोई राष्ट्रीय वीज़ा नहीं)",
    antarcticSubregion: "अंटार्कटिक · दक्षिणी ध्रुव",

    passportBadge: "{country} पासपोर्ट",
    save: "सहेजें",
    saved: "सहेजा गया",
    explorerTitle: "वैश्विक वीज़ा आवश्यकता एक्सप्लोरर",
    explorerSubtitle:
      "दुनिया के {count} गंतव्यों में वीज़ा-मुक्त, आगमन पर वीज़ा, ई-वीज़ा और दूतावास नियमों को देखने के लिए कोई भी पासपोर्ट चुनें या दोहरे पासपोर्ट जोड़ें।",
    totalArea: "कुल क्षेत्रफल",
    capital: "राजधानी",
    globalSizeRank: "क्षेत्रफल रैंक",
    largestRank: "#{rank} सबसे बड़ा",
    ofWorldLand: "विश्व भूमि का {pct}",
    geographicArea: "भौगोलिक क्षेत्र",
    worldRegion: "विश्व क्षेत्र",
    federalCapitalHint: "संघीय राजधानी · नीचे 50 राज्य देखें",
    dualPassportMode: "दोहरा पासपोर्ट मोड:",
    addSecondPassport: "+ दूसरा पासपोर्ट जोड़ें…",
    unlockedVs: "{iso} की तुलना में +{count} खुले",

    selectPassportAria: "पासपोर्ट देश चुनें",
    searchAnyLanguage: "किसी भी भाषा में खोजें (भारत, Egypt, مصر, 日本)...",
    noPassportFound: "“{query}” से मेल खाने वाला कोई पासपोर्ट नहीं मिला",
    quickPick: "त्वरित चयन:",

    globalRank: "वैश्विक रैंक",
    ofTotal: "/ {total}",
    mobilityScore: "मोबिलिटी स्कोर",

    mapTitle: "वैश्विक वीज़ा पहुंच मानचित्र",
    mapSubtitle2d:
      "प्रवेश नियम और क्षेत्रफल देखने के लिए होवर करें · पासपोर्ट बदलने के लिए क्लिक करें · ज़ूम के लिए स्क्रॉल करें",
    mapSubtitle3d:
      "3D ग्लोब घुमाने के लिए ड्रैग करें · ज़ूम के लिए स्क्रॉल करें · नियम और वर्ग किमी क्षेत्रफल देखें",
    visitMe: "मुझे घुमाएं",
    spinning: "घूम रहा है…",
    visitMeAria: "3D ग्लोब पर एक रैंडम गंतव्य चुनें",
    view2d: "2D मैप",
    view3d: "3D ग्लोब",
    spin: "घुमाएं",
    pauseSpinAria: "ऑटो-रोटेशन रोकें",
    resumeSpinAria: "ऑटो-रोटेशन शुरू करें",
    zoomIn: "ज़ूम इन",
    zoomOut: "ज़ूम आउट",
    resetMap: "व्यू रीसेट करें",
    legendSelected: "चयनित पासपोर्ट",
    legendDots: "बिंदु = द्वीप और छोटे देश",
    showingMapBreakdown: "{total} दिख रहे हैं ({polygons} क्षेत्र + {markers} बिंदु)",
    zoomLabel: "ज़ूम",
    visitMePick: "रैंडम गंतव्य पसंद",
    spinAgain: "फिर से घुमाएं",
    bestAccessVia: "{iso} पासपोर्ट से सबसे आसान प्रवेश",
    clickToExplore: "{country} पासपोर्ट देखने के लिए क्लिक करें",
    plus50States: "+ 50 राज्यों की राजधानियां",

    directoryTitle: "गंतव्य निर्देशिका",
    showingDestinations: "{total} में से {shown} गंतव्य दिखाए जा रहे हैं",
    combinedAccessHint: "(संयुक्त पासपोर्ट में सर्वोत्तम पहुंच)",
    searchDestinationPlaceholder: "गंतव्य खोजें (किसी भी भाषा में)...",
    allTab: "सभी",
    watchlist: "वॉचलिस्ट",
    emptyWatchlist: "आपकी वॉचलिस्ट में अभी कोई मिलता-जुलता गंतव्य नहीं है।",
    emptyFilter: "वर्तमान फ़िल्टर से कोई गंतव्य मेल नहीं खाता।",
    resetFilters: "फ़िल्टर रीसेट करें",
    colDestination: "गंतव्य",
    colRegion: "क्षेत्र",
    colVisaStatus: "वीज़ा स्थिति",
    colStayDetails: "ठहराव / विवरण",
    colBestVia: "सबसे अच्छा माध्यम",
    colAction: "कार्रवाई",

    usCapitalsTitle: "अमेरिकी राज्यों की राजधानियां",
    us50States: "50 राज्य",
    usFederalCapital: "संघीय राजधानी",
    collapse: "छिपाएं",
    show: "दिखाएं",
    usSearchPlaceholder: "राज्य, कोड या राजधानी खोजें (जैसे Texas, Austin, CA)...",
    usNoMatch: "“{query}” से कोई अमेरिकी राज्य या राजधानी मेल नहीं खाती।",
    usRegionAll: "सभी",
    usRegionSouth: "दक्षिण",
    usRegionWest: "पश्चिम",
    usRegionMidwest: "मिडवेस्ट",
    usRegionNortheast: "पूर्वोत्तर",

    liveGlobalIndex: "लाइव ग्लोबल इंडेक्स",
    rankingTitle: "लाइव पासपोर्ट रैंकिंग",
    rankingSubtitle:
      "{total} पासपोर्ट पर मोबिलिटी स्कोर (वीज़ा-मुक्त + आगमन पर वीज़ा) के आधार पर गतिशील रैंकिंग। मैप पर देखने के लिए किसी भी पंक्ति पर क्लिक करें।",
    rankingPreviewNotice:
      "प्रीव्यू मोड: Supabase कॉन्फ़िगर होने तक रैंकिंग सीधे CSV से लाइव गणना की जा रही है।",
    rankBadge: "रैंक #{rank}",
    leadingMobility: "शीर्ष मोबिलिटी",
    destinationsCount: "{count} गंतव्य",
    showingPassports: "{total} में से {shown} पासपोर्ट",
    searchRankingPlaceholder: "देश खोजें (किसी भी भाषा में)...",
    noPassportsMatch: "“{query}” से कोई पासपोर्ट नहीं मिला",
    colGlobalRank: "वैश्विक रैंक",
    colCountry: "देश",
    colMobilityScore: "मोबिलिटी स्कोर",

    analyticsBadge: "डेटा एनालिटिक्स",
    analyticsTitle: "वैश्विक मोबिलिटी और खुलापन विश्लेषण",
    analyticsSubtitle:
      "क्षेत्रों की तुलना करें, दो पासपोर्ट को आमने-सामने जांचें, सबसे स्वागतशील देश देखें और डेटा गुणवत्ता मॉनिटर करें।",
    sourceLabel: "स्रोत",
    avgMobilityScore: "औसत मोबिलिटी स्कोर",
    medianLabel: "माध्यिका",
    strongestPassport: "सबसे शक्तिशाली पासपोर्ट",
    easyEntryDestinations: "आसान-प्रवेश गंतव्य",
    mostWelcomingCountry: "सबसे स्वागतशील देश",
    passportsWelcomed: "पासपोर्ट का स्वागत",
    datasetCompleteness: "डेटा पूर्णता",
    pairsLabel: "जोड़ियां",
    regionalBreakdownTitle: "क्षेत्रीय मोबिलिटी विवरण",
    regionalBreakdownSubtitle: "प्रत्येक विश्व क्षेत्र में पासपोर्ट पहुंच का औसत वितरण",
    stackedPct: "स्टैक्ड %",
    avgScore: "औसत स्कोर",
    passportsCount: "{count} पासपोर्ट",
    topLabel: "शीर्ष",
    avgLabel: "औसत",
    comparatorTitle: "पासपोर्ट बनाम पासपोर्ट तुलना",
    comparatorSubtitle: "दो पासपोर्ट की सीधी तुलना करें और संयुक्त दोहरी नागरिकता शक्ति देखें",
    vsLabel: "बनाम",
    comparingPassports: "पासपोर्ट की तुलना हो रही है…",
    combinedDualPower: "संयुक्त शक्ति",
    easyEntryTogether: "एक साथ आसान-प्रवेश गंतव्य",
    scoreDifference: "स्कोर अंतर",
    tied: "बराबरी",
    openOnMap: "मैप पर खोलें",
    exclusiveOver: "{iso} पर विशेष आसान-प्रवेश गंतव्य",
    dataQualityTitle: "डेटा गुणवत्ता और BigQuery पाइपलाइन",
    dataQualitySubtitle: "स्वचालित डेटा स्वच्छता जांच और dbt परीक्षण",
    bigQueryActive: "BigQuery सक्रिय · {dataset}",
    bigQueryReady: "BigQuery तैयार (Env Vars सेट करें)",
    matrixCoverage: "मैट्रिक्स कवरेज",
    nullRegions: "खाली क्षेत्र",
    nullIso2: "खाली ISO2 कोड",
    lastSynced: "अंतिम सिंक",
    opennessTitle: "गंतव्य खुलापन सूचकांक (सबसे स्वागतशील देश)",
    opennessSubtitle:
      "वीज़ा-मुक्त या आगमन पर वीज़ा देने वाले देशों की संख्या के अनुसार रैंक",
    searchOpennessPlaceholder: "गंतव्य खोजें...",
    colRank: "रैंक",
    colWelcomingScore: "स्वागत स्कोर",
    colVisaFreeIn: "वीज़ा-मुक्त प्रवेश",
    colVoaIn: "आगमन वीज़ा प्रवेश",
    colEvisaIn: "ई-वीज़ा प्रवेश",
    colRequiredIn: "वीज़ा आवश्यक प्रवेश",
    showingTop60:
      "{total} में से शीर्ष 60 परिणाम — किसी भी देश को देखने के लिए खोज या फ़िल्टर उपयोग करें।",

    travelHub: "ट्रैवल हब",
    savedLocally: "आपके ब्राउज़र में स्थानीय रूप से सहेजा गया",
    savedPassportsHeading: "सहेजे गए पासपोर्ट ({count})",
    savedPassportsEmpty:
      "दोहरे पासपोर्ट तुलना के लिए एक्सप्लोरर हेडर से पासपोर्ट सहेजें।",
    tripWatchlistHeading: "ट्रिप वॉचलिस्ट ({count})",
    tripWatchlistEmpty: "किसी भी गंतव्य को बुकमार्क करने के लिए स्टार आइकन दबाएं।",

    sponsorTitle: "क्या आपको मेरा काम पसंद आया?",
    sponsorBody:
      "VisaScope को स्वतंत्र रूप से और मुफ्त में बनाया गया है। अगर इससे आपकी यात्रा योजना में मदद मिली, तो Buy Me a Coffee पर मेरा समर्थन करें!",
    sponsorCta: "Buy Me a Coffee पर समर्थन करें",
    footerTagline: "VisaScope · Next.js 15, Supabase, Firebase और BigQuery एनालिटिक्स",
    footerDisclaimer: "यात्रा से पहले आधिकारिक दूतावास सलाह की पुष्टि अवश्य करें।",

    askAi: "AI सलाहकार",
    aiTitle: "VisaScope AI सलाहकार",
    aiLocalEngine: "तुरंत स्थानीय डेटा इंजन",
    aiWelcome:
      "{profile} के लिए वीज़ा-मुक्त गंतव्य, ठहराव अवधि, ई-वीज़ा या वॉचलिस्ट के बारे में कुछ भी पूछें।",
    aiPlaceholder: "{profile} के यात्रा नियम पूछें...",
    aiThinking: "सोच रहा है…",
    aiPrompts: [
      "मैं यूरोप में वीज़ा-मुक्त कहाँ जा सकता हूँ?",
      "मेरे सबसे लंबे वीज़ा-मुक्त ठहराव कौन से हैं?",
      "एशिया में कौन से देश ई-वीज़ा देते हैं?",
      "मेरी वॉचलिस्ट स्थिति जांचें",
    ],
  },

  es: {
    skipToMain: "Saltar al contenido principal",
    brandTagline: "Inteligencia Global de Pasaportes",
    navExplorer: "Explorador",
    navRanking: "Ranking",
    navAnalytics: "Analítica",
    supportFull: "Invítame un café",
    supportShort: "Apoyar",
    hub: "Panel",
    openHubAria: "Abrir Panel de Viajes",
    languageLabel: "Idioma",
    switchToLight: "Cambiar a modo claro",
    switchToDark: "Cambiar a modo oscuro",
    visits: "visitas",
    totalVisitors: "{count} visitantes totales",
    close: "Cerrar",
    reset: "Restablecer",
    clearSearch: "Limpiar búsqueda",
    explore: "Explorar",
    explorePassport: "Explorar pasaporte",
    allRegions: "Todas las regiones",
    other: "Otro",
    unavailable: "No disponible",
    loading: "Cargando…",
    updated: "Actualizado",
    lastUpdated: "Última actualización",
    previewModeNotice:
      "Modo vista previa: las variables de Supabase no están configuradas aún; los datos en vivo se obtienen directamente del CSV de Passport Index.",
    remove: "Eliminar",
    send: "Enviar pregunta",

    categories: {
      visa_free: { label: "Sin visa", shortLabel: "Sin visa" },
      visa_on_arrival: { label: "Visa al llegar", shortLabel: "Al llegar" },
      e_visa: { label: "e-Visa", shortLabel: "e-Visa / eTA" },
      visa_required: { label: "Requiere visa", shortLabel: "Requiere visa" },
      own_country: { label: "País propio", shortLabel: "Propio" },
    },
    reqUpToDays: "Hasta {days} días",
    reqHomeCountry: "País del pasaporte seleccionado",
    reqEta: "eTA requerida",
    reqNoAdmission: "Sin admisión",
    reqOnlineEvisa: "e-Visa en línea",
    reqIssuedOnArrival: "Emitida al llegar",
    reqFreedomOfMovement: "Libre circulación",
    reqEmbassyVisa: "Visa de embajada requerida",
    reqNoData: "Sin datos",
    antarcticTreaty: "Tratado Antártico",
    antarcticDetail:
      "Territorio del Tratado Antártico · Se requiere permiso de expedición (sin visa nacional)",
    antarcticSubregion: "Antártida · Polo Sur",

    passportBadge: "Pasaporte de {country}",
    save: "Guardar",
    saved: "Guardado",
    explorerTitle: "Explorador Global de Requisitos de Visa",
    explorerSubtitle:
      "Selecciona cualquier pasaporte — o combina doble nacionalidad — para visualizar acceso sin visa, visas al llegar, e-Visas y reglas consulares en {count} destinos.",
    totalArea: "Área total",
    capital: "Capital",
    globalSizeRank: "Ranking por área",
    largestRank: "#{rank} más grande",
    ofWorldLand: "{pct} de la tierra mundial",
    geographicArea: "Área geográfica",
    worldRegion: "Región mundial",
    federalCapitalHint: "Capital federal · 50 estados abajo",
    dualPassportMode: "Modo doble pasaporte:",
    addSecondPassport: "+ Añadir 2.º pasaporte…",
    unlockedVs: "+{count} desbloqueados vs {iso}",

    selectPassportAria: "Seleccionar país del pasaporte",
    searchAnyLanguage: "Buscar en cualquier idioma (España, Egypt, مصر, 日本)...",
    noPassportFound: "No se encontró ningún pasaporte para “{query}”",
    quickPick: "Acceso rápido:",

    globalRank: "Ranking global",
    ofTotal: "de {total}",
    mobilityScore: "Puntuación de movilidad",

    mapTitle: "Mapa Global de Acceso con Visa",
    mapSubtitle2d:
      "Pasa el cursor para reglas y área · Haz clic en un país para cambiar de pasaporte · Desplaza para zoom",
    mapSubtitle3d:
      "Arrastra para girar el globo 3D · Rueda para zoom · Pasa el cursor para reglas y km² · Pulsa Visítame",
    visitMe: "Visítame",
    spinning: "Girando…",
    visitMeAria: "Elegir un destino aleatorio en el globo 3D",
    view2d: "Mapa 2D",
    view3d: "Globo 3D",
    spin: "Girar",
    pauseSpinAria: "Pausar rotación automática",
    resumeSpinAria: "Reanudar rotación automática",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    resetMap: "Restablecer vista",
    legendSelected: "Pasaporte seleccionado",
    legendDots: "Puntos = islas y microestados",
    showingMapBreakdown: "Mostrando {total} ({polygons} regiones + {markers} puntos)",
    zoomLabel: "Zoom",
    visitMePick: "Destino aleatorio",
    spinAgain: "Girar de nuevo",
    bestAccessVia: "Mejor acceso con pasaporte {iso}",
    clickToExplore: "Haz clic para explorar el pasaporte de {country}",
    plus50States: "+ 50 capitales estatales",

    directoryTitle: "Directorio de destinos",
    showingDestinations: "Mostrando {shown} de {total} destinos",
    combinedAccessHint: "(mejor acceso entre los pasaportes combinados)",
    searchDestinationPlaceholder: "Buscar destino (cualquier idioma)...",
    allTab: "Todos",
    watchlist: "Favoritos",
    emptyWatchlist: "Tu lista de favoritos no tiene destinos coincidentes.",
    emptyFilter: "Ningún destino coincide con los filtros actuales.",
    resetFilters: "Restablecer filtros",
    colDestination: "Destino",
    colRegion: "Región",
    colVisaStatus: "Estado de visa",
    colStayDetails: "Estancia / Detalles",
    colBestVia: "Mejor vía",
    colAction: "Acción",

    usCapitalsTitle: "Capitales estatales de EE. UU.",
    us50States: "50 estados",
    usFederalCapital: "Capital federal",
    collapse: "Ocultar",
    show: "Mostrar",
    usSearchPlaceholder: "Buscar estado, código o capital (ej. Texas, Austin, CA)...",
    usNoMatch: "Ningún estado o capital de EE. UU. coincide con “{query}”.",
    usRegionAll: "Todos",
    usRegionSouth: "Sur",
    usRegionWest: "Oeste",
    usRegionMidwest: "Medio Oeste",
    usRegionNortheast: "Noreste",

    liveGlobalIndex: "Índice Global en Vivo",
    rankingTitle: "Ranking de Pasaportes en Vivo",
    rankingSubtitle:
      "Calculado dinámicamente para {total} pasaportes según su Puntuación de Movilidad (Sin visa + Visa al llegar). Haz clic en cualquier fila para verla en el mapa.",
    rankingPreviewNotice:
      "Modo vista previa: el ranking se calcula en tiempo real desde el CSV de Passport Index hasta configurar Supabase.",
    rankBadge: "Puesto #{rank}",
    leadingMobility: "Mayor movilidad",
    destinationsCount: "{count} destinos",
    showingPassports: "Mostrando {shown} de {total} pasaportes",
    searchRankingPlaceholder: "Buscar país (cualquier idioma)...",
    noPassportsMatch: "No hay pasaportes que coincidan con “{query}”",
    colGlobalRank: "Ranking global",
    colCountry: "País",
    colMobilityScore: "Movilidad",

    analyticsBadge: "Analítica de Datos",
    analyticsTitle: "Analítica de Movilidad y Apertura Global",
    analyticsSubtitle:
      "Compara regiones, enfrenta pasaportes lado a lado, descubre los países más acogedores y supervisa la calidad del dataset.",
    sourceLabel: "Fuente",
    avgMobilityScore: "Movilidad promedio",
    medianLabel: "Mediana",
    strongestPassport: "Pasaporte más fuerte",
    easyEntryDestinations: "destinos de fácil entrada",
    mostWelcomingCountry: "País más acogedor",
    passportsWelcomed: "pasaportes aceptados",
    datasetCompleteness: "Integridad de datos",
    pairsLabel: "pares",
    regionalBreakdownTitle: "Desglose de movilidad regional",
    regionalBreakdownSubtitle:
      "Distribución media de acceso con visa por región mundial",
    stackedPct: "Apilado %",
    avgScore: "Media",
    passportsCount: "{count} pasaportes",
    topLabel: "Top",
    avgLabel: "prom.",
    comparatorTitle: "Comparador de pasaportes",
    comparatorSubtitle:
      "Compara dos pasaportes cara a cara y descubre su poder combinado",
    vsLabel: "vs",
    comparingPassports: "Comparando pasaportes…",
    combinedDualPower: "Poder dual combinado",
    easyEntryTogether: "destinos de fácil entrada juntos",
    scoreDifference: "Diferencia",
    tied: "Empate",
    openOnMap: "Abrir en el mapa",
    exclusiveOver: "destinos exclusivos sobre {iso}",
    dataQualityTitle: "Calidad de datos y pipeline BigQuery",
    dataQualitySubtitle:
      "Controles automáticos de higiene inspirados en DAK y pruebas dbt",
    bigQueryActive: "BigQuery activo · {dataset}",
    bigQueryReady: "BigQuery listo (configurar env vars)",
    matrixCoverage: "Cobertura de matriz",
    nullRegions: "Regiones nulas",
    nullIso2: "Códigos ISO2 nulos",
    lastSynced: "Última sincronización",
    opennessTitle: "Índice de apertura (países más acogedores)",
    opennessSubtitle:
      "Clasificados según cuántos pasaportes entran sin visa o con visa al llegar",
    searchOpennessPlaceholder: "Buscar destino...",
    colRank: "Puesto",
    colWelcomingScore: "Puntuación",
    colVisaFreeIn: "Sin visa (ent.)",
    colVoaIn: "Al llegar (ent.)",
    colEvisaIn: "e-Visa (ent.)",
    colRequiredIn: "Requerida (ent.)",
    showingTop60:
      "Mostrando los 60 mejores de {total} destinos — usa búsqueda o filtro regional para ver cualquier país.",

    travelHub: "Panel de Viajes",
    savedLocally: "Guardado localmente en tu navegador",
    savedPassportsHeading: "Pasaportes guardados ({count})",
    savedPassportsEmpty:
      "Guarda pasaportes desde el Explorador para combinarlos rápidamente.",
    tripWatchlistHeading: "Lista de destinos ({count})",
    tripWatchlistEmpty:
      "Pulsa el icono de estrella junto a cualquier destino para guardarlo aquí.",

    sponsorTitle: "¿Te gusta mi trabajo?",
    sponsorBody:
      "VisaScope se desarrolla y mantiene de forma independiente y gratuita. Si te ayudó a explorar visas o planificar un viaje, ¡puedes apoyarme en Buy Me a Coffee!",
    sponsorCta: "Apóyame en Buy Me a Coffee",
    footerTagline: "VisaScope · Next.js 15, Supabase, Firebase y BigQuery Analytics",
    footerDisclaimer:
      "Verifica siempre los requisitos oficiales con las embajadas antes de viajar.",

    askAi: "Preguntar IA",
    aiTitle: "Asesor IA de VisaScope",
    aiLocalEngine: "Motor local instantáneo",
    aiWelcome:
      "Pregunta cualquier cosa sobre destinos sin visa, estancias máximas, e-Visas o tus favoritos para {profile}.",
    aiPlaceholder: "Pregunta sobre reglas de viaje de {profile}...",
    aiThinking: "Pensando…",
    aiPrompts: [
      "¿Dónde puedo viajar sin visa en Europa?",
      "¿Cuáles son mis estancias sin visa más largas?",
      "¿Qué países ofrecen e-Visa en Asia?",
      "Revisar el estado de mis favoritos",
    ],
  },

  ar: {
    skipToMain: "الانتقال إلى المحتوى الرئيسي",
    brandTagline: "مؤشر الجوازات العالمي",
    navExplorer: "المستكشف",
    navRanking: "الترتيب",
    navAnalytics: "التحليلات",
    supportFull: "ادعمني بقهوة",
    supportShort: "ادعمني",
    hub: "مفضلتي",
    openHubAria: "فتح مركز السفر",
    languageLabel: "اللغة",
    switchToLight: "التبديل إلى الوضع الفاتح",
    switchToDark: "التبديل إلى الوضع الداكن",
    visits: "زيارة",
    totalVisitors: "إجمالي الزيارات: {count}",
    close: "إغلاق",
    reset: "إعادة تعيين",
    clearSearch: "مسح البحث",
    explore: "استكشف",
    explorePassport: "استكشف الجواز",
    allRegions: "جميع المناطق",
    other: "أخرى",
    unavailable: "غير متوفر",
    loading: "جارٍ التحميل…",
    updated: "آخر تحديث",
    lastUpdated: "آخر تحديث",
    previewModeNotice:
      "وضع المعاينة: لم يتم إعداد متغيرات Supabase بعد، لذا يتم عرض البيانات مباشرةً من ملف CSV على GitHub.",
    remove: "إزالة",
    send: "إرسال السؤال",

    categories: {
      visa_free: { label: "بدون تأشيرة", shortLabel: "بدون تأشيرة" },
      visa_on_arrival: { label: "تأشيرة عند الوصول", shortLabel: "عند الوصول" },
      e_visa: { label: "تأشيرة إلكترونية", shortLabel: "إلكترونية / eTA" },
      visa_required: { label: "تأشيرة مسبقة", shortLabel: "تتطلب تأشيرة" },
      own_country: { label: "بلد الجواز", shortLabel: "بلد الجواز" },
    },
    reqUpToDays: "حتى {days} يومًا",
    reqHomeCountry: "دولة جواز السفر المحدد",
    reqEta: "تصريح سفر إلكتروني (eTA)",
    reqNoAdmission: "الدخول غير مسموح",
    reqOnlineEvisa: "تأشيرة إلكترونية عبر الإنترنت",
    reqIssuedOnArrival: "تُمنح عند الوصول",
    reqFreedomOfMovement: "حرية التنقل",
    reqEmbassyVisa: "تتطلب تأشيرة من السفارة",
    reqNoData: "لا توجد بيانات",
    antarcticTreaty: "معاهدة أنتاركتيكا",
    antarcticDetail:
      "إقليم خاضع لمعاهدة أنتاركتيكا · يتطلب تصريح بعثة (دون تأشيرة وطنية)",
    antarcticSubregion: "أنتاركتيكا · القطب الجنوبي",

    passportBadge: "جواز {country}",
    save: "حفظ",
    saved: "محفوظ",
    explorerTitle: "مستكشف متطلبات التأشيرات العالمي",
    explorerSubtitle:
      "اختر أي جواز سفر — أو ادمج جوازَين مزدوجَين — لاستعراض الدخول بدون تأشيرة والتأشيرات عند الوصول والتأشيرات الإلكترونية في {count} وجهة حول العالم.",
    totalArea: "المساحة الكلية",
    capital: "العاصمة",
    globalSizeRank: "ترتيب المساحة",
    largestRank: "المرتبة #{rank} عالميًا",
    ofWorldLand: "{pct} من يابسة العالم",
    geographicArea: "الإقليم الجغرافي",
    worldRegion: "المنطقة العالمية",
    federalCapitalHint: "العاصمة الفيدرالية · 50 ولاية أدناه",
    dualPassportMode: "وضع الجواز المزدوج:",
    addSecondPassport: "+ إضافة جواز ثانٍ…",
    unlockedVs: "+{count} وجهة إضافية مقارنةً بـ {iso}",

    selectPassportAria: "اختر دولة الجواز",
    searchAnyLanguage: "ابحث بأي لغة (مصر، Egypt، 日本، मिस्र)...",
    noPassportFound: "لم يتم العثور على جواز مطابق لـ «{query}»",
    quickPick: "اختيار سريع:",

    globalRank: "الترتيب العالمي",
    ofTotal: "من {total}",
    mobilityScore: "درجة التنقل",

    mapTitle: "خريطة الوصول العالمية بالتأشيرات",
    mapSubtitle2d:
      "مرّر المؤشر لعرض شروط الدخول والمساحة · انقر على أي دولة لتغيير الجواز · مرّر للتكبير",
    mapSubtitle3d:
      "اسحب لتدوير الكرة ثلاثية الأبعاد · مرّر للتكبير · اضغط «اختر لي وجهة» للاختيار العشوائي",
    visitMe: "اختر لي وجهة",
    spinning: "جارٍ الدوران…",
    visitMeAria: "اختيار وجهة عشوائية على الكرة ثلاثية الأبعاد",
    view2d: "خريطة ثنائية الأبعاد",
    view3d: "كرة ثلاثية الأبعاد",
    spin: "دوران",
    pauseSpinAria: "إيقاف الدوران التلقائي",
    resumeSpinAria: "تشغيل الدوران التلقائي",
    zoomIn: "تكبير",
    zoomOut: "تصغير",
    resetMap: "إعادة ضبط العرض",
    legendSelected: "الجواز المحدد",
    legendDots: "النقاط = الجزر والدول الصغيرة",
    showingMapBreakdown: "عرض {total} ({polygons} منطقة + {markers} نقطة)",
    zoomLabel: "التكبير",
    visitMePick: "اقتراح عشوائي",
    spinAgain: "تدوير مجددًا",
    bestAccessVia: "أفضل دخول عبر جواز {iso}",
    clickToExplore: "انقر لاستكشاف جواز {country}",
    plus50States: "+ 50 عاصمة ولاية",

    directoryTitle: "دليل الوجهات",
    showingDestinations: "عرض {shown} من أصل {total} وجهة",
    combinedAccessHint: "(أفضل صلاحية دخول بين الجوازات المدمجة)",
    searchDestinationPlaceholder: "ابحث عن وجهة (بأي لغة)...",
    allTab: "الكل",
    watchlist: "المفضلة",
    emptyWatchlist: "لا توجد وجهات مطابقة في قائمة المفضلة بعد.",
    emptyFilter: "لا توجد وجهات تطابق عوامل التصفية الحالية.",
    resetFilters: "إعادة ضبط التصفية",
    colDestination: "الوجهة",
    colRegion: "المنطقة",
    colVisaStatus: "حالة التأشيرة",
    colStayDetails: "مدة الإقامة / التفاصيل",
    colBestVia: "الأفضل عبر",
    colAction: "إجراء",

    usCapitalsTitle: "عواصم الولايات الأمريكية",
    us50States: "50 ولاية",
    usFederalCapital: "العاصمة الفيدرالية",
    collapse: "إخفاء",
    show: "إظهار",
    usSearchPlaceholder: "ابحث عن الولاية أو الرمز أو العاصمة (مثل Texas أو Austin)...",
    usNoMatch: "لا توجد ولاية أو عاصمة أمريكية مطابقة لـ «{query}».",
    usRegionAll: "الكل",
    usRegionSouth: "الجنوب",
    usRegionWest: "الغرب",
    usRegionMidwest: "الغرب الأوسط",
    usRegionNortheast: "الشمال الشرقي",

    liveGlobalIndex: "المؤشر العالمي المباشر",
    rankingTitle: "ترتيب جوازات السفر المباشر",
    rankingSubtitle:
      "يُحتسب تلقائيًا لـ {total} جواز سفر وفق درجة التنقل (بدون تأشيرة + عند الوصول). انقر على أي صف لاستعراضه على الخريطة.",
    rankingPreviewNotice:
      "وضع المعاينة: يُحسب الترتيب لحظيًا من ملف CSV لحين تفعيل متغيرات Supabase.",
    rankBadge: "المرتبة #{rank}",
    leadingMobility: "الأعلى تنقلًا",
    destinationsCount: "{count} وجهة",
    showingPassports: "عرض {shown} من أصل {total} جواز",
    searchRankingPlaceholder: "ابحث عن دولة (بأي لغة)...",
    noPassportsMatch: "لا توجد جوازات مطابقة لـ «{query}»",
    colGlobalRank: "الترتيب العالمي",
    colCountry: "الدولة",
    colMobilityScore: "درجة التنقل",

    analyticsBadge: "تحليلات البيانات",
    analyticsTitle: "تحليلات التنقل والانفتاح العالمي",
    analyticsSubtitle:
      "قارن بين المناطق الجغرافية، وقارن جوازَين وجهًا لوجه، وتعرّف على أكثر الدول انفتاحًا وتابع جودة البيانات.",
    sourceLabel: "المصدر",
    avgMobilityScore: "متوسط درجة التنقل",
    medianLabel: "الوسيط",
    strongestPassport: "أقوى جواز سفر",
    easyEntryDestinations: "وجهة سهلة الدخول",
    mostWelcomingCountry: "أكثر الدول انفتاحًا",
    passportsWelcomed: "جوازًا مرحّبًا به",
    datasetCompleteness: "اكتمال البيانات",
    pairsLabel: "زوج بيانات",
    regionalBreakdownTitle: "توزيع التنقل حسب المنطقة",
    regionalBreakdownSubtitle: "متوسط توزيع صلاحيات التأشيرات عبر جميع جوازات كل إقليم",
    stackedPct: "نسب مئوية",
    avgScore: "متوسط الدرجة",
    passportsCount: "{count} جواز",
    topLabel: "الأعلى",
    avgLabel: "متوسط",
    comparatorTitle: "مقارنة جوازَين",
    comparatorSubtitle: "قارن بين جوازَين جنبًا إلى جنب واكتشف قوتهما المزدوجة",
    vsLabel: "ضد",
    comparingPassports: "جارٍ مقارنة الجوازين…",
    combinedDualPower: "القوة المزدوجة المشتركة",
    easyEntryTogether: "وجهة سهلة الدخول معًا",
    scoreDifference: "فارق النقاط",
    tied: "متعادلان",
    openOnMap: "فتح على الخريطة",
    exclusiveOver: "وجهة حصرية إضافية مقارنةً بـ {iso}",
    dataQualityTitle: "جودة البيانات وخط معالجة BigQuery",
    dataQualitySubtitle: "فحوصات جودة تلقائية مستوحاة من أدوات تحليل البيانات واختبارات dbt",
    bigQueryActive: "BigQuery نشط · {dataset}",
    bigQueryReady: "BigQuery جاهز (أضف متغيرات البيئة)",
    matrixCoverage: "تغطية المصفوفة",
    nullRegions: "مناطق فارغة",
    nullIso2: "رموز ISO2 فارغة",
    lastSynced: "آخر مزامنة",
    opennessTitle: "مؤشر انفتاح الوجهات (أكثر الدول ترحيبًا)",
    opennessSubtitle: "مرتّبة حسب عدد الجوازات التي تدخل بدون تأشيرة أو عند الوصول",
    searchOpennessPlaceholder: "ابحث عن وجهة...",
    colRank: "الترتيب",
    colWelcomingScore: "درجة الانفتاح",
    colVisaFreeIn: "دخول بدون تأشيرة",
    colVoaIn: "دخول عند الوصول",
    colEvisaIn: "دخول إلكتروني",
    colRequiredIn: "يتطلب تأشيرة",
    showingTop60:
      "عرض أفضل 60 من أصل {total} وجهة مطابقة — استخدم البحث أو التصفية لعرض أي دولة.",

    travelHub: "مركز السفر",
    savedLocally: "محفوظ محليًا في متصفحك",
    savedPassportsHeading: "الجوازات المحفوظة ({count})",
    savedPassportsEmpty:
      "احفظ الجوازات من أعلى صفحة المستكشف للدمج والمقارنة السريعة.",
    tripWatchlistHeading: "قائمة الوجهات المفضلة ({count})",
    tripWatchlistEmpty: "اضغط على رمز النجمة بجانب أي وجهة لإضافتها هنا.",

    sponsorTitle: "هل أعجبك عملي؟",
    sponsorBody:
      "يتم تطوير وصيانة VisaScope بشكل مستقل ومجاني بالكامل. إذا ساعدك في استكشاف التأشيرات أو التخطيط لرحلتك، يمكنك دعمي عبر Buy Me a Coffee!",
    sponsorCta: "ادعمني على Buy Me a Coffee",
    footerTagline: "VisaScope · Next.js 15 وSupabase وFirebase وتحليلات BigQuery",
    footerDisclaimer: "تحقّق دائمًا من شروط الدخول الرسمية عبر السفارات قبل السفر.",

    askAi: "اسأل الذكاء الاصطناعي",
    aiTitle: "مساعد VisaScope الذكي",
    aiLocalEngine: "محرك بيانات محلي فوري",
    aiWelcome:
      "اسأل أي سؤال حول الوجهات بدون تأشيرة، أو مدة الإقامة، أو التأشيرات الإلكترونية، أو مفضلتك لـ {profile}.",
    aiPlaceholder: "اسأل عن قواعد السفر لـ {profile}...",
    aiThinking: "جارٍ التفكير…",
    aiPrompts: [
      "أين يمكنني السفر بدون تأشيرة في أوروبا؟",
      "ما أطول مدة إقامة بدون تأشيرة متاحة لي؟",
      "ما الدول التي تتيح تأشيرة إلكترونية في آسيا؟",
      "تحقق من حالة قائمة المفضلة",
    ],
  },
};

export function interpolate(
  template: string,
  vars?: Record<string, string | number>
): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}

const REGION_TRANSLATIONS: Record<string, Record<Locale, string>> = {
  Africa: { en: "Africa", zh: "非洲", hi: "अफ़्रीका", es: "África", ar: "أفريقيا" },
  Americas: { en: "Americas", zh: "美洲", hi: "अमेरिका", es: "Américas", ar: "الأمريكتان" },
  Asia: { en: "Asia", zh: "亚洲", hi: "एशिया", es: "Asia", ar: "آسيا" },
  Europe: { en: "Europe", zh: "欧洲", hi: "यूरोप", es: "Europa", ar: "أوروبا" },
  Oceania: { en: "Oceania", zh: "大洋洲", hi: "ओशिनिया", es: "Oceanía", ar: "أوقيانوسيا" },
  Antarctic: { en: "Antarctic", zh: "南极", hi: "अंटार्कटिक", es: "Antártida", ar: "أنتاركتيكا" },
  Other: { en: "Other", zh: "其他", hi: "अन्य", es: "Otro", ar: "أخرى" },
  "Northern Africa": { en: "Northern Africa", zh: "北非", hi: "उत्तरी अफ़्रीका", es: "Norte de África", ar: "شمال أفريقيا" },
  "Sub-Saharan Africa": { en: "Sub-Saharan Africa", zh: "撒哈拉以南非洲", hi: "उप-सहारा अफ़्रीका", es: "África subsahariana", ar: "أفريقيا جنوب الصحراء" },
  "Eastern Africa": { en: "Eastern Africa", zh: "东非", hi: "पूर्वी अफ़्रीका", es: "África oriental", ar: "شرق أفريقيا" },
  "Western Africa": { en: "Western Africa", zh: "西非", hi: "पश्चिमी अफ़्रीका", es: "África occidental", ar: "غرب أفريقيا" },
  "Middle Africa": { en: "Middle Africa", zh: "中非", hi: "मध्य अफ़्रीका", es: "África central", ar: "وسط أفريقيا" },
  "Southern Africa": { en: "Southern Africa", zh: "南部非洲", hi: "दक्षिणी अफ़्रीका", es: "África meridional", ar: "جنوب أفريقيا" },
  "North America": { en: "North America", zh: "北美洲", hi: "उत्तरी अमेरिका", es: "Norteamérica", ar: "أمريكا الشمالية" },
  "South America": { en: "South America", zh: "南美洲", hi: "दक्षिण अमेरिका", es: "Sudamérica", ar: "أمريكا الجنوبية" },
  "Central America": { en: "Central America", zh: "中美洲", hi: "मध्य अमेरिका", es: "Centroamérica", ar: "أمريكا الوسطى" },
  Caribbean: { en: "Caribbean", zh: "加勒比海地区", hi: "कैरेबियन", es: "Caribe", ar: "الكاريبي" },
  "Western Asia": { en: "Western Asia", zh: "西亚", hi: "पश्चिमी एशिया", es: "Asia occidental", ar: "غرب آسيا" },
  "Eastern Asia": { en: "Eastern Asia", zh: "东亚", hi: "पूर्वी एशिया", es: "Asia oriental", ar: "شرق آسيا" },
  "South-Eastern Asia": { en: "South-Eastern Asia", zh: "东南亚", hi: "दक्षिण-पूर्वी एशिया", es: "Sudeste asiático", ar: "جنوب شرق آسيا" },
  "Southern Asia": { en: "Southern Asia", zh: "南亚", hi: "दक्षिणी एशिया", es: "Asia meridional", ar: "جنوب آسيا" },
  "Central Asia": { en: "Central Asia", zh: "中亚", hi: "मध्य एशिया", es: "Asia central", ar: "آسيا الوسطى" },
  "Western Europe": { en: "Western Europe", zh: "西欧", hi: "पश्चिमी यूरोप", es: "Europa occidental", ar: "أوروبا الغربية" },
  "Northern Europe": { en: "Northern Europe", zh: "北欧", hi: "उत्तरी यूरोप", es: "Europa del norte", ar: "أوروبا الشمالية" },
  "Southern Europe": { en: "Southern Europe", zh: "南欧", hi: "दक्षिणी यूरोप", es: "Europa meridional", ar: "أوروبا الجنوبية" },
  "Eastern Europe": { en: "Eastern Europe", zh: "东欧", hi: "पूर्वी यूरोप", es: "Europa oriental", ar: "أوروبا الشرقية" },
  "Central Europe": { en: "Central Europe", zh: "中欧", hi: "मध्य यूरोप", es: "Europa central", ar: "أوروبا الوسطى" },
  "Southeast Europe": { en: "Southeast Europe", zh: "东南欧", hi: "दक्षिण-पूर्वी यूरोप", es: "Europa sudoriental", ar: "جنوب شرق أوروبا" },
  "Australia and New Zealand": { en: "Australia and New Zealand", zh: "澳大利亚和新西兰", hi: "ऑस्ट्रेलिया और न्यूज़ीलैंड", es: "Australia y Nueva Zelanda", ar: "أستراليا ونيوزيلندا" },
  Melanesia: { en: "Melanesia", zh: "美拉尼西亚", hi: "मेलानेशिया", es: "Melanesia", ar: "ميلانيزيا" },
  Micronesia: { en: "Micronesia", zh: "密克罗尼西亚", hi: "माइक्रोनेशिया", es: "Micronesia", ar: "ميكرونيزيا" },
  Polynesia: { en: "Polynesia", zh: "波利尼西亚", hi: "पॉलीनेशिया", es: "Polinesia", ar: "بولينيزيا" },
};

export function translateRegionName(
  region: string | null | undefined,
  locale: Locale
): string {
  if (!region) return TRANSLATIONS[locale].other;
  const hit = REGION_TRANSLATIONS[region];
  return hit ? hit[locale] : region;
}

export function formatLocalizedRequirement(
  category: VisaCategory,
  requirement: string,
  days: number | null,
  locale: Locale
): string {
  const dict = TRANSLATIONS[locale];
  if (category === "own_country") {
    return dict.reqHomeCountry;
  }
  if (days !== null && days > 0) {
    return interpolate(dict.reqUpToDays, { days });
  }
  const normalized = requirement.trim().toLowerCase();
  if (normalized === "eta") return dict.reqEta;
  if (normalized === "no admission") return dict.reqNoAdmission;
  if (normalized === "e-visa") return dict.reqOnlineEvisa;
  if (normalized === "visa on arrival") return dict.reqIssuedOnArrival;
  if (normalized === "visa free") return dict.reqFreedomOfMovement;
  if (normalized === "visa required") return dict.reqEmbassyVisa;
  return requirement;
}

export function formatLocalizedTimestamp(
  isoString: string | null,
  locale: Locale
): string {
  const dict = TRANSLATIONS[locale];
  if (!isoString) return dict.unavailable;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return dict.unavailable;
  const bcp47 = getLocaleOption(locale).bcp47;
  return new Intl.DateTimeFormat(bcp47, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}
