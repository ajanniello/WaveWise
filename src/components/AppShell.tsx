'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { ConditionsBundle } from '@/types';
import { useAuth } from '@/lib/useAuth';
import AuthForm from './AuthForm';
import ChatInterface from './ChatInterface';
import WaveIcon from './WaveIcon';

// Leaflet must not run on the server
const MapView = dynamic(() => import('./MapView'), { ssr: false });

export default function AppShell() {
  const [activeConditions, setActiveConditions] = useState<ConditionsBundle | null>(null);
  const [pinnedLocations, setPinnedLocations] = useState<ConditionsBundle[]>([]);
  // Sign-in state lives here (once) so the header and, later, favorites share it.
  const auth = useAuth();

  function handleConditions(bundle: ConditionsBundle) {
    setActiveConditions(bundle);
    setPinnedLocations((prev) => {
      if (prev.find((p) => p.beach === bundle.beach)) return prev;
      return [...prev, bundle];
    });
  }

  return (
    <div className="flex flex-col h-screen bg-ink text-cream">
      {/* Header */}
      <header className="flex-shrink-0 px-6 py-3 border-b-2 border-cream">
        <div className="flex items-center gap-4">
          <h1 className="m-0 leading-none flex-shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- small static logo */}
            <img src="/wavewise-logo.png" alt="WaveWise" width={900} height={372} className="h-[70px] w-auto block" />
          </h1>
          <span aria-hidden="true" className="hidden sm:block w-0.5 h-9 bg-line" />
          <p className="hidden sm:block text-[11px] font-bold leading-normal tracking-[0.14em] uppercase text-muted">
            AI Beach &amp; Surf
            <br />
            Safety Assistant
          </p>
          <div className="ml-auto flex items-center gap-3">
            <AuthForm {...auth} />
            <div className="flex items-center gap-2 px-3 py-1.5 border-2 border-cream rounded-full text-xs font-bold tracking-[0.08em] uppercase">
              <span className="w-2 h-2 rounded-full bg-safe animate-pulse motion-reduce:animate-none" />
              Live data
            </div>
          </div>
        </div>
      </header>

      {/* Body — chat + map side by side */}
      <div className="flex-1 overflow-hidden flex">
        {/* Chat panel */}
        <div className="w-full md:flex-[3] md:border-r-2 border-cream overflow-hidden">
          <ChatInterface onConditions={handleConditions} />
        </div>

        {/* Map panel */}
        <div className="hidden md:flex md:flex-[2] relative overflow-hidden">
          {activeConditions === null && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 z-[1001] pointer-events-none bg-ink/70">
              <WaveIcon className="w-14 h-14" />
              <p className="font-display text-xl uppercase tracking-wide text-cream">Ask about a beach</p>
              <p className="text-muted text-sm -mt-2">It&apos;ll show up here on the map</p>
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
