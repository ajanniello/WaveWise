'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { ConditionsBundle } from '@/types';
import ChatInterface from './ChatInterface';
import WaveIcon from './WaveIcon';

// Leaflet must not run on the server
const MapView = dynamic(() => import('./MapView'), { ssr: false });

export default function AppShell() {
  const [activeConditions, setActiveConditions] = useState<ConditionsBundle | null>(null);
  const [pinnedLocations, setPinnedLocations] = useState<ConditionsBundle[]>([]);

  function handleConditions(bundle: ConditionsBundle) {
    setActiveConditions(bundle);
    setPinnedLocations((prev) => {
      if (prev.find((p) => p.beach === bundle.beach)) return prev;
      return [...prev, bundle];
    });
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-slate-900 via-sky-950 to-slate-900">
      {/* Header */}
      <header className="flex-shrink-0 px-5 py-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <WaveIcon className="w-9 h-9 flex-shrink-0" />
          <div>
            <h1 className="text-white font-bold text-lg leading-none">WaveWise</h1>
            <p className="text-sky-400/70 text-xs">AI Beach &amp; Surf Safety Assistant</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 text-xs">Live data</span>
          </div>
        </div>
      </header>

      {/* Body — chat + map side by side */}
      <div className="flex-1 overflow-hidden flex">
        {/* Chat panel */}
        <div className="w-full md:flex-[3] border-r border-white/10 overflow-hidden">
          <ChatInterface onConditions={handleConditions} />
        </div>

        {/* Map panel */}
        <div className="hidden md:flex md:flex-[2] relative overflow-hidden">
          {activeConditions === null && (
            <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
              <WaveIcon className="w-14 h-14 opacity-20 mb-3" />
              <p className="text-white/30 text-sm">Ask about a beach to see it on the map</p>
            </div>
          )}
          <MapView
            activeConditions={activeConditions}
            pinnedLocations={pinnedLocations}
          />
        </div>
      </div>
    </div>
  );
}
