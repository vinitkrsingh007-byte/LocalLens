/**
 * Selected LocalLens Logo — Option B ("Lens Finder").
 * Forest green #123D32 viewfinder brackets, orange #FF8A3D location pin,
 * sky blue #38BDF8 lens, and fresh lime #B7E36B glint dot.
 */
export function AppLogoMark({ size = 32, variant = 'light', className = '' }) {
  const bracketColor = variant === 'green' ? '#B7E36B' : '#123D32';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M16 42V28C16 21.4 21.4 16 28 16H42"
        stroke={bracketColor}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M104 42V28C104 21.4 98.6 16 92 16H78"
        stroke={bracketColor}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M16 78V92C16 98.6 21.4 104 28 104H42"
        stroke={bracketColor}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M104 78V92C104 98.6 98.6 104 92 104H78"
        stroke={bracketColor}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M60 24C43 24 30 37 30 54C30 74 56 91 58.2 92.4C59.3 93 60.7 93 61.8 92.4C64 91 90 74 90 54C90 37 77 24 60 24Z"
        fill="#FF8A3D"
      />
      <circle cx="60" cy="53" r="15" fill="#FFFFFF" />
      <circle cx="60" cy="53" r="9.5" fill="#38BDF8" />
      <circle cx="60" cy="53" r="4.5" fill="#123D32" />
      <circle cx="64.5" cy="48.5" r="2.5" fill="#B7E36B" />
    </svg>
  );
}

export default function AppLogo({
  size = 28,
  variant = 'light',
  showMark = true,
  showWordmark = true,
  wordmarkClassName = '',
  className = '',
}) {
  const isGreen = variant === 'green';
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {showMark && <AppLogoMark size={size} variant={variant} className="shrink-0" />}
      {showWordmark && (
        <span
          className={`font-display font-extrabold tracking-tight ${
            isGreen ? 'text-white' : 'text-brand-600'
          } ${wordmarkClassName}`}
          style={wordmarkClassName ? undefined : { fontSize: Math.max(15, Math.round(size * 0.68)) }}
        >
          Local<span className={isGreen ? 'text-limeaccent-300' : 'text-[#FF8A3D]'}>Lens</span>
        </span>
      )}
    </span>
  );
}
