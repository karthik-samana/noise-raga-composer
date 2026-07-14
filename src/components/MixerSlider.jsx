// src/components/MixerSlider.jsx
// Glassmorphism slider for drone/melody volume

export function MixerSlider({ label, icon, value, onChange, color = '#c9a84c' }) {
  const pct = Math.round(value * 100);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="text-lg">{icon}</span>
          <span className="text-sm font-medium text-slate-300">{label}</span>
        </div>
        <span
          className="text-xs font-mono px-2 py-0.5 rounded-full"
          style={{
            background: `${color}22`,
            border: `1px solid ${color}44`,
            color: color,
          }}
        >
          {pct}%
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{
          '--val': `${pct}%`,
          background: `linear-gradient(to right, ${color} ${pct}%, rgba(26,31,78,0.8) ${pct}%)`,
        }}
        className="w-full"
      />
    </div>
  );
}
