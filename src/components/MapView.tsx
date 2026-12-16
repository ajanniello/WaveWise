'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import type { ConditionsBundle } from '@/types';

// Fix Leaflet default marker icon paths broken by webpack
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const SAFETY_COLORS: Record<string, string> = {
  Safe: '#2bd67b',
  Caution: '#ffd23f',
  Dangerous: '#ff3b5c',
};

function makeBeachIcon(safetyRating: string) {
  const color = SAFETY_COLORS[safetyRating] ?? '#ff6a3d';
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44">
      <path d="M18 2 C9 2 2 9 2 18 C2 29 18 42 18 42 C18 42 34 29 34 18 C34 9 27 2 18 2Z"
        fill="${color}" stroke="#121311" stroke-width="3"/>
      <path d="M8 18 C10 14,13 22,15 18 C17 14,19 22,21 18 C23 14,26 22,28 18"
        stroke="#121311" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -46],
  });
}

interface Props {
  activeConditions: ConditionsBundle | null;
  pinnedLocations: ConditionsBundle[];
}

export default function MapView({ activeConditions, pinnedLocations }: Props) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [20, -30],
      zoom: 3,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Add/update markers and fly to active location
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const allLocations = [...pinnedLocations];
    if (activeConditions && !allLocations.find(l => l.beach === activeConditions.beach)) {
      allLocations.push(activeConditions);
    }

    // Add markers for any new locations
    for (const bundle of allLocations) {
      const key = bundle.beach;
      if (markersRef.current.has(key)) continue;

      const icon = makeBeachIcon(bundle.safetyRating);
      const mToFt = (m: number) => `${(m * 3.281).toFixed(1)}ft`;
      const msToMph = (ms: number) => `${(ms * 2.237).toFixed(0)}mph`;

      const popupHtml = `
        <div style="font-family:var(--font-dm-sans),system-ui,sans-serif;min-width:180px">
          <div style="font-family:var(--font-anton),sans-serif;font-size:18px;line-height:1.1;text-transform:uppercase;letter-spacing:0.03em;margin-bottom:6px">${bundle.beach}</div>
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px">
            <span style="background:${SAFETY_COLORS[bundle.safetyRating]};color:#121311;border:2px solid #f5f2ea;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;padding:2px 8px;border-radius:99px">${bundle.safetyRating}</span>
            <span style="color:#b0aca1;font-size:11px;font-weight:700">Rip: ${bundle.ripCurrentRisk}</span>
          </div>
          <div style="font-size:12px;font-weight:700;display:grid;grid-template-columns:1fr 1fr;gap:4px 10px">
            <span><span style="color:#b0aca1">Waves</span> ${mToFt(bundle.marine.waveHeight)} @ ${bundle.marine.wavePeriod.toFixed(0)}s</span>
            <span><span style="color:#b0aca1">Wind</span> ${msToMph(bundle.marine.windSpeed)}</span>
            <span><span style="color:#b0aca1">Air</span> ${bundle.weather.airTemp.toFixed(0)}°C</span>
            <span><span style="color:#b0aca1">UV</span> ${bundle.weather.uvIndex}</span>
          </div>
          <div style="margin-top:8px;font-size:11px;color:#b0aca1;border-top:2px dashed #45463f;padding-top:6px">
            Beg: ${bundle.surfQuality.beginner} · Int: ${bundle.surfQuality.intermediate} · Adv: ${bundle.surfQuality.advanced}
          </div>
        </div>`;

      const marker = L.marker([bundle.location.lat, bundle.location.lon], { icon })
        .bindPopup(popupHtml, { maxWidth: 240 })
        .addTo(map);

      markersRef.current.set(key, marker);
    }

    // Fly to the active location and open its popup
    if (activeConditions) {
      const { lat, lon } = activeConditions.location;
      map.flyTo([lat, lon], 12, { duration: 1.4 });
      const marker = markersRef.current.get(activeConditions.beach);
      marker?.openPopup();
    }
  }, [activeConditions, pinnedLocations]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="ww-map w-full h-full rounded-none bg-ink" />
      {/* Legend */}
      <div className="absolute bottom-8 left-4 z-[1000] bg-panel border-2 border-cream rounded-[10px] shadow-[4px_4px_0_var(--color-coral)] px-3.5 py-3 text-xs font-bold text-cream space-y-1.5 pointer-events-none">
        {Object.entries(SAFETY_COLORS).map(([label, color]) => (
          <div key={label} className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full border-2 border-cream" style={{ background: color }} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
