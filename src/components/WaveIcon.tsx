export default function WaveIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Background */}
      <rect width="40" height="40" rx="10" fill="#0ea5e9" />

      {/* Ocean base */}
      <path
        d="M2 30 Q10 26 20 30 Q30 34 38 30 L38 38 L2 38 Z"
        fill="white"
        fillOpacity="0.25"
      />

      {/* Main breaking wave — curling crest left to right */}
      <path
        d="M5 22
           C7 14, 16 11, 20 16
           C22 19, 21 23, 18 24
           C15 25, 11 23, 10 26
           C9 28, 11 31, 15 30
           Q25 28, 35 22"
        fill="white"
        fillOpacity="0.9"
      />

      {/* Curl / barrel highlight */}
      <path
        d="M14 18 C15 15, 19 14, 20 16 C21 18, 19 21, 16 21 C14 21, 13 19, 14 18 Z"
        fill="#0ea5e9"
        fillOpacity="0.55"
      />

      {/* Foam spray at crest */}
      <circle cx="22" cy="14" r="1.2" fill="white" fillOpacity="0.7" />
      <circle cx="25" cy="13" r="0.9" fill="white" fillOpacity="0.5" />
      <circle cx="19" cy="12.5" r="0.8" fill="white" fillOpacity="0.5" />
    </svg>
  );
}
