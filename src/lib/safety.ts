import type {
  MarineConditions,
  SafetyRating,
  SkillLevel,
  SurfQuality,
  WeatherConditions,
} from '@/types';

// Thresholds derived from USLA guidelines and NWS rip current criteria

function classifyRipCurrentRisk(
  waveHeight: number,
  wavePeriod: number,
  windSpeed: number
): 'Low' | 'Moderate' | 'High' {
  // NWS: rip risk elevates with wave height > 2ft (0.6m), period > 8s, onshore winds
  if (waveHeight > 1.5 || (waveHeight > 0.9 && wavePeriod > 10) || windSpeed > 10) {
    return 'High';
  }
  if (waveHeight > 0.6 || wavePeriod > 8 || windSpeed > 6) {
    return 'Moderate';
  }
  return 'Low';
}

function classifySafety(
  marine: MarineConditions,
  weather: WeatherConditions,
  ripRisk: 'Low' | 'Moderate' | 'High'
): SafetyRating {
  const { waveHeight, windSpeed } = marine;
  const { visibility } = weather;

  if (
    ripRisk === 'High' ||
    waveHeight > 3 ||
    windSpeed > 15 ||
    visibility < 1
  ) {
    return 'Dangerous';
  }

  if (
    ripRisk === 'Moderate' ||
    waveHeight > 1.5 ||
    windSpeed > 10 ||
    visibility < 3
  ) {
    return 'Caution';
  }

  return 'Safe';
}

// Surf quality per skill level based on USLA and common surf standards
function classifySurfQuality(
  marine: MarineConditions,
  skillLevel: SkillLevel
): SurfQuality {
  const { waveHeight, wavePeriod, windSpeed, swellPeriod } = marine;
  const period = swellPeriod > 0 ? swellPeriod : wavePeriod;

  if (skillLevel === 'beginner') {
    // Beginners: 0.3–0.9m, gentle period, light wind
    if (waveHeight < 0.3 || waveHeight > 1.2 || windSpeed > 8) return 'Poor';
    if (waveHeight >= 0.3 && waveHeight <= 0.6 && period >= 8 && windSpeed < 5) return 'Good';
    if (waveHeight > 0.6 && waveHeight <= 0.9 && period >= 10 && windSpeed < 5) return 'Epic';
    return 'Fair';
  }

  if (skillLevel === 'intermediate') {
    // Intermediate: 0.6–2m
    if (waveHeight < 0.3 || waveHeight > 3 || windSpeed > 12) return 'Poor';
    if (waveHeight >= 0.9 && waveHeight <= 2 && period >= 10 && windSpeed < 8) return 'Epic';
    if (waveHeight >= 0.6 && period >= 8) return 'Good';
    return 'Fair';
  }

  // Advanced: 1.5m+
  if (waveHeight < 0.6 || windSpeed > 18) return 'Poor';
  if (waveHeight >= 2 && period >= 12 && windSpeed < 10) return 'Epic';
  if (waveHeight >= 1.5 && period >= 10) return 'Good';
  return 'Fair';
}

export function classifyConditions(
  marine: MarineConditions,
  weather: WeatherConditions
): {
  ripCurrentRisk: 'Low' | 'Moderate' | 'High';
  safetyRating: SafetyRating;
  surfQuality: Record<SkillLevel, SurfQuality>;
} {
  const ripCurrentRisk = classifyRipCurrentRisk(
    marine.waveHeight,
    marine.wavePeriod,
    marine.windSpeed
  );
  const safetyRating = classifySafety(marine, weather, ripCurrentRisk);

  const surfQuality: Record<SkillLevel, SurfQuality> = {
    beginner: classifySurfQuality(marine, 'beginner'),
    intermediate: classifySurfQuality(marine, 'intermediate'),
    advanced: classifySurfQuality(marine, 'advanced'),
  };

  return { ripCurrentRisk, safetyRating, surfQuality };
}

export function findOptimalWindows(
  times: string[],
  waveHeights: number[],
  wavePeriods: number[],
  skillLevel: SkillLevel
): string[] {
  const windows: string[] = [];
  const now = new Date();

  for (let i = 0; i < times.length && windows.length < 3; i++) {
    const t = new Date(times[i]);
    if (t <= now) continue;

    const fakeMarine: MarineConditions = {
      waveHeight: waveHeights[i] ?? 0,
      wavePeriod: wavePeriods[i] ?? 0,
      waveDirection: 0,
      windSpeed: 5, // assume moderate wind for forecast
      windDirection: 0,
      windGusts: 7,
      swellHeight: waveHeights[i] ?? 0,
      swellPeriod: wavePeriods[i] ?? 0,
      swellDirection: 0,
    };

    const quality = classifySurfQuality(fakeMarine, skillLevel);
    if (quality === 'Good' || quality === 'Epic') {
      const label = t.toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
      windows.push(`${label} (${quality})`);
    }
  }

  return windows;
}
