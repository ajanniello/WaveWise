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
  waterTemp: number | null;  // celsius
  precipitation: number;     // mm
  visibility: number;        // km
  description: string;
}

export interface TideInfo {
  nextHigh: { time: string; height: number };
  nextLow: { time: string; height: number };
  currentTrend: 'rising' | 'falling' | 'high' | 'low';
}

export interface ConditionsBundle {
  beach: string;
  location: { lat: number; lon: number };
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
