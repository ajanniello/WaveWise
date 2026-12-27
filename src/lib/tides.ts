import type { TideEvent, TideInfo } from '@/types';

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

    const stations: Array<{ id: string; name: string; lat: number; lng: number }> =
      stationData.stations ?? [];

    if (!stations.length) return null;

    // Find nearest station by Euclidean distance (good enough for coastal proximity)
    const dist2 = (s: { lat: number; lng: number }) =>
      Math.pow(s.lat - lat, 2) + Math.pow((s.lng - lon) * Math.cos((lat * Math.PI) / 180), 2);
    const nearest = stations.reduce((best, s) => (dist2(s) < dist2(best) ? s : best));

    // NOAA only covers US waters. Beyond ~0.75° (~80km) the nearest station
    // is not representative (e.g. a Hawaii station for a beach in Bali).
    if (Math.sqrt(dist2(nearest)) > 0.75) return null;

    // Request in GMT so times are unambiguous regardless of server timezone.
    // Start an hour back so the window always includes everything still ahead.
    const start = new Date(Date.now() - 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const beginDate =
      `${start.getUTCFullYear()}${pad(start.getUTCMonth() + 1)}${pad(start.getUTCDate())}` +
      ` ${pad(start.getUTCHours())}:${pad(start.getUTCMinutes())}`;

    const predRes = await fetch(
      `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?` +
        `begin_date=${encodeURIComponent(beginDate)}&range=49&station=${nearest.id}` +
        `&product=predictions&datum=MLLW&time_zone=gmt&interval=hilo&units=english&application=wavewise&format=json`,
      { next: { revalidate: 3600 } }
    );

    if (!predRes.ok) return null;
    const predData = await predRes.json();
    const predictions: Array<{ t: string; v: string; type: string }> =
      predData.predictions ?? [];

    const now = Date.now();
    const upcoming: TideEvent[] = predictions
      .map((p) => ({
        type: p.type === 'H' ? ('high' as const) : ('low' as const),
        // NOAA returns "YYYY-MM-DD HH:mm" in GMT
        time: new Date(`${p.t.replace(' ', 'T')}:00Z`).toISOString(),
        height: parseFloat(p.v),
      }))
      .filter((e) => new Date(e.time).getTime() > now);

    const nextHigh = upcoming.find((e) => e.type === 'high');
    const nextLow = upcoming.find((e) => e.type === 'low');

    if (!nextHigh || !nextLow) return null;

    // Heading toward a high tide means the water is rising
    const currentTrend = upcoming[0].type === 'high' ? 'rising' : 'falling';

    return {
      stationName: nearest.name,
      nextHigh,
      nextLow,
      upcoming,
      currentTrend,
    };
  } catch {
    return null;
  }
}
