import type { WeatherConditions } from '@/types';

const OWM_KEY = process.env.OPENWEATHERMAP_API_KEY!;

export async function getWeatherConditions(lat: number, lon: number): Promise<WeatherConditions & {
  windSpeed: number;
  windDirection: number;
  windGusts: number;
}> {
  const [currentRes, uvRes] = await Promise.all([
    fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OWM_KEY}&units=metric`,
      { next: { revalidate: 1800 } }
    ),
    fetch(
      `https://api.openweathermap.org/data/2.5/uvi?lat=${lat}&lon=${lon}&appid=${OWM_KEY}`,
      { next: { revalidate: 1800 } }
    ),
  ]);

  if (!currentRes.ok) throw new Error(`Weather API error: ${currentRes.status}`);
  const current = await currentRes.json();

  let uvIndex = 0;
  if (uvRes.ok) {
    const uvData = await uvRes.json();
    uvIndex = uvData.value ?? 0;
  }

  return {
    uvIndex,
    airTemp: current.main?.temp ?? 0,
    waterTemp: null,
    precipitation: current.rain?.['1h'] ?? current.snow?.['1h'] ?? 0,
    visibility: (current.visibility ?? 10000) / 1000,
    description: current.weather?.[0]?.description ?? 'Unknown',
    windSpeed: current.wind?.speed ?? 0,
    windDirection: current.wind?.deg ?? 0,
    windGusts: current.wind?.gust ?? current.wind?.speed ?? 0,
  };
}
