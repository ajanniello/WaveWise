export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

export type SafetyRating = 'Safe' | 'Caution' | 'Dangerous';

export type SurfQuality = 'Poor' | 'Fair' | 'Good' | 'Epic';

export interface MarineConditions {
  waveHeight: number;        // meters
  wavePeriod: number;        // seconds
  waveDirection: number;     // degrees
  windSpeed: number;         // m/s
  windDirection: number;     // degrees
  windGusts: number;         // m/s
  swellHeight: number;       // meters
  swellPeriod: number;       // seconds
  swellDirection: number;    // degrees
}

export interface WeatherConditions {
  uvIndex: number;
  airTemp: number;           // celsius
  waterTemp: number | null;  // celsius, sea surface (Open-Meteo model)
  precipitation: number;     // mm
  visibility: number;        // km
  description: string;
}

export interface TideEvent {
  type: 'high' | 'low';
  time: string;              // ISO 8601, UTC
  height: number;            // feet above MLLW
}

export interface TideInfo {
  stationName: string;
  nextHigh: TideEvent;
  nextLow: TideEvent;
  upcoming: TideEvent[];     // next ~48h of highs and lows, in order
  currentTrend: 'rising' | 'falling' | 'high' | 'low';
}

export interface ConditionsBundle {
  beach: string;
  location: { lat: number; lon: number };
  timezone: string | null;   // IANA zone of the beach, e.g. America/Los_Angeles
  timestamp: string;
  marine: MarineConditions;
  weather: WeatherConditions;
  tide: TideInfo | null;
  ripCurrentRisk: 'Low' | 'Moderate' | 'High';
  safetyRating: SafetyRating;
  surfQuality: Record<SkillLevel, SurfQuality>;
  optimalWindowsToday: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  conditions?: ConditionsBundle;
  timestamp: Date;
}
