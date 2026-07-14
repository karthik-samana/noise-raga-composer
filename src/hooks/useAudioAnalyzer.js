// src/hooks/useAudioAnalyzer.js
// Manages microphone capture and real-time noise analysis

import { useState, useRef, useCallback, useEffect } from 'react';

const DB_SMOOTHING = 0.85;
const FFT_SIZE = 2048;

export function useAudioAnalyzer() {
  const [isListening, setIsListening] = useState(false);
  const [permissionState, setPermissionState] = useState('idle'); // idle | requesting | granted | denied
  const [db, setDb] = useState(-60);
  const [frequencyData, setFrequencyData] = useState(new Float32Array(128));
  const [dominantFreqBand, setDominantFreqBand] = useState('mid'); // low | mid | high

  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const smoothedDbRef = useRef(-60);

  const analyze = useCallback(() => {
    if (!analyserRef.current) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Float32Array(bufferLength);
    analyser.getFloatFrequencyData(dataArray);

    // Calculate dB (average of non-silent bins)
    let sum = 0;
    let count = 0;
    for (let i = 0; i < bufferLength; i++) {
      if (dataArray[i] > -140) {
        sum += dataArray[i];
        count++;
      }
    }
    const rawDb = count > 0 ? sum / count : -60;
    const clampedDb = Math.max(-80, Math.min(0, rawDb));

    // Smooth the dB value
    smoothedDbRef.current = smoothedDbRef.current * DB_SMOOTHING + clampedDb * (1 - DB_SMOOTHING);
    setDb(Math.round(smoothedDbRef.current));

    // Determine dominant frequency band
    const sampleRate = analyser.context.sampleRate;
    const nyquist = sampleRate / 2;
    const binHz = nyquist / bufferLength;

    // Low: 20–300Hz, Mid: 300–3000Hz, High: 3000–20000Hz
    const lowEnd = Math.floor(300 / binHz);
    const midEnd = Math.floor(3000 / binHz);

    let lowEnergy = 0, midEnergy = 0, highEnergy = 0;
    for (let i = 1; i < lowEnd; i++) lowEnergy += dataArray[i] > -100 ? Math.pow(10, dataArray[i] / 10) : 0;
    for (let i = lowEnd; i < midEnd; i++) midEnergy += dataArray[i] > -100 ? Math.pow(10, dataArray[i] / 10) : 0;
    for (let i = midEnd; i < bufferLength; i++) highEnergy += dataArray[i] > -100 ? Math.pow(10, dataArray[i] / 10) : 0;

    const total = lowEnergy + midEnergy + highEnergy || 1;
    const lowRatio = lowEnergy / total;
    const highRatio = highEnergy / total;

    if (lowRatio > 0.5) setDominantFreqBand('low');
    else if (highRatio > 0.4) setDominantFreqBand('high');
    else setDominantFreqBand('mid');

    // Downsample frequency data for visualization
    const step = Math.floor(bufferLength / 128);
    const vis = new Float32Array(128);
    for (let i = 0; i < 128; i++) {
      vis[i] = dataArray[i * step];
    }
    setFrequencyData(vis);

    rafRef.current = requestAnimationFrame(analyze);
  }, []);

  const startListening = useCallback(async () => {
    if (isListening) return;
    setPermissionState('requesting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      setPermissionState('granted');
      streamRef.current = stream;

      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      audioCtxRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = 0.8;
      analyserRef.current = analyser;

      const source = ctx.createMediaStreamSource(stream);
      sourceRef.current = source;
      source.connect(analyser);
      // Do NOT connect to destination - we don't want mic feedback

      setIsListening(true);
      rafRef.current = requestAnimationFrame(analyze);
    } catch (err) {
      console.error('Microphone access error:', err);
      setPermissionState('denied');
    }
  }, [isListening, analyze]);

  const stopListening = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (sourceRef.current) sourceRef.current.disconnect();
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (audioCtxRef.current) audioCtxRef.current.close();

    audioCtxRef.current = null;
    analyserRef.current = null;
    sourceRef.current = null;
    streamRef.current = null;

    setIsListening(false);
    setPermissionState('idle');
    setDb(-60);
    smoothedDbRef.current = -60;
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      if (audioCtxRef.current) audioCtxRef.current.close();
    };
  }, []);

  return {
    isListening,
    permissionState,
    db,
    frequencyData,
    dominantFreqBand,
    startListening,
    stopListening,
  };
}
