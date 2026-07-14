// src/components/RagaCard.jsx
// Shows the active raga info with animated indicator

import { RAGAS } from '../hooks/useRagaEngine';

export function RagaCard({ activeRagaKey, noiseProfile, isActive }) {
  const raga = RAGAS[activeRagaKey];

  return (
    <div
      className="glass rounded-2xl p-4 flex flex-col gap-3 transition-all duration-1000"
      style={{ borderColor: `${raga.color}33` }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">{raga.emoji}</span>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-widest font-medium">Active Raga</p>
            <h3 className="font-cinzel font-semibold text-sm leading-tight" style={{ color: raga.color }}>
              {raga.name}
            </h3>
          </div>
        </div>
        {/* Waveform indicator */}
        {isActive && (
          <div className="flex items-end gap-0.5 h-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="waveform-bar rounded-full"
                style={{
                  width: '3px',
                  background: raga.color,
                  minHeight: '4px',
                  animationDelay: `${i * 0.15}s`,
                  animationDuration: `${0.9 + i * 0.15}s`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Devanagari name */}
      <div
        className="font-devanagari text-2xl font-light text-center py-2 rounded-xl"
        style={{
          background: `${raga.color}11`,
          color: raga.color,
          textShadow: `0 0 20px ${raga.color}66`,
        }}
      >
        {raga.devanagari}
      </div>

      {/* Description */}
      <p className="text-xs text-slate-400 text-center">{raga.description}</p>

      {/* Scale notes */}
      <div className="flex flex-wrap gap-1 justify-center">
        {[...new Set(raga.notes.filter(n => n.includes('4')))].map((note) => (
          <span
            key={note}
            className="text-xs px-2 py-0.5 rounded-full font-mono"
            style={{
              background: `${raga.color}15`,
              border: `1px solid ${raga.color}30`,
              color: raga.color,
            }}
          >
            {note.replace('4', '')}
          </span>
        ))}
      </div>

      {/* Noise Profile */}
      {noiseProfile && (
        <div className="flex items-center justify-between pt-1 border-t border-white/5">
          <span className="text-xs text-slate-500">Noise Profile</span>
          <span
            className="text-xs font-semibold px-2 py-0.5 rounded-full"
            style={{
              background: `${raga.color}22`,
              color: raga.color,
            }}
          >
            {noiseProfile.label}
          </span>
        </div>
      )}
    </div>
  );
}
