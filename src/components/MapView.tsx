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
  Safe: '#10b981',
  Caution: '#f59e0b',
  Dangerous: '#ef4444',
};

function makeBeachIcon(safetyRating: string) {
  const color = SAFETY_COLORS[safetyRating] ?? '#0ea5e9';
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44">
      <filter id="shadow" x="-30%" y="-20%" width="160%" height="160%">
        <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#00000055"/>
      </filter>
      <path d="M18 0 C8 0 0 8 0 18 C0 30 18 44 18 44 C18 44 36 30 36 18 C36 8 28 0 18 0Z"
        fill="${color}" filter="url(#shadow)"/>
      <circle cx="18" cy="18" r="9" fill="white" fill-opacity="0.9"/>
      <path d="M8 18 C10 15,13 21,15 18 C17 15,19 21,21 18 C23 15,26 21,28 18"
        stroke="${color}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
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
        <div style="font-family:system-ui,sans-serif;min-width:180px">
          <div style="font-weight:700;font-size:14px;margin-bottom:6px">${bundle.beach}</div>
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px">
            <span style="background:${SAFETY_COLORS[bundle.safetyRating]};color:white;font-size:11px;font-weight:600;padding:2px 8px;border-radius:99px">${bundle.safetyRating}</span>
            <span style="color:#6b7280;font-size:11px">Rip: ${bundle.ripCurrentRisk}</span>
          </div>
          <div style="font-size:12px;color:#374151;display:grid;grid-template-columns:1fr 1fr;gap:3px">
            <span>🌊 ${mToFt(bundle.marine.waveHeight)} @ ${bundle.marine.wavePeriod.toFixed(0)}s</span>
            <span>💨 ${msToMph(bundle.marine.windSpeed)}</span>
            <span>🌡 ${bundle.weather.airTemp.toFixed(0)}°C</span>
            <span>☀️ UV ${bundle.weather.uvIndex}</span>
          </div>
          <div style="margin-top:8px;font-size:11px;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:6px">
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
      <div ref={containerRef} className="w-full h-full rounded-none" />
      {/* Legend */}
      <div className="absolute bottom-8 left-3 z-[1000] bg-slate-900/80 backdrop-blur rounded-lg px-3 py-2 text-xs text-white space-y-1 pointer-events-none">
        {Object.entries(SAFETY_COLORS).map(([label, color]) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
