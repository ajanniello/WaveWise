'use client';

import type { ConditionsBundle } from '@/types';

interface Props {
  conditions: ConditionsBundle;
}

const safetyColors: Record<string, string> = {
  Safe: 'bg-emerald-500/20 border-emerald-400 text-emerald-300',
  Caution: 'bg-amber-500/20 border-amber-400 text-amber-300',
  Dangerous: 'bg-red-500/20 border-red-400 text-red-300',
};

const qualityColors: Record<string, string> = {
  Epic: 'text-violet-300 font-bold',
  Good: 'text-emerald-300 font-semibold',
  Fair: 'text-amber-300',
  Poor: 'text-red-400',
};

const ripColors: Record<string, string> = {
  Low: 'text-emerald-300',
  Moderate: 'text-amber-300',
  High: 'text-red-400',
};

function mToFt(m: number) {
  return `${(m * 3.281).toFixed(1)}ft`;
}

function msToMph(ms: number) {
  return `${(ms * 2.237).toFixed(0)}mph`;
}

function degToCompass(deg: number) {
  const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

export default function ConditionsCard({ conditions }: Props) {
  const { beach, marine, weather, tide, ripCurrentRisk, safetyRating, surfQuality } = conditions;

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur p-4 space-y-3 text-sm">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-white text-base">{beach}</h3>
        <span
          className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${safetyColors[safetyRating]}`}
        >
          {safetyRating}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sky-100/80">
        <div>
          <span className="text-sky-400/60 text-xs uppercase tracking-wide">Waves</span>
          <p>{mToFt(marine.waveHeight)} @ {marine.wavePeriod.toFixed(0)}s</p>
        </div>
        <div>
          <span className="text-sky-400/60 text-xs uppercase tracking-wide">Swell</span>
          <p>{mToFt(marine.swellHeight)} {degToCompass(marine.swellDirection)}</p>
        </div>
        <div>
          <span className="text-sky-400/60 text-xs uppercase tracking-wide">Wind</span>
          <p>{msToMph(marine.windSpeed)} {degToCompass(marine.windDirection)}</p>
        </div>
        <div>
          <span className="text-sky-400/60 text-xs uppercase tracking-wide">UV Index</span>
          <p>{weather.uvIndex}</p>
        </div>
        <div>
          <span className="text-sky-400/60 text-xs uppercase tracking-wide">Rip Current</span>
          <p className={ripColors[ripCurrentRisk]}>{ripCurrentRisk}</p>
        </div>
        <div>
          <span className="text-sky-400/60 text-xs uppercase tracking-wide">Air Temp</span>
          <p>{weather.airTemp.toFixed(0)}°C / {(weather.airTemp * 9/5 + 32).toFixed(0)}°F</p>
        </div>
      </div>

      {tide && (
        <div className="text-sky-100/70 text-xs border-t border-white/10 pt-2">
          Tide: <span className="capitalize">{tide.currentTrend}</span>
          {' · '}Next High {new Date(tide.nextHigh.time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          {' · '}Next Low {new Date(tide.nextLow.time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
        </div>
      )}

      <div className="border-t border-white/10 pt-2">
        <span className="text-sky-400/60 text-xs uppercase tracking-wide block mb-1">Surf Quality</span>
        <div className="flex gap-3">
          {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
            <div key={lvl} className="text-center">
              <div className={`text-xs ${qualityColors[surfQuality[lvl]]}`}>{surfQuality[lvl]}</div>
              <div className="text-sky-400/40 text-xs capitalize">{lvl.slice(0, 3)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
