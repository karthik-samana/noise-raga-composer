// src/components/DBMeter.jsx
// Animated dB level meter bar

export function DBMeter({ db, isActive }) {
  // Map dB (-80 to 0) to 0–100%
  const pct = Math.max(0, Math.min(100, ((db + 80) / 80) * 100));

  const getColor = () => {
    if (pct > 75) return '#fb7185'; // red-ish
    if (pct > 50) return '#fbbf24'; // amber
    return '#c9a84c'; // gold
  };

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-slate-400 font-medium tracking-wider uppercase">Level</span>
        <span className="text-xs font-mono" style={{ color: getColor() }}>
          {isActive ? `${db} dB` : '— dB'}
        </span>
      </div>
      <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${isActive ? pct : 0}%`,
            background: `linear-gradient(90deg, #c9a84c, ${getColor()})`,
            boxShadow: isActive ? `0 0 8px ${getColor()}88` : 'none',
            transition: 'width 0.1s ease-out',
          }}
        />
      </div>
      {/* Segmented ticks */}
      <div className="flex justify-between mt-1 px-0.5">
        {[-80, -60, -40, -20, 0].map((tick) => (
          <span key={tick} className="text-xs text-slate-600" style={{ fontSize: '9px' }}>{tick}</span>
        ))}
      </div>
    </div>
  );
}
