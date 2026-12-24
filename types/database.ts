export type VisaCategory =
  | "visa_free"
  | "visa_on_arrival"
  | "e_visa"
  | "visa_required"
  | "own_country";

export type DataSourceMode = "supabase" | "fallback";

export type CountryRow = {
  iso3: string;
  iso2: string | null;
  name: string;
  region: string | null;
};

export type VisaRequirementRow = {
  id: number;
  passport_iso3: string;
  destination_iso3: string;
  requirement: string;
  category: VisaCategory;
  days: number | null;
  updated_at: string;
};

export type PassportRankingRow = {
  rank: number;
  passport_iso3: string;
  iso2: string | null;
  country_name: string;
  region: string | null;
  visa_free_count: number;
  visa_on_arrival_count: number;
  e_visa_count: number;
  visa_required_count: number;
  mobility_score: number;
  last_updated: string | null;
};

export type UserTravelHubRow = {
  user_id: string;
  saved_passports: string[];
  watchlist: string[];
  updated_at: string;
};

export type SiteMetricRow = {
  key: string;
  count: number;
  updated_at: string;
};

export interface VisaDestinationItem {
  destination_iso3: string;
  destination_iso2: string | null;
  destination_name: string;
  destination_region: string | null;
  requirement: string;
  category: VisaCategory;
  days: number | null;
  updated_at: string;
}

export interface PassportSummary {
  visa_free: number;
  visa_on_arrival: number;
  e_visa: number;
  visa_required: number;
  total_destinations: number;
  mobility_score: number;
}

export interface ExplorerData {
  passport: CountryRow;
  ranking: PassportRankingRow;
  totalPassports: number;
  summary: PassportSummary;
  destinations: VisaDestinationItem[];
  lastUpdated: string | null;
  dataSource: DataSourceMode;
}

export interface RankingsData {
  rankings: PassportRankingRow[];
  totalPassports: number;
  lastUpdated: string | null;
  dataSource: DataSourceMode;
}

export type Database = {
  public: {
    Tables: {
      countries: {
        Row: CountryRow;
        Insert: {
          iso3: string;
          iso2?: string | null;
          name: string;
          region?: string | null;
        };
        Update: {
          iso3?: string;
          iso2?: string | null;
          name?: string;
          region?: string | null;
        };
        Relationships: [];
      };
      visa_requirements: {
        Row: VisaRequirementRow;
        Insert: {
          id?: number;
          passport_iso3: string;
          destination_iso3: string;
          requirement: string;
          category: VisaCategory;
          days?: number | null;
          updated_at?: string;
        };
        Update: {
          id?: number;
          passport_iso3?: string;
          destination_iso3?: string;
          requirement?: string;
          category?: VisaCategory;
          days?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "visa_requirements_passport_iso3_fkey";
            columns: ["passport_iso3"];
            isOneToOne: false;
            referencedRelation: "countries";
            referencedColumns: ["iso3"];
          },
          {
            foreignKeyName: "visa_requirements_destination_iso3_fkey";
            columns: ["destination_iso3"];
            isOneToOne: false;
            referencedRelation: "countries";
            referencedColumns: ["iso3"];
          },
        ];
      };
      user_travel_hub: {
        Row: UserTravelHubRow;
        Insert: {
          user_id: string;
          saved_passports?: string[];
          watchlist?: string[];
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          saved_passports?: string[];
          watchlist?: string[];
          updated_at?: string;
        };
        Relationships: [];
      };
      site_metrics: {
        Row: SiteMetricRow;
        Insert: {
          key: string;
          count?: number;
          updated_at?: string;
        };
        Update: {
          key?: string;
          count?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      live_passport_rankings: {
        Row: PassportRankingRow;
        Relationships: [];
      };
    };
    Functions: {
      increment_site_visitors: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
