'use client';

import type { ConditionsBundle } from '@/types';

interface Props {
  conditions: ConditionsBundle;
}

const safetyColors: Record<string, string> = {
  Safe: 'bg-safe',
  Caution: 'bg-caution',
  Dangerous: 'bg-danger',
};

const qualityDots: Record<string, string> = {
  Epic: 'bg-coral',
  Good: 'bg-safe',
  Fair: 'bg-caution',
  Poor: 'bg-danger',
};

const ripDots: Record<string, string> = {
  Low: 'bg-safe',
  Moderate: 'bg-caution',
  High: 'bg-danger',
};

const label = 'text-[11px] font-bold tracking-[0.1em] uppercase text-muted';
const value = 'mt-0.5 text-base font-bold';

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
    <article className="rounded-xl border-2 border-cream bg-panel shadow-[5px_5px_0_var(--color-coral)] p-4 sm:px-5 space-y-3.5 text-sm text-cream">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-2xl leading-none uppercase tracking-wide">{beach}</h3>
        <span
          className={`px-2.5 py-1 rounded-full border-2 border-cream text-ink text-[11px] font-bold tracking-[0.1em] uppercase ${safetyColors[safetyRating]}`}
        >
          {safetyRating}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
        <div>
          <span className={label}>Waves</span>
          <p className={value}>{mToFt(marine.waveHeight)} @ {marine.wavePeriod.toFixed(0)}s</p>
        </div>
        <div>
          <span className={label}>Swell</span>
          <p className={value}>{mToFt(marine.swellHeight)} {degToCompass(marine.swellDirection)}</p>
        </div>
        <div>
          <span className={label}>Wind</span>
          <p className={value}>{msToMph(marine.windSpeed)} {degToCompass(marine.windDirection)}</p>
        </div>
        <div>
          <span className={label}>UV Index</span>
          <p className={value}>{weather.uvIndex}</p>
        </div>
        <div>
          <span className={label}>Rip Current</span>
          <p className={`${value} flex items-center gap-1.5`}>
            <span className={`w-2.5 h-2.5 rounded-full border-2 border-cream ${ripDots[ripCurrentRisk]}`} />
            {ripCurrentRisk}
          </p>
        </div>
        <div>
          <span className={label}>Air Temp</span>
          <p className={value}>{weather.airTemp.toFixed(0)}°C / {(weather.airTemp * 9/5 + 32).toFixed(0)}°F</p>
        </div>
      </div>

      {tide && (
        <div className="text-muted text-[13px] border-t-2 border-dashed border-line pt-2.5">
          Tide: <span className="capitalize">{tide.currentTrend}</span>
          {' · '}Next High {new Date(tide.nextHigh.time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          {' · '}Next Low {new Date(tide.nextLow.time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <span className={label}>Surf quality</span>
        {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
          <span key={lvl} className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-panel-2 text-xs font-bold">
            <span className={`w-2 h-2 rounded-full ${qualityDots[surfQuality[lvl]]}`} />
            <span className="capitalize">{lvl.slice(0, 3)}</span> · {surfQuality[lvl]}
          </span>
        ))}
      </div>
    </article>
  );
}
