export default function Logo({ size = 40, text = true, light = false }) {
  return (
    <span className={light ? "logo light" : "logo"}>
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <linearGradient id="bn-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f0507f" />
            <stop offset="1" stopColor="#7a1f3d" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="14" fill="url(#bn-grad)" />
        <g fill="#fff">
          <circle cx="24" cy="14.5" r="5.5" />
          <circle cx="16.5" cy="20" r="5.5" opacity=".9" />
          <circle cx="31.5" cy="20" r="5.5" opacity=".9" />
        </g>
        <circle cx="24" cy="20" r="3.2" fill="#b4437a" />
        <path d="M9 30c3 8 9 11 15 11s12-3 15-11" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        <path d="M14 31.5c3 4.5 6.5 6.5 10 6.5s7-2 10-6.5" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {text && <span className="logo-text">Bloom Nest</span>}
    </span>
  );
}