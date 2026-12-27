import type { ConditionsBundle, SkillLevel } from '@/types';
import { geocodeBeach } from './geocode';
import { getMarineConditions, getMarineForecast } from './marine';
import { classifyConditions, findOptimalWindows } from './safety';
import { getTideInfo } from './tides';
import { getWeatherConditions } from './weather';

export async function fetchConditionsBundle(
  beachName: string,
  skillLevel: SkillLevel = 'intermediate'
): Promise<ConditionsBundle> {
  const geo = await geocodeBeach(beachName);
  if (!geo) throw new Error(`Could not find location for "${beachName}"`);

  const [{ marine, waterTemp, timezone }, weatherFull, tide, forecast] = await Promise.all([
    getMarineConditions(geo.lat, geo.lon),
    getWeatherConditions(geo.lat, geo.lon),
    getTideInfo(geo.lat, geo.lon),
    getMarineForecast(geo.lat, geo.lon),
  ]);

  weatherFull.waterTemp = waterTemp;

  // Merge wind data from weather into marine
  marine.windSpeed = weatherFull.windSpeed;
  marine.windDirection = weatherFull.windDirection;
  marine.windGusts = weatherFull.windGusts;

  const { ripCurrentRisk, safetyRating, surfQuality } = classifyConditions(marine, weatherFull);

  const optimalWindowsToday = findOptimalWindows(
    forecast.times,
    forecast.waveHeights,
    forecast.wavePeriods,
    skillLevel
  );

  return {
    beach: beachName,
    location: { lat: geo.lat, lon: geo.lon },
    timezone,
    timestamp: new Date().toISOString(),
    marine,
    weather: weatherFull,
    tide,
    ripCurrentRisk,
    safetyRating,
    surfQuality,
    optimalWindowsToday,
  };
}
