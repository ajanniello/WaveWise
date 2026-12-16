'use client';

import type { SkillLevel } from '@/types';

interface Props {
  value: SkillLevel;
  onChange: (level: SkillLevel) => void;
}

const levels: { value: SkillLevel; label: string; desc: string }[] = [
  { value: 'beginner', label: 'Beginner', desc: 'New to surfing or swimming in the ocean' },
  { value: 'intermediate', label: 'Intermediate', desc: 'Comfortable with moderate waves' },
  { value: 'advanced', label: 'Advanced', desc: 'Experienced in challenging conditions' },
];

export default function SkillSelector({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[11px] font-bold tracking-[0.1em] uppercase text-muted">Your level</span>
      {levels.map((lvl) => (
        <button
          key={lvl.value}
          type="button"
          title={lvl.desc}
          aria-pressed={value === lvl.value}
          onClick={() => onChange(lvl.value)}
          className={`min-h-9 px-3.5 py-1.5 rounded-full border-2 border-cream text-[13px] font-bold transition-colors ${
            value === lvl.value
              ? 'bg-cream text-ink'
              : 'bg-transparent text-cream hover:bg-panel-2'
          }`}
        >
          {lvl.label}
        </button>
      ))}
    </div>
  );
}
