// src/App.jsx
// Noise Raga Composer – Main Application

import { useEffect, useRef, useState } from 'react';
import { useAudioAnalyzer } from './hooks/useAudioAnalyzer';
import { useRagaEngine, getNoiseProfile, RAGAS } from './hooks/useRagaEngine';
import { MandalaVisualizer } from './components/MandalaVisualizer';
import { DBMeter } from './components/DBMeter';
import { MixerSlider } from './components/MixerSlider';
import { RagaCard } from './components/RagaCard';
import { StartButton } from './components/StartButton';

export default function App() {
  const {
    isListening,
    permissionState,
    db,
    frequencyData,
    dominantFreqBand,
    startListening,
    stopListening,
  } = useAudioAnalyzer();

  const {
    isPlaying,
    activeRagaKey,
    activeRaga,
    droneVolume,
    melodyVolume,
    melodyNoteIndex,
    startEngine,
    stopEngine,
    updateFromNoise,
    setDroneVolume,
    setMelodyVolume,
  } = useRagaEngine();

  const [isActive, setIsActive] = useState(false);
  const updateIntervalRef = useRef(null);

  // Noise profile derived
  const noiseProfile = isListening ? getNoiseProfile(db, dominantFreqBand) : null;

  // ─── Start / Stop handler ───────────────────────────────────────
  const handleToggle = async () => {
    if (isActive) {
      // Stop everything
      clearInterval(updateIntervalRef.current);
      stopListening();
      stopEngine();
      setIsActive(false);
    } else {
      // Start: mic first, then audio engine
      await startListening();
      await startEngine();
      setIsActive(true);
    }
  };

  // ─── Wire noise → raga engine ───────────────────────────────────
  useEffect(() => {
    if (isListening && isPlaying) {
      // Poll noise data at 4Hz (smooth enough, not too heavy)
      updateIntervalRef.current = setInterval(() => {
        updateFromNoise(db, dominantFreqBand);
      }, 250);
    }
    return () => clearInterval(updateIntervalRef.current);
  }, [isListening, isPlaying, db, dominantFreqBand, updateFromNoise]);

  // ─── Raga map display ────────────────────────────────────────────
  const ragaList = Object.entries(RAGAS);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: 'linear-gradient(160deg, #050714 0%, #080d24 60%, #0a0d1f 100%)' }}
    >
      {/* ── Stars background ─────────────────────────────────────── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: 60 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              width: `${Math.random() * 2 + 0.5}px`,
              height: `${Math.random() * 2 + 0.5}px`,
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              opacity: Math.random() * 0.5 + 0.1,
              animation: `breathe ${3 + Math.random() * 4}s ease-in-out infinite`,
              animationDelay: `${Math.random() * 4}s`,
            }}
          />
        ))}
      </div>

      {/* ── Header ───────────────────────────────────────────────── */}
      <header className="relative z-10 px-4 pt-6 pb-2 text-center animate-fade-in-up">
        <div className="flex items-center justify-center gap-3 mb-1">
          <div className="h-px flex-1 max-w-12" style={{ background: 'linear-gradient(90deg, transparent, #c9a84c66)' }} />
          <span className="text-xl">🪘</span>
          <div className="h-px flex-1 max-w-12" style={{ background: 'linear-gradient(90deg, #c9a84c66, transparent)' }} />
        </div>
        <h1 className="font-cinzel text-2xl font-bold gradient-text-gold tracking-widest text-glow-gold">
          NOISE RAGA
        </h1>
        <p className="font-devanagari text-sm text-slate-400 mt-0.5">नॉइज़ राग कम्पोज़र</p>
        <p className="text-xs text-slate-600 mt-1 tracking-wider uppercase">
          Transform Chaos · Into Raga
        </p>
      </header>

      {/* ── Main Content ─────────────────────────────────────────── */}
      <main className="relative z-10 flex-1 flex flex-col items-center px-4 pb-8 gap-6 max-w-lg mx-auto w-full">

        {/* ── Mandala Visualizer ──────────────────────────────────── */}
        <section
          className="w-full flex items-center justify-center py-4"
          style={{ minHeight: '280px' }}
        >
          <div className="w-full" style={{ maxWidth: '320px', aspectRatio: '1' }}>
            <MandalaVisualizer
              isActive={isActive}
              frequencyData={frequencyData}
              db={db}
              activeRagaKey={activeRagaKey}
              melodyNoteIndex={melodyNoteIndex}
            />
          </div>
        </section>

        {/* ── Status badges ───────────────────────────────────────── */}
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <span className={`text-xs px-3 py-1 rounded-full font-medium tracking-wide ${isActive ? 'status-active' : 'status-inactive'}`}>
            {isActive ? '● Listening' : '○ Idle'}
          </span>
          {isActive && noiseProfile && (
            <span className="text-xs px-3 py-1 rounded-full font-medium"
              style={{ background: `${activeRaga.color}22`, border: `1px solid ${activeRaga.color}44`, color: activeRaga.color }}
            >
              {noiseProfile.label}
            </span>
          )}
          {isActive && (
            <span className="text-xs px-3 py-1 rounded-full font-medium text-slate-400"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              {activeRaga.name}
            </span>
          )}
        </div>

        {/* ── DB Meter ────────────────────────────────────────────── */}
        <div className="glass rounded-2xl p-4 w-full">
          <DBMeter db={db} isActive={isActive} />
        </div>

        {/* ── Raga Card ───────────────────────────────────────────── */}
        <div className="w-full">
          <RagaCard
            activeRagaKey={activeRagaKey}
            noiseProfile={noiseProfile}
            isActive={isActive}
          />
        </div>

        {/* ── Start Button ────────────────────────────────────────── */}
        <div className="w-full">
          <StartButton
            isActive={isActive}
            permissionState={permissionState}
            onClick={handleToggle}
          />
        </div>

        {/* ── Mixer ───────────────────────────────────────────────── */}
        <div className="glass rounded-2xl p-4 w-full flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-1 h-4 rounded-full" style={{ background: '#c9a84c' }} />
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest">Mixer</h2>
          </div>
          <MixerSlider
            label="Tanpura Drone"
            icon="🪗"
            value={droneVolume}
            onChange={setDroneVolume}
            color="#c9a84c"
          />
          <MixerSlider
            label="Sitar Melody"
            icon="🪕"
            value={melodyVolume}
            onChange={setMelodyVolume}
            color="#818cf8"
          />
        </div>

        {/* ── Raga Legend ─────────────────────────────────────────── */}
        <div className="glass rounded-2xl p-4 w-full">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1 h-4 rounded-full" style={{ background: '#c9a84c' }} />
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-widest">Raga Map</h2>
          </div>
          <div className="flex flex-col gap-2">
            {ragaList.map(([key, raga]) => (
              <div
                key={key}
                className="flex items-center gap-3 p-2.5 rounded-xl transition-all duration-500"
                style={{
                  background: activeRagaKey === key ? `${raga.color}15` : 'rgba(255,255,255,0.02)',
                  border: `1px solid ${activeRagaKey === key ? raga.color + '44' : 'rgba(255,255,255,0.05)'}`,
                }}
              >
                <span className="text-lg">{raga.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold" style={{ color: raga.color }}>{raga.name}</p>
                  <p className="text-xs text-slate-500 truncate">{raga.description}</p>
                </div>
                <span
                  className="text-xs px-2 py-0.5 rounded-full shrink-0"
                  style={{
                    background: `${raga.color}15`,
                    color: raga.color,
                    border: `1px solid ${raga.color}30`,
                  }}
                >
                  {raga.profile}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Footer ──────────────────────────────────────────────── */}
        <footer className="text-center pb-2">
          <p className="text-xs text-slate-700">
            Built with Web Audio API · Tone.js · React
          </p>
          <p className="text-xs text-slate-700 font-devanagari mt-0.5">
            संगीत शांति देता है
          </p>
        </footer>
      </main>
    </div>
  );
}
