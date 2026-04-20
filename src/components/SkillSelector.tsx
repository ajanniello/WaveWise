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
    <div className="flex gap-2">
      {levels.map((lvl) => (
        <button
          key={lvl.value}
          title={lvl.desc}
          onClick={() => onChange(lvl.value)}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
            value === lvl.value
              ? 'bg-sky-500 text-white shadow-sm'
              : 'bg-white/10 text-sky-100 hover:bg-white/20'
          }`}
        >
          {lvl.label}
        </button>
      ))}
    </div>
  );
}
