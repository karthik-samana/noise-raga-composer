// src/hooks/useRagaEngine.js
// Manages Tone.js synthesis: drone (tanpura) + procedural melody

import { useState, useRef, useCallback, useEffect } from 'react';
import * as Tone from 'tone';

// ─── Raga Definitions ────────────────────────────────────────────────
export const RAGAS = {
  yaman: {
    name: 'Raag Yaman',
    devanagari: 'राग यमन',
    profile: 'Chaotic City',
    emoji: '🌆',
    color: '#c9a84c',
    gradient: 'from-amber-900/40 to-indigo-900/40',
    description: 'Evening Raga · Calming · Expansive',
    notes: ['C4', 'D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C5', 'B4', 'A4', 'G4', 'F#4', 'E4', 'D4'],
    root: 'C2',
    fifth: 'G2',
    rootOctave: ['C3', 'C4'],
  },
  ahirBhairav: {
    name: 'Raag Ahir Bhairav',
    devanagari: 'राग अहीर भैरव',
    profile: 'Steady Hum',
    emoji: '🏢',
    color: '#818cf8',
    gradient: 'from-indigo-900/40 to-violet-900/40',
    description: 'Morning Raga · Focused · Serene',
    notes: ['C4', 'Db4', 'E4', 'F4', 'G4', 'A4', 'Bb4', 'C5', 'Bb4', 'A4', 'G4', 'F4', 'E4', 'Db4'],
    root: 'C2',
    fifth: 'G2',
    rootOctave: ['C3', 'C4'],
  },
  megh: {
    name: 'Raag Megh',
    devanagari: 'राग मेघ',
    profile: 'Low Rumble',
    emoji: '⛈️',
    color: '#2dd4bf',
    gradient: 'from-teal-900/40 to-slate-900/40',
    description: 'Monsoon Raga · Earthy · Grounded',
    notes: ['C4', 'D4', 'F4', 'G4', 'Bb4', 'C5', 'Bb4', 'G4', 'F4', 'D4'],
    root: 'C2',
    fifth: 'G2',
    rootOctave: ['C3', 'C4'],
  },
};

// ─── Noise Profile → Raga Mapping ────────────────────────────────────
export function selectRaga(db, freqBand) {
  if (db > -30) return 'yaman';         // High volume / chaotic
  if (freqBand === 'low') return 'megh'; // Low frequency rumble
  return 'ahirBhairav';                  // Mid / steady
}

export function getNoiseProfile(db, freqBand) {
  if (db > -25) return { label: 'Chaotic City', level: 'high', intensity: Math.min(1, (db + 25) / 25) };
  if (db > -40) return { label: 'Busy Office', level: 'mid', intensity: Math.min(1, (db + 40) / 15) };
  if (freqBand === 'low') return { label: 'Low Rumble', level: 'low-freq', intensity: 0.5 };
  return { label: 'Quiet Room', level: 'quiet', intensity: Math.max(0, (db + 60) / 20) };
}

// ─── Hook ─────────────────────────────────────────────────────────────
export function useRagaEngine() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeRagaKey, setActiveRagaKey] = useState('ahirBhairav');
  const [droneVolume, setDroneVolumeState] = useState(0.7);
  const [melodyVolume, setMelodyVolumeState] = useState(0.7);
  const [toneReady, setToneReady] = useState(false);
  const [melodyNoteIndex, setMelodyNoteIndex] = useState(0);

  // Tone.js refs
  const droneRef = useRef(null);
  const droneVol = useRef(null);
  const melodyRef = useRef(null);
  const melodyVol = useRef(null);
  const melodySeqRef = useRef(null);
  const reverbRef = useRef(null);
  const delayRef = useRef(null);
  const currentRagaRef = useRef('ahirBhairav');
  const noteIndexRef = useRef(0);
  const intensityRef = useRef(0.3);
  const droneVolumeRef = useRef(0.7);
  const melodyVolumeRef = useRef(0.7);

  // ─── Start Audio Engine ──────────────────────────────────────────
  const startEngine = useCallback(async () => {
    await Tone.start();

    // Global effects chain
    reverbRef.current = new Tone.Reverb({ decay: 6, wet: 0.55 }).toDestination();
    await reverbRef.current.generate();
    delayRef.current = new Tone.PingPongDelay({ delayTime: '8n', feedback: 0.3, wet: 0.2 });
    delayRef.current.connect(reverbRef.current);

    // Drone volume node
    droneVol.current = new Tone.Volume(Tone.gainToDb(0.7));
    droneVol.current.connect(reverbRef.current);

    // Tanpura drone: two oscillators (root + fifth)
    const raga = RAGAS[currentRagaRef.current];
    const droneOsc = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 2, decay: 1, sustain: 0.9, release: 4 },
    });
    droneOsc.set({ volume: -12 });
    droneOsc.connect(droneVol.current);
    droneRef.current = droneOsc;
    droneOsc.triggerAttack([raga.root, raga.fifth, ...raga.rootOctave]);

    // Melody volume node
    melodyVol.current = new Tone.Volume(Tone.gainToDb(0.7));
    melodyVol.current.connect(delayRef.current);

    // Sitar-like melody synth
    const melodySynth = new Tone.PluckSynth({
      attackNoise: 1,
      dampening: 4000,
      resonance: 0.98,
    });
    melodySynth.connect(melodyVol.current);
    melodyRef.current = melodySynth;

    // Sequencer for melody
    const seq = new Tone.Sequence(
      (time) => {
        const raga = RAGAS[currentRagaRef.current];
        const notes = raga.notes;
        const idx = noteIndexRef.current % notes.length;
        const note = notes[idx];
        const intensity = intensityRef.current;

        // Velocity and skip based on intensity
        const skipChance = 1 - intensity;
        if (Math.random() < skipChance * 0.6) {
          noteIndexRef.current++;
          return; // skip this beat for sparse feel
        }

        const velocity = 0.3 + intensity * 0.7;

        try {
          melodyRef.current.triggerAttackRelease(note, '8n', time, velocity);
        } catch (e) {
          // note might not be valid, skip
        }

        noteIndexRef.current++;
        setMelodyNoteIndex(idx);
      },
      Array.from({ length: 16 }, (_, i) => i),
      '8n'
    );

    melodySeqRef.current = seq;
    seq.start(0);

    Tone.Transport.bpm.value = 60;
    Tone.Transport.start();

    setIsPlaying(true);
    setToneReady(true);
  }, []);

  // ─── Stop Engine ─────────────────────────────────────────────────
  const stopEngine = useCallback(() => {
    if (melodySeqRef.current) { melodySeqRef.current.stop(); melodySeqRef.current.dispose(); }
    if (droneRef.current) { droneRef.current.releaseAll(); droneRef.current.dispose(); }
    if (melodyRef.current) { melodyRef.current.dispose(); }
    if (droneVol.current) droneVol.current.dispose();
    if (melodyVol.current) melodyVol.current.dispose();
    if (delayRef.current) delayRef.current.dispose();
    if (reverbRef.current) reverbRef.current.dispose();

    Tone.Transport.stop();
    droneRef.current = null;
    melodyRef.current = null;
    melodySeqRef.current = null;
    droneVol.current = null;
    melodyVol.current = null;
    delayRef.current = null;
    reverbRef.current = null;

    setIsPlaying(false);
    setToneReady(false);
  }, []);

  // ─── Update from noise input ──────────────────────────────────────
  const updateFromNoise = useCallback((db, freqBand) => {
    const ragaKey = selectRaga(db, freqBand);
    const profile = getNoiseProfile(db, freqBand);

    // Update current raga (for sequencer to pick up)
    if (currentRagaRef.current !== ragaKey) {
      currentRagaRef.current = ragaKey;
      noteIndexRef.current = 0;

      // Update drone notes for new raga
      if (droneRef.current && toneReady) {
        try {
          const newRaga = RAGAS[ragaKey];
          droneRef.current.releaseAll('+0.5');
          setTimeout(() => {
            try {
              droneRef.current?.triggerAttack([newRaga.root, newRaga.fifth, ...newRaga.rootOctave]);
            } catch (e) {}
          }, 600);
        } catch (e) {}
      }
      setActiveRagaKey(ragaKey);
    }

    // Update intensity
    intensityRef.current = profile.intensity;

    // Update BPM: 50 (quiet) to 120 (chaotic)
    const bpm = 50 + profile.intensity * 80;
    if (Tone.Transport.state === 'started') {
      Tone.Transport.bpm.rampTo(bpm, 2);
    }
  }, [toneReady]);

  // ─── Volume controls ──────────────────────────────────────────────
  const setDroneVolume = useCallback((val) => {
    droneVolumeRef.current = val;
    setDroneVolumeState(val);
    if (droneVol.current) {
      droneVol.current.volume.rampTo(Tone.gainToDb(val < 0.01 ? 0.01 : val), 0.1);
    }
  }, []);

  const setMelodyVolume = useCallback((val) => {
    melodyVolumeRef.current = val;
    setMelodyVolumeState(val);
    if (melodyVol.current) {
      melodyVol.current.volume.rampTo(Tone.gainToDb(val < 0.01 ? 0.01 : val), 0.1);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (isPlaying) stopEngine();
    };
  }, []);

  return {
    isPlaying,
    activeRagaKey,
    activeRaga: RAGAS[activeRagaKey],
    droneVolume,
    melodyVolume,
    toneReady,
    melodyNoteIndex,
    startEngine,
    stopEngine,
    updateFromNoise,
    setDroneVolume,
    setMelodyVolume,
    RAGAS,
  };
}
