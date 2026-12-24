export type UsRegion = "Northeast" | "Midwest" | "South" | "West";

export interface UsStateCapital {
  name: string;
  abbr: string;
  capital: string;
  region: UsRegion;
  areaKm2: number;
}

export const US_STATE_CAPITALS: readonly UsStateCapital[] = [
  { name: "Alabama", abbr: "AL", capital: "Montgomery", region: "South", areaKm2: 135767 },
  { name: "Alaska", abbr: "AK", capital: "Juneau", region: "West", areaKm2: 1723337 },
  { name: "Arizona", abbr: "AZ", capital: "Phoenix", region: "West", areaKm2: 295234 },
  { name: "Arkansas", abbr: "AR", capital: "Little Rock", region: "South", areaKm2: 137732 },
  { name: "California", abbr: "CA", capital: "Sacramento", region: "West", areaKm2: 423967 },
  { name: "Colorado", abbr: "CO", capital: "Denver", region: "West", areaKm2: 269601 },
  { name: "Connecticut", abbr: "CT", capital: "Hartford", region: "Northeast", areaKm2: 14357 },
  { name: "Delaware", abbr: "DE", capital: "Dover", region: "South", areaKm2: 6446 },
  { name: "Florida", abbr: "FL", capital: "Tallahassee", region: "South", areaKm2: 170312 },
  { name: "Georgia", abbr: "GA", capital: "Atlanta", region: "South", areaKm2: 153910 },
  { name: "Hawaii", abbr: "HI", capital: "Honolulu", region: "West", areaKm2: 28313 },
  { name: "Idaho", abbr: "ID", capital: "Boise", region: "West", areaKm2: 216443 },
  { name: "Illinois", abbr: "IL", capital: "Springfield", region: "Midwest", areaKm2: 149995 },
  { name: "Indiana", abbr: "IN", capital: "Indianapolis", region: "Midwest", areaKm2: 94326 },
  { name: "Iowa", abbr: "IA", capital: "Des Moines", region: "Midwest", areaKm2: 145746 },
  { name: "Kansas", abbr: "KS", capital: "Topeka", region: "Midwest", areaKm2: 213100 },
  { name: "Kentucky", abbr: "KY", capital: "Frankfort", region: "South", areaKm2: 104656 },
  { name: "Louisiana", abbr: "LA", capital: "Baton Rouge", region: "South", areaKm2: 135659 },
  { name: "Maine", abbr: "ME", capital: "Augusta", region: "Northeast", areaKm2: 91633 },
  { name: "Maryland", abbr: "MD", capital: "Annapolis", region: "South", areaKm2: 32131 },
  { name: "Massachusetts", abbr: "MA", capital: "Boston", region: "Northeast", areaKm2: 27336 },
  { name: "Michigan", abbr: "MI", capital: "Lansing", region: "Midwest", areaKm2: 250487 },
  { name: "Minnesota", abbr: "MN", capital: "Saint Paul", region: "Midwest", areaKm2: 225163 },
  { name: "Mississippi", abbr: "MS", capital: "Jackson", region: "South", areaKm2: 125438 },
  { name: "Missouri", abbr: "MO", capital: "Jefferson City", region: "Midwest", areaKm2: 180540 },
  { name: "Montana", abbr: "MT", capital: "Helena", region: "West", areaKm2: 380831 },
  { name: "Nebraska", abbr: "NE", capital: "Lincoln", region: "Midwest", areaKm2: 200330 },
  { name: "Nevada", abbr: "NV", capital: "Carson City", region: "West", areaKm2: 286380 },
  { name: "New Hampshire", abbr: "NH", capital: "Concord", region: "Northeast", areaKm2: 24214 },
  { name: "New Jersey", abbr: "NJ", capital: "Trenton", region: "Northeast", areaKm2: 22591 },
  { name: "New Mexico", abbr: "NM", capital: "Santa Fe", region: "West", areaKm2: 314917 },
  { name: "New York", abbr: "NY", capital: "Albany", region: "Northeast", areaKm2: 141297 },
  { name: "North Carolina", abbr: "NC", capital: "Raleigh", region: "South", areaKm2: 139391 },
  { name: "North Dakota", abbr: "ND", capital: "Bismarck", region: "Midwest", areaKm2: 183108 },
  { name: "Ohio", abbr: "OH", capital: "Columbus", region: "Midwest", areaKm2: 116098 },
  { name: "Oklahoma", abbr: "OK", capital: "Oklahoma City", region: "South", areaKm2: 181037 },
  { name: "Oregon", abbr: "OR", capital: "Salem", region: "West", areaKm2: 254799 },
  { name: "Pennsylvania", abbr: "PA", capital: "Harrisburg", region: "Northeast", areaKm2: 119280 },
  { name: "Rhode Island", abbr: "RI", capital: "Providence", region: "Northeast", areaKm2: 4001 },
  { name: "South Carolina", abbr: "SC", capital: "Columbia", region: "South", areaKm2: 82933 },
  { name: "South Dakota", abbr: "SD", capital: "Pierre", region: "Midwest", areaKm2: 199729 },
  { name: "Tennessee", abbr: "TN", capital: "Nashville", region: "South", areaKm2: 109153 },
  { name: "Texas", abbr: "TX", capital: "Austin", region: "South", areaKm2: 695662 },
  { name: "Utah", abbr: "UT", capital: "Salt Lake City", region: "West", areaKm2: 219882 },
  { name: "Vermont", abbr: "VT", capital: "Montpelier", region: "Northeast", areaKm2: 24906 },
  { name: "Virginia", abbr: "VA", capital: "Richmond", region: "South", areaKm2: 110787 },
  { name: "Washington", abbr: "WA", capital: "Olympia", region: "West", areaKm2: 184661 },
  { name: "West Virginia", abbr: "WV", capital: "Charleston", region: "South", areaKm2: 62756 },
  { name: "Wisconsin", abbr: "WI", capital: "Madison", region: "Midwest", areaKm2: 169635 },
  { name: "Wyoming", abbr: "WY", capital: "Cheyenne", region: "West", areaKm2: 253335 },
];
