export default function Robot({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Petal, the assistant">
      <defs>
        <linearGradient id="pb-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8fb1" />
          <stop offset="1" stopColor="#d6336c" />
        </linearGradient>
      </defs>

      {/* pigtails and hair ties */}
      <ellipse cx="9" cy="33" rx="6" ry="10" fill="#7a1f3d" />
      <ellipse cx="55" cy="33" rx="6" ry="10" fill="#7a1f3d" />
      <circle cx="11" cy="24" r="2.6" fill="#ffb3c8" />
      <circle cx="53" cy="24" r="2.6" fill="#ffb3c8" />

      {/* dress */}
      <path d="M23 49h18l5 11H18z" fill="#7a1f3d" />
      <path d="M28 49h8l2 5h-12z" fill="#ffb3c8" fillOpacity=".7" />

      {/* head */}
      <rect x="12" y="14" width="40" height="35" rx="16" fill="url(#pb-g)" />
      <rect x="17" y="21" width="30" height="24" rx="11" fill="#fff0f5" />

      {/* bow */}
      <path d="M32 13C24 5 19 11 23 16c3 2 7 0 9-3z" fill="#ffb3c8" />
      <path d="M32 13c8-8 13-2 9 3-3 2-7 0-9-3z" fill="#ffb3c8" />
      <circle cx="32" cy="13.5" r="2.8" fill="#d6336c" />

      {/* eyes with lashes */}
      <ellipse cx="25.5" cy="31" rx="3.2" ry="3.9" fill="#3a1020" />
      <ellipse cx="38.5" cy="31" rx="3.2" ry="3.9" fill="#3a1020" />
      <circle cx="26.4" cy="29.6" r="1.2" fill="#fff" />
      <circle cx="39.4" cy="29.6" r="1.2" fill="#fff" />
      <path d="M22 28.5l-2.6-2M24.5 26.8l-1-2.8M41.5 28.5l2.6-2M39.5 26.8l1-2.8"
            stroke="#3a1020" strokeWidth="1.6" strokeLinecap="round" fill="none" />

      {/* blush and smile */}
      <circle cx="20.5" cy="37.5" r="2.6" fill="#ff7aa2" fillOpacity=".55" />
      <circle cx="43.5" cy="37.5" r="2.6" fill="#ff7aa2" fillOpacity=".55" />
      <path d="M28 38.5q4 3.6 8 0" fill="none" stroke="#d6336c" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}