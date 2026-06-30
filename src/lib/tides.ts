import type { TideInfo } from '@/types';

// NOAA CO-OPS tide prediction API
// Finds nearest NOAA tide station and fetches predictions
export async function getTideInfo(lat: number, lon: number): Promise<TideInfo | null> {
  try {
    // Find nearest NOAA station
    // No Next.js cache — response is ~2.6MB which exceeds the 2MB cache limit
    const stationRes = await fetch(
      `https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=tidepredictions&units=english`,
      { cache: 'no-store' }
    );

    if (!stationRes.ok) return null;
    const stationData = await stationRes.json();

    const stations: Array<{ id: string; lat: number; lng: number }> =
      stationData.stations ?? [];

    if (!stations.length) return null;

    // Find nearest station by Euclidean distance (good enough for coastal proximity)
    const nearest = stations.reduce((best, s) => {
      const d = Math.pow(s.lat - lat, 2) + Math.pow(s.lng - lon, 2);
      const bd = Math.pow(best.lat - lat, 2) + Math.pow(best.lng - lon, 2);
      return d < bd ? s : best;
    });

    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');

    const predRes = await fetch(
      `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?` +
        `begin_date=${dateStr}&range=24&station=${nearest.id}` +
        `&product=predictions&datum=MLLW&time_zone=lst_ldt&interval=hilo&units=english&application=wavewise&format=json`,
      { next: { revalidate: 3600 } }
    );

    if (!predRes.ok) return null;
    const predData = await predRes.json();
    const predictions: Array<{ t: string; v: string; type: string }> =
      predData.predictions ?? [];

    if (predictions.length < 2) return null;

    const now = new Date();
    const future = predictions.filter((p) => new Date(p.t) > now);
    const nextHigh = future.find((p) => p.type === 'H');
    const nextLow = future.find((p) => p.type === 'L');

    if (!nextHigh || !nextLow) return null;

    // Determine trend by comparing next high vs low
    const highTime = new Date(nextHigh.t);
    const lowTime = new Date(nextLow.t);
    const currentTrend = highTime < lowTime ? 'rising' : 'falling';

    return {
      nextHigh: { time: nextHigh.t, height: parseFloat(nextHigh.v) },
      nextLow: { time: nextLow.t, height: parseFloat(nextLow.v) },
      currentTrend,
    };
  } catch {
    return null;
  }
}
