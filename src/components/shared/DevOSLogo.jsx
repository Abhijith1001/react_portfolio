/**
 * Original DEV OS mark: a rack chassis with three server units and a status LED.
 */
export default function DevOSLogo({ size = 18, className, glow = false }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden="true">
      <defs>
        <linearGradient id="devos-frame" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#93C5FD" />
          <stop offset="1" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="26" height="26" rx="7" fill="none" stroke="url(#devos-frame)" strokeWidth="2.2" />
      <rect x="8" y="9" width="16" height="3" rx="1.2" fill="#F8FAFC" opacity="0.92" />
      <rect x="8" y="14.5" width="12" height="3" rx="1.2" fill="#F8FAFC" opacity="0.7" />
      <rect x="8" y="20" width="8" height="3" rx="1.2" fill="#F8FAFC" opacity="0.5" />
      <circle cx="22.5" cy="21.5" r="2" fill="#22D3EE" style={glow ? { filter: 'drop-shadow(0 0 3px #22D3EE)' } : undefined} />
    </svg>
  );
}
