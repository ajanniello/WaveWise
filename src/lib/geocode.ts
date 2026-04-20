export interface GeoLocation {
  lat: number;
  lon: number;
  displayName: string;
}

export async function geocodeBeach(beachName: string): Promise<GeoLocation | null> {
  const query = encodeURIComponent(`${beachName} beach`);
  const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1&featuretype=natural`;

  const res = await fetch(url, {
    headers: { 'User-Agent': 'WaveWise/1.0 (beach safety app)' },
    next: { revalidate: 3600 },
  });

  if (!res.ok) return null;
  const data = await res.json();
  if (!data.length) return null;

  return {
    lat: parseFloat(data[0].lat),
    lon: parseFloat(data[0].lon),
    displayName: data[0].display_name,
  };
}
