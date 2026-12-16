// Small coral mark with the squiggle from the WaveWise logo.
// Used as the assistant's avatar and on the empty map.
export default function WaveIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="1" y="1" width="22" height="22" rx="6" fill="#ff6a3d" stroke="#f5f2ea" strokeWidth="2" />
      <path
        d="M3 12C5 8 7 8 9 12S13 16 15 12 19 8 21 12"
        stroke="#121311"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
