import type { MarineConditions } from '@/types';

export async function getMarineConditions(lat: number, lon: number): Promise<MarineConditions> {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    hourly: [
      'wave_height',
      'wave_period',
      'wave_direction',
      'wind_wave_height',
      'swell_wave_height',
      'swell_wave_period',
      'swell_wave_direction',
    ].join(','),
    current: [
      'wave_height',
      'wave_period',
      'wave_direction',
      'wind_wave_height',
      'swell_wave_height',
      'swell_wave_period',
      'swell_wave_direction',
    ].join(','),
    wind_speed_unit: 'ms',
    forecast_days: '2',
  });

  const res = await fetch(`https://marine-api.open-meteo.com/v1/marine?${params}`, {
    next: { revalidate: 1800 },
  });

  if (!res.ok) throw new Error(`Marine API error: ${res.status}`);
  const data = await res.json();

  // Use current conditions if available, fall back to first hourly
  const current = data.current ?? {};
  const hourly = data.hourly ?? {};

  const waveHeight = current.wave_height ?? hourly.wave_height?.[0] ?? 0;
  const wavePeriod = current.wave_period ?? hourly.wave_period?.[0] ?? 0;
  const waveDirection = current.wave_direction ?? hourly.wave_direction?.[0] ?? 0;
  const swellHeight = current.swell_wave_height ?? hourly.swell_wave_height?.[0] ?? 0;
  const swellPeriod = current.swell_wave_period ?? hourly.swell_wave_period?.[0] ?? 0;
  const swellDirection = current.swell_wave_direction ?? hourly.swell_wave_direction?.[0] ?? 0;

  return {
    waveHeight,
    wavePeriod,
    waveDirection,
    windSpeed: 0,       // filled by weather service
    windDirection: 0,   // filled by weather service
    windGusts: 0,       // filled by weather service
    swellHeight,
    swellPeriod,
    swellDirection,
  };
}

export async function getMarineForecast(lat: number, lon: number): Promise<{
  times: string[];
  waveHeights: number[];
  wavePeriods: number[];
}> {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    hourly: 'wave_height,wave_period',
    forecast_days: '3',
    wind_speed_unit: 'ms',
  });

  const res = await fetch(`https://marine-api.open-meteo.com/v1/marine?${params}`, {
    next: { revalidate: 1800 },
  });

  if (!res.ok) throw new Error(`Marine forecast API error: ${res.status}`);
  const data = await res.json();

  return {
    times: data.hourly?.time ?? [],
    waveHeights: data.hourly?.wave_height ?? [],
    wavePeriods: data.hourly?.wave_period ?? [],
  };
}
